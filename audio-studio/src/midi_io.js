// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — STANDARD MIDI (.MID) IMPORTER
// File 9: audio-studio/src/midi_io.js
// Zero-dependency binary Standard MIDI File (SMF Format 0 & 1) parser:
// - Drag-and-drop or file-select .mid / .midi import
// - Reads tempo (BPM), time signature, track names, running status, VLQ deltas
// - Maps GM Channel 10 (idx 9) percussion into 4-channel Drum Bus (kick/snare/hats/cymbal)
// - Quantizes melodic polyphonic tracks strictly onto 16th-note grid
// - Maps notes into -8..+8 octave shift format (pitch "C4".."B4" + octShift)
//   and auto-centers each lane's 1-octave visible window + octave minimap helpers
// Depends on: audio-studio/src/audio_schema.js
// ============================================================================
window.NCS_MIDI_IO = (() => {
  const S = window.NCS_AUDIO_SCHEMA;

  // General MIDI Drum Note -> Night City Slay 4-Channel Drum Bus mapping
  function mapGmDrumNote(midiNote) {
    const n = midiNote | 0;
    // Kick drums: Acoustic Bass (35), Bass Drum 1 (36)
    if (n === 35 || n === 36) return { ch: 'kick', accent: n === 36 };
    // Snare / Claps / Rimshot / Toms: 37..41, 43, 45, 47, 48, 50
    if (n === 37 || n === 38 || n === 39 || n === 40) return { ch: 'snare', accent: n === 39 || n === 40 };
    if (n === 41 || n === 43 || n === 45 || n === 47 || n === 48 || n === 50) return { ch: 'snare', accent: false };
    // Hi-Hats: Closed (42), Pedal (44), Open (46), Tambourine/Shaker (54, 70)
    if (n === 42 || n === 44) return { ch: 'hats', accent: false };
    if (n === 46 || n === 54 || n === 70) return { ch: 'hats', accent: true };
    // Cymbals / Crash / Ride / Splash / Bell: 49, 51, 52, 53, 55, 57, 59
    if (n === 49 || n === 51 || n === 52 || n === 53 || n === 55 || n === 57 || n === 59) {
      return { ch: 'cymbal', accent: (n === 49 || n === 52 || n === 57) };
    }
    // Fallback percussion -> hats
    return { ch: 'hats', accent: false };
  }

  // --------------------------------------------------------------------------
  // BINARY SMF PARSER (FORMAT 0 & FORMAT 1)
  // --------------------------------------------------------------------------
  function parseMidiArrayBuffer(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const len = view.byteLength;
    let pos = 0;

    function readStr(n) {
      let s = '';
      for (let i = 0; i < n && pos < len; i++) s += String.fromCharCode(view.getUint8(pos++));
      return s;
    }
    function readU32() {
      const v = view.getUint32(pos, false);
      pos += 4;
      return v;
    }
    function readU16() {
      const v = view.getUint16(pos, false);
      pos += 2;
      return v;
    }
    function readU8() {
      return pos < len ? view.getUint8(pos++) : 0;
    }
    function readVLQ() {
      let val = 0;
      let count = 0;
      while (pos < len && count < 4) {
        const b = view.getUint8(pos++);
        val = (val << 7) | (b & 0x7F);
        count++;
        if ((b & 0x80) === 0) break;
      }
      return val;
    }

    if (len < 14 || readStr(4) !== 'MThd') {
      throw new Error('Not a valid Standard MIDI (.mid) file (missing MThd header).');
    }
    const hdrLen = readU32();
    const format = readU16();
    const numTracks = readU16();
    const division = readU16();
    pos = 8 + hdrLen;

    const ticksPerQuarter = (division & 0x8000) ? 480 : Math.max(1, division);
    let bpm = 136;
    let timeSig = '4/4';
    const rawTracks = [];

    for (let t = 0; t < numTracks && pos + 8 <= len; t++) {
      const chunkId = readStr(4);
      const chunkLen = readU32();
      const trackEnd = Math.min(len, pos + chunkLen);
      if (chunkId !== 'MTrk') {
        pos = trackEnd;
        continue;
      }

      let tick = 0;
      let runningStatus = 0;
      let trackName = `Track ${t + 1}`;
      const activeNotes = new Map(); // "ch:note" -> { startTick, vel, ch, midi }
      const finishedNotes = [];

      while (pos < trackEnd) {
        const delta = readVLQ();
        tick += delta;
        if (pos >= trackEnd) break;

        let status = view.getUint8(pos);
        if (status < 0x80) {
          status = runningStatus;
        } else {
          pos++;
          if (status < 0xF0) runningStatus = status;
        }

        // Meta Event
        if (status === 0xFF) {
          const metaType = readU8();
          const mLen = readVLQ();
          const mEnd = Math.min(trackEnd, pos + mLen);
          if (metaType === 0x51 && mLen === 3 && pos + 3 <= trackEnd) {
            const usPerBeat = (view.getUint8(pos) << 16) | (view.getUint8(pos + 1) << 8) | view.getUint8(pos + 2);
            if (usPerBeat > 0) bpm = S.clamp(Math.round(60000000 / usPerBeat), 60, 220);
          } else if (metaType === 0x03 && mLen > 0) {
            let nm = '';
            for (let k = pos; k < mEnd; k++) {
              const cc = view.getUint8(k);
              if (cc >= 32 && cc <= 126) nm += String.fromCharCode(cc);
            }
            if (nm.trim()) trackName = nm.trim();
          } else if (metaType === 0x58 && mLen >= 2 && pos + 2 <= trackEnd) {
            const num = view.getUint8(pos);
            const den = Math.pow(2, view.getUint8(pos + 1));
            timeSig = `${num}/${den}`;
          }
          pos = mEnd;
          continue;
        }

        // SysEx Event
        if (status === 0xF0 || status === 0xF7) {
          const sLen = readVLQ();
          pos = Math.min(trackEnd, pos + sLen);
          continue;
        }

        const type = status & 0xF0;
        const ch = status & 0x0F;

        if (type === 0x90) {
          const note = readU8();
          const vel = readU8();
          const key = `${ch}:${note}`;
          if (vel > 0) {
            // Close prior overlapping note of same pitch on same channel
            if (activeNotes.has(key)) {
              const prev = activeNotes.get(key);
              finishedNotes.push({
                ch: prev.ch,
                midi: prev.midi,
                startTick: prev.startTick,
                durTicks: Math.max(1, tick - prev.startTick),
                vel: prev.vel
              });
            }
            activeNotes.set(key, { ch, midi: note, startTick: tick, vel });
          } else if (activeNotes.has(key)) {
            const prev = activeNotes.get(key);
            finishedNotes.push({
              ch: prev.ch,
              midi: prev.midi,
              startTick: prev.startTick,
              durTicks: Math.max(1, tick - prev.startTick),
              vel: prev.vel
            });
            activeNotes.delete(key);
          }
        } else if (type === 0x80) {
          const note = readU8();
          readU8(); // release velocity
          const key = `${ch}:${note}`;
          if (activeNotes.has(key)) {
            const prev = activeNotes.get(key);
            finishedNotes.push({
              ch: prev.ch,
              midi: prev.midi,
              startTick: prev.startTick,
              durTicks: Math.max(1, tick - prev.startTick),
              vel: prev.vel
            });
            activeNotes.delete(key);
          }
        } else if (type === 0xA0 || type === 0xB0 || type === 0xE0) {
          pos = Math.min(trackEnd, pos + 2);
        } else if (type === 0xC0 || type === 0xD0) {
          pos = Math.min(trackEnd, pos + 1);
        } else {
          pos = trackEnd;
        }
      }

      // Close any hanging notes cleanly
      activeNotes.forEach(prev => {
        finishedNotes.push({
          ch: prev.ch,
          midi: prev.midi,
          startTick: prev.startTick,
          durTicks: Math.max(ticksPerQuarter / 4, tick - prev.startTick),
          vel: prev.vel
        });
      });

      if (finishedNotes.length > 0) {
        rawTracks.push({ index: t, name: trackName, notes: finishedNotes });
      }
      pos = trackEnd;
    }

    return { format, ticksPerQuarter, bpm, timeSig, rawTracks };
  }

  // --------------------------------------------------------------------------
  // APPLY PARSED MIDI INTO STUDIO MULTI-TRACK SCHEMA (16TH SNAP + OCTAVE WINDOW)
  // --------------------------------------------------------------------------
  function applyParsedMidiToTrack(parsed, track, opts) {
    const o = opts || {};
    const quantizeGrid = o.quantizeGrid === '1/32' ? '1/32' : '1/16';
    const stepsPerQuarter = quantizeGrid === '1/32' ? 8 : 4;
    const ticksPerStep = Math.max(1, parsed.ticksPerQuarter / stepsPerQuarter);
    const maxBars = S.clamp(o.maxBars || track.header.loopBars || 8, 1, 16);
    const maxSteps = maxBars * 16;

    // Separate GM Channel 10 drums from melodic groups (grouped by track+channel)
    const drumRaw = [];
    const melodicGroups = new Map();

    for (const trk of parsed.rawTracks) {
      for (const n of trk.notes) {
        if (n.ch === 9) {
          drumRaw.push(n);
        } else {
          const gKey = `${trk.index}_ch${n.ch}`;
          if (!melodicGroups.has(gKey)) {
            melodicGroups.set(gKey, {
              name: trk.name || `Ch ${n.ch + 1}`,
              ch: n.ch,
              notes: []
            });
          }
          melodicGroups.get(gKey).notes.push(n);
        }
      }
    }

    // Sort melodic tracks by note density (or pick lowest-average-pitch group as Bass!)
    const sortedGroups = Array.from(melodicGroups.values())
      .filter(g => g.notes.length > 0)
      .sort((a, b) => b.notes.length - a.notes.length);

    // Update header BPM & loop bars
    track.header.bpm = S.clamp(parsed.bpm || 136, 60, 220);
    track.header.timeSig = parsed.timeSig || '4/4';

    // Auto-size loopBars cleanly (4, 8, or 16) to cover imported MIDI up to maxBars
    let highestStep = 0;
    for (const g of sortedGroups) {
      for (const n of g.notes) {
        const st = Math.round(n.startTick / ticksPerStep);
        if (st > highestStep) highestStep = st;
      }
    }
    for (const d of drumRaw) {
      const st = Math.round(d.startTick / ticksPerStep);
      if (st > highestStep) highestStep = st;
    }
    const neededBars = Math.ceil((highestStep + 1) / 16);
    const fittedBars = neededBars <= 4 ? 4 : (neededBars <= 8 ? 8 : 16);
    const loopBars = o.keepLoopBars ? (track.header.loopBars || 4) : Math.min(maxBars, fittedBars);
    track.header.loopBars = loopBars;
    const loopSteps = loopBars * 16;

    // Clear existing notes & drum steps before mapping
    track.synthLanes.forEach(l => { l.notes = []; });
    track.drumBus.steps = [];

    // Identify lowest-pitch melodic group -> assign to 'bass' lane if available
    let bassGroup = null;
    if (sortedGroups.length > 1) {
      let lowestAvg = Infinity;
      for (const g of sortedGroups.slice(0, track.synthLanes.length)) {
        const avg = g.notes.reduce((acc, x) => acc + x.midi, 0) / g.notes.length;
        if (avg < lowestAvg) {
          lowestAvg = avg;
          bassGroup = g;
        }
      }
    }

    const channelMap = {};
    const remainingLanes = track.synthLanes.slice();
    const assignments = [];

    if (bassGroup) {
      const bassLaneIdx = remainingLanes.findIndex(l => l.laneId === 'bass');
      if (bassLaneIdx !== -1) {
        assignments.push({ group: bassGroup, lane: remainingLanes.splice(bassLaneIdx, 1)[0] });
      }
    }
    for (const g of sortedGroups) {
      if (g === bassGroup) continue;
      if (!remainingLanes.length) break;
      assignments.push({ group: g, lane: remainingLanes.shift() });
    }

    let importedNoteCount = 0;
    let clippedNotes = 0;

    for (const pair of assignments) {
      const { group, lane } = pair;
      channelMap[lane.laneId] = { sourceName: group.name, midiChannel: group.ch + 1 };

      // Compute median octave so 1-octave visible window lands right on the music!
      const octaves = group.notes.map(n => Math.floor(n.midi / 12) - 1).sort((a, b) => a - b);
      const medOct = octaves.length ? octaves[Math.floor(octaves.length / 2)] : 4;
      lane.visibleOctave = S.clamp(medOct, 0, 7);
      lane.octaveOffset = 0;

      const dedupe = new Set();
      for (const n of group.notes) {
        const step = Math.round(n.startTick / ticksPerStep);
        if (step < 0 || step >= loopSteps) {
          clippedNotes++;
          continue;
        }
        const durSteps = Math.max(1, Math.min(loopSteps - step, Math.round(n.durTicks / ticksPerStep)));
        const noteOct = Math.floor(n.midi / 12) - 1;
        const noteClass = S.NOTE_NAMES[n.midi % 12];
        // Store normalized pitch relative to C4 + octShift (-8..+8) so audio_engine & lanes_ui stay 100% consistent
        const octShift = S.clamp(noteOct - 4, S.OCTAVE_MIN, S.OCTAVE_MAX);
        const dedupeKey = `${step}:${noteClass}:${octShift}`;
        if (dedupe.has(dedupeKey)) continue;
        dedupe.add(dedupeKey);

        lane.notes.push({
          step,
          pitch: `${noteClass}4`,
          octShift,
          durSteps,
          vel: S.clamp(n.vel || 100, 1, 127)
        });
        importedNoteCount++;
      }
    }

    // Map GM Drum Channel 10 hits into 4-channel Drum Bus
    let importedDrumCount = 0;
    const drumDedupe = new Set();
    for (const d of drumRaw) {
      const step = Math.round(d.startTick / ticksPerStep);
      if (step < 0 || step >= loopSteps) {
        clippedNotes++;
        continue;
      }
      const mapped = mapGmDrumNote(d.midi);
      const dk = `${mapped.ch}:${step}`;
      if (drumDedupe.has(dk)) continue;
      drumDedupe.add(dk);
      track.drumBus.steps.push({
        ch: mapped.ch,
        step,
        vel: S.clamp(d.vel || 108, 1, 127),
        accent: mapped.accent || (d.vel >= 115)
      });
      importedDrumCount++;
    }

    track.midiImport = {
      origFilename: o.filename || 'imported.mid',
      quantizeGrid,
      channelMap,
      importedNoteCount,
      importedDrumCount,
      clippedNotes
    };

    return {
      bpm: track.header.bpm,
      loopBars,
      importedNoteCount,
      importedDrumCount,
      clippedNotes,
      assignedLanes: assignments.length
    };
  }

  /**
   * Analyze a synth lane's note octaves so the UI can display an octave minimap
   * (-8..+8) and out-of-window warning badge with "Jump to Notes".
   */
  function analyzeLaneOctaves(lane) {
    const counts = {}; // actualOctave (-4..12) -> count
    let outBelow = 0;
    let outAbove = 0;
    let minOct = null;
    let maxOct = null;
    const vis = lane ? S.clamp(lane.visibleOctave != null ? lane.visibleOctave : 4, 0, 7) : 4;

    if (lane && Array.isArray(lane.notes)) {
      for (const n of lane.notes) {
        const midi = S.noteToMidi(n.pitch) + ((n.octShift || 0) * 12);
        const oct = Math.floor(midi / 12) - 1;
        counts[oct] = (counts[oct] || 0) + 1;
        if (minOct === null || oct < minOct) minOct = oct;
        if (maxOct === null || oct > maxOct) maxOct = oct;
        if (oct < vis) outBelow++;
        if (oct > vis) outAbove++;
      }
    }
    return {
      counts,
      visibleOctave: vis,
      outBelow,
      outAbove,
      totalOutOfView: outBelow + outAbove,
      minOct,
      maxOct
    };
  }

  /**
   * Read a dropped or file-selected .mid File object and populate `track`.
   */
  async function importMidiFile(file, track, opts) {
    if (!file) throw new Error('No MIDI file selected');
    const buf = await file.arrayBuffer();
    const parsed = parseMidiArrayBuffer(buf);
    const summary = applyParsedMidiToTrack(parsed, track, Object.assign({}, opts, { filename: file.name }));
    const cleanSlug = S.sanitizeSlug(file.name.replace(/\.midi?$/i, ''));
    if (cleanSlug && track.exportNaming) {
      track.exportNaming.presetSlug = cleanSlug;
      track.header.title = file.name.replace(/\.midi?$/i, '');
    }
    S.showToast(
      `MIDI imported: ${summary.importedNoteCount} notes, ${summary.importedDrumCount} drums @ ${summary.bpm} BPM`,
      2800
    );
    return summary;
  }

  return {
    parseMidiArrayBuffer,
    applyParsedMidiToTrack,
    analyzeLaneOctaves,
    importMidiFile
  };
})();
