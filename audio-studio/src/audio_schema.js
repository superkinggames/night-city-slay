// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — CORE SCHEMA & NAMING ENGINE
// File 1: audio-studio/src/audio_schema.js
// Single source of truth for sfx_bank.json, track.json, 32-step x 16-bar Song
// Sequencer, Lane View Modes (fit / 1oct / xoct), auto-discoverable pattern
// bank validation, Cyberpunk fallback name library, and composable export
// file naming matching CP - MDS -> Audio Spec (v1.1.0).
// ============================================================================
window.NCS_AUDIO_SCHEMA = (() => {
  const SCHEMA_VERSION = '1.1.0';
  const PPQ = 96;
  const OCTAVE_MIN = -8;
  const OCTAVE_MAX = 8;

  // Song Sequencer constants: 32 sequence steps, 16 bars per sequence step
  const SEQ_STEPS = 32;
  const BARS_PER_SEQ_STEP = 16;
  const STEPS_PER_SEQ_STEP = BARS_PER_SEQ_STEP * 16; // 256 sixteenth-note steps

  // Lane vertical display modes: fit all notes (default), 1 octave, or X octaves
  const LANE_VIEW_MODES = ['fit', '1oct', 'xoct'];

  const SYNTH_WAVES = ['square', 'saw', 'triangle', 'sine', 'noise'];
  const DRUM_CHANNELS = ['kick', 'snare', 'hats', 'cymbal'];

  const WAVE_ABBR = {
    square:     'PUL',
    pulse:      'PUL',
    saw:        'SAW',
    sawtooth:   'SAW',
    triangle:   'TRI',
    tri:        'TRI',
    sine:       'SIN',
    noise:      'NSE',
    wav:        'WAV',
    wav_import: 'WAV',
    hybrid:     'HYB'
  };

  // Standard editable FX catalog shared by SFX Lab, Music Synth Bus, and Drum Bus
  const FX_CATALOG = [
    { id: 'bitcrush',   label: 'Bitcrush',   abbr: 'BC',  defaultAmt: 40, defaultCount: 1, minCount: 1, maxCount: 8, desc: '8-bit step quantization & sample-rate crunch' },
    { id: 'distortion', label: 'Distortion', abbr: 'OVD', defaultAmt: 35, defaultCount: 1, minCount: 1, maxCount: 4, desc: 'Waveshaper overdrive & saturation' },
    { id: 'lowpass',    label: 'Lowpass',    abbr: 'LPF', defaultAmt: 25, defaultCount: 1, minCount: 1, maxCount: 4, desc: 'Resonant low-pass tone filter' },
    { id: 'phaser',     label: 'Phaser',     abbr: 'PHS', defaultAmt: 35, defaultCount: 4, minCount: 2, maxCount: 8, desc: 'Cascaded all-pass phase sweep (count = stages)' },
    { id: 'flanger',    label: 'Flanger',    abbr: 'FLG', defaultAmt: 30, defaultCount: 1, minCount: 1, maxCount: 4, desc: 'Short modulated comb delay sweep' },
    { id: 'delay',      label: 'Delay',      abbr: 'DLY', defaultAmt: 25, defaultCount: 3, minCount: 1, maxCount: 8, desc: 'Slapback / echo taps (count = echoes)' },
    { id: 'reverb',     label: 'Reverb',     abbr: 'REV', defaultAmt: 25, defaultCount: 2, minCount: 1, maxCount: 6, desc: 'Procedural plate/room space (count = decay size)' }
  ];

  const SAVE_SCOPE_ABBR = {
    instrument: 'INST',
    drum_bus:   'DRUM',
    synth_bus:  'SYNBUS',
    full_track: 'FULL'
  };

  // Cyberpunk Fallback Name Library (Audio Spec Section 4)
  const CYBERPUNK_NAME_LIB = {
    techAdj:  ['chrome', 'neural', 'cyber', 'mono', 'mantis', 'optic', 'kiroshi', 'relic', 'blackwall', 'sandevistan', 'cyberdeck', 'synapse', 'kerenzikov', 'zero', 'neon', 'subdermal'],
    techNoun: ['daemon', 'glitch', 'pulse', 'surge', 'arc', 'drift', 'slice', 'spike', 'breach', 'ghost', 'signal', 'vector', 'shard', 'static', 'burn', 'protocol'],
    loreLoc:  ['watson', 'kabuki', 'pacifica', 'afterlife', 'arasaka', 'maelstrom', 'netwatch', 'militech', 'dogtown', 'japantown', 'heywood', 'northside', 'tyger', 'scav', 'badlands', 'ncpd'],
    loreTag:  ['flatline', 'ice', 'raid', 'run', 'alley', 'chrome', 'freq', 'wire', 'clash', 'hack', 'overdrive', 'circuit', 'echo', 'static', 'boss', 'gig']
  };

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  // --------------------------------------------------------------------------
  // GENERAL & MUSICAL UTILITIES
  // --------------------------------------------------------------------------
  const $ = id => document.getElementById(id);

  function clamp(val, min, max) {
    const n = Number(val);
    if (Number.isNaN(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function sanitizeSlug(str) {
    const cleaned = String(str || '')
      .trim()
      .toLowerCase()
      .replace(/\./g, '-')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
    return cleaned;
  }

  // Deterministic PRNG (Mulberry32) for reproducible Mut8 / Random / Reverb IR
  function createRng(seed) {
    let a = (seed >>> 0) || 42;
    return function next() {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rollCyberpunkName(seed) {
    const rand = (seed !== undefined && seed !== null) ? createRng(seed) : Math.random;
    const useLore = rand() < 0.5;
    if (useLore) {
      const a = CYBERPUNK_NAME_LIB.loreLoc[Math.floor(rand() * CYBERPUNK_NAME_LIB.loreLoc.length)];
      const b = CYBERPUNK_NAME_LIB.loreTag[Math.floor(rand() * CYBERPUNK_NAME_LIB.loreTag.length)];
      return `${a}-${b}`;
    }
    const a = CYBERPUNK_NAME_LIB.techAdj[Math.floor(rand() * CYBERPUNK_NAME_LIB.techAdj.length)];
    const b = CYBERPUNK_NAME_LIB.techNoun[Math.floor(rand() * CYBERPUNK_NAME_LIB.techNoun.length)];
    return `${a}-${b}`;
  }

  function noteToMidi(noteName, octave) {
    const m = /^([A-Ga-g])(#|b)?(-?\d+)?$/.exec(String(noteName || 'C4').trim());
    if (!m) return 60;
    const letter = m[1].toUpperCase();
    const acc = m[2] || '';
    const oct = (octave !== undefined && octave !== null)
      ? Number(octave)
      : (m[3] !== undefined ? parseInt(m[3], 10) : 4);
    let idx = NOTE_NAMES.indexOf(letter);
    if (acc === '#') idx += 1;
    if (acc === 'b') idx -= 1;
    return clamp((oct + 1) * 12 + idx, 0, 127);
  }

  function midiToFreq(midi, octShift, detuneCents) {
    const shifted = clamp(Number(midi) + (Number(octShift) || 0) * 12, 12, 127);
    const cents = Number(detuneCents) || 0;
    return 440 * Math.pow(2, (shifted - 69 + cents / 100) / 12);
  }

  function midiToNoteName(midi) {
    const m = clamp(Math.round(midi), 0, 127);
    const name = NOTE_NAMES[m % 12];
    const oct = Math.floor(m / 12) - 1;
    return `${name}${oct}`;
  }

  // Compute the exact list of visible octaves (low -> high) for a synth lane
  // Supports: 'fit' (default: displays all octaves containing notes), '1oct', 'xoct'
  function computeLaneVisibleOctaves(lane) {
    const baseVis = clamp(lane && lane.visibleOctave != null ? lane.visibleOctave : 4, 0, 7);
    const mode = (lane && LANE_VIEW_MODES.includes(lane.viewMode)) ? lane.viewMode : 'fit';

    if (mode === '1oct') {
      return [baseVis];
    }

    if (mode === 'xoct') {
      const cnt = clamp(Math.round((lane && lane.viewOctaveCount) || 2), 1, 8);
      const start = clamp(baseVis, 0, Math.max(0, 8 - cnt));
      const out = [];
      for (let o = start; o < start + cnt; o++) out.push(o);
      return out;
    }

    // 'fit' mode: auto-fit vertical range to display all notes in lane
    const notes = (lane && Array.isArray(lane.notes)) ? lane.notes : [];
    if (!notes.length) return [baseVis];

    let minOct = 7;
    let maxOct = 0;
    let found = false;
    for (const n of notes) {
      const midi = noteToMidi(n.pitch) + ((n.octShift || 0) * 12);
      const oct = clamp(Math.floor(midi / 12) - 1, 0, 7);
      if (oct < minOct) minOct = oct;
      if (oct > maxOct) maxOct = oct;
      found = true;
    }
    if (!found) return [baseVis];

    const out = [];
    for (let o = minOct; o <= maxOct; o++) out.push(o);
    return out;
  }

  // --------------------------------------------------------------------------
  // DEFAULT FACTORIES (MATCHING CP - MDS -> Audio Spec)
  // --------------------------------------------------------------------------
  function createDefaultFxChain() {
    const fx = {};
    for (const item of FX_CATALOG) {
      fx[item.id] = {
        on: false,
        amt: item.defaultAmt / 100,
        count: item.defaultCount
      };
    }
    return fx;
  }

  function createDefaultSfxCue(cueId) {
    return {
      cueId: sanitizeSlug(cueId || 'new-cue') || 'new-cue',
      category: 'weapon',
      sourceMode: 'synth',
      loop: false,
      gain: 0.85,
      waveformImport: null,
      synthEnvelope: {
        wave: 'square',
        duty: 0.5,
        attackMs: 4,
        decayMs: 120,
        sustain: 0.25,
        releaseMs: 90,
        pitchStartHz: 660,
        pitchEndHz: 110,
        pitchCurve: 'exp',
        fmDepth: 0,
        fmFreqHz: 0,
        subLayerWave: 'none',
        subLayerMix: 0.35
      },
      mut8Variants: {
        enabled: false,
        mode: 'round_robin',
        count: 4,
        pitchJitterCents: 35,
        filterJitterHz: 250,
        seed: 42
      },
      fxChain: createDefaultFxChain(),
      reactiveHooks: {
        shockChain: {
          enabled: false,
          baseQuality: 0.5,
          chainStepRatio: 0.35,
          pitchStepSemitones: 2,
          maxChains: 5,
          gainDecayPerHop: 0.85
        },
        statusMap: {
          burnFilterHz: 0,
          bleedClickGain: 0,
          relicGlitchRate: 0,
          overloadDistortion: 0
        }
      },
      exportMeta: {
        presetSlug: '',
        lockedFallbackName: '',
        tokenFlags: ['wave', 'fx'],
        lastExport: ''
      }
    };
  }

  function createDefaultSfxBank(bankId) {
    return {
      schemaVersion: SCHEMA_VERSION,
      bankId: sanitizeSlug(bankId || 'ncs_sfx_core').replace(/-/g, '_') || 'ncs_sfx_core',
      engineConfig: {
        sampleRate: 48000,
        polyphonyCap: {
          enabled: true,
          maxVoices: 12,
          stealPolicy: 'oldest'
        }
      },
      cues: {}
    };
  }

  function createDefaultSynthLane(laneId, wave, visibleOctave, octaveOffset) {
    return {
      laneId: laneId || 'lead',
      name: (laneId || 'lead').toUpperCase(),
      presetId: '',
      wave: SYNTH_WAVES.includes(wave) ? wave : 'square',
      duty: 0.5,
      octaveOffset: clamp(octaveOffset || 0, OCTAVE_MIN, OCTAVE_MAX),
      visibleOctave: clamp(visibleOctave != null ? visibleOctave : 4, 0, 7),
      viewMode: 'fit',       // 'fit' (default: view with notes) | '1oct' | 'xoct'
      viewOctaveCount: 2,    // X octaves when viewMode === 'xoct' (1..8)
      adsr: { attackMs: 8, decayMs: 140, sustain: 0.55, releaseMs: 120 },
      gain: 0.72,
      pan: 0,
      mute: false,
      solo: false,
      fxChain: createDefaultFxChain(),
      notes: [] // { step, pitch: "C4".."B4", octShift: -8..+8, durSteps, vel: 1..127 }
    };
  }

  function createDefaultDrumBus() {
    return {
      channels: DRUM_CHANNELS.slice(),
      presetId: '',
      patternRef: '',
      gain: 0.85,
      mute: false,
      solo: false,
      channelSettings: {
        kick:   { tuneHz: 56, decayMs: 160, punch: 0.75, gain: 0.92, mute: false },
        snare:  { tuneHz: 195, decayMs: 140, snappy: 0.80, gain: 0.80, mute: false },
        hats:   { toneHz: 7800, decayMs: 48,  openDecayMs: 190, gain: 0.62, mute: false },
        cymbal: { toneHz: 5200, decayMs: 360, metal: 0.70, gain: 0.55, mute: false }
      },
      fxChain: createDefaultFxChain(),
      steps: [] // { ch: "kick"|"snare"|"hats"|"cymbal", step, vel: 1..127, accent: bool }
    };
  }

  function createDefaultSequencer() {
    return {
      enabled: true,                   // Song Sequencer playback ON by default
      stepsCount: SEQ_STEPS,           // 32 sequence steps (1..32)
      barsPerStep: BARS_PER_SEQ_STEP,  // 16 bars per sequence step
      activeStep: 0,                   // 0-indexed (0 = Sequence Step 1)
      slots: Array.from({ length: SEQ_STEPS }, () => null)
    };
  }

  function createDefaultTrack(trackId) {
    return {
      schemaVersion: SCHEMA_VERSION,
      trackId: sanitizeSlug(trackId || 'watson_combat_01').replace(/-/g, '_') || 'watson_combat_01',
      header: {
        title: 'Kabuki Neon',
        actScope: 'Act 1',
        bpm: 136,
        ppq: PPQ,
        timeSig: '4/4',
        key: 'Cm',
        loopBars: 4
      },
      sequencer: createDefaultSequencer(),
      hardwareCap: {
        enabled: true,
        maxVoices: 8,
        chiptuneStrict: false
      },
      midiImport: null,
      synthLanes: [
        createDefaultSynthLane('lead', 'square', 4, 0),
        createDefaultSynthLane('arp',  'saw',    4, 0),
        createDefaultSynthLane('bass', 'triangle', 2, 0),
        createDefaultSynthLane('pad',  'sine',   3, 0)
      ],
      drumBus: createDefaultDrumBus(),
      bankRefs: {
        musicBankId: '',
        chordPresetId: '',
        drumBankId: '',
        drumPatternId: ''
      },
      busFx: {
        synthBus: createDefaultFxChain(),
        drumBus:  createDefaultFxChain(),
        master:   { limiter: true, gain: 0.9 }
      },
      reactiveHooks: {
        intensity: {
          exploreGain: 0.75,
          combatLowPassHz: 16000,
          bossLayerUnmute: true,
          hpCriticalBpmBoost: 1.08
        },
        statusMod: {
          relicGlitch: 'detune_stutter',
          overload: 'bitcrush_up',
          netHack: 'lowpass_sweep'
        }
      },
      saveScopes: { scope: 'full_track' },
      exportNaming: {
        presetSlug: '',
        lockedFallbackName: '',
        tokenFlags: ['bpm', 'key', 'cap'],
        wavExport: '',
        jsonExport: ''
      }
    };
  }

  // --------------------------------------------------------------------------
  // 32-STEP x 16-BAR SONG SEQUENCER HELPERS (EMPTY STEP WRAPS BACK TO STEP 1)
  // --------------------------------------------------------------------------
  function ensureTrackSequencer(track) {
    if (!track) return null;
    if (!track.sequencer || typeof track.sequencer !== 'object') {
      track.sequencer = createDefaultSequencer();
    }
    const seq = track.sequencer;
    seq.stepsCount = SEQ_STEPS;
    seq.barsPerStep = BARS_PER_SEQ_STEP;
    if (!Array.isArray(seq.slots)) {
      seq.slots = Array.from({ length: SEQ_STEPS }, () => null);
    }
    while (seq.slots.length < SEQ_STEPS) seq.slots.push(null);
    if (seq.slots.length > SEQ_STEPS) seq.slots = seq.slots.slice(0, SEQ_STEPS);
    seq.activeStep = clamp(Math.round(seq.activeStep || 0), 0, SEQ_STEPS - 1);

    // Ensure every synth lane has viewMode & viewOctaveCount defaults
    if (Array.isArray(track.synthLanes)) {
      track.synthLanes.forEach(l => {
        if (!LANE_VIEW_MODES.includes(l.viewMode)) l.viewMode = 'fit';
        if (!l.viewOctaveCount) l.viewOctaveCount = 2;
      });
    }
    return seq;
  }

  function isSlotNonEmpty(slot) {
    if (!slot || typeof slot !== 'object') return false;
    if (Array.isArray(slot.drumSteps) && slot.drumSteps.length > 0) return true;
    if (slot.synthNotes && typeof slot.synthNotes === 'object') {
      for (const k of Object.keys(slot.synthNotes)) {
        if (Array.isArray(slot.synthNotes[k]) && slot.synthNotes[k].length > 0) return true;
      }
    }
    return false;
  }

  function syncActiveSlotFromTrack(track) {
    const seq = ensureTrackSequencer(track);
    if (!seq) return null;
    const idx = seq.activeStep;
    const synthNotes = {};
    let totalCount = 0;

    for (const lane of (track.synthLanes || [])) {
      const notes = Array.isArray(lane.notes) ? JSON.parse(JSON.stringify(lane.notes)) : [];
      synthNotes[lane.laneId] = notes;
      totalCount += notes.length;
    }
    const drumSteps = (track.drumBus && Array.isArray(track.drumBus.steps))
      ? JSON.parse(JSON.stringify(track.drumBus.steps))
      : [];
    totalCount += drumSteps.length;

    if (totalCount === 0) {
      seq.slots[idx] = null;
      return null;
    }

    const prevLabel = (seq.slots[idx] && seq.slots[idx].label) ? seq.slots[idx].label : `S${idx + 1}`;
    const slotObj = {
      id: idx,
      label: prevLabel,
      bars: clamp(Math.round((track.header && track.header.loopBars) || 4), 1, BARS_PER_SEQ_STEP),
      synthNotes,
      drumSteps
    };
    seq.slots[idx] = slotObj;
    return slotObj;
  }

  function loadSlotIntoTrack(track, stepIdx) {
    const seq = ensureTrackSequencer(track);
    if (!seq) return false;
    const idx = clamp(Math.round(stepIdx || 0), 0, SEQ_STEPS - 1);
    seq.activeStep = idx;
    const slot = seq.slots[idx];

    for (const lane of (track.synthLanes || [])) {
      const src = (slot && slot.synthNotes && Array.isArray(slot.synthNotes[lane.laneId]))
        ? slot.synthNotes[lane.laneId]
        : [];
      lane.notes = JSON.parse(JSON.stringify(src));
    }
    if (track.drumBus) {
      track.drumBus.steps = (slot && Array.isArray(slot.drumSteps))
        ? JSON.parse(JSON.stringify(slot.drumSteps))
        : [];
    }
    if (slot && slot.bars && track.header) {
      track.header.loopBars = clamp(Math.round(slot.bars), 1, BARS_PER_SEQ_STEP);
    }
    return true;
  }

  function switchSequencerStep(track, targetStepIdx) {
    const seq = ensureTrackSequencer(track);
    if (!seq) return false;
    const nextIdx = clamp(Math.round(targetStepIdx || 0), 0, SEQ_STEPS - 1);
    if (nextIdx === seq.activeStep) {
      syncActiveSlotFromTrack(track);
      return true;
    }
    syncActiveSlotFromTrack(track);
    return loadSlotIntoTrack(track, nextIdx);
  }

  function cloneSequencerStep(track, srcIdx, dstIdx) {
    const seq = ensureTrackSequencer(track);
    if (!seq) return false;
    syncActiveSlotFromTrack(track);
    const s = clamp(Math.round(srcIdx), 0, SEQ_STEPS - 1);
    const d = clamp(Math.round(dstIdx), 0, SEQ_STEPS - 1);
    if (!seq.slots[s]) {
      seq.slots[d] = null;
    } else {
      const copy = JSON.parse(JSON.stringify(seq.slots[s]));
      copy.id = d;
      copy.label = `S${d + 1}`;
      seq.slots[d] = copy;
    }
    if (d === seq.activeStep) loadSlotIntoTrack(track, d);
    return true;
  }

  function clearSequencerStep(track, stepIdx) {
    const seq = ensureTrackSequencer(track);
    if (!seq) return false;
    const idx = clamp(Math.round(stepIdx), 0, SEQ_STEPS - 1);
    seq.slots[idx] = null;
    if (idx === seq.activeStep) loadSlotIntoTrack(track, idx);
    return true;
  }

  /**
   * Returns contiguous non-empty sequence step indices starting from Step 1 (0).
   * Because empty sequence steps go back to Step 1, playback stops at the first
   * empty step and loops back to index 0!
   */
  function getPlayableSequenceChain(track) {
    const seq = ensureTrackSequencer(track);
    if (!seq) return [0];
    const chain = [];
    for (let i = 0; i < SEQ_STEPS; i++) {
      if (isSlotNonEmpty(seq.slots[i])) {
        chain.push(i);
      } else {
        break; // Empty sequence step -> wrap back to 1
      }
    }
    return chain.length ? chain : [0];
  }

  // --------------------------------------------------------------------------
  // COMPOSABLE EXPORT FILE NAMING (Preset Slug OR Cyberpunk Fallback + Tokens)
  // --------------------------------------------------------------------------
  function buildFxTokens(fxChain) {
    if (!fxChain || typeof fxChain !== 'object') return [];
    const tokens = [];
    for (const item of FX_CATALOG) {
      const slot = fxChain[item.id];
      if (slot && slot.on) {
        const pct = clamp(Math.round((slot.amt || 0) * 100), 1, 99);
        const cntSuffix = (slot.count && slot.count > 1 && (item.id === 'delay' || item.id === 'phaser'))
          ? `x${clamp(Math.round(slot.count), 1, 8)}`
          : '';
        tokens.push(`${item.abbr}${pct}${cntSuffix}`);
      }
    }
    return tokens;
  }

  function buildExportBaseName(opts) {
    const o = opts || {};
    const flags = Array.isArray(o.tokenFlags) ? o.tokenFlags : [];
    const slug = sanitizeSlug(o.presetSlug);
    const root = slug || sanitizeSlug(o.lockedFallbackName) || rollCyberpunkName();
    const parts = [root];

    if (flags.includes('bpm') && o.bpm) {
      parts.push(`${clamp(Math.round(o.bpm), 60, 220)}B`);
    }
    if (flags.includes('key') && o.key) {
      parts.push(String(o.key).replace(/[^A-Za-z0-9#]/g, '').replace('#', 's'));
    }
    if (flags.includes('oct') && o.octShift !== undefined && o.octShift !== null) {
      const oct = clamp(Math.round(o.octShift), OCTAVE_MIN, OCTAVE_MAX);
      parts.push(`O${oct >= 0 ? '+' : ''}${oct}`);
    }
    if (flags.includes('wave') && o.wave) {
      const abbr = WAVE_ABBR[String(o.wave).toLowerCase()] || 'PUL';
      parts.push(abbr);
    }
    if (flags.includes('bit')) {
      const bits = (o.bitDepth === 16) ? '16B' : '8B';
      const khz = o.sampleRateHz ? `${Math.round(o.sampleRateHz / 1000)}K` : '';
      parts.push(khz ? `${bits}_${khz}` : bits);
    }
    if (flags.includes('fx') && o.fxChain) {
      const fxTokens = buildFxTokens(o.fxChain);
      if (fxTokens.length) parts.push(...fxTokens);
    }
    if (flags.includes('mut8') && o.mut8Count && o.mut8Count > 1) {
      parts.push(`M${clamp(Math.round(o.mut8Count), 2, 8)}`);
    }
    if (flags.includes('cap') && o.capVoices) {
      parts.push(`CAP${clamp(Math.round(o.capVoices), 4, 32)}`);
    }
    if (o.mode === 'music' && o.saveScope && o.saveScope !== 'full_track') {
      const scopeTag = SAVE_SCOPE_ABBR[o.saveScope] || 'FULL';
      parts.push(scopeTag);
    }

    return parts.filter(Boolean).join('_').replace(/\./g, '-');
  }

  // --------------------------------------------------------------------------
  // SCHEMA VALIDATORS
  // --------------------------------------------------------------------------
  function validateSfxBank(bank) {
    const errors = [];
    if (!bank || typeof bank !== 'object') return { ok: false, errors: ['Bank payload must be an object'] };
    if (!bank.schemaVersion) errors.push('Missing schemaVersion');
    if (!bank.bankId) errors.push('Missing bankId');
    if (!bank.cues || typeof bank.cues !== 'object') errors.push('Missing cues map');
    else {
      Object.keys(bank.cues).forEach(cid => {
        const c = bank.cues[cid];
        if (!c || typeof c !== 'object') { errors.push(`Cue "${cid}" is invalid`); return; }
        if (!c.category) errors.push(`Cue "${cid}" missing category`);
        if (!c.sourceMode) errors.push(`Cue "${cid}" missing sourceMode`);
        if ((c.sourceMode === 'wav_import' || c.sourceMode === 'hybrid') && !c.waveformImport) {
          errors.push(`Cue "${cid}" requires waveformImport data for ${c.sourceMode}`);
        }
      });
    }
    return { ok: errors.length === 0, errors };
  }

  function validateTrack(track) {
    const errors = [];
    if (!track || typeof track !== 'object') return { ok: false, errors: ['Track payload must be an object'] };
    if (!track.schemaVersion) errors.push('Missing schemaVersion');
    if (!track.trackId) errors.push('Missing trackId');
    if (!track.header || !track.header.bpm) errors.push('Missing header.bpm');
    if (!Array.isArray(track.synthLanes) || !track.synthLanes.length) {
      errors.push('synthLanes must contain at least 1 lane');
    } else {
      track.synthLanes.forEach((lane, idx) => {
        if (lane.octaveOffset < OCTAVE_MIN || lane.octaveOffset > OCTAVE_MAX) {
          errors.push(`Lane ${idx} (${lane.laneId}) octaveOffset out of -8..+8 range`);
        }
      });
    }
    if (!track.drumBus || !Array.isArray(track.drumBus.channels)) {
      errors.push('Missing drumBus.channels');
    }
    return { ok: errors.length === 0, errors };
  }

  function validatePatternBank(bank, kind) {
    if (!bank || typeof bank !== 'object') return false;
    if (!bank.bankId || !bank.genre) return false;
    if (kind === 'music') return Array.isArray(bank.chords) || Array.isArray(bank.patterns);
    if (kind === 'drums') return Array.isArray(bank.patterns);
    return Array.isArray(bank.chords) || Array.isArray(bank.patterns);
  }

  // --------------------------------------------------------------------------
  // UI / FILE HELPERS
  // --------------------------------------------------------------------------
  function showToast(msg, durationMs) {
    const t = $('toast');
    if (!t) return;
    t.textContent = String(msg || '');
    t.classList.remove('opacity-0', 'translate-y-2');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => {
      t.classList.add('opacity-0', 'translate-y-2');
    }, durationMs || 2200);
  }

  function downloadFile(content, filename, mime) {
    const blob = content instanceof Blob
      ? content
      : new Blob([content], { type: mime || 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 600);
  }

  function copyText(text, successMsg) {
    const str = String(text || '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(
        () => showToast(successMsg || 'Copied to clipboard'),
        () => fallbackCopy(str, successMsg)
      );
      return;
    }
    fallbackCopy(str, successMsg);
  }

  function fallbackCopy(str, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg || 'Copied to clipboard');
    } catch (_) {
      showToast('Clipboard blocked');
    }
    document.body.removeChild(ta);
  }

  return {
    SCHEMA_VERSION,
    PPQ,
    OCTAVE_MIN,
    OCTAVE_MAX,
    SEQ_STEPS,
    BARS_PER_SEQ_STEP,
    STEPS_PER_SEQ_STEP,
    LANE_VIEW_MODES,
    SYNTH_WAVES,
    DRUM_CHANNELS,
    WAVE_ABBR,
    FX_CATALOG,
    SAVE_SCOPE_ABBR,
    CYBERPUNK_NAME_LIB,
    NOTE_NAMES,
    $,
    clamp,
    sanitizeSlug,
    createRng,
    rollCyberpunkName,
    noteToMidi,
    midiToFreq,
    midiToNoteName,
    computeLaneVisibleOctaves,
    createDefaultFxChain,
    createDefaultSfxCue,
    createDefaultSfxBank,
    createDefaultSynthLane,
    createDefaultDrumBus,
    createDefaultSequencer,
    createDefaultTrack,
    ensureTrackSequencer,
    isSlotNonEmpty,
    syncActiveSlotFromTrack,
    loadSlotIntoTrack,
    switchSequencerStep,
    cloneSequencerStep,
    clearSequencerStep,
    getPlayableSequenceChain,
    buildFxTokens,
    buildExportBaseName,
    validateSfxBank,
    validateTrack,
    validatePatternBank,
    showToast,
    downloadFile,
    copyText
  };
})();
