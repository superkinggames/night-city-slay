// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — CENTER MULTI-TRACK LANES UI
// File 11: audio-studio/src/lanes_ui.js
// Renders & manages the Center Multi-Track Workspace:
// - Collapsible 32-Step Song Sequencer (up to 16 bars/step, empty wraps to 1)
//   with Song Mode + Track Playhead auto-follow (deferred safely mid-drag)
// - Active-Track Mini Clickable Bar/Step Playhead Bar on selected track header
// - Polyphonic Synth Lanes (View: Fit Notes default / 1 Oct / X Octaves):
//     * Click empty cell -> add note; Drag empty -> Marquee Select
//     * Drag unselected note -> Erase Sweep; Drag selected note -> Move Group
//     * Ctrl+C/V + toolbar COPY/PASTE, Arrow keys, Delete, Escape
//     * Per-track Note MUT8 button (key-aware subtle note mutations)
// - 4-Channel Drum Bus (kick, snare, hats, cymbal):
//     * Click empty -> Hit; Click unselected hit -> Accent -> Off
//     * Drag empty -> Marquee Select; Drag selected -> Move across steps/channels
//     * Drag unselected hit -> Erase Sweep; Ctrl+C/V, Arrow keys, Delete, Escape
//     * Drum Note MUT8 + Drum RUSH button (random fill on last 16 steps / B4->end)
// Depends on: audio_schema.js, audio_engine.js, midi_io.js
// ============================================================================
window.NCS_LANES_UI = (() => {
  const S = window.NCS_AUDIO_SCHEMA;
  const ENG = window.NCS_AUDIO_ENGINE;
  const MIDI = window.NCS_MIDI_IO;

  const LANE_COLORS = {
    lead: '#00F0FF',
    arp:  '#FCEE0A',
    bass: '#FF0055',
    pad:  '#00FF9D'
  };

  const DRUM_COLORS = {
    kick:   '#FF0055',
    snare:  '#FCEE0A',
    hats:   '#00F0FF',
    cymbal: '#B829FF'
  };

  // Semitones top-to-bottom within an octave (B down to C)
  const PITCH_ROWS = [
    { name: 'B',  sharp: false, semi: 11 },
    { name: 'A#', sharp: true,  semi: 10 },
    { name: 'A',  sharp: false, semi: 9  },
    { name: 'G#', sharp: true,  semi: 8  },
    { name: 'G',  sharp: false, semi: 7  },
    { name: 'F#', sharp: true,  semi: 6  },
    { name: 'F',  sharp: false, semi: 5  },
    { name: 'E',  sharp: false, semi: 4  },
    { name: 'D#', sharp: true,  semi: 3  },
    { name: 'D',  sharp: false, semi: 2  },
    { name: 'C#', sharp: true,  semi: 1  },
    { name: 'C',  sharp: false, semi: 0  }
  ];

  // Musical scales for key-aware track Note MUT8
  const MINOR_INTERVALS = [0, 2, 3, 5, 7, 8, 10];
  const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11];

  const ui = {
    container: null,
    getTrack: null,
    getActiveLaneId: null,
    setActiveLaneId: null,
    onBeforeEdit: null,
    onTrackChanged: null,
    playheadStep: 0,
    liveStep: -1,
    liveSeqStep: -1,
    liveBarInSeq: 1,
    liveBarsInSeq: 4,
    liveSongMode: true,
    trackPlayhead: true,       // Auto-switch visible sequence step in Song Mode
    pendingFollowSeqStep: -1,  // Deferred switch while user is mid-drag
    seqCollapsed: false,       // Collapsible Song Sequencer header
    noteDurSteps: 2,
    collapsedLanes: {},
    selectedLaneId: null,      // laneId ('lead'|'arp'|'bass'|'pad') OR '__drums__'
    selectedIndices: new Set(),// indices into lane.notes OR track.drumBus.steps
    clipboard: null,           // { kind: 'synth'|'drum', items: [...] }
    drag: null
  };

  function getLoopSteps(track) {
    return Math.max(16, (track && track.header ? (track.header.loopBars || 4) : 4) * 16);
  }

  function getNoteMidi(note) {
    return S.clamp(S.noteToMidi(note.pitch) + ((note.octShift || 0) * 12), 12, 120);
  }

  function setNoteMidi(note, newMidi) {
    const m = S.clamp(Math.round(newMidi), 12, 120);
    const pc = S.NOTE_NAMES[m % 12];
    const oct = Math.floor(m / 12) - 1;
    note.pitch = `${pc}4`;
    note.octShift = S.clamp(oct - 4, S.OCTAVE_MIN, S.OCTAVE_MAX);
  }

  function clearSelection() {
    ui.selectedLaneId = null;
    ui.selectedIndices.clear();
  }

  function setPlayheadStep(step) {
    const track = ui.getTrack ? ui.getTrack() : null;
    const maxStep = getLoopSteps(track) - 1;
    ui.playheadStep = S.clamp(Math.round(step || 0), 0, maxStep);
    highlightPlayheadDom();
  }

  function getPlayheadStep() {
    return ui.playheadStep;
  }

  function setTrackPlayhead(enabled) {
    ui.trackPlayhead = !!enabled;
    const chk = ui.container && ui.container.querySelector('#seqTrackPlayheadChk');
    if (chk) chk.checked = ui.trackPlayhead;
  }

  function getTrackPlayhead() {
    return ui.trackPlayhead;
  }

  function followSeqStepIfNeeded(targetSeqStep) {
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track || !ui.trackPlayhead) return false;
    const seq = S.ensureTrackSequencer(track);
    if (!seq || !seq.enabled) return false;
    if (targetSeqStep < 0 || targetSeqStep >= S.SEQ_STEPS) return false;
    if (seq.activeStep === targetSeqStep) return false;

    if (ui.drag) {
      // Never interrupt an active pointer gesture; defer until pointerup
      ui.pendingFollowSeqStep = targetSeqStep;
      return false;
    }

    ui.pendingFollowSeqStep = -1;
    clearSelection();
    S.switchSequencerStep(track, targetSeqStep);
    render();
    if (ui.onTrackChanged) ui.onTrackChanged();
    return true;
  }

  function setLiveStep(step, meta) {
    ui.liveStep = step;
    if (meta && typeof meta.seqStep === 'number') {
      ui.liveSeqStep = meta.seqStep;
      ui.liveBarInSeq = meta.barInSeq || 1;
      ui.liveBarsInSeq = meta.barsInSeq || 4;
      ui.liveSongMode = !!meta.songMode;
      if (ui.liveSongMode && ui.trackPlayhead) {
        followSeqStepIfNeeded(meta.seqStep);
      }
    } else if (step < 0) {
      ui.liveSeqStep = -1;
      ui.liveBarInSeq = 1;
      ui.pendingFollowSeqStep = -1;
    }
    highlightLiveStepDom();
  }

  function highlightPlayheadDom() {
    if (!ui.container) return;
    ui.container.querySelectorAll('.ruler-step, .lane-mini-step').forEach(el => {
      const s = parseInt(el.dataset.step, 10);
      el.classList.toggle('is-playhead', s === ui.playheadStep);
    });
    const badge = ui.container.querySelector('#lanesPlayheadBadge');
    if (badge) {
      const bar = Math.floor(ui.playheadStep / 16) + 1;
      const beat = Math.floor((ui.playheadStep % 16) / 4) + 1;
      const sub = (ui.playheadStep % 4) + 1;
      badge.textContent = `PLAYHEAD: BAR ${bar}.${beat}.${sub} (STEP ${ui.playheadStep})`;
    }
  }

  function highlightLiveStepDom() {
    if (!ui.container) return;
    ui.container.querySelectorAll('.is-playing-col').forEach(el => el.classList.remove('is-playing-col'));
    if (ui.liveStep >= 0) {
      ui.container.querySelectorAll(`[data-step="${ui.liveStep}"]`).forEach(el => {
        el.classList.add('is-playing-col');
      });
    }
    ui.container.querySelectorAll('.seq-step-btn').forEach(el => {
      const idx = parseInt(el.dataset.seqStep, 10);
      el.classList.toggle('is-seq-playing', idx === ui.liveSeqStep);
    });
    const seqBadge = ui.container.querySelector('#seqLiveBadge');
    if (seqBadge) {
      const track = ui.getTrack ? ui.getTrack() : null;
      const curBars = (track && track.header && track.header.loopBars) || 4;
      const activeIdx = (track && track.sequencer) ? track.sequencer.activeStep : 0;
      const seqEnabled = !!(track && track.sequencer && track.sequencer.enabled);
      if (ui.liveSeqStep >= 0) {
        const modePrefix = ui.liveSongMode ? 'SONG' : 'LOOP';
        seqBadge.textContent = `${modePrefix} S${ui.liveSeqStep + 1} · BAR ${ui.liveBarInSeq}/${ui.liveBarsInSeq}`;
      } else {
        seqBadge.textContent = seqEnabled
          ? `IDLE · S${activeIdx + 1} (${curBars}B)`
          : `LOOP S${activeIdx + 1} (${curBars}B)`;
      }
    }
  }

  function findNoteIndexAt(lane, midi, step) {
    if (!lane || !Array.isArray(lane.notes)) return -1;
    for (let i = lane.notes.length - 1; i >= 0; i--) {
      const n = lane.notes[i];
      if (getNoteMidi(n) !== midi) continue;
      const nStart = Math.round(n.step);
      const nEnd = nStart + Math.max(1, Math.round(n.durSteps || 1));
      if (step >= nStart && step < nEnd) return i;
    }
    return -1;
  }

  function findDrumHitIndexAt(drumBus, ch, step) {
    if (!drumBus || !Array.isArray(drumBus.steps)) return -1;
    for (let i = drumBus.steps.length - 1; i >= 0; i--) {
      const s = drumBus.steps[i];
      if (s.ch === ch && Math.round(s.step) === step) return i;
    }
    return -1;
  }

  // --------------------------------------------------------------------------
  // COPY & PASTE (WORKS FOR BOTH SYNTH NOTES AND DRUM BUS HITS)
  // --------------------------------------------------------------------------
  function copySelection() {
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track || !ui.selectedLaneId || ui.selectedIndices.size === 0) {
      S.showToast('Drag over empty grid cells to select notes/hits first');
      return false;
    }

    if (ui.selectedLaneId === '__drums__') {
      const steps = track.drumBus && track.drumBus.steps ? track.drumBus.steps : [];
      const picked = [];
      ui.selectedIndices.forEach(idx => {
        if (steps[idx]) picked.push(steps[idx]);
      });
      if (!picked.length) return false;
      const minStep = Math.min(...picked.map(h => Math.round(h.step)));
      ui.clipboard = {
        kind: 'drum',
        items: picked.map(h => ({
          relStep: Math.round(h.step) - minStep,
          ch: h.ch,
          vel: h.vel != null ? h.vel : 108,
          accent: !!h.accent
        }))
      };
      S.showToast(`Copied ${picked.length} drum hit${picked.length > 1 ? 's' : ''}`);
      render();
      return true;
    }

    const lane = track.synthLanes.find(l => l.laneId === ui.selectedLaneId);
    if (!lane) return false;
    const picked = [];
    ui.selectedIndices.forEach(idx => {
      if (lane.notes[idx]) picked.push(lane.notes[idx]);
    });
    if (!picked.length) return false;
    const minStep = Math.min(...picked.map(n => Math.round(n.step)));
    ui.clipboard = {
      kind: 'synth',
      items: picked.map(n => ({
        relStep: Math.round(n.step) - minStep,
        midi: getNoteMidi(n),
        durSteps: Math.max(1, Math.round(n.durSteps || 1)),
        vel: n.vel != null ? n.vel : 108
      }))
    };
    S.showToast(`Copied ${picked.length} note${picked.length > 1 ? 's' : ''} (${lane.name})`);
    render();
    return true;
  }

  function pasteAtPlayhead() {
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track || !ui.clipboard || !ui.clipboard.items.length) {
      S.showToast('Clipboard empty — select notes and press Copy (Ctrl+C)');
      return false;
    }

    const loopSteps = getLoopSteps(track);
    const baseStep = S.clamp(ui.playheadStep || 0, 0, loopSteps - 1);

    if (ui.clipboard.kind === 'drum') {
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      const steps = track.drumBus.steps || (track.drumBus.steps = []);
      const newIndices = new Set();
      let pasted = 0;

      for (const item of ui.clipboard.items) {
        const targetStep = baseStep + item.relStep;
        if (targetStep < 0 || targetStep >= loopSteps) continue;
        const existIdx = findDrumHitIndexAt(track.drumBus, item.ch, targetStep);
        if (existIdx !== -1) {
          steps[existIdx].vel = item.vel;
          steps[existIdx].accent = item.accent;
          newIndices.add(existIdx);
        } else {
          steps.push({ ch: item.ch, step: targetStep, vel: item.vel, accent: item.accent });
          newIndices.add(steps.length - 1);
        }
        pasted++;
      }

      if (ui.setActiveLaneId) ui.setActiveLaneId('__drums__');
      ui.selectedLaneId = '__drums__';
      ui.selectedIndices = newIndices;
      S.syncActiveSlotFromTrack(track);
      S.showToast(`Pasted ${pasted} drum hit${pasted !== 1 ? 's' : ''} at step ${baseStep}`);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return pasted > 0;
    }

    // Synth paste -> active synth lane (fallback to first synth lane if Drums is selected)
    const activeId = ui.getActiveLaneId ? ui.getActiveLaneId() : track.synthLanes[0].laneId;
    const lane = track.synthLanes.find(l => l.laneId === activeId) || track.synthLanes[0];
    if (!lane) return false;

    if (ui.onBeforeEdit) ui.onBeforeEdit();
    const newIndices = new Set();
    let pasted = 0;

    for (const item of ui.clipboard.items) {
      const targetStep = baseStep + item.relStep;
      if (targetStep < 0 || targetStep >= loopSteps) continue;
      const dur = Math.max(1, Math.min(item.durSteps, loopSteps - targetStep));
      const note = { step: targetStep, pitch: 'C4', octShift: 0, durSteps: dur, vel: item.vel };
      setNoteMidi(note, item.midi);
      const dupIdx = lane.notes.findIndex(x => Math.round(x.step) === targetStep && getNoteMidi(x) === item.midi);
      if (dupIdx !== -1) {
        lane.notes[dupIdx] = note;
        newIndices.add(dupIdx);
      } else {
        lane.notes.push(note);
        newIndices.add(lane.notes.length - 1);
      }
      pasted++;
    }

    if (ui.setActiveLaneId) ui.setActiveLaneId(lane.laneId);
    ui.selectedLaneId = lane.laneId;
    ui.selectedIndices = newIndices;
    S.syncActiveSlotFromTrack(track);
    S.showToast(`Pasted ${pasted} note${pasted !== 1 ? 's' : ''} into ${lane.name} at step ${baseStep}`);
    render();
    if (ui.onTrackChanged) ui.onTrackChanged();
    return pasted > 0;
  }

  // --------------------------------------------------------------------------
  // TRACK-LEVEL NOTE MUT8 (KEY-AWARE SYNTH MUTATION & DRUM GROOVE MUTATION)
  // --------------------------------------------------------------------------
  function getScalePitchClasses(keyStr) {
    const raw = String(keyStr || 'Cm').trim();
    if (!raw || raw.toLowerCase().startsWith('chrom')) return null;
    const m = /^([A-Ga-g])(#|b)?(m)?/.exec(raw);
    if (!m) return null;
    let root = S.NOTE_NAMES.indexOf(m[1].toUpperCase());
    if (m[2] === '#') root = (root + 1) % 12;
    if (m[2] === 'b') root = (root + 11) % 12;
    const intervals = m[3] === 'm' ? MINOR_INTERVALS : MAJOR_INTERVALS;
    return intervals.map(iv => (root + iv) % 12);
  }

  function shiftMidiByScaleDegrees(midi, degreeDelta, scalePCs) {
    if (!scalePCs || !scalePCs.length) {
      return S.clamp(midi + degreeDelta, 24, 108);
    }
    const dir = degreeDelta >= 0 ? 1 : -1;
    let stepsLeft = Math.abs(degreeDelta);
    let cur = midi;
    let guard = 0;
    while (stepsLeft > 0 && guard < 24) {
      cur += dir;
      guard++;
      if (scalePCs.includes(((cur % 12) + 12) % 12)) {
        stepsLeft--;
      }
    }
    return S.clamp(cur, 24, 108);
  }

  function mutateSynthLaneNotes(track, lane) {
    if (!track || !lane) return;
    if (ui.onBeforeEdit) ui.onBeforeEdit();
    const loopSteps = getLoopSteps(track);
    const scalePCs = getScalePitchClasses(track.header && track.header.key);

    if (!lane.notes.length) {
      const baseOct = S.clamp(lane.visibleOctave != null ? lane.visibleOctave : 4, 1, 6);
      const rootPc = scalePCs ? scalePCs[0] : 0;
      const baseMidi = (baseOct + 1) * 12 + rootPc;
      const motifSteps = [0, 3, 6, 8, 12, 14];
      const degs = [0, 1, 2, 0, 3, 2];
      motifSteps.forEach((st, i) => {
        if (st >= loopSteps) return;
        const note = { step: st, pitch: 'C4', octShift: 0, durSteps: 2, vel: 102 + Math.floor(Math.random() * 14) };
        setNoteMidi(note, shiftMidiByScaleDegrees(baseMidi, degs[i], scalePCs));
        lane.notes.push(note);
      });
      S.syncActiveSlotFromTrack(track);
      S.showToast(`MUT8 seeded motif on ${lane.name}`);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    const count = lane.notes.length;
    const targetOps = Math.max(1, Math.min(count, Math.round(count * 0.28)));
    const pickedIndices = new Set();
    let tries = 0;
    while (pickedIndices.size < targetOps && tries < count * 4) {
      pickedIndices.add(Math.floor(Math.random() * count));
      tries++;
    }

    let changed = 0;
    pickedIndices.forEach(idx => {
      const n = lane.notes[idx];
      if (!n) return;
      const roll = Math.random();
      if (roll < 0.55) {
        const deg = (Math.random() < 0.72 ? 1 : 2) * (Math.random() < 0.5 ? -1 : 1);
        const curMidi = getNoteMidi(n);
        const nextMidi = shiftMidiByScaleDegrees(curMidi, deg, scalePCs);
        if (Math.abs(nextMidi - curMidi) <= 7) {
          setNoteMidi(n, nextMidi);
          changed++;
        }
      } else if (roll < 0.80) {
        const delta = Math.random() < 0.5 ? -1 : 1;
        const maxS = Math.max(0, loopSteps - Math.max(1, n.durSteps || 1));
        const nextStep = S.clamp(Math.round(n.step) + delta, 0, maxS);
        const curMidi = getNoteMidi(n);
        const collides = lane.notes.some((other, oi) => oi !== idx && Math.round(other.step) === nextStep && getNoteMidi(other) === curMidi);
        if (!collides) {
          n.step = nextStep;
          changed++;
        }
      } else {
        n.vel = S.clamp(Math.round((n.vel || 104) + (Math.random() * 2 - 1) * 18), 64, 127);
        if (Math.random() < 0.45) {
          const dDelta = Math.random() < 0.5 ? -1 : 1;
          n.durSteps = S.clamp(Math.round(n.durSteps || 2) + dDelta, 1, Math.min(8, loopSteps - Math.round(n.step)));
        }
        changed++;
      }
    });

    if (Math.random() < 0.30 && lane.notes.length < loopSteps * 2) {
      const ref = lane.notes[Math.floor(Math.random() * lane.notes.length)];
      const step = Math.floor(Math.random() * loopSteps);
      const midi = shiftMidiByScaleDegrees(getNoteMidi(ref), Math.random() < 0.5 ? 1 : -1, scalePCs);
      if (findNoteIndexAt(lane, midi, step) === -1) {
        const extra = { step, pitch: 'C4', octShift: 0, durSteps: Math.min(2, loopSteps - step), vel: 94 };
        setNoteMidi(extra, midi);
        lane.notes.push(extra);
        changed++;
      }
    }

    S.syncActiveSlotFromTrack(track);
    S.showToast(`MUT8 evolved ${changed} note${changed !== 1 ? 's' : ''} on ${lane.name}`);
    render();
    if (ui.onTrackChanged) ui.onTrackChanged();
  }

  function mutateDrumBusHits(track) {
    if (!track || !track.drumBus) return;
    if (ui.onBeforeEdit) ui.onBeforeEdit();
    const db = track.drumBus;
    const steps = db.steps || (db.steps = []);
    const loopSteps = getLoopSteps(track);

    if (!steps.length) {
      for (let s = 0; s < loopSteps; s++) {
        if (s % 4 === 0) steps.push({ ch: 'kick', step: s, vel: s % 16 === 0 ? 120 : 108, accent: s % 16 === 0 });
        if (s % 16 === 4 || s % 16 === 12) steps.push({ ch: 'snare', step: s, vel: 112, accent: false });
        if (s % 2 === 0) steps.push({ ch: 'hats', step: s, vel: 98, accent: s % 4 === 2 });
      }
      S.syncActiveSlotFromTrack(track);
      S.showToast('MUT8 seeded starter drum groove');
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    let ops = 0;
    const mutOps = Math.max(2, Math.min(8, Math.round(loopSteps / 16) * 2));

    for (let k = 0; k < mutOps; k++) {
      const roll = Math.random();
      if (roll < 0.35) {
        const chPool = ['hats', 'hats', 'kick', 'snare', 'cymbal'];
        const ch = chPool[Math.floor(Math.random() * chPool.length)];
        const st = Math.floor(Math.random() * loopSteps);
        if (findDrumHitIndexAt(db, ch, st) === -1) {
          const isGhost = ch === 'snare' && (st % 16 !== 4 && st % 16 !== 12);
          steps.push({ ch, step: st, vel: isGhost ? 84 : 106, accent: ch === 'hats' && Math.random() < 0.3 });
          ops++;
        }
      } else if (roll < 0.65 && steps.length > 4) {
        const pick = steps[Math.floor(Math.random() * steps.length)];
        pick.accent = !pick.accent;
        pick.vel = pick.accent ? 124 : 102;
        ops++;
      } else if (roll < 0.85 && steps.length > 4) {
        const idx = Math.floor(Math.random() * steps.length);
        const h = steps[idx];
        const isAnchor = (h.ch === 'kick' && h.step % 16 === 0) || (h.ch === 'snare' && (h.step % 16 === 4 || h.step % 16 === 12));
        if (!isAnchor) {
          const nextStep = S.clamp(Math.round(h.step) + (Math.random() < 0.5 ? -1 : 1), 0, loopSteps - 1);
          if (findDrumHitIndexAt(db, h.ch, nextStep) === -1) {
            h.step = nextStep;
            ops++;
          }
        }
      } else if (steps.length > 6) {
        const idx = Math.floor(Math.random() * steps.length);
        const h = steps[idx];
        const isAnchor = (h.ch === 'kick' && h.step % 16 === 0) || (h.ch === 'snare' && (h.step % 16 === 4 || h.step % 16 === 12));
        if (!isAnchor) {
          steps.splice(idx, 1);
          ops++;
        }
      }
    }

    S.syncActiveSlotFromTrack(track);
    S.showToast(`MUT8 evolved drum groove (${ops} tweaks)`);
    render();
    if (ui.onTrackChanged) ui.onTrackChanged();
  }

  // --------------------------------------------------------------------------
  // DRUM BUS RUSH BUTTON — RANDOMIZED RUSH / FILL ON LAST 16 STEPS (B4 -> END)
  // --------------------------------------------------------------------------
  function applyDrumRush(track) {
    if (!track || !track.drumBus) return;
    if (ui.onBeforeEdit) ui.onBeforeEdit();

    const db = track.drumBus;
    const loopSteps = getLoopSteps(track);
    const rushLen = Math.min(16, loopSteps);
    const rushStart = loopSteps - rushLen; // Bar 4 (step 48..63) on a 4-bar track

    // Clear existing drum hits in the last 16 steps (B4 -> end)
    db.steps = (db.steps || []).filter(s => Math.round(s.step) < rushStart);

    const addHit = (ch, localOffset, vel, accent) => {
      const targetStep = rushStart + localOffset;
      if (targetStep < rushStart || targetStep >= loopSteps) return;
      if (findDrumHitIndexAt(db, ch, targetStep) !== -1) return;
      db.steps.push({ ch, step: targetStep, vel: S.clamp(vel, 64, 127), accent: !!accent });
    };

    const styleIdx = Math.floor(Math.random() * 4);
    let styleName = 'Snare Build Rush';

    if (styleIdx === 0) {
      styleName = 'Snare Roll Rush';
      [0, 4, 8, 12].forEach(s => addHit('kick', s, 118, s === 0 || s === 12));
      if (Math.random() < 0.65) addHit('kick', 14, 114, false);
      [4, 8, 10, 11, 12, 13, 14, 15].forEach((s, i) => {
        const ramp = 94 + Math.round((i / 7) * 32);
        addHit('snare', s, ramp, s >= 12);
      });
      [0, 2, 4, 6, 8, 10].forEach(s => { if (Math.random() < 0.8) addHit('hats', s, 96, s === 6 || s === 10); });
      addHit('cymbal', 0, 106, false);
      addHit('cymbal', 12, 118, true);
      addHit('cymbal', 15, 124, true);
    } else if (styleIdx === 1) {
      styleName = 'Double-Kick Thrash Rush';
      for (let s = 0; s < rushLen; s++) {
        if (s >= 8 || s % 2 === 0 || Math.random() < 0.35) {
          addHit('kick', s, s >= 12 ? 122 : 112, s === 0 || s === 8 || s === 12);
        }
      }
      [4, 10, 12, 14, 15].forEach(s => addHit('snare', s, s >= 12 ? 124 : 110, s >= 14));
      [0, 4, 8, 12, 14, 15].forEach(s => { if (s >= 12 || Math.random() < 0.7) addHit('cymbal', s, 118, s === 15); });
    } else if (styleIdx === 2) {
      styleName = 'Glitch Ratchet Rush';
      const kickPool = [0, 2, 5, 7, 10, 13, 14];
      const snarePool = [3, 4, 6, 9, 11, 12, 14, 15];
      kickPool.forEach(s => { if (Math.random() < 0.78) addHit('kick', s, 116, s === 0 || s === 10); });
      snarePool.forEach(s => { if (s >= 11 || Math.random() < 0.72) addHit('snare', s, s >= 12 ? 124 : 104, s === 12 || s === 15); });
      for (let s = 0; s < rushLen; s++) {
        if (Math.random() < 0.65) addHit('hats', s, 100, Math.random() < 0.35);
      }
      addHit('cymbal', 8, 112, false);
      addHit('cymbal', 15, 124, true);
    } else {
      styleName = 'Breakbeat Surge Rush';
      [0, 3, 6, 8, 11, 13, 15].forEach(s => { if (Math.random() < 0.85) addHit('kick', s, 118, s === 0 || s === 8); });
      [4, 7, 10, 12, 13, 14, 15].forEach(s => addHit('snare', s, s >= 12 ? 122 : 108, s >= 13));
      [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14, 15].forEach(s => addHit('hats', s, 104, s >= 10 && s % 2 === 0));
      addHit('cymbal', 0, 108, false);
      addHit('cymbal', 14, 120, true);
    }

    clearSelection();
    S.syncActiveSlotFromTrack(track);
    ENG.auditionDrum(db, 'snare');
    S.showToast(`RUSH: ${styleName} (Steps ${rushStart}–${loopSteps - 1})`);
    render();
    if (ui.onTrackChanged) ui.onTrackChanged();
  }

  // --------------------------------------------------------------------------
  // RENDER HELPERS
  // --------------------------------------------------------------------------
  function buildOctaveOffsetOptions(currentVal) {
    let html = '';
    for (let o = S.OCTAVE_MIN; o <= S.OCTAVE_MAX; o++) {
      const label = o > 0 ? `+${o}` : `${o}`;
      html += `<option value="${o}" ${o === currentVal ? 'selected' : ''}>Shift ${label}</option>`;
    }
    return html;
  }

  function buildVisibleOctaveOptions(currentVal) {
    let html = '';
    for (let o = 0; o <= 7; o++) {
      html += `<option value="${o}" ${o === currentVal ? 'selected' : ''}>Oct ${o}</option>`;
    }
    return html;
  }

  function renderOctaveMinimapHtml(lane, visOctaves) {
    const info = MIDI ? MIDI.analyzeLaneOctaves(lane) : { counts: {}, totalOutOfView: 0 };
    const visSet = new Set(visOctaves);
    const pips = [];
    for (let oct = 0; oct <= 7; oct++) {
      const hasNotes = (info.counts[oct] || 0) > 0;
      const isVis = visSet.has(oct);
      const cls = `oct-pip ${hasNotes ? 'has-notes' : ''} ${isVis ? 'is-vis' : ''}`;
      pips.push(`<button type="button" class="${cls}" data-action="set-vis-oct" data-lane="${lane.laneId}" data-oct="${oct}" title="Octave ${oct}: ${info.counts[oct] || 0} notes">${oct}</button>`);
    }
    return `<div class="oct-minimap">${pips.join('')}</div>`;
  }

  /**
   * Mini clickable Bar/Step Playhead strip rendered directly on the currently
   * selected track's header so playhead scrubbing never requires scrolling up.
   */
  function renderMiniPlayheadBarHtml(loopSteps) {
    const cells = [];
    for (let s = 0; s < loopSteps; s++) {
      const isBar = (s % 16 === 0);
      const isBeat = (s % 4 === 0);
      const label = isBar ? `B${Math.floor(s / 16) + 1}` : (isBeat ? '·' : '');
      const cls = `lane-mini-step ${isBar ? 'bar-start' : (isBeat ? 'beat-start' : '')} ${s === ui.playheadStep ? 'is-playhead' : ''} ${s === ui.liveStep ? 'is-playing-col' : ''}`;
      cells.push(`<button type="button" class="${cls}" data-action="set-playhead" data-step="${s}" title="Set playhead to step ${s} (Bar ${Math.floor(s / 16) + 1}.${Math.floor((s % 16) / 4) + 1})">${label}</button>`);
    }
    return (
      `<div class="lane-mini-ruler">` +
        `<div class="lane-mini-spacer">PLAYHEAD</div>` +
        `<div class="lane-mini-cells" style="grid-template-columns:repeat(${loopSteps}, minmax(14px, 1fr));">${cells.join('')}</div>` +
      `</div>`
    );
  }

  function renderSongSequencerHtml(track) {
    const seq = S.ensureTrackSequencer(track);
    if (!seq) return '';
    S.syncActiveSlotFromTrack(track);
    const active = seq.activeStep;
    const curBars = (track.header && track.header.loopBars) || 4;
    const chain = S.getPlayableSequenceChain(track);

    const cells = [];
    for (let i = 0; i < S.SEQ_STEPS; i++) {
      const slot = seq.slots[i];
      const filled = S.isSlotNonEmpty(slot);
      const slotBars = (slot && slot.bars) ? slot.bars : curBars;
      const isAct = i === active;
      const isLive = i === ui.liveSeqStep;
      const inChain = chain.includes(i);
      const cls = `seq-step-btn ${filled ? 'is-filled' : 'is-empty'} ${isAct ? 'is-active' : ''} ${isLive ? 'is-seq-playing' : ''} ${inChain ? 'in-chain' : ''}`;
      cells.push(
        `<button type="button" class="${cls}" data-action="select-seq-step" data-seq-step="${i}" title="Sequence Step ${i + 1} (${slotBars} bars)${filled ? ' — Has Notes/Drums' : ' — Empty (loops back to 1)'}">${i + 1}</button>`
      );
    }

    const badgeText = ui.liveSeqStep >= 0
      ? `${ui.liveSongMode ? 'SONG' : 'LOOP'} S${ui.liveSeqStep + 1} · BAR ${ui.liveBarInSeq}/${ui.liveBarsInSeq}`
      : (seq.enabled ? `IDLE · S${active + 1} (${curBars}B)` : `LOOP S${active + 1} (${curBars}B)`);

    return (
      `<div class="seq-lane-box">` +
        `<div class="seq-lane-hdr">` +
          `<div class="lanes-toolbar-group">` +
            `<button type="button" class="lanes-mini-btn" data-action="toggle-seq-collapse" title="Expand/Collapse Song Sequencer">${ui.seqCollapsed ? '▸' : '▾'}</button>` +
            `<strong class="title-yellow">SONG SEQUENCER (32 STEPS)</strong>` +
            `<label class="tok-chk"><input type="checkbox" id="seqEnableChk" ${seq.enabled ? 'checked' : ''} /> Song Mode</label>` +
            `<label class="tok-chk" title="Automatically switch visible sequence step during Song Mode playback"><input type="checkbox" id="seqTrackPlayheadChk" ${ui.trackPlayhead ? 'checked' : ''} /> Track Playhead</label>` +
            `<span id="seqLiveBadge" class="lanes-pill cyan">${badgeText}</span>` +
            `<span class="lanes-pill">ACTIVE: S${active + 1} (${curBars}B) · CHAIN: ${chain.length}</span>` +
          `</div>` +
          `<div class="lanes-toolbar-group">` +
            `<button type="button" class="lanes-mini-btn" data-action="clone-seq-next" title="Copy current sequence step to next step">COPY→NEXT</button>` +
            `<button type="button" class="lanes-mini-btn danger" data-action="clear-seq-step" title="Clear current sequence step">CLR S${active + 1}</button>` +
          `</div>` +
        `</div>` +
        (ui.seqCollapsed ? '' : `<div class="seq-steps-grid">${cells.join('')}</div>`) +
      `</div>`
    );
  }

  function renderSynthLaneHtml(lane, loopSteps, activeLaneId) {
    const isActive = lane.laneId === activeLaneId;
    const isCollapsed = !!ui.collapsedLanes[lane.laneId];
    const color = LANE_COLORS[lane.laneId] || '#00F0FF';
    const visOctaves = S.computeLaneVisibleOctaves(lane);
    const viewMode = lane.viewMode || 'fit';
    const viewOctCount = S.clamp(lane.viewOctaveCount || 2, 1, 8);
    const waveAbbr = S.WAVE_ABBR[lane.wave] || 'PUL';
    const isSelectedLane = ui.selectedLaneId === lane.laneId;

    const cellMap = new Map();
    lane.notes.forEach((n, idx) => {
      const midi = getNoteMidi(n);
      const start = Math.round(n.step);
      const dur = Math.max(1, Math.round(n.durSteps || 1));
      const isSel = isSelectedLane && ui.selectedIndices.has(idx);
      for (let d = 0; d < dur; d++) {
        const s = start + d;
        if (s < 0 || s >= loopSteps) continue;
        const key = `${midi}:${s}`;
        if (!cellMap.has(key) || d === 0) {
          cellMap.set(key, { isHead: d === 0, noteIdx: idx, isSel });
        }
      }
    });

    let gridHtml = '';
    if (!isCollapsed) {
      const rowsDesc = [];
      for (let oi = visOctaves.length - 1; oi >= 0; oi--) {
        const oct = visOctaves[oi];
        for (const pr of PITCH_ROWS) {
          const midi = (oct + 1) * 12 + pr.semi;
          rowsDesc.push({ oct, name: pr.name, sharp: pr.sharp, midi });
        }
      }
      const rowHeight = rowsDesc.length > 24 ? 12 : (rowsDesc.length > 12 ? 14 : 16);

      const rowsHtml = rowsDesc.map(rObj => {
        const cells = [];
        for (let s = 0; s < loopSteps; s++) {
          const hit = cellMap.get(`${rObj.midi}:${s}`);
          const barStart = (s % 16 === 0) ? 'bar-start' : ((s % 4 === 0) ? 'beat-start' : '');
          const playingCls = (s === ui.liveStep) ? 'is-playing-col' : '';
          let noteCls = '';
          let styleAttr = `style="height:${rowHeight}px;"`;
          if (hit) {
            noteCls = `${hit.isHead ? 'note-head' : 'note-tail'} ${hit.isSel ? 'is-selected-note' : ''}`;
            styleAttr = `style="height:${rowHeight}px;background:${color};opacity:${hit.isHead ? '0.96' : '0.62'};"`;
          }
          cells.push(
            `<div class="pr-cell ${rObj.sharp ? 'sharp-row' : ''} ${barStart} ${noteCls} ${playingCls}" data-lane="${lane.laneId}" data-midi="${rObj.midi}" data-pitch="${rObj.name}" data-oct="${rObj.oct}" data-step="${s}" ${styleAttr}></div>`
          );
        }
        return (
          `<div class="pr-row">` +
            `<button type="button" class="pr-key ${rObj.sharp ? 'is-sharp' : ''}" style="height:${rowHeight}px;" data-action="audition-key" data-lane="${lane.laneId}" data-pitch="${rObj.name}${rObj.oct}">${rObj.name}${rObj.oct}</button>` +
            `<div class="pr-cells" style="grid-template-columns:repeat(${loopSteps}, minmax(14px, 1fr));">${cells.join('')}</div>` +
          `</div>`
        );
      }).join('');

      gridHtml =
        `<div class="pr-grid-wrap" data-grid-lane="${lane.laneId}">` +
          rowsHtml +
          `<div class="marquee-box hidden" data-marquee-lane="${lane.laneId}"></div>` +
        `</div>`;
    }

    return (
      `<section class="lane-card ${isActive ? 'is-active-lane' : ''}" data-lane-card="${lane.laneId}" style="--lane-color:${color};">` +
        `<div class="lane-hdr" data-action="select-lane" data-lane="${lane.laneId}">` +
          `<div class="lane-hdr-left">` +
            `<button type="button" class="lanes-mini-btn" data-action="toggle-collapse" data-lane="${lane.laneId}">${isCollapsed ? '▸' : '▾'}</button>` +
            `<span class="lane-dot" style="background:${color};"></span>` +
            `<strong class="lane-title">${lane.name || lane.laneId.toUpperCase()}</strong>` +
            `<span class="lane-badge">${waveAbbr}</span>` +
            `<span class="lane-count">${lane.notes.length}n</span>` +
            `<button type="button" class="lanes-mini-btn ${lane.mute ? 'is-muted' : ''}" data-action="toggle-mute" data-lane="${lane.laneId}">M</button>` +
            `<button type="button" class="lanes-mini-btn ${lane.solo ? 'is-solo' : ''}" data-action="toggle-solo" data-lane="${lane.laneId}">S</button>` +
            `<button type="button" class="lanes-mini-btn mut8-btn" data-action="mut8-lane-notes" data-lane="${lane.laneId}" title="Subtly mutate notes in this lane (key-aware)">MUT8</button>` +
          `</div>` +
          `<div class="lane-hdr-right">` +
            renderOctaveMinimapHtml(lane, visOctaves) +
            `<select class="lanes-select" data-action="view-mode-select" data-lane="${lane.laneId}" title="Octave View Mode">` +
              `<option value="fit" ${viewMode === 'fit' ? 'selected' : ''}>View: Fit Notes</option>` +
              `<option value="1oct" ${viewMode === '1oct' ? 'selected' : ''}>View: 1 Octave</option>` +
              `<option value="xoct" ${viewMode === 'xoct' ? 'selected' : ''}>View: X Octaves</option>` +
            `</select>` +
            (viewMode === 'xoct'
              ? `<input type="number" class="lanes-num" data-action="view-oct-count" data-lane="${lane.laneId}" min="1" max="8" value="${viewOctCount}" title="Number of octaves to display" />`
              : '') +
            (viewMode !== 'fit'
              ? `<select class="lanes-select" data-action="vis-oct-select" data-lane="${lane.laneId}" title="Base Visible Octave">${buildVisibleOctaveOptions(lane.visibleOctave != null ? lane.visibleOctave : 4)}</select>`
              : '') +
            `<select class="lanes-select" data-action="oct-shift-select" data-lane="${lane.laneId}" title="Lane Octave Shift (-8 to +8)">${buildOctaveOffsetOptions(lane.octaveOffset || 0)}</select>` +
            `<button type="button" class="lanes-mini-btn danger" data-action="clear-lane" data-lane="${lane.laneId}">CLR</button>` +
          `</div>` +
        `</div>` +
        (isActive && !isCollapsed ? renderMiniPlayheadBarHtml(loopSteps) : '') +
        gridHtml +
      `</section>`
    );
  }

  function renderDrumBusHtml(track, loopSteps, activeLaneId) {
    const db = track.drumBus;
    const isActive = activeLaneId === '__drums__';
    const isCollapsed = !!ui.collapsedLanes.__drums__;
    const isSelectedDrums = ui.selectedLaneId === '__drums__';

    const stepLookup = new Map();
    (db.steps || []).forEach((st, idx) => {
      stepLookup.set(`${st.ch}:${Math.round(st.step)}`, {
        hit: st,
        idx,
        isSel: isSelectedDrums && ui.selectedIndices.has(idx)
      });
    });

    let rowsHtml = '';
    if (!isCollapsed) {
      rowsHtml = S.DRUM_CHANNELS.map((ch, chIdx) => {
        const color = DRUM_COLORS[ch] || '#FCEE0A';
        const chCfg = (db.channelSettings && db.channelSettings[ch]) || {};
        const cells = [];
        for (let s = 0; s < loopSteps; s++) {
          const entry = stepLookup.get(`${ch}:${s}`);
          const barStart = (s % 16 === 0) ? 'bar-start' : ((s % 4 === 0) ? 'beat-start' : '');
          const playingCls = (s === ui.liveStep) ? 'is-playing-col' : '';
          let hitCls = '';
          let styleAttr = '';
          let sym = '';
          if (entry) {
            const hit = entry.hit;
            hitCls = `${hit.accent ? 'drum-accent' : 'drum-hit'} ${entry.isSel ? 'is-selected-note' : ''}`;
            styleAttr = `style="background:${color};opacity:${hit.accent ? '1' : '0.72'};"`;
            sym = hit.accent ? '◆' : '';
          }
          cells.push(
            `<div class="drum-cell ${barStart} ${hitCls} ${playingCls}" data-drum-ch="${ch}" data-ch-idx="${chIdx}" data-step="${s}" ${styleAttr}>${sym}</div>`
          );
        }
        return (
          `<div class="drum-row">` +
            `<div class="drum-key">` +
              `<button type="button" class="drum-pad-btn" data-action="audition-drum" data-ch="${ch}" style="border-left:3px solid ${color};">${ch.toUpperCase()}</button>` +
              `<button type="button" class="lanes-mini-btn ${chCfg.mute ? 'is-muted' : ''}" data-action="mute-drum-ch" data-ch="${ch}">M</button>` +
            `</div>` +
            `<div class="drum-cells" style="grid-template-columns:repeat(${loopSteps}, minmax(14px, 1fr));">${cells.join('')}</div>` +
          `</div>`
        );
      }).join('');
    }

    return (
      `<section class="lane-card drum-card ${isActive ? 'is-active-lane' : ''}" data-lane-card="__drums__" style="--lane-color:#FF0055;">` +
        `<div class="lane-hdr" data-action="select-lane" data-lane="__drums__">` +
          `<div class="lane-hdr-left">` +
            `<button type="button" class="lanes-mini-btn" data-action="toggle-collapse" data-lane="__drums__">${isCollapsed ? '▸' : '▾'}</button>` +
            `<span class="lane-dot" style="background:#FF0055;"></span>` +
            `<strong class="lane-title">DRUM BUS (4-CH)</strong>` +
            `<span class="lane-count">${(db.steps || []).length} hits</span>` +
            `<button type="button" class="lanes-mini-btn ${db.mute ? 'is-muted' : ''}" data-action="toggle-drum-mute">M</button>` +
            `<button type="button" class="lanes-mini-btn ${db.solo ? 'is-solo' : ''}" data-action="toggle-drum-solo">S</button>` +
            `<button type="button" class="lanes-mini-btn mut8-btn" data-action="mut8-drum-hits" title="Subtly mutate drum hits">MUT8</button>` +
            `<button type="button" class="lanes-mini-btn rush-btn" data-action="drum-rush" title="Generate random drum rush/fill across last 16 steps (B4 to end)">RUSH</button>` +
          `</div>` +
          `<div class="lane-hdr-right">` +
            `<span class="drum-hint">Click: Hit→◆→Off · Drag Empty: Select</span>` +
            `<button type="button" class="lanes-mini-btn danger" data-action="clear-drums">CLR</button>` +
          `</div>` +
        `</div>` +
        (isActive && !isCollapsed ? renderMiniPlayheadBarHtml(loopSteps) : '') +
        (isCollapsed ? '' : (
          `<div class="drum-grid-wrap" data-grid-lane="__drums__">` +
            rowsHtml +
            `<div class="marquee-box hidden" data-marquee-lane="__drums__"></div>` +
          `</div>`
        )) +
      `</section>`
    );
  }

  function render() {
    if (!ui.container || !ui.getTrack) return;
    const track = ui.getTrack();
    if (!track) return;

    const loopSteps = getLoopSteps(track);
    if (ui.playheadStep >= loopSteps) ui.playheadStep = 0;
    const activeLaneId = ui.getActiveLaneId ? ui.getActiveLaneId() : track.synthLanes[0].laneId;

    const rulerCells = [];
    for (let s = 0; s < loopSteps; s++) {
      const isBar = (s % 16 === 0);
      const isBeat = (s % 4 === 0);
      const label = isBar ? `B${Math.floor(s / 16) + 1}` : (isBeat ? '·' : '');
      const cls = `ruler-step ${isBar ? 'bar-start' : (isBeat ? 'beat-start' : '')} ${s === ui.playheadStep ? 'is-playhead' : ''} ${s === ui.liveStep ? 'is-playing-col' : ''}`;
      rulerCells.push(`<button type="button" class="${cls}" data-action="set-playhead" data-step="${s}">${label}</button>`);
    }

    const durBtns = [1, 2, 4, 8, 16].map(d =>
      `<button type="button" class="lanes-mini-btn ${ui.noteDurSteps === d ? 'active-dur' : ''}" data-action="set-note-dur" data-dur="${d}">${d === 1 ? '1/16' : (d === 2 ? '1/8' : (d === 4 ? '1/4' : (d === 8 ? '1/2' : '1B')))}</button>`
    ).join('');

    const bar = Math.floor(ui.playheadStep / 16) + 1;
    const beat = Math.floor((ui.playheadStep % 16) / 4) + 1;
    const sub = (ui.playheadStep % 4) + 1;
    const selCount = ui.selectedIndices.size;
    const clipCount = ui.clipboard ? ui.clipboard.items.length : 0;

    ui.container.innerHTML =
      `<div class="lanes-toolbar">` +
        `<div class="lanes-toolbar-group">` +
          `<span id="lanesPlayheadBadge" class="lanes-pill cyan">PLAYHEAD: BAR ${bar}.${beat}.${sub} (STEP ${ui.playheadStep})</span>` +
          `<span class="lanes-pill">DRAG NOTE: ERASE · DRAG EMPTY: SELECT · ARROWS/DEL</span>` +
          (selCount > 0 ? `<span class="lanes-pill yellow">SEL: ${selCount}</span>` : '') +
        `</div>` +
        `<div class="lanes-toolbar-group">` +
          `<button type="button" class="lanes-mini-btn" data-action="copy-selection" ${selCount === 0 ? 'disabled' : ''} title="Copy selected notes/hits (Ctrl+C)">COPY</button>` +
          `<button type="button" class="lanes-mini-btn ${clipCount > 0 ? 'active-dur' : ''}" data-action="paste-selection" ${clipCount === 0 ? 'disabled' : ''} title="Paste at playhead (Ctrl+V)">PASTE${clipCount > 0 ? ` (${clipCount})` : ''}</button>` +
          `<span class="lanes-label">LEN:</span>${durBtns}` +
        `</div>` +
      `</div>` +
      renderSongSequencerHtml(track) +
      `<div class="lanes-scroll-area">` +
        `<div class="ruler-row">` +
          `<div class="ruler-spacer">STEP / BAR</div>` +
          `<div class="ruler-cells" style="grid-template-columns:repeat(${loopSteps}, minmax(14px, 1fr));">${rulerCells.join('')}</div>` +
        `</div>` +
        track.synthLanes.map(lane => renderSynthLaneHtml(lane, loopSteps, activeLaneId)).join('') +
        renderDrumBusHtml(track, loopSteps, activeLaneId) +
      `</div>`;
  }

  // --------------------------------------------------------------------------
  // POINTER GESTURES: SYNTH & DRUM MARQUEE SELECT, MOVE, & ERASE SWEEP
  // --------------------------------------------------------------------------
  function handlePointerDown(e) {
    if (e.button !== 0) return;
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;

    // 1. SYNTH PIANO ROLL CELL
    const prCell = e.target.closest('.pr-cell');
    if (prCell) {
      const laneId = prCell.dataset.lane;
      const lane = track.synthLanes.find(l => l.laneId === laneId);
      if (!lane) return;

      e.preventDefault();
      if (ui.setActiveLaneId) ui.setActiveLaneId(laneId);

      const midi = parseInt(prCell.dataset.midi, 10);
      const step = parseInt(prCell.dataset.step, 10);
      const hitIdx = findNoteIndexAt(lane, midi, step);

      if (hitIdx !== -1 && ui.selectedLaneId === laneId && ui.selectedIndices.has(hitIdx)) {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        const origins = new Map();
        ui.selectedIndices.forEach(idx => {
          if (lane.notes[idx]) {
            origins.set(idx, {
              step: Math.round(lane.notes[idx].step),
              midi: getNoteMidi(lane.notes[idx])
            });
          }
        });
        ui.drag = {
          kind: 'synth',
          mode: 'move',
          laneId,
          startStep: step,
          startMidi: midi,
          lastDstep: 0,
          lastDmidi: 0,
          origins
        };
        return;
      }

      if (hitIdx !== -1) {
        clearSelection();
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        lane.notes.splice(hitIdx, 1);
        S.syncActiveSlotFromTrack(track);
        ui.drag = {
          kind: 'synth',
          mode: 'erase',
          laneId
        };
        render();
        return;
      }

      if (!e.shiftKey) clearSelection();
      const gridWrap = prCell.closest('.pr-grid-wrap');
      const rect = gridWrap ? gridWrap.getBoundingClientRect() : { left: 0, top: 0 };
      ui.drag = {
        kind: 'synth',
        mode: 'add_or_marquee',
        laneId,
        startStep: step,
        startMidi: midi,
        startX: e.clientX,
        startY: e.clientY,
        gridLeft: rect.left,
        gridTop: rect.top,
        moved: false
      };
      return;
    }

    // 2. DRUM BUS CELL (Click cycle, Drag empty -> Marquee Select, Drag selected -> Move, Drag unselected -> Erase)
    const drumCell = e.target.closest('.drum-cell');
    if (drumCell) {
      e.preventDefault();
      if (ui.setActiveLaneId) ui.setActiveLaneId('__drums__');

      const ch = drumCell.dataset.drumCh;
      const chIdx = parseInt(drumCell.dataset.chIdx, 10);
      const step = parseInt(drumCell.dataset.step, 10);
      const hitIdx = findDrumHitIndexAt(track.drumBus, ch, step);

      if (hitIdx !== -1 && ui.selectedLaneId === '__drums__' && ui.selectedIndices.has(hitIdx)) {
        const origins = new Map();
        ui.selectedIndices.forEach(idx => {
          const s = track.drumBus.steps[idx];
          if (s) {
            origins.set(idx, {
              step: Math.round(s.step),
              chIdx: Math.max(0, S.DRUM_CHANNELS.indexOf(s.ch))
            });
          }
        });
        ui.drag = {
          kind: 'drum',
          mode: 'move',
          laneId: '__drums__',
          startStep: step,
          startChIdx: chIdx,
          startX: e.clientX,
          startY: e.clientY,
          lastDstep: 0,
          lastDch: 0,
          moved: false,
          snapshotTaken: false,
          hitIdx,
          origins
        };
        return;
      }

      if (hitIdx !== -1) {
        clearSelection();
        ui.drag = {
          kind: 'drum',
          mode: 'cycle_or_erase',
          laneId: '__drums__',
          startStep: step,
          startCh: ch,
          startX: e.clientX,
          startY: e.clientY,
          hitIdx,
          erased: false
        };
        return;
      }

      if (!e.shiftKey) clearSelection();
      const gridWrap = drumCell.closest('.drum-grid-wrap');
      const rect = gridWrap ? gridWrap.getBoundingClientRect() : { left: 0, top: 0 };
      ui.drag = {
        kind: 'drum',
        mode: 'add_or_marquee',
        laneId: '__drums__',
        startStep: step,
        startCh: ch,
        startX: e.clientX,
        startY: e.clientY,
        gridLeft: rect.left,
        gridTop: rect.top,
        moved: false
      };
    }
  }

  function handlePointerMove(e) {
    if (!ui.drag) return;
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;

    const el = document.elementFromPoint(e.clientX, e.clientY);

    if (ui.drag.kind === 'synth') {
      const lane = track.synthLanes.find(l => l.laneId === ui.drag.laneId);
      if (!lane) return;
      const prCell = el && el.closest ? el.closest('.pr-cell') : null;

      if (ui.drag.mode === 'erase') {
        if (prCell && prCell.dataset.lane === ui.drag.laneId) {
          const midi = parseInt(prCell.dataset.midi, 10);
          const step = parseInt(prCell.dataset.step, 10);
          const hitIdx = findNoteIndexAt(lane, midi, step);
          if (hitIdx !== -1) {
            lane.notes.splice(hitIdx, 1);
            S.syncActiveSlotFromTrack(track);
            render();
          }
        }
        return;
      }

      if (ui.drag.mode === 'move') {
        if (!prCell || prCell.dataset.lane !== ui.drag.laneId) return;
        const curMidi = parseInt(prCell.dataset.midi, 10);
        const curStep = parseInt(prCell.dataset.step, 10);
        const dStep = curStep - ui.drag.startStep;
        const dMidi = curMidi - ui.drag.startMidi;
        if (dStep === ui.drag.lastDstep && dMidi === ui.drag.lastDmidi) return;

        ui.drag.lastDstep = dStep;
        ui.drag.lastDmidi = dMidi;
        const loopSteps = getLoopSteps(track);

        ui.drag.origins.forEach((orig, idx) => {
          const n = lane.notes[idx];
          if (!n) return;
          const maxStep = Math.max(0, loopSteps - Math.max(1, n.durSteps || 1));
          n.step = S.clamp(orig.step + dStep, 0, maxStep);
          setNoteMidi(n, orig.midi + dMidi);
        });
        S.syncActiveSlotFromTrack(track);
        render();
        return;
      }

      if (ui.drag.mode === 'add_or_marquee') {
        if (Math.hypot(e.clientX - ui.drag.startX, e.clientY - ui.drag.startY) > 6) {
          ui.drag.moved = true;
        }
        if (ui.drag.moved) {
          const box = ui.container && ui.container.querySelector(`.marquee-box[data-marquee-lane="${ui.drag.laneId}"]`);
          if (box) {
            box.classList.remove('hidden');
            box.style.left = `${Math.min(ui.drag.startX, e.clientX) - ui.drag.gridLeft}px`;
            box.style.top = `${Math.min(ui.drag.startY, e.clientY) - ui.drag.gridTop}px`;
            box.style.width = `${Math.abs(e.clientX - ui.drag.startX)}px`;
            box.style.height = `${Math.abs(e.clientY - ui.drag.startY)}px`;
          }
        }
      }
      return;
    }

    if (ui.drag.kind === 'drum') {
      const db = track.drumBus;
      const drumCell = el && el.closest ? el.closest('.drum-cell') : null;

      if (ui.drag.mode === 'cycle_or_erase') {
        if (!ui.drag.erased && Math.hypot(e.clientX - ui.drag.startX, e.clientY - ui.drag.startY) > 6) {
          if (ui.onBeforeEdit) ui.onBeforeEdit();
          ui.drag.erased = true;
          const firstIdx = findDrumHitIndexAt(db, ui.drag.startCh, ui.drag.startStep);
          if (firstIdx !== -1) {
            db.steps.splice(firstIdx, 1);
            S.syncActiveSlotFromTrack(track);
            render();
          }
        }
        if (ui.drag.erased && drumCell) {
          const ch = drumCell.dataset.drumCh;
          const step = parseInt(drumCell.dataset.step, 10);
          const idx = findDrumHitIndexAt(db, ch, step);
          if (idx !== -1) {
            db.steps.splice(idx, 1);
            S.syncActiveSlotFromTrack(track);
            render();
          }
        }
        return;
      }

      if (ui.drag.mode === 'move') {
        if (!drumCell) return;
        const curStep = parseInt(drumCell.dataset.step, 10);
        const curChIdx = parseInt(drumCell.dataset.chIdx, 10);
        const dStep = curStep - ui.drag.startStep;
        const dCh = curChIdx - ui.drag.startChIdx;
        if (dStep === ui.drag.lastDstep && dCh === ui.drag.lastDch) return;

        if (!ui.drag.snapshotTaken) {
          if (ui.onBeforeEdit) ui.onBeforeEdit();
          ui.drag.snapshotTaken = true;
        }
        ui.drag.moved = true;
        ui.drag.lastDstep = dStep;
        ui.drag.lastDch = dCh;
        const loopSteps = getLoopSteps(track);

        ui.drag.origins.forEach((orig, idx) => {
          const s = db.steps[idx];
          if (!s) return;
          s.step = S.clamp(orig.step + dStep, 0, loopSteps - 1);
          const nextChIdx = S.clamp(orig.chIdx + dCh, 0, S.DRUM_CHANNELS.length - 1);
          s.ch = S.DRUM_CHANNELS[nextChIdx];
        });
        S.syncActiveSlotFromTrack(track);
        render();
        return;
      }

      if (ui.drag.mode === 'add_or_marquee') {
        if (Math.hypot(e.clientX - ui.drag.startX, e.clientY - ui.drag.startY) > 6) {
          ui.drag.moved = true;
        }
        if (ui.drag.moved) {
          const box = ui.container && ui.container.querySelector('.marquee-box[data-marquee-lane="__drums__"]');
          if (box) {
            box.classList.remove('hidden');
            box.style.left = `${Math.min(ui.drag.startX, e.clientX) - ui.drag.gridLeft}px`;
            box.style.top = `${Math.min(ui.drag.startY, e.clientY) - ui.drag.gridTop}px`;
            box.style.width = `${Math.abs(e.clientX - ui.drag.startX)}px`;
            box.style.height = `${Math.abs(e.clientY - ui.drag.startY)}px`;
          }
        }
      }
    }
  }

  function handlePointerUp(e) {
    if (!ui.drag) return;
    const drag = ui.drag;
    ui.drag = null;

    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;

    if (drag.kind === 'synth') {
      const lane = track.synthLanes.find(l => l.laneId === drag.laneId);
      if (lane) {
        if (drag.mode === 'erase' || drag.mode === 'move') {
          S.syncActiveSlotFromTrack(track);
          render();
          if (ui.onTrackChanged) ui.onTrackChanged();
        } else if (drag.mode === 'add_or_marquee') {
          const box = ui.container && ui.container.querySelector(`.marquee-box[data-marquee-lane="${drag.laneId}"]`);
          if (box) box.classList.add('hidden');

          if (!drag.moved) {
            if (ui.onBeforeEdit) ui.onBeforeEdit();
            const loopSteps = getLoopSteps(track);
            const dur = Math.min(ui.noteDurSteps, loopSteps - drag.startStep);
            const note = { step: drag.startStep, pitch: 'C4', octShift: 0, durSteps: Math.max(1, dur), vel: 108 };
            setNoteMidi(note, drag.startMidi);
            lane.notes.push(note);
            ENG.auditionNote(lane, note.pitch, note.octShift);
            S.syncActiveSlotFromTrack(track);
            render();
            if (ui.onTrackChanged) ui.onTrackChanged();
          } else {
            const minX = Math.min(drag.startX, e.clientX);
            const maxX = Math.max(drag.startX, e.clientX);
            const minY = Math.min(drag.startY, e.clientY);
            const maxY = Math.max(drag.startY, e.clientY);
            const gridWrap = ui.container.querySelector(`.pr-grid-wrap[data-grid-lane="${drag.laneId}"]`);
            if (gridWrap) {
              const hitSet = new Set(e.shiftKey && ui.selectedLaneId === drag.laneId ? ui.selectedIndices : []);
              gridWrap.querySelectorAll('.pr-cell').forEach(cell => {
                const r = cell.getBoundingClientRect();
                if (r.right < minX || r.left > maxX || r.bottom < minY || r.top > maxY) return;
                const idx = findNoteIndexAt(lane, parseInt(cell.dataset.midi, 10), parseInt(cell.dataset.step, 10));
                if (idx !== -1) hitSet.add(idx);
              });
              if (hitSet.size > 0) {
                ui.selectedLaneId = drag.laneId;
                ui.selectedIndices = hitSet;
              } else {
                clearSelection();
              }
            }
            render();
          }
        }
      }
    }

    if (drag.kind === 'drum') {
      const db = track.drumBus;
      const steps = db.steps || (db.steps = []);

      if (drag.mode === 'cycle_or_erase') {
        if (!drag.erased) {
          if (ui.onBeforeEdit) ui.onBeforeEdit();
          const idx = findDrumHitIndexAt(db, drag.startCh, drag.startStep);
          if (idx !== -1) {
            if (!steps[idx].accent) {
              steps[idx].accent = true;
              steps[idx].vel = 124;
              ENG.auditionDrum(db, drag.startCh);
            } else {
              steps.splice(idx, 1);
            }
          }
        }
        S.syncActiveSlotFromTrack(track);
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      } else if (drag.mode === 'move') {
        if (!drag.moved) {
          if (ui.onBeforeEdit) ui.onBeforeEdit();
          const s = steps[drag.hitIdx];
          if (s) {
            s.accent = !s.accent;
            s.vel = s.accent ? 124 : 106;
            ENG.auditionDrum(db, s.ch);
          }
        }
        S.syncActiveSlotFromTrack(track);
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      } else if (drag.mode === 'add_or_marquee') {
        const box = ui.container && ui.container.querySelector('.marquee-box[data-marquee-lane="__drums__"]');
        if (box) box.classList.add('hidden');

        if (!drag.moved) {
          if (ui.onBeforeEdit) ui.onBeforeEdit();
          steps.push({ ch: drag.startCh, step: drag.startStep, vel: 106, accent: false });
          ENG.auditionDrum(db, drag.startCh);
          S.syncActiveSlotFromTrack(track);
          render();
          if (ui.onTrackChanged) ui.onTrackChanged();
        } else {
          const minX = Math.min(drag.startX, e.clientX);
          const maxX = Math.max(drag.startX, e.clientX);
          const minY = Math.min(drag.startY, e.clientY);
          const maxY = Math.max(drag.startY, e.clientY);
          const gridWrap = ui.container.querySelector('.drum-grid-wrap[data-grid-lane="__drums__"]');
          if (gridWrap) {
            const hitSet = new Set(e.shiftKey && ui.selectedLaneId === '__drums__' ? ui.selectedIndices : []);
            gridWrap.querySelectorAll('.drum-cell').forEach(cell => {
              const r = cell.getBoundingClientRect();
              if (r.right < minX || r.left > maxX || r.bottom < minY || r.top > maxY) return;
              const idx = findDrumHitIndexAt(db, cell.dataset.drumCh, parseInt(cell.dataset.step, 10));
              if (idx !== -1) hitSet.add(idx);
            });
            if (hitSet.size > 0) {
              ui.selectedLaneId = '__drums__';
              ui.selectedIndices = hitSet;
            } else {
              clearSelection();
            }
          }
          render();
        }
      }
    }

    // Apply any deferred Track Playhead sequence switch once gesture ends
    if (ui.pendingFollowSeqStep >= 0) {
      const deferred = ui.pendingFollowSeqStep;
      ui.pendingFollowSeqStep = -1;
      followSeqStepIfNeeded(deferred);
    }
  }

  // --------------------------------------------------------------------------
  // KEYBOARD: COPY (CTRL+C), PASTE (CTRL+V), ARROWS, DELETE, ESCAPE
  // --------------------------------------------------------------------------
  function handleKeyDown(e) {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      if (ui.selectedLaneId && ui.selectedIndices.size > 0) {
        e.preventDefault();
        copySelection();
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
      if (ui.clipboard && ui.clipboard.items.length > 0) {
        e.preventDefault();
        pasteAtPlayhead();
      }
      return;
    }

    if (!ui.selectedLaneId || ui.selectedIndices.size === 0) return;

    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;

    if (e.key === 'Escape') {
      clearSelection();
      render();
      return;
    }

    if (ui.selectedLaneId === '__drums__') {
      const db = track.drumBus;
      if (!db || !Array.isArray(db.steps)) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        db.steps = db.steps.filter((_, idx) => !ui.selectedIndices.has(idx));
        clearSelection();
        S.syncActiveSlotFromTrack(track);
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
        return;
      }

      let dStep = 0;
      let dCh = 0;
      if (e.key === 'ArrowLeft') dStep = -1;
      else if (e.key === 'ArrowRight') dStep = 1;
      else if (e.key === 'ArrowUp') dCh = -1;
      else if (e.key === 'ArrowDown') dCh = 1;
      else return;

      e.preventDefault();
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      const loopSteps = getLoopSteps(track);

      ui.selectedIndices.forEach(idx => {
        const s = db.steps[idx];
        if (!s) return;
        if (dStep !== 0) {
          s.step = S.clamp(Math.round(s.step) + dStep, 0, loopSteps - 1);
        }
        if (dCh !== 0) {
          const curIdx = Math.max(0, S.DRUM_CHANNELS.indexOf(s.ch));
          const nextIdx = S.clamp(curIdx + dCh, 0, S.DRUM_CHANNELS.length - 1);
          s.ch = S.DRUM_CHANNELS[nextIdx];
        }
      });

      S.syncActiveSlotFromTrack(track);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    const lane = track.synthLanes.find(l => l.laneId === ui.selectedLaneId);
    if (!lane) return;

    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      lane.notes = lane.notes.filter((_, idx) => !ui.selectedIndices.has(idx));
      clearSelection();
      S.syncActiveSlotFromTrack(track);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    let dStep = 0;
    let dMidi = 0;
    if (e.key === 'ArrowLeft') dStep = -1;
    else if (e.key === 'ArrowRight') dStep = 1;
    else if (e.key === 'ArrowUp') dMidi = e.shiftKey ? 12 : 1;
    else if (e.key === 'ArrowDown') dMidi = e.shiftKey ? -12 : -1;
    else return;

    e.preventDefault();
    if (ui.onBeforeEdit) ui.onBeforeEdit();
    const loopSteps = getLoopSteps(track);

    ui.selectedIndices.forEach(idx => {
      const n = lane.notes[idx];
      if (!n) return;
      if (dStep !== 0) {
        const maxS = Math.max(0, loopSteps - Math.max(1, n.durSteps || 1));
        n.step = S.clamp(Math.round(n.step) + dStep, 0, maxS);
      }
      if (dMidi !== 0) {
        setNoteMidi(n, getNoteMidi(n) + dMidi);
      }
    });

    S.syncActiveSlotFromTrack(track);
    render();
    if (ui.onTrackChanged) ui.onTrackChanged();
  }

  // --------------------------------------------------------------------------
  // CLICK & CHANGE HANDLERS (BUTTONS, SEQUENCER, MUT8, RUSH, VIEW DROPDOWN)
  // --------------------------------------------------------------------------
  function handleContainerClick(e) {
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'copy-selection') {
      copySelection();
      return;
    }
    if (action === 'paste-selection') {
      pasteAtPlayhead();
      return;
    }

    if (action === 'toggle-seq-collapse') {
      ui.seqCollapsed = !ui.seqCollapsed;
      render();
      return;
    }
    if (action === 'select-seq-step') {
      const targetIdx = parseInt(actionEl.dataset.seqStep, 10);
      clearSelection();
      S.switchSequencerStep(track, targetIdx);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'clone-seq-next') {
      const seq = S.ensureTrackSequencer(track);
      const nextIdx = (seq.activeStep + 1) % S.SEQ_STEPS;
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      S.cloneSequencerStep(track, seq.activeStep, nextIdx);
      S.switchSequencerStep(track, nextIdx);
      S.showToast(`Copied S${seq.activeStep} → S${nextIdx + 1}`);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'clear-seq-step') {
      const seq = S.ensureTrackSequencer(track);
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      clearSelection();
      S.clearSequencerStep(track, seq.activeStep);
      S.showToast(`Cleared Sequence Step ${seq.activeStep + 1}`);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }

    if (action === 'set-playhead') {
      setPlayheadStep(parseInt(actionEl.dataset.step, 10));
      return;
    }
    if (action === 'set-note-dur') {
      ui.noteDurSteps = parseInt(actionEl.dataset.dur, 10) || 2;
      render();
      return;
    }
    if (action === 'audition-key') {
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) ENG.auditionNote(lane, actionEl.dataset.pitch, 0);
      return;
    }
    if (action === 'audition-drum') {
      ENG.auditionDrum(track.drumBus, actionEl.dataset.ch);
      return;
    }
    if (action === 'toggle-collapse') {
      e.stopPropagation();
      const lid = actionEl.dataset.lane;
      ui.collapsedLanes[lid] = !ui.collapsedLanes[lid];
      render();
      return;
    }
    if (action === 'toggle-mute') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) { lane.mute = !lane.mute; render(); if (ui.onTrackChanged) ui.onTrackChanged(); }
      return;
    }
    if (action === 'toggle-solo') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) { lane.solo = !lane.solo; render(); if (ui.onTrackChanged) ui.onTrackChanged(); }
      return;
    }
    if (action === 'mut8-lane-notes') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) {
        if (ui.setActiveLaneId) ui.setActiveLaneId(lane.laneId);
        mutateSynthLaneNotes(track, lane);
      }
      return;
    }
    if (action === 'mut8-drum-hits') {
      e.stopPropagation();
      if (ui.setActiveLaneId) ui.setActiveLaneId('__drums__');
      mutateDrumBusHits(track);
      return;
    }
    if (action === 'drum-rush') {
      e.stopPropagation();
      if (ui.setActiveLaneId) ui.setActiveLaneId('__drums__');
      applyDrumRush(track);
      return;
    }
    if (action === 'set-vis-oct') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) {
        lane.visibleOctave = S.clamp(parseInt(actionEl.dataset.oct, 10), 0, 7);
        if (lane.viewMode === 'fit') lane.viewMode = '1oct';
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      }
      return;
    }
    if (action === 'clear-lane') {
      e.stopPropagation();
      const lane = track.synthLanes.find(l => l.laneId === actionEl.dataset.lane);
      if (lane) {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        lane.notes = [];
        if (ui.selectedLaneId === lane.laneId) clearSelection();
        S.syncActiveSlotFromTrack(track);
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      }
      return;
    }
    if (action === 'toggle-drum-mute') {
      e.stopPropagation();
      track.drumBus.mute = !track.drumBus.mute;
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'toggle-drum-solo') {
      e.stopPropagation();
      track.drumBus.solo = !track.drumBus.solo;
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'mute-drum-ch') {
      e.stopPropagation();
      const ch = actionEl.dataset.ch;
      if (track.drumBus.channelSettings && track.drumBus.channelSettings[ch]) {
        track.drumBus.channelSettings[ch].mute = !track.drumBus.channelSettings[ch].mute;
        render();
        if (ui.onTrackChanged) ui.onTrackChanged();
      }
      return;
    }
    if (action === 'clear-drums') {
      e.stopPropagation();
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      track.drumBus.steps = [];
      if (ui.selectedLaneId === '__drums__') clearSelection();
      S.syncActiveSlotFromTrack(track);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
      return;
    }
    if (action === 'select-lane') {
      if (e.target.closest('select, button, input')) return;
      if (ui.setActiveLaneId) ui.setActiveLaneId(actionEl.dataset.lane);
      render();
    }
  }

  function handleContainerChange(e) {
    const track = ui.getTrack ? ui.getTrack() : null;
    if (!track) return;

    if (e.target && e.target.id === 'seqEnableChk') {
      const seq = S.ensureTrackSequencer(track);
      seq.enabled = e.target.checked;
      S.showToast(seq.enabled
        ? 'Song Mode ON (Plays S1 → S2 → ... until empty)'
        : `Loop Mode (Loops active S${seq.activeStep + 1} only)`);
      highlightLiveStepDom();
      return;
    }

    if (e.target && e.target.id === 'seqTrackPlayheadChk') {
      ui.trackPlayhead = e.target.checked;
      S.showToast(ui.trackPlayhead
        ? 'Track Playhead ON (Auto-follows Song Mode steps)'
        : 'Track Playhead OFF (Stay on manual step)');
      return;
    }

    const ctrl = e.target.closest('[data-action]');
    if (!ctrl) return;
    const lane = track.synthLanes.find(l => l.laneId === ctrl.dataset.lane);
    if (!lane) return;

    if (ctrl.dataset.action === 'view-mode-select') {
      lane.viewMode = S.LANE_VIEW_MODES.includes(ctrl.value) ? ctrl.value : 'fit';
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
    } else if (ctrl.dataset.action === 'view-oct-count') {
      lane.viewOctaveCount = S.clamp(parseInt(ctrl.value, 10) || 2, 1, 8);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
    } else if (ctrl.dataset.action === 'vis-oct-select') {
      lane.visibleOctave = S.clamp(parseInt(ctrl.value, 10), 0, 7);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
    } else if (ctrl.dataset.action === 'oct-shift-select') {
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      lane.octaveOffset = S.clamp(parseInt(ctrl.value, 10), S.OCTAVE_MIN, S.OCTAVE_MAX);
      render();
      if (ui.onTrackChanged) ui.onTrackChanged();
    }
  }

  function init(config) {
    ui.container = config.container;
    ui.getTrack = config.getTrack;
    ui.getActiveLaneId = config.getActiveLaneId;
    ui.setActiveLaneId = config.setActiveLaneId;
    ui.onBeforeEdit = config.onBeforeEdit;
    ui.onTrackChanged = config.onTrackChanged;

    if (ui.container) {
      ui.container.addEventListener('pointerdown', handlePointerDown);
      ui.container.addEventListener('click', handleContainerClick);
      ui.container.addEventListener('change', handleContainerChange);
    }
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);
    render();
  }

  return {
    init,
    render,
    setPlayheadStep,
    getPlayheadStep,
    setLiveStep,
    setTrackPlayhead,
    getTrackPlayhead,
    clearSelection,
    copySelection,
    pasteAtPlayhead
  };
})();
