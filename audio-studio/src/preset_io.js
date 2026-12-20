// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — 4-TIER PRESET & HISTORY IO
// File 10: audio-studio/src/preset_io.js
// Manages saving/loading setups across all 4 Music scopes + SFX Cues:
//   1. instrument  (individual synth lane)
//   2. drum_bus    (entire 4-channel drum track & FX)
//   3. synth_bus   (all synth lanes + synth bus FX + hardware cap)
//   4. full_track  (complete multi-track project)
//   5. sfx_cue     (individual SFX cue setup)
// Also provides JSON file import auto-detection and Undo/Redo snapshot history
// so Random, Mut8, MIDI imports, and pattern splices are always reversible.
// Depends on: audio-studio/src/audio_schema.js, audio-studio/src/exporters_audio.js
// ============================================================================
window.NCS_PRESET_IO = (() => {
  const S = window.NCS_AUDIO_SCHEMA;
  const EXP = window.NCS_AUDIO_EXPORT;

  const STORAGE_KEY = 'ncs_audio_studio_saved_setups_v1';
  const MAX_HISTORY = 30;

  const history = {
    undoStack: [],
    redoStack: []
  };

  // --------------------------------------------------------------------------
  // LOCALSTORAGE 4-TIER SETUP LIBRARY
  // --------------------------------------------------------------------------
  function readLibrary() {
    const empty = { instrument: {}, drum_bus: {}, synth_bus: {}, full_track: {}, sfx_cue: {} };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      return Object.assign(empty, parsed && typeof parsed === 'object' ? parsed : {});
    } catch (_) {
      return empty;
    }
  }

  function writeLibrary(lib) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lib));
      return true;
    } catch (err) {
      console.error('NCS_PRESET_IO writeLibrary error:', err);
      S.showToast('LocalStorage full or blocked');
      return false;
    }
  }

  function listSetups(scope) {
    const lib = readLibrary();
    const bucket = lib[scope] || {};
    return Object.keys(bucket).sort((a, b) => a.localeCompare(b));
  }

  function saveSetup(scope, name, dataObj) {
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      S.showToast('Enter a setup name first');
      return false;
    }
    const lib = readLibrary();
    if (!lib[scope]) lib[scope] = {};
    lib[scope][cleanName] = {
      name: cleanName,
      scope,
      savedAt: new Date().toISOString(),
      payload: JSON.parse(JSON.stringify(dataObj))
    };
    if (writeLibrary(lib)) {
      S.showToast(`Saved ${scope.replace('_', ' ')}: ${cleanName}`);
      return true;
    }
    return false;
  }

  function loadSetup(scope, name) {
    const lib = readLibrary();
    const entry = lib[scope] && lib[scope][name];
    if (!entry) {
      S.showToast(`Setup not found: ${name}`);
      return null;
    }
    return JSON.parse(JSON.stringify(entry.payload));
  }

  function deleteSetup(scope, name) {
    const lib = readLibrary();
    if (!lib[scope] || !lib[scope][name]) return false;
    delete lib[scope][name];
    writeLibrary(lib);
    S.showToast(`Deleted setup: ${name}`);
    return true;
  }

  // Convenience scoped save helpers matching the 4 user-requested Music tiers
  function saveScopedMusicSetup(scope, name, track, activeLane) {
    const payload = EXP.buildScopedMusicPayload(track, scope, activeLane);
    return saveSetup(scope, name, payload);
  }

  function applyScopedMusicPayload(payload, track, activeLane) {
    if (!payload || typeof payload !== 'object' || !track) return null;

    // 1. Individual Synth Instrument
    if (payload.scope === 'instrument' && payload.lane && activeLane) {
      const src = payload.lane;
      activeLane.presetId = src.presetId || '';
      activeLane.wave = src.wave || activeLane.wave;
      activeLane.duty = src.duty != null ? src.duty : 0.5;
      activeLane.octaveOffset = S.clamp(src.octaveOffset || 0, S.OCTAVE_MIN, S.OCTAVE_MAX);
      activeLane.visibleOctave = S.clamp(src.visibleOctave != null ? src.visibleOctave : 4, 0, 7);
      if (src.adsr) activeLane.adsr = Object.assign({}, src.adsr);
      activeLane.gain = src.gain != null ? src.gain : 0.72;
      activeLane.pan = src.pan != null ? src.pan : 0;
      if (src.fxChain) activeLane.fxChain = JSON.parse(JSON.stringify(src.fxChain));
      if (Array.isArray(src.notes) && src.notes.length) {
        activeLane.notes = JSON.parse(JSON.stringify(src.notes));
      }
      return 'instrument';
    }

    // 2. Drum Bus as a Whole
    if (payload.scope === 'drum_bus' && payload.drumBus) {
      track.drumBus = JSON.parse(JSON.stringify(payload.drumBus));
      if (payload.drumBusFx && track.busFx) {
        track.busFx.drumBus = JSON.parse(JSON.stringify(payload.drumBusFx));
      }
      return 'drum_bus';
    }

    // 3. Synth Bus as a Whole
    if (payload.scope === 'synth_bus' && Array.isArray(payload.synthLanes)) {
      track.synthLanes = JSON.parse(JSON.stringify(payload.synthLanes));
      if (payload.hardwareCap) track.hardwareCap = JSON.parse(JSON.stringify(payload.hardwareCap));
      if (payload.synthBusFx && track.busFx) {
        track.busFx.synthBus = JSON.parse(JSON.stringify(payload.synthBusFx));
      }
      return 'synth_bus';
    }

    // 4. Full Multi-Track Setup
    if (Array.isArray(payload.synthLanes) && payload.drumBus && payload.header) {
      const fresh = S.createDefaultTrack(payload.trackId || track.trackId);
      Object.assign(track, fresh, JSON.parse(JSON.stringify(payload)));
      return 'full_track';
    }

    return null;
  }

  /**
   * Smart JSON File Importer: auto-detects Music setup (any of the 4 scopes),
   * SFX Bank / Cue, or Pattern Bank JSON when uploaded or dropped onto the studio.
   */
  async function importJsonFile(file, studioRefs) {
    if (!file) return null;
    const text = await file.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (_) {
      S.showToast('Invalid JSON file');
      return null;
    }

    const refs = studioRefs || {};

    // Case A: Auto-discoverable Synth or Drum Pattern Bank JSON
    if (parsed.bankId && parsed.genre) {
      if (Array.isArray(parsed.chords) && window.NCS_SYNTH_BANKS) {
        if (window.NCS_SYNTH_BANKS.registerDroppedBank(parsed)) {
          return { type: 'pattern_bank', kind: 'music' };
        }
      }
      if (Array.isArray(parsed.patterns) && window.NCS_DRUM_BANKS) {
        const isDrum = parsed.patterns.length === 0 || parsed.patterns[0].kick !== undefined || parsed.patterns[0].snare !== undefined;
        if (isDrum && window.NCS_DRUM_BANKS.registerDroppedBank(parsed)) {
          return { type: 'pattern_bank', kind: 'drums' };
        } else if (window.NCS_SYNTH_BANKS && window.NCS_SYNTH_BANKS.registerDroppedBank(parsed)) {
          return { type: 'pattern_bank', kind: 'music' };
        }
      }
    }

    // Case B: SFX Bank JSON
    if (parsed.cues && typeof parsed.cues === 'object' && refs.sfxBank) {
      Object.assign(refs.sfxBank, JSON.parse(JSON.stringify(parsed)));
      const firstId = Object.keys(refs.sfxBank.cues)[0];
      if (firstId && refs.setActiveCue) refs.setActiveCue(refs.sfxBank.cues[firstId]);
      S.showToast(`Imported SFX Bank (${Object.keys(refs.sfxBank.cues).length} cues)`);
      return { type: 'sfx_bank' };
    }

    // Case C: Single SFX Cue JSON
    if (parsed.synthEnvelope && parsed.cueId && refs.setActiveCue) {
      refs.setActiveCue(JSON.parse(JSON.stringify(parsed)));
      S.showToast(`Imported SFX Cue: ${parsed.cueId}`);
      return { type: 'sfx_cue' };
    }

    // Case D: Music Scoped Setup (instrument / drum_bus / synth_bus / full_track)
    if (refs.track) {
      const appliedScope = applyScopedMusicPayload(parsed, refs.track, refs.activeLane);
      if (appliedScope) {
        S.showToast(`Imported Music Setup (${appliedScope.replace('_', ' ')})`);
        return { type: 'music', scope: appliedScope };
      }
    }

    S.showToast('Unrecognized Night City Audio JSON format');
    return null;
  }

  // --------------------------------------------------------------------------
  // UNDO / REDO SNAPSHOT STACK (GUARDS RANDOM, MUT8, MIDI, & GRID EDITS)
  // --------------------------------------------------------------------------
  function pushSnapshot(snapshotObj) {
    if (!snapshotObj) return;
    try {
      history.undoStack.push(JSON.stringify(snapshotObj));
      if (history.undoStack.length > MAX_HISTORY) history.undoStack.shift();
      history.redoStack = [];
    } catch (_) {}
  }

  function undo(currentObj) {
    if (!history.undoStack.length) {
      S.showToast('Nothing to undo');
      return null;
    }
    try {
      if (currentObj) history.redoStack.push(JSON.stringify(currentObj));
      return JSON.parse(history.undoStack.pop());
    } catch (_) {
      return null;
    }
  }

  function redo(currentObj) {
    if (!history.redoStack.length) {
      S.showToast('Nothing to redo');
      return null;
    }
    try {
      if (currentObj) history.undoStack.push(JSON.stringify(currentObj));
      return JSON.parse(history.redoStack.pop());
    } catch (_) {
      return null;
    }
  }

  function getHistoryCounts() {
    return { undo: history.undoStack.length, redo: history.redoStack.length };
  }

  return {
    listSetups,
    saveSetup,
    loadSetup,
    deleteSetup,
    saveScopedMusicSetup,
    applyScopedMusicPayload,
    importJsonFile,
    pushSnapshot,
    undo,
    redo,
    getHistoryCounts
  };
})();
