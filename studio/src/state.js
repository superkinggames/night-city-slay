// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — CENTRAL STATE & PROFILES
// Single source of truth for runtime state, paint undo/redo history, toast /
// clipboard / download utilities, and localStorage/JSON Studio Style Profiles.
// Depends on: data/presets.js, data/palettes_core.js
// ============================================================================
window.NCS_STATE = (() => {
  const PRESETS = window.NCS_PRESETS;
  const PALETTES = window.NCS_PALETTES;

  const PROFILE_STORAGE_KEY = 'ncs_studio_v2_profiles';
  const MAX_UNDO_STEPS = 35;

  /**
   * Keys captured when saving/loading a reusable Faction Style Profile.
   * Excludes per-file image buffers, asset names, and crop bounds so profiles
   * can be applied cleanly across NORM, ELITE, and BOSS sprites.
   */
  const PROFILE_KEYS = [
    'mode', 'customRamp', 'charAspect',
    'chromaEnable', 'chromaColor', 'chromaTol',
    'toneAffectText', 'brightness', 'contrast', 'gamma', 'hue', 'saturation',
    'thresholdEnable', 'threshold', 'dither', 'ditherIntensity', 'ditherSeed',
    'invert', 'mirror',
    'colorCategory', 'colorStyle', 'gradAngle', 'colorOpacity',
    'colorBlendMode', 'solidColor', 'reduce16', 'palette16',
    'textEnable', 'textOnly', 'textFontGroup', 'textFont', 'textRenderMode',
    'textFit', 'textOutline', 'textShadow', 'textAlign', 'textVAlign',
    'textBlendMode', 'textOpacity', 'textScale', 'textSpacing',
    'textLineHeight', 'textOffsetX', 'textOffsetY',
    'tagTone', 'tagColor', 'tagText'
  ];

  /**
   * Shorthand DOM lookup by element id.
   */
  const $ = id => document.getElementById(id);

  /**
   * Clamp a numeric value within [min, max].
   */
  function clamp(val, min, max) {
    const n = Number(val);
    if (Number.isNaN(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  /**
   * Sanitize an asset or tag segment for safe GitHub / Night City Slay filenames.
   * Replaces dots with dashes and strips non-alphanumeric noise.
   */
  function sanitizeName(name) {
    const cleaned = String(name || 'asset')
      .trim()
      .toLowerCase()
      .replace(/\./g, '-')
      .replace(/[^a-z0-9-]+/g, '_')
      .replace(/^[_-]+|[_-]+$/g, '');
    return cleaned || 'asset';
  }

  /**
   * Display a brief Cyberpunk toast message at the bottom-right corner.
   */
  function showToast(msg, durationMs = 2200) {
    const t = $('toast');
    if (!t) return;
    t.textContent = String(msg || '');
    t.classList.remove('opacity-0', 'translate-y-2');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => {
      t.classList.add('opacity-0', 'translate-y-2');
    }, durationMs);
  }

  /**
   * Copy plain text to the clipboard with graceful fallback for local file:// contexts.
   */
  function copyText(text, successMsg = 'Copied to clipboard') {
    const str = String(text ?? '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(
        () => showToast(successMsg),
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
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      const ok = document.execCommand('copy');
      showToast(ok ? successMsg : 'Copy failed — select manually');
    } catch {
      showToast('Copy failed — browser blocked clipboard');
    }
    document.body.removeChild(ta);
  }

  /**
   * Trigger a client-side file download from a string or Blob.
   */
  function downloadFile(content, filename, mime) {
    try {
      const blob = content instanceof Blob
        ? content
        : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 600);
    } catch (err) {
      console.error('downloadFile error:', err);
      showToast('Download failed');
    }
  }

  /**
   * Deep-clone default state and attach runtime-only buffers.
   */
  function createInitialState() {
    const base = JSON.parse(JSON.stringify(PRESETS.DEFAULT_STATE));
    const sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = 240;
    sourceCanvas.height = 180;

    return {
      ...base,
      sourceCanvas,
      hasImage: false,
      palette16: [...PALETTES.NIGHT_CITY_16],
      grid: [],
      undoStack: [],
      redoStack: []
    };
  }

  const state = createInitialState();

  /**
   * Reset Tone & Dithering parameters back to DEFAULT_TONE.
   */
  function resetToneState() {
    Object.assign(state, JSON.parse(JSON.stringify(PRESETS.DEFAULT_TONE)));
  }

  // --------------------------------------------------------------------------
  // PAINT / TOUCH-UP UNDO & REDO STACK
  // --------------------------------------------------------------------------
  function pushUndo() {
    if (!state.grid || !state.grid.length) return;
    try {
      state.undoStack.push(JSON.stringify(state.grid));
      if (state.undoStack.length > MAX_UNDO_STEPS) {
        state.undoStack.shift();
      }
      state.redoStack = [];
    } catch (err) {
      console.warn('pushUndo skipped:', err);
    }
  }

  function undo() {
    if (!state.undoStack.length) {
      showToast('Nothing to undo');
      return false;
    }
    try {
      state.redoStack.push(JSON.stringify(state.grid));
      state.grid = JSON.parse(state.undoStack.pop());
      return true;
    } catch (err) {
      console.error('undo failed:', err);
      return false;
    }
  }

  function redo() {
    if (!state.redoStack.length) {
      showToast('Nothing to redo');
      return false;
    }
    try {
      state.undoStack.push(JSON.stringify(state.grid));
      state.grid = JSON.parse(state.redoStack.pop());
      return true;
    } catch (err) {
      console.error('redo failed:', err);
      return false;
    }
  }

  function clearHistory() {
    state.undoStack = [];
    state.redoStack = [];
  }

  // --------------------------------------------------------------------------
  // STUDIO STYLE PROFILES (localStorage + JSON Export / Import)
  // --------------------------------------------------------------------------
  function readAllProfiles() {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (err) {
      console.warn('readAllProfiles fallback:', err);
      return {};
    }
  }

  function writeAllProfiles(map) {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(map));
      return true;
    } catch (err) {
      console.error('writeAllProfiles error:', err);
      showToast('Storage full or blocked');
      return false;
    }
  }

  function getProfilePayload() {
    const out = { _version: 2 };
    for (const key of PROFILE_KEYS) {
      const val = state[key];
      out[key] = Array.isArray(val) ? [...val] : val;
    }
    return out;
  }

  function applyProfilePayload(payload) {
    if (!payload || typeof payload !== 'object') return false;
    for (const key of PROFILE_KEYS) {
      if (Object.prototype.hasOwnProperty.call(payload, key)) {
        const val = payload[key];
        if (key === 'palette16') {
          if (Array.isArray(val) && val.length >= 1) {
            state.palette16 = val.slice(0, 16);
          }
        } else {
          state[key] = val;
        }
      }
    }
    return true;
  }

  function listProfiles() {
    return Object.keys(readAllProfiles()).sort((a, b) => a.localeCompare(b));
  }

  function saveProfile(name) {
    const clean = String(name || '').trim();
    if (!clean) {
      showToast('Enter a profile name first');
      return false;
    }
    const all = readAllProfiles();
    all[clean] = getProfilePayload();
    if (writeAllProfiles(all)) {
      showToast(`Saved profile: ${clean}`);
      return true;
    }
    return false;
  }

  function loadProfile(name) {
    const clean = String(name || '').trim();
    if (!clean) return false;
    const all = readAllProfiles();
    if (!all[clean]) {
      showToast(`Profile not found: ${clean}`);
      return false;
    }
    applyProfilePayload(all[clean]);
    showToast(`Loaded profile: ${clean}`);
    return true;
  }

  function deleteProfile(name) {
    const clean = String(name || '').trim();
    if (!clean) return false;
    const all = readAllProfiles();
    if (!all[clean]) return false;
    delete all[clean];
    writeAllProfiles(all);
    showToast(`Deleted profile: ${clean}`);
    return true;
  }

  function exportProfileJson(name) {
    const label = sanitizeName(name || state.assetName || 'studio_profile');
    const payload = {
      profileName: String(name || state.assetName || 'Studio Profile'),
      exportedAt: new Date().toISOString(),
      settings: getProfilePayload()
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `${label}_profile.json`,
      'application/json;charset=utf-8'
    );
    showToast(`Exported ${label}_profile.json`);
  }

  function importProfileJson(file, onSuccess) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const parsed = JSON.parse(e.target.result);
        const settings = parsed && parsed.settings ? parsed.settings : parsed;
        if (!applyProfilePayload(settings)) {
          showToast('Invalid profile JSON');
          return;
        }
        const name = parsed && parsed.profileName
          ? parsed.profileName
          : file.name.replace(/\.json$/i, '');
        const all = readAllProfiles();
        all[name] = getProfilePayload();
        writeAllProfiles(all);
        showToast(`Imported profile: ${name}`);
        if (typeof onSuccess === 'function') onSuccess(name);
      } catch (err) {
        console.error('importProfileJson error:', err);
        showToast('Failed to parse profile JSON');
      }
    };
    reader.readAsText(file);
  }

  return {
    $,
    state,
    clamp,
    sanitizeName,
    showToast,
    copyText,
    downloadFile,
    resetToneState,
    pushUndo,
    undo,
    redo,
    clearHistory,
    getProfilePayload,
    applyProfilePayload,
    listProfiles,
    saveProfile,
    loadProfile,
    deleteProfile,
    exportProfileJson,
    importProfileJson
  };
})();