// ============================================================================
// NIGHT CITY SLAY // RUNTIME SAM VOICE & NARRATION ENGINE (src/game_voice.js)
// Auto-discovers voice banks from audio-studio/banks/voice/index.json so
// adding new voice profiles, enemy barks, or narration scripts requires zero
// edits to game JavaScript.
//
// Features:
//   - Auto-loads index.json, voices.json, lexicon.json & all listed cue banks
//   - Hierarchical Enemy Bark Resolver (Exact Unit -> Machine -> Faction -> Generic)
//   - Smart Cooldown & Probability Throttling so multi-hit sweeps never spam
//   - Sequential Ending Narration Queue with active line callback + GameMusic ducking
//   - Audio Studio Live Bridge (localStorage: ncs_audio_live_bridge)
//   - Independent Voice Volume, Mute, Enemy Barks & Narration toggles
// Depends on: src/vendor/samjs.js, src/sam_voice.js
// ============================================================================
window.GameVoice = (function () {
  const PREFS_KEY = "ncs_game_voice_prefs_v1";
  const AUDIO_BRIDGE_KEY = "ncs_audio_live_bridge";
  const BANK_BASE = "./audio-studio/banks/voice/";
  const GLOBAL_BARK_GAP_MS = 780;
  const COMIC_GAP_MS = 560;

  const state = {
    ctx: null,
    masterGain: null,
    limiter: null,
    muted: false,
    volume: 0.76,
    barksEnabled: true,
    narrationEnabled: true,
    loaded: false,
    bridgeActive: false,
    voices: {},        // voiceId -> normalized voice object
    lexicon: {},       // word -> pronunciation
    banks: [],         // [{ id, label, category, file, cues[] }]
    cuesByEvent: {},   // eventName -> cue[]
    cuesByEnding: {},  // endingId -> cue
    lastCueAt: {},     // cueId -> timestamp ms
    lastVariantIdx: {},// cueId -> last picked variant index (anti-repeat)
    lastAnyBarkAt: 0,
    lastComicAt: 0,
    activeBarkHandle: null,
    narrationToken: 0,
    activeNarrHandle: null,
    activeNarrTimer: null,
    listeners: []
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (typeof p.muted === "boolean") state.muted = p.muted;
      if (typeof p.volume === "number") state.volume = clamp(p.volume, 0, 1);
      if (typeof p.barksEnabled === "boolean") state.barksEnabled = p.barksEnabled;
      if (typeof p.narrationEnabled === "boolean") state.narrationEnabled = p.narrationEnabled;
    } catch (_) {}
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        muted: state.muted,
        volume: state.volume,
        barksEnabled: state.barksEnabled,
        narrationEnabled: state.narrationEnabled
      }));
    } catch (_) {}
  }

  function notifyListeners() {
    const snap = getStatus();
    state.listeners.forEach(fn => {
      try { fn(snap); } catch (_) {}
    });
  }

  function ensureContext() {
    if (!state.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      state.ctx = new AC();
      const lim = state.ctx.createDynamicsCompressor();
      lim.threshold.value = -2.0;
      lim.knee.value = 4.0;
      lim.ratio.value = 12.0;
      lim.attack.value = 0.002;
      lim.release.value = 0.08;

      const mg = state.ctx.createGain();
      mg.gain.value = state.muted ? 0 : state.volume;

      mg.connect(lim);
      lim.connect(state.ctx.destination);
      state.masterGain = mg;
      state.limiter = lim;
    }
    if (state.ctx.state === "suspended") {
      state.ctx.resume().catch(() => {});
    }
    return state.ctx;
  }

  // --------------------------------------------------------------------------
  // BANK REGISTRATION & AUTO-DISCOVERY
  // --------------------------------------------------------------------------
  function registerVoices(listOrMap) {
    const SV = window.SamVoice;
    if (!SV || !listOrMap) return;
    if (Array.isArray(listOrMap)) {
      listOrMap.forEach(v => {
        if (v && v.id) state.voices[v.id] = SV.normalizeVoice(v);
      });
    } else if (typeof listOrMap === "object") {
      Object.keys(listOrMap).forEach(k => {
        const v = listOrMap[k];
        if (v && typeof v === "object") {
          const id = v.id || k;
          state.voices[id] = SV.normalizeVoice(Object.assign({ id }, v));
        }
      });
    }
  }

  function registerLexicon(entries) {
    if (entries && typeof entries === "object") {
      Object.assign(state.lexicon, entries);
    }
  }

  function rebuildCueIndexes() {
    state.cuesByEvent = {};
    state.cuesByEnding = {};
    state.banks.forEach(bank => {
      (bank.cues || []).forEach(cue => {
        if (!cue) return;
        const ev = cue.event || "custom";
        if (!state.cuesByEvent[ev]) state.cuesByEvent[ev] = [];
        state.cuesByEvent[ev].push(cue);
        if (cue.endingId) {
          state.cuesByEnding[cue.endingId] = cue;
        }
      });
    });
  }

  function registerBank(bankObj) {
    if (!bankObj || !Array.isArray(bankObj.cues)) return;
    const id = bankObj.bankId || bankObj.id || ("bank_" + state.banks.length);
    const idx = state.banks.findIndex(b => b.id === id);
    const entry = {
      id: id,
      label: bankObj.label || id,
      category: bankObj.category || "enemy",
      file: bankObj.file || (id + ".json"),
      cues: bankObj.cues.slice()
    };
    if (idx !== -1) state.banks[idx] = entry;
    else state.banks.push(entry);
    rebuildCueIndexes();
  }

  function seedMinimalFallback() {
    if (Object.keys(state.voices).length) return;
    if (!window.SamVoice) return;
    registerVoices([
      window.SamVoice.DEFAULT_VOICE,
      { id: "gang_street", label: "Street Gang", role: "enemy", pitch: 66, speed: 60, mouth: 144, throat: 115, playbackRate: 1.04, jitterPct: 8, gain: 0.92 },
      { id: "boss_smasher", label: "Boss", role: "enemy", pitch: 112, speed: 74, mouth: 96, throat: 195, playbackRate: 0.84, jitterPct: 4, gain: 1.02 }
    ]);
  }

  async function fetchJsonSafe(url) {
    try {
      const res = await fetch(url + "?v=" + Date.now(), { cache: "no-cache" });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function loadAllBanks() {
    seedMinimalFallback();
    const index = await fetchJsonSafe(BANK_BASE + "index.json");
    if (!index) {
      loadLiveBridge();
      state.loaded = true;
      notifyListeners();
      return false;
    }

    const jobs = [];
    if (index.voices) {
      jobs.push(fetchJsonSafe(BANK_BASE + index.voices).then(d => {
        if (d && d.voices) registerVoices(d.voices);
      }));
    }
    if (index.lexicon) {
      jobs.push(fetchJsonSafe(BANK_BASE + index.lexicon).then(d => {
        if (d && d.entries) registerLexicon(d.entries);
      }));
    }
    if (Array.isArray(index.banks)) {
      index.banks.forEach(meta => {
        if (!meta || !meta.file) return;
        jobs.push(fetchJsonSafe(BANK_BASE + meta.file).then(d => {
          if (d) {
            d.file = meta.file;
            if (!d.bankId) d.bankId = meta.id;
            if (!d.label) d.label = meta.label;
            if (!d.category) d.category = meta.category;
            registerBank(d);
          }
        }));
      });
    }

    await Promise.all(jobs);
    loadLiveBridge();
    state.loaded = true;
    notifyListeners();
    return true;
  }

  // --------------------------------------------------------------------------
  // AUDIO STUDIO LIVE BRIDGE (localStorage: ncs_audio_live_bridge)
  // Supports both `msg.voice.payload` (exporters_audio.js) and `msg.kind==="voice"`
  // --------------------------------------------------------------------------
  function applyBridgePayload(payload) {
    if (!payload || typeof payload !== "object") return false;
    let applied = false;
    if (payload.voices) {
      registerVoices(payload.voices);
      applied = true;
    }
    if (payload.voice && payload.voice.id) {
      registerVoices([payload.voice]);
      applied = true;
    }
    if (payload.lexicon && typeof payload.lexicon === "object") {
      registerLexicon(payload.lexicon);
      applied = true;
    }
    if (Array.isArray(payload.banks)) {
      payload.banks.forEach(b => registerBank(b));
      applied = true;
    } else if (payload.bank && Array.isArray(payload.bank.cues)) {
      registerBank(payload.bank);
      applied = true;
    }
    if (window.SamVoice && applied) window.SamVoice.clearCache();
    if (payload.audition && payload.audition.text) {
      const v = payload.audition.voice || getVoice(payload.audition.voiceId);
      speakDirect(payload.audition.text, v, {
        phonetic: payload.audition.phonetic,
        bypassThrottle: true
      });
      applied = true;
    }
    if (applied) {
      state.bridgeActive = true;
      notifyListeners();
    }
    return applied;
  }

  function loadLiveBridge() {
    try {
      const raw = localStorage.getItem(AUDIO_BRIDGE_KEY);
      if (!raw) return false;
      const msg = JSON.parse(raw);
      if (!msg || typeof msg !== "object") return false;
      if (msg.voice && msg.voice.payload) {
        return applyBridgePayload(msg.voice.payload);
      }
      if (msg.kind === "voice" && msg.payload) {
        return applyBridgePayload(msg.payload);
      }
    } catch (_) {}
    return false;
  }

  if (typeof window !== "undefined") {
    window.addEventListener("storage", e => {
      if (e.key === AUDIO_BRIDGE_KEY) {
        if (loadLiveBridge() && typeof window.logMsg === "function") {
          window.logMsg(">> VOICE BRIDGE: Synced live SAM Voice profile/banks from Audio Studio!");
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // VOICE PLAYBACK & HIERARCHICAL ENEMY BARK RESOLVER
  // --------------------------------------------------------------------------
  function getVoice(voiceId) {
    if (voiceId && state.voices[voiceId]) return state.voices[voiceId];
    return state.voices.mikoshi_narrator || (window.SamVoice ? window.SamVoice.DEFAULT_VOICE : null);
  }

  function speakDirect(text, voiceOrId, opts) {
    if (state.muted || !window.SamVoice || !text) return null;
    const ctx = ensureContext();
    if (!ctx || !state.masterGain) return null;
    const voice = (typeof voiceOrId === "object" && voiceOrId) ? voiceOrId : getVoice(voiceOrId);
    const o = opts || {};
    if (ctx.state === "suspended") {
      let inner = null;
      let cancelled = false;
      ctx.resume().then(() => {
        if (cancelled || state.muted) {
          if (typeof o.onEnded === "function") o.onEnded();
          return;
        }
        inner = window.SamVoice.speakToBus(ctx, state.masterGain, text, voice, {
          lexicon: state.lexicon,
          phonetic: o.phonetic,
          gainScale: o.gainScale != null ? o.gainScale : 1.0,
          noJitter: !!o.noJitter,
          onEnded: o.onEnded
        });
        if (!inner && typeof o.onEnded === "function") o.onEnded();
      }).catch(() => {
        if (typeof o.onEnded === "function") o.onEnded();
      });
      return {
        stop: () => {
          cancelled = true;
          if (inner && typeof inner.stop === "function") inner.stop();
        }
      };
    }
    return window.SamVoice.speakToBus(ctx, state.masterGain, text, voice, {
      lexicon: state.lexicon,
      phonetic: o.phonetic,
      gainScale: o.gainScale != null ? o.gainScale : 1.0,
      noJitter: !!o.noJitter,
      onEnded: o.onEnded
    });
  }

  function scoreCueMatch(cue, ctx) {
    if (!cue) return -1;
    const c = ctx || {};
    const unitName = String(c.unit || (c.enemy && c.enemy.name) || "").toLowerCase();
    const faction = String(c.faction || (c.enemy && c.enemy.faction) || "").toLowerCase();
    const tier = String(c.tier || (c.enemy && c.enemy.tier) || "").toUpperCase();
    const isMach = (c.isMachine !== undefined)
      ? !!c.isMachine
      : !!(c.enemy && window.CombatRules && window.CombatRules.isMechanicalUnit(c.enemy));

    if (cue.unit) {
      const cu = String(cue.unit).toLowerCase();
      if (!unitName || (unitName !== cu && unitName.indexOf(cu) === -1)) return -1;
      return 120;
    }
    if (cue.tier) {
      const ct = String(cue.tier).toUpperCase();
      if (!tier || tier !== ct) return -1;
      if (cue.faction) {
        return (faction && String(cue.faction).toLowerCase() === faction) ? 95 : -1;
      }
      if (cue.isMachine === true) {
        return isMach ? 90 : -1;
      }
      return 65; // Tier-specific cue (ELITE / BOSS)
    }
    if (cue.isMachine === true) {
      return isMach ? 75 : -1;
    }
    if (cue.faction) {
      if (!faction || String(cue.faction).toLowerCase() !== faction) return -1;
      return 55;
    }
    return 15; // Generic fallback
  }

  function resolveCueForEvent(eventName, ctx) {
    const list = state.cuesByEvent[eventName];
    if (!Array.isArray(list) || !list.length) return null;
    let bestScore = -1;
    let bestList = [];
    for (let i = 0; i < list.length; i++) {
      const sc = scoreCueMatch(list[i], ctx);
      if (sc > bestScore) {
        bestScore = sc;
        bestList = [list[i]];
      } else if (sc === bestScore && sc >= 0) {
        bestList.push(list[i]);
      }
    }
    if (!bestList.length || bestScore < 0) return null;
    return bestList[Math.floor(Math.random() * bestList.length)];
  }

  function triggerEvent(eventName, ctx, opts) {
    const o = opts || {};
    if (state.muted || !state.barksEnabled || !window.SamVoice) return false;
    // Do not interrupt active ending narration with stray barks
    if (state.activeNarrHandle && !o.force) return false;

    const cue = resolveCueForEvent(eventName, ctx);
    if (!cue || !Array.isArray(cue.variants) || !cue.variants.length) return false;

    const now = performance.now();
    const isPriority = eventName === "boss_intro" || eventName === "elite_intro" || eventName === "boss_death" || eventName === "elite_death" || eventName === "player_flatline" || !!o.force;

    if (!isPriority) {
      if (now - state.lastAnyBarkAt < GLOBAL_BARK_GAP_MS) return false;
      const cd = cue.cooldownMs || 1200;
      if (state.lastCueAt[cue.id] && (now - state.lastCueAt[cue.id]) < cd) return false;
      const chance = cue.chance != null ? cue.chance : 0.6;
      if (Math.random() > chance) return false;
    }

    // Anti-repeat variant picker so consecutive barks never say the exact same line twice
    let vIdx = Math.floor(Math.random() * cue.variants.length);
    if (cue.variants.length > 1 && state.lastVariantIdx[cue.id] === vIdx) {
      vIdx = (vIdx + 1 + Math.floor(Math.random() * (cue.variants.length - 1))) % cue.variants.length;
    }
    state.lastVariantIdx[cue.id] = vIdx;
    const pick = cue.variants[vIdx];
    const text = (typeof pick === "string") ? pick : (pick && pick.text);
    const isPhonetic = (typeof pick === "object" && pick && pick.phonetic !== undefined) ? !!pick.phonetic : undefined;
    if (!text) return false;

    if (state.activeBarkHandle) {
      state.activeBarkHandle.stop();
      state.activeBarkHandle = null;
    }

    state.lastAnyBarkAt = now;
    state.lastCueAt[cue.id] = now;

    const handle = speakDirect(text, cue.voiceId, {
      phonetic: isPhonetic,
      gainScale: o.gainScale != null ? o.gainScale : 0.92,
      onEnded: () => {
        if (state.activeBarkHandle === handle) state.activeBarkHandle = null;
      }
    });
    state.activeBarkHandle = handle;
    return !!handle;
  }

  function triggerComicSfx(kind, opts) {
    const o = opts || {};
    if (state.muted || !state.barksEnabled || !window.SamVoice) return false;
    if (state.activeNarrHandle && !o.force) return false;
    const now = performance.now();
    if (!o.force && (now - state.lastComicAt) < COMIC_GAP_MS) return false;
    const evName = String(kind || "").indexOf("comic_") === 0 ? String(kind) : ("comic_" + String(kind || "firearm"));
    const cue = resolveCueForEvent(evName, {});
    if (!cue || !Array.isArray(cue.variants) || !cue.variants.length) return false;
    if (!o.force) {
      const chance = cue.chance != null ? cue.chance : 0.65;
      if (Math.random() > chance) return false;
    }
    let vIdx = Math.floor(Math.random() * cue.variants.length);
    if (cue.variants.length > 1 && state.lastVariantIdx[cue.id] === vIdx) {
      vIdx = (vIdx + 1) % cue.variants.length;
    }
    state.lastVariantIdx[cue.id] = vIdx;
    const pick = cue.variants[vIdx];
    const text = (typeof pick === "string") ? pick : (pick && pick.text);
    if (!text) return false;
    state.lastComicAt = now;
    const handle = speakDirect(text, cue.voiceId || "comic_fx_announcer", {
      gainScale: o.gainScale != null ? o.gainScale : 0.90
    });
    return !!handle;
  }

  // --------------------------------------------------------------------------
  // SEQUENTIAL ENDING NARRATION (WITH ACTIVE-LINE CALLBACK + BGM DUCKING)
  // --------------------------------------------------------------------------
  function stopNarration() {
    state.narrationToken++;
    if (state.activeNarrTimer) {
      clearTimeout(state.activeNarrTimer);
      state.activeNarrTimer = null;
    }
    if (state.activeNarrHandle) {
      state.activeNarrHandle.stop();
      state.activeNarrHandle = null;
    }
    if (window.GameMusic && typeof window.GameMusic.setDucked === "function") {
      window.GameMusic.setDucked(false);
    }
  }

  function narrateEnding(endDef, callbacks) {
    stopNarration();
    if (!endDef) return false;
    const cb = callbacks || {};
    const bankCue = state.cuesByEnding[endDef.id] || null;
    const displayLines = Array.isArray(endDef.terminalLines) ? endDef.terminalLines : [];
    const spokenLines = (bankCue && Array.isArray(bankCue.lines) && bankCue.lines.length)
      ? bankCue.lines
      : displayLines;
    const voiceId = (bankCue && bankCue.voiceId) ? bankCue.voiceId : "mikoshi_narrator";

    const total = Math.max(displayLines.length, spokenLines.length);
    if (!total) {
      if (typeof cb.onComplete === "function") cb.onComplete();
      return false;
    }

    const token = ++state.narrationToken;
    const canSpeak = !state.muted && state.narrationEnabled && !!window.SamVoice && typeof window.SamJs === "function";

    if (canSpeak && window.GameMusic && typeof window.GameMusic.setDucked === "function") {
      window.GameMusic.setDucked(true);
    }

    function step(idx) {
      if (token !== state.narrationToken) return;
      if (idx >= total) {
        state.activeNarrHandle = null;
        if (window.GameMusic && typeof window.GameMusic.setDucked === "function") {
          window.GameMusic.setDucked(false);
        }
        if (typeof cb.onComplete === "function") cb.onComplete();
        return;
      }

      if (typeof cb.onLineStart === "function") cb.onLineStart(idx, total);
      const lineText = spokenLines[idx] || displayLines[idx] || "";

      if (canSpeak && lineText) {
        const handle = speakDirect(lineText, voiceId, {
          gainScale: 1.0,
          noJitter: true,
          onEnded: () => {
            if (token !== state.narrationToken) return;
            state.activeNarrHandle = null;
            state.activeNarrTimer = setTimeout(() => step(idx + 1), 240);
          }
        });
        if (handle) {
          state.activeNarrHandle = handle;
          return;
        }
      }

      // Silent fallback cadence when Voice/Narration is muted so ending crossfade still runs cleanly
      const readMs = clamp(1050 + lineText.length * 24, 1200, 3200);
      state.activeNarrTimer = setTimeout(() => step(idx + 1), readMs);
    }

    // Brief 260ms beat so screen renders cleanly before first spoken line
    state.activeNarrTimer = setTimeout(() => step(0), 260);
    return true;
  }

  // --------------------------------------------------------------------------
  // SETTINGS API (Used by src/audio_modal.js & src/fx_lab.js)
  // --------------------------------------------------------------------------
  function setMuted(flag) {
    state.muted = !!flag;
    if (state.muted) {
      stopNarration();
      if (state.activeBarkHandle) { state.activeBarkHandle.stop(); state.activeBarkHandle = null; }
    }
    if (state.masterGain && state.ctx) {
      state.masterGain.gain.setTargetAtTime(state.muted ? 0 : state.volume, state.ctx.currentTime, 0.015);
    }
    savePrefs();
    notifyListeners();
    return state.muted;
  }

  function toggleMute() {
    return setMuted(!state.muted);
  }

  function setVolume(vol) {
    state.volume = clamp(Number(vol), 0, 1);
    if (state.masterGain && state.ctx && !state.muted) {
      state.masterGain.gain.setTargetAtTime(state.volume, state.ctx.currentTime, 0.015);
    }
    savePrefs();
    notifyListeners();
    return state.volume;
  }

  function setBarksEnabled(flag) {
    state.barksEnabled = !!flag;
    savePrefs();
    notifyListeners();
    return state.barksEnabled;
  }

  function setNarrationEnabled(flag) {
    state.narrationEnabled = !!flag;
    if (!state.narrationEnabled) stopNarration();
    savePrefs();
    notifyListeners();
    return state.narrationEnabled;
  }

  function onStatusChange(fn) {
    if (typeof fn === "function") state.listeners.push(fn);
  }

  function getStatus() {
    return {
      muted: state.muted,
      volume: state.volume,
      barksEnabled: state.barksEnabled,
      narrationEnabled: state.narrationEnabled,
      loaded: state.loaded,
      bridgeActive: state.bridgeActive,
      voiceCount: Object.keys(state.voices).length,
      bankCount: state.banks.length
    };
  }

  function listVoices() {
    return Object.keys(state.voices).map(k => state.voices[k]);
  }

  function listBanks() {
    return state.banks.slice();
  }

  loadPrefs();
  loadAllBanks();

  return {
    loadAllBanks,
    triggerEvent,
    triggerComicSfx,
    narrateEnding,
    stopNarration,
    speakDirect,
    getVoice,
    listVoices,
    listBanks,
    setMuted,
    toggleMute,
    setVolume,
    setBarksEnabled,
    setNarrationEnabled,
    onStatusChange,
    getStatus,
    reloadBridge: loadLiveBridge
  };
})();
