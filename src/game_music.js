// ============================================================================
// NIGHT CITY SLAY // 8-BIT MULTI-TRACK MUSIC RUNTIME (src/game_music.js)
// Lightweight, self-contained Web Audio player for exported Audio Studio
// v1.0 / v1.1 .JSON tracks (32-step Song Sequencer slots, 4 synth lanes,
// 4-channel retro drums, insert & bus FX chains, CAP8 voice stealing).
//
// 10-Track Soundtrack Routing (assets/audio/music/):
//   * TITLE / BOARD                     -> watson_static_108B_Fm_CAP8.json
//   * HUB / Ripperdoc / Tension         -> sandevistan-burn_99B_Cm_CAP8.json
//   * Standard Combat (Watson/General)  -> zero-breach_136B_Gm_CAP8.json
//   * Tyger Claws Combat                -> tyger-chrome_122B_Dm_CAP8.json
//   * Japantown Raid / Assaults         -> japantown-raid_155B_Em_CAP8.json
//   * Arasaka / Konpeki Plaza (Heist)   -> arasaka-echo_88B_Bm_CAP8.json
//   * Boss & Elite Encounters           -> blackwall-spike_145B_Dm_CAP8.json
//   * Battle Victory                    -> neon-victory_136B_Em_CAP8.json + victory_fanfare bank
//   * Boss / Final Battle Victory       -> neon-victory_136B_Em_CAP8.json
//   * Flatline / Defeat Screen          -> static_defeat_88B_Cm_CAP8.json
//
// Live Topbar Sync: notifies subscribers via onStatusChange() whenever track,
// volume, mute, or play state updates so the top dev bar displays the active
// track name and stays synced with the topbar volume slider.
// ============================================================================
window.GameMusic = (() => {
  const AUDIO_BRIDGE_KEY = "ncs_audio_live_bridge";
  const PREFS_KEY = "ncs_game_music_prefs_v1";
  const NOTE_SEMITONES = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };

  const TRACK_LABELS = {
    "watson_static_108B_Fm_CAP8.json":     "WATSON STATIC",
    "sandevistan-burn_99B_Cm_CAP8.json":   "SANDEVISTAN BURN",
    "zero-breach_136B_Gm_CAP8.json":       "ZERO-BREACH",
    "tyger-chrome_122B_Dm_CAP8.json":      "TYGER-CHROME",
    "japantown-raid_155B_Em_CAP8.json":    "JAPANTOWN RAID",
    "arasaka-echo_88B_Bm_CAP8.json":       "ARASAKA ECHO",
    "blackwall-spike_145B_Dm_CAP8.json":   "BLACKWALL SPIKE",
    "neon-victory_136B_Em_CAP8.json":      "NEON VICTORY",
    "static_defeat_88B_Cm_CAP8.json":      "STATIC DEFEAT",
    "watson-ice_93B_Fm_CAP8.json":         "WATSON ICE"
  };

  const listeners = [];

  const state = {
    ctx: null,
    masterGain: null,
    limiter: null,
    reactiveFilter: null,
    crushDryGain: null,
    crushWetGain: null,
    crushShaper: null,
    crushTimerId: null,
    noiseBuffer: null,
    pulseWaveCache: {},
    reverbCache: {},
    trackCache: {},
    loadingMap: {},
    activeVoices: [],
    muted: false,
    volume: 0.56,
    ducked: false,
    unlocked: false,
    desiredFile: null,
    desiredMode: "explore",
    currentFile: null,
    currentTrack: null,
    procMode: "hybrid", // "hybrid" (default) | "proc" | "curated"
    lastProcContext: "combat",
    lastContextKey: null,
    lastProcMusicFiles: [],
    victoryFlip: 0,
    flatlineFlip: 0,
    lockedSeed: null,
    bpmMultiplier: 1.0,
    rhythmBoostTier: 0,
    glitchUntil: 0,
    musicBaseUrl: "./assets/audio/music/",
    manifestMusic: {
      title:            "watson_static_108B_Fm_CAP8.json",
      board:            "watson_static_108B_Fm_CAP8.json",
      hub:              "sandevistan-burn_99B_Cm_CAP8.json",
      combat:           "zero-breach_136B_Gm_CAP8.json",
      combat_tyger:     "tyger-chrome_122B_Dm_CAP8.json",
      combat_japantown: "japantown-raid_155B_Em_CAP8.json",
      combat_arasaka:   "arasaka-echo_88B_Bm_CAP8.json",
      boss:             "blackwall-spike_145B_Dm_CAP8.json",
      victory:          "neon-victory_136B_Em_CAP8.json",
      victory_boss:     "neon-victory_136B_Em_CAP8.json",
      flatline:         "static_defeat_88B_Cm_CAP8.json"
    }
  };

  const transport = {
    playing: false,
    songMode: true,
    currentSeqStep: 0,
    stepInSeq: 0,
    currentStep: 0,
    nextStepTime: 0,
    timerId: null,
    lookaheadMs: 30,
    scheduleAheadSec: 0.14,
    busNodes: null
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function noteToMidi(noteName) {
    const m = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(String(noteName || "C4").trim());
    if (!m) return 60;
    const key = m[1].toUpperCase() + (m[2] || "");
    const semi = NOTE_SEMITONES[key] != null ? NOTE_SEMITONES[key] : 0;
    const oct = parseInt(m[3], 10);
    return (oct + 1) * 12 + semi;
  }

  function midiToFreq(midi, octShift, detuneCents) {
    const shifted = midi + (octShift || 0) * 12;
    const hz = 440 * Math.pow(2, (shifted - 69) / 12);
    return detuneCents ? hz * Math.pow(2, detuneCents / 1200) : hz;
  }

  function isSlotNonEmpty(slot) {
    if (!slot || typeof slot !== "object") return false;
    if (Array.isArray(slot.drumSteps) && slot.drumSteps.length > 0) return true;
    if (slot.synthNotes && typeof slot.synthNotes === "object") {
      const keys = Object.keys(slot.synthNotes);
      for (let i = 0; i < keys.length; i++) {
        if (Array.isArray(slot.synthNotes[keys[i]]) && slot.synthNotes[keys[i]].length > 0) return true;
      }
    }
    return false;
  }

  function getSlotBars(slot, track) {
    const raw = (slot && slot.bars)
      ? slot.bars
      : ((track && track.header && track.header.loopBars) || 4);
    return clamp(Math.round(raw), 1, 16);
  }

  function formatTrackLabel(filename, trackObj) {
    if (trackObj && trackObj.proceduralMeta && trackObj.header && trackObj.header.title) {
      return String(trackObj.header.title).toUpperCase() + " [PROC]";
    }
    if (filename && TRACK_LABELS[filename]) return TRACK_LABELS[filename];
    if (trackObj && trackObj.header && trackObj.header.title) return String(trackObj.header.title).toUpperCase();
    if (!filename) return "READY";
    return String(filename)
      .replace(/\.json$/i, "")
      .replace(/_\d+B_[A-Za-z#]+_CAP\d+$/i, "")
      .replace(/[_-]+/g, " ")
      .toUpperCase();
  }

  function getDisplayTrackName() {
    const fn = state.currentFile || state.desiredFile;
    return formatTrackLabel(fn, state.currentTrack);
  }

  function notifyListeners() {
    const status = getStatus();
    for (let i = 0; i < listeners.length; i++) {
      try { listeners[i](status); } catch (_) {}
    }
  }

  function onStatusChange(fn) {
    if (typeof fn === "function") listeners.push(fn);
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (typeof p.muted === "boolean") state.muted = p.muted;
      if (typeof p.volume === "number") state.volume = clamp(p.volume, 0, 1);
      if (p.procMode === "hybrid" || p.procMode === "proc" || p.procMode === "curated") state.procMode = p.procMode;
    } catch (_) {}
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        muted: state.muted,
        volume: state.volume,
        procMode: state.procMode
      }));
    } catch (_) {}
  }

  function getTargetMasterGain() {
    if (state.muted) return 0;
    const modeScale = (state.desiredMode === "explore")
      ? ((state.currentTrack && state.currentTrack.reactiveHooks && state.currentTrack.reactiveHooks.intensity && state.currentTrack.reactiveHooks.intensity.exploreGain) || 0.78)
      : 1.0;
    const duckScale = state.ducked ? 0.55 : 1.0;
    return clamp(state.volume * modeScale * duckScale, 0, 1.0);
  }

  function applyGainSmooth() {
    if (!state.masterGain || !state.ctx) return;
    state.masterGain.gain.setTargetAtTime(getTargetMasterGain(), state.ctx.currentTime, 0.06);
  }

  function ensureContext() {
    if (!state.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      state.ctx = new AC();

      const rf = state.ctx.createBiquadFilter();
      rf.type = "lowpass";
      rf.frequency.value = 18000;
      rf.Q.value = 0.7;

      const mg = state.ctx.createGain();
      mg.gain.value = getTargetMasterGain();

      const lim = state.ctx.createDynamicsCompressor();
      lim.threshold.value = -1.8;
      lim.knee.value = 3;
      lim.ratio.value = 16;
      lim.attack.value = 0.002;
      lim.release.value = 0.09;

      const dryG = state.ctx.createGain();
      dryG.gain.value = 1.0;

      const crushShaper = state.ctx.createWaveShaper();
      crushShaper.curve = makeBitcrushCurve(0.45);
      const wetG = state.ctx.createGain();
      wetG.gain.value = 0.0;

      rf.connect(dryG);
      dryG.connect(mg);

      rf.connect(crushShaper);
      crushShaper.connect(wetG);
      wetG.connect(mg);

      mg.connect(lim);
      lim.connect(state.ctx.destination);

      state.reactiveFilter = rf;
      state.crushDryGain = dryG;
      state.crushWetGain = wetG;
      state.crushShaper = crushShaper;
      state.masterGain = mg;
      state.limiter = lim;
    }
    if (state.ctx.state === "suspended") {
      state.ctx.resume().catch(() => {});
    }
    state.unlocked = true;
    return state.ctx;
  }

  function getNoiseBuffer(ctx) {
    if (state.noiseBuffer && state.noiseBuffer.sampleRate === ctx.sampleRate) {
      return state.noiseBuffer;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lfsr = 0x7FFF;
    for (let i = 0; i < len; i++) {
      if ((i & 1) === 0) {
        const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
      }
      data[i] = (lfsr & 1) ? 0.85 : -0.85;
    }
    state.noiseBuffer = buf;
    return buf;
  }

  function getPulseWave(ctx, duty) {
    const d = clamp(duty != null ? duty : 0.5, 0.1, 0.9);
    const qDuty = Math.round(d * 8) / 8;
    if (Math.abs(qDuty - 0.5) < 0.02) return null;
    const key = "p_" + qDuty;
    if (state.pulseWaveCache[key]) return state.pulseWaveCache[key];
    const harmonics = 32;
    const real = new Float32Array(harmonics + 1);
    const imag = new Float32Array(harmonics + 1);
    for (let n = 1; n <= harmonics; n++) {
      real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * qDuty);
    }
    const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    state.pulseWaveCache[key] = wave;
    return wave;
  }

  function makeBitcrushCurve(amt) {
    const steps = Math.max(4, Math.round(36 - amt * 30));
    const n = 2048;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.round(x * steps) / steps;
    }
    return curve;
  }

  function makeDistortionCurve(amt) {
    const k = 4 + amt * 65;
    const n = 1024;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  function getReverbImpulse(ctx, seconds) {
    const key = "rev_" + Math.round(seconds * 100);
    if (state.reverbCache[key]) return state.reverbCache[key];
    const len = Math.max(1024, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    let seed = (4099 + Math.round(seconds * 100)) >>> 0;
    function rnd() {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 2.3) * 0.58;
      }
    }
    state.reverbCache[key] = buf;
    return buf;
  }

  function buildFxChain(ctx, fxChain, bpm) {
    const input = ctx.createGain();
    let tail = input;
    const fx = fxChain || {};
    const nodes = [input];

    if (fx.bitcrush && fx.bitcrush.on && fx.bitcrush.amt > 0.02) {
      const sh = ctx.createWaveShaper();
      sh.curve = makeBitcrushCurve(clamp(fx.bitcrush.amt, 0, 1));
      tail.connect(sh);
      tail = sh;
      nodes.push(sh);
    }

    if (fx.distortion && fx.distortion.on && fx.distortion.amt > 0.02) {
      const sh = ctx.createWaveShaper();
      sh.curve = makeDistortionCurve(clamp(fx.distortion.amt, 0, 1));
      sh.oversample = "2x";
      tail.connect(sh);
      tail = sh;
      nodes.push(sh);
    }

    if (fx.lowpass && fx.lowpass.on && fx.lowpass.amt > 0.02) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = clamp(12000 * Math.pow(0.07, clamp(fx.lowpass.amt, 0, 1)), 280, 16000);
      lp.Q.value = clamp((fx.lowpass.count || 1) * 1.15, 0.7, 6);
      tail.connect(lp);
      tail = lp;
      nodes.push(lp);
    }

    if (fx.phaser && fx.phaser.on && fx.phaser.amt > 0.02) {
      const stages = clamp(Math.round(fx.phaser.count || 2), 1, 6);
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const mix = ctx.createGain();
      dry.gain.value = 1 - fx.phaser.amt * 0.4;
      wet.gain.value = fx.phaser.amt * 0.55;
      tail.connect(dry);
      dry.connect(mix);
      let apTail = tail;
      for (let i = 0; i < stages; i++) {
        const ap = ctx.createBiquadFilter();
        ap.type = "allpass";
        ap.frequency.value = 380 + i * 340;
        ap.Q.value = 1.4;
        apTail.connect(ap);
        apTail = ap;
        nodes.push(ap);
      }
      apTail.connect(wet);
      wet.connect(mix);
      tail = mix;
      nodes.push(dry, wet, mix);
    }

    if (fx.flanger && fx.flanger.on && fx.flanger.amt > 0.02) {
      const d = ctx.createDelay(0.05);
      d.delayTime.value = 0.004 + fx.flanger.amt * 0.005;
      const wet = ctx.createGain();
      wet.gain.value = fx.flanger.amt * 0.45;
      const mix = ctx.createGain();
      tail.connect(mix);
      tail.connect(d);
      d.connect(wet);
      wet.connect(mix);
      tail = mix;
      nodes.push(d, wet, mix);
    }

    if (fx.delay && fx.delay.on && fx.delay.amt > 0.02) {
      const beatSec = 60 / clamp(bpm || 136, 60, 220);
      const taps = clamp(Math.round(fx.delay.count || 3), 1, 8);
      const d = ctx.createDelay(1.0);
      d.delayTime.value = clamp(beatSec * 0.375, 0.06, 0.48);
      const fb = ctx.createGain();
      fb.gain.value = clamp(0.16 + taps * 0.055, 0.14, 0.56);
      const wet = ctx.createGain();
      wet.gain.value = clamp(fx.delay.amt * 0.44, 0.05, 0.45);
      const mix = ctx.createGain();
      tail.connect(mix);
      tail.connect(d);
      d.connect(fb);
      fb.connect(d);
      d.connect(wet);
      wet.connect(mix);
      tail = mix;
      nodes.push(d, fb, wet, mix);
    }

    if (fx.reverb && fx.reverb.on && fx.reverb.amt > 0.02) {
      const sec = clamp(0.32 + (fx.reverb.count || 2) * 0.22, 0.3, 1.5);
      const conv = ctx.createConvolver();
      conv.buffer = getReverbImpulse(ctx, sec);
      const wet = ctx.createGain();
      wet.gain.value = clamp(fx.reverb.amt * 0.42, 0.05, 0.42);
      const mix = ctx.createGain();
      tail.connect(mix);
      tail.connect(conv);
      conv.connect(wet);
      wet.connect(mix);
      tail = mix;
      nodes.push(conv, wet, mix);
    }

    function dispose() {
      nodes.forEach(n => { try { n.disconnect(); } catch (_) {} });
    }

    return { input, output: tail, dispose };
  }

  function buildTrackBusGraph(ctx, track, dest) {
    const bpm = (track.header && track.header.bpm) || 136;
    const trackMaster = ctx.createGain();
    trackMaster.gain.value = clamp(
      (track.busFx && track.busFx.master && track.busFx.master.gain != null) ? track.busFx.master.gain : 0.9,
      0.1, 1.1
    );
    trackMaster.connect(dest);

    const synthBusFx = buildFxChain(ctx, track.busFx && track.busFx.synthBus, bpm);
    const drumBusFx = buildFxChain(ctx, track.busFx && track.busFx.drumBus, bpm);
    synthBusFx.output.connect(trackMaster);
    drumBusFx.output.connect(trackMaster);

    const laneFxMap = {};
    (track.synthLanes || []).forEach(lane => {
      const lfx = buildFxChain(ctx, lane.fxChain, bpm);
      lfx.output.connect(synthBusFx.input);
      laneFxMap[lane.laneId] = lfx;
    });

    const drumInsert = buildFxChain(ctx, track.drumBus && track.drumBus.fxChain, bpm);
    drumInsert.output.connect(drumBusFx.input);

    return {
      synthBusFx,
      drumBusFx,
      drumInsert,
      laneFxMap,
      trackMaster,
      dispose() {
        synthBusFx.dispose();
        drumBusFx.dispose();
        drumInsert.dispose();
        Object.values(laneFxMap).forEach(x => x.dispose());
        try { trackMaster.disconnect(); } catch (_) {}
      }
    };
  }

  function registerVoice(stopFn, endTime, capConfig) {
    if (!state.ctx) return;
    const now = state.ctx.currentTime;
    for (let i = state.activeVoices.length - 1; i >= 0; i--) {
      if (state.activeVoices[i].endTime <= now) state.activeVoices.splice(i, 1);
    }
    const cap = capConfig || { enabled: true, maxVoices: 8 };
    if (cap.enabled) {
      const maxV = clamp(cap.maxVoices || 8, 4, 32);
      while (state.activeVoices.length >= maxV) {
        const victim = state.activeVoices.shift();
        if (victim && victim.stop) {
          try { victim.stop(now); } catch (_) {}
        }
      }
    }
    state.activeVoices.push({ endTime, stop: stopFn });
  }

  function scheduleSynthNote(ctx, dest, opts) {
    const t0 = opts.time;
    const dur = Math.max(0.03, opts.durationSec || 0.2);
    const freq = clamp(opts.freqHz || 261.63, 24, 14000);
    const wave = opts.wave || "square";
    const vel = clamp((opts.vel != null ? opts.vel : 104) / 127, 0.05, 1.0);
    const laneGain = clamp(opts.gain != null ? opts.gain : 0.72, 0, 1.2);
    const adsr = opts.adsr || { attackMs: 8, decayMs: 120, sustain: 0.55, releaseMs: 110 };

    const atk = Math.max(0.002, (adsr.attackMs || 8) / 1000);
    const dec = Math.max(0.01, (adsr.decayMs || 120) / 1000);
    const sus = clamp(adsr.sustain != null ? adsr.sustain : 0.55, 0.02, 1.0);
    const rel = Math.max(0.015, (adsr.releaseMs || 110) / 1000);

    const peakGain = vel * laneGain * 0.40;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peakGain, t0 + atk);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0001, peakGain * sus), t0 + atk + dec);

    const noteOff = t0 + Math.max(dur, atk + 0.01);
    env.gain.setValueAtTime(Math.max(0.0001, peakGain * sus), noteOff);
    env.gain.exponentialRampToValueAtTime(0.0001, noteOff + rel);

    let outNode = env;
    if (ctx.createStereoPanner && opts.pan) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(opts.pan, -1, 1), t0);
      env.connect(panner);
      outNode = panner;
    }
    outNode.connect(dest);

    let src;
    if (wave === "noise") {
      src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(clamp(freq * 2.2, 180, 12000), t0);
      bp.Q.value = 3.2;
      src.connect(bp);
      bp.connect(env);
    } else {
      src = ctx.createOscillator();
      if (wave === "square" || wave === "pulse") {
        const pw = getPulseWave(ctx, opts.duty);
        if (pw) src.setPeriodicWave(pw);
        else src.type = "square";
      } else if (wave === "saw" || wave === "sawtooth") {
        src.type = "sawtooth";
      } else if (wave === "triangle" || wave === "tri") {
        src.type = "triangle";
      } else {
        src.type = "sine";
      }
      src.frequency.setValueAtTime(freq, t0);
      if (performance.now() < state.glitchUntil) {
        src.detune.setValueAtTime((Math.random() - 0.5) * 90, t0);
      }
      src.connect(env);
    }

    const endTime = noteOff + rel + 0.03;
    src.start(t0);
    src.stop(endTime);

    registerVoice(stopT => {
      try {
        env.gain.cancelScheduledValues(stopT);
        env.gain.setTargetAtTime(0.0001, stopT, 0.01);
        src.stop(stopT + 0.03);
      } catch (_) {}
    }, endTime, opts.capConfig);
  }

  function scheduleDrumHit(ctx, dest, channel, opts) {
    const t0 = opts.time;
    const vel = clamp((opts.vel != null ? opts.vel : 108) / 127, 0.08, 1.0);
    const accent = opts.accent ? 1.18 : 1.0;
    const cfg = opts.settings || {};
    const busGain = clamp(opts.busGain != null ? opts.busGain : 0.85, 0, 1.3);
    const chGain = clamp(cfg.gain != null ? cfg.gain : 0.85, 0, 1.3);
    const amp = vel * accent * busGain * chGain * 0.62;

    if (channel === "kick") {
      const tune = clamp(cfg.tuneHz || 56, 32, 130);
      const decay = clamp((cfg.decayMs || 160) / 1000, 0.05, 0.55);
      const punch = clamp(cfg.punch != null ? cfg.punch : 0.75, 0.1, 1.0);

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(tune * (2.2 + punch * 2.4), t0);
      osc.frequency.exponentialRampToValueAtTime(tune, t0 + 0.045);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, tune * 0.62), t0 + decay);
      g.gain.setValueAtTime(amp, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + decay + 0.02);

      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = "square";
      click.frequency.setValueAtTime(220 + punch * 260, t0);
      click.frequency.exponentialRampToValueAtTime(70, t0 + 0.018);
      cg.gain.setValueAtTime(amp * 0.35 * punch, t0);
      cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02);
      click.connect(cg);
      cg.connect(dest);
      click.start(t0);
      click.stop(t0 + 0.025);
      return;
    }

    if (channel === "snare") {
      const tune = clamp(cfg.tuneHz || 195, 100, 420);
      const decay = clamp((cfg.decayMs || 140) / 1000, 0.05, 0.45);
      const snappy = clamp(cfg.snappy != null ? cfg.snappy : 0.8, 0.1, 1.0);

      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(1100, t0);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(amp * snappy, t0);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(dest);
      noise.start(t0);
      noise.stop(t0 + decay + 0.02);

      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(tune * 1.45, t0);
      body.frequency.exponentialRampToValueAtTime(tune * 0.65, t0 + decay * 0.65);
      bg.gain.setValueAtTime(amp * 0.6, t0);
      bg.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 0.7);
      body.connect(bg);
      bg.connect(dest);
      body.start(t0);
      body.stop(t0 + decay + 0.02);
      return;
    }

    if (channel === "hats") {
      const tone = clamp(cfg.toneHz || 7800, 3000, 14000);
      const decay = clamp(((opts.accent ? (cfg.openDecayMs || 180) : (cfg.decayMs || 48))) / 1000, 0.02, 0.4);
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(tone, t0);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(amp * 0.72, t0);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(dest);
      noise.start(t0);
      noise.stop(t0 + decay + 0.02);
      return;
    }

    // Cymbal
    const tone = clamp(cfg.toneHz || 5200, 2200, 12000);
    const decay = clamp((cfg.decayMs || 360) / 1000, 0.1, 1.2);
    const metal = clamp(cfg.metal != null ? cfg.metal : 0.7, 0.1, 1.0);
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(tone, t0);
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.65, t0);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    noise.start(t0);
    noise.stop(t0 + decay + 0.03);

    [1.0, 1.47, 1.93].forEach(r => {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(clamp((tone * 0.16) * r, 300, 6000), t0);
      og.gain.setValueAtTime(amp * 0.14 * metal, t0);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 0.75);
      osc.connect(og);
      og.connect(dest);
      osc.start(t0);
      osc.stop(t0 + decay + 0.03);
    });
  }

  function scheduleTrackStep(ctx, track, busGraph, stepIdx, timeSec, slotData, effBpm) {
    const stepDurSec = (60 / effBpm) / 4;
    const slotBars = getSlotBars(slotData, track);
    const localSteps = Math.max(16, slotBars * 16);
    const localStep = ((Math.round(stepIdx) % localSteps) + localSteps) % localSteps;

    const lanes = track.synthLanes || [];
    const anySolo = lanes.some(l => l.solo) || (track.drumBus && track.drumBus.solo);
    const capConfig = track.hardwareCap || { enabled: true, maxVoices: 8 };

    for (let i = 0; i < lanes.length; i++) {
      const lane = lanes[i];
      if (lane.mute) continue;
      if (anySolo && !lane.solo) continue;
      const dest = (busGraph.laneFxMap && busGraph.laneFxMap[lane.laneId])
        ? busGraph.laneFxMap[lane.laneId].input
        : busGraph.synthBusFx.input;

      const laneNotes = (slotData && slotData.synthNotes)
        ? (slotData.synthNotes[lane.laneId] || [])
        : (lane.notes || []);

      for (let n = 0; n < laneNotes.length; n++) {
        const note = laneNotes[n];
        if (Math.round(note.step) !== localStep) continue;
        const baseMidi = noteToMidi(note.pitch);
        const totalOct = (lane.octaveOffset || 0) + (note.octShift || 0);
        const freq = midiToFreq(baseMidi, totalOct, 0);
        const durSec = Math.max(0.04, (note.durSteps || 1) * stepDurSec * 0.94);

        scheduleSynthNote(ctx, dest, {
          time: timeSec,
          freqHz: freq,
          durationSec: durSec,
          wave: lane.wave,
          duty: lane.duty,
          vel: note.vel != null ? note.vel : 104,
          gain: lane.gain,
          pan: lane.pan,
          adsr: lane.adsr,
          capConfig
        });
      }
    }

    const db = track.drumBus;
    if (db && !db.mute && (!anySolo || db.solo)) {
      const chSettings = db.channelSettings || {};
      const drumSteps = (slotData && Array.isArray(slotData.drumSteps))
        ? slotData.drumSteps
        : (db.steps || []);

      for (let d = 0; d < drumSteps.length; d++) {
        const hit = drumSteps[d];
        if (Math.round(hit.step) !== localStep) continue;
        const sc = chSettings[hit.ch] || {};
        if (sc.mute) continue;
        scheduleDrumHit(ctx, busGraph.drumInsert.input, hit.ch, {
          time: timeSec,
          vel: hit.vel != null ? hit.vel : 108,
          accent: !!hit.accent,
          busGain: db.gain,
          settings: sc
        });
      }
    }
  }

  function schedulerTick() {
    if (!transport.playing || !state.currentTrack || !state.ctx || !transport.busNodes) return;
    const track = state.currentTrack;
    const hasTopNotes = Array.isArray(track.synthLanes) && track.synthLanes.some(l => Array.isArray(l.notes) && l.notes.length > 0);
    const seq = track.sequencer && Array.isArray(track.sequencer.slots) && (track.sequencer.enabled || !hasTopNotes)
      ? track.sequencer
      : null;

    const baseBpm = clamp((track.header && track.header.bpm) || 136, 60, 220);
    const rhythmBpmMul = state.rhythmBoostTier >= 3 ? 1.05 : (state.rhythmBoostTier === 2 ? 1.025 : 1.0);
    const effBpm = clamp(baseBpm * state.bpmMultiplier * rhythmBpmMul, 60, 240);
    const stepDurSec = (60 / effBpm) / 4;

    while (transport.nextStepTime < state.ctx.currentTime + transport.scheduleAheadSec) {
      const runTime = transport.nextStepTime;

      if (seq && transport.songMode) {
        let slotData = seq.slots[transport.currentSeqStep];
        if (!isSlotNonEmpty(slotData) && transport.currentSeqStep > 0) {
          transport.currentSeqStep = 0;
          transport.stepInSeq = 0;
          slotData = seq.slots[0];
        }
        const slotBars = getSlotBars(slotData, track);
        const slotTotalSteps = Math.max(16, slotBars * 16);
        if (transport.stepInSeq >= slotTotalSteps) transport.stepInSeq = 0;

        if (isSlotNonEmpty(slotData)) {
          scheduleTrackStep(state.ctx, track, transport.busNodes, transport.stepInSeq, runTime, slotData, effBpm);
        }

        transport.stepInSeq++;
        if (transport.stepInSeq >= slotTotalSteps) {
          transport.stepInSeq = 0;
          const nextIdx = (transport.currentSeqStep + 1) % seq.slots.length;
          transport.currentSeqStep = isSlotNonEmpty(seq.slots[nextIdx]) ? nextIdx : 0;
        }
      } else {
        const loopSteps = Math.max(16, getSlotBars(null, track) * 16);
        const local = transport.currentStep % loopSteps;
        scheduleTrackStep(state.ctx, track, transport.busNodes, local, runTime, null, effBpm);
        transport.currentStep = (local + 1) % loopSteps;
      }

      transport.nextStepTime += stepDurSec;
    }
  }

  function stop() {
    transport.playing = false;
    if (transport.timerId) {
      clearInterval(transport.timerId);
      transport.timerId = null;
    }
    if (transport.busNodes) {
      transport.busNodes.dispose();
      transport.busNodes = null;
    }
    const now = state.ctx ? state.ctx.currentTime : 0;
    state.activeVoices.forEach(v => { try { v.stop(now); } catch (_) {} });
    state.activeVoices = [];
    notifyListeners();
  }

  function startTrackObject(track, labelFile) {
    if (!track) return false;
    stop();
    state.currentTrack = track;
    state.currentFile = labelFile || track.trackId || "custom_track";

    if (state.muted || !state.unlocked) {
      notifyListeners();
      return false;
    }
    const ctx = ensureContext();
    if (!ctx || !state.reactiveFilter) return false;

    const hasTopNotes = Array.isArray(track.synthLanes) && track.synthLanes.some(l => Array.isArray(l.notes) && l.notes.length > 0);
    const seq = track.sequencer && Array.isArray(track.sequencer.slots) && (track.sequencer.enabled || !hasTopNotes)
      ? track.sequencer
      : null;
    const hasSeqContent = !!(seq && seq.slots.some(isSlotNonEmpty));

    transport.songMode = hasSeqContent;
    transport.currentSeqStep = 0;
    transport.stepInSeq = 0;
    transport.currentStep = 0;
    transport.busNodes = buildTrackBusGraph(ctx, track, state.reactiveFilter);
    transport.nextStepTime = ctx.currentTime + 0.05;
    transport.playing = true;
    applyGainSmooth();

    transport.timerId = setInterval(schedulerTick, transport.lookaheadMs);
    schedulerTick();
    notifyListeners();
    return true;
  }

  async function fetchTrack(filename) {
    if (!filename) return null;
    if (state.trackCache[filename]) return state.trackCache[filename];
    if (state.loadingMap[filename]) return state.loadingMap[filename];

    const url = state.musicBaseUrl + encodeURIComponent(filename);
    const p = fetch(url)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && typeof data === "object") state.trackCache[filename] = data;
        delete state.loadingMap[filename];
        return data;
      })
      .catch(() => {
        delete state.loadingMap[filename];
        return null;
      });
    state.loadingMap[filename] = p;
    return p;
  }

  async function playFile(filename, modeLabel) {
    if (!filename) return false;
    state.desiredFile = filename;
    if (modeLabel) state.desiredMode = modeLabel;
    notifyListeners();

    if (state.currentFile === filename && transport.playing) {
      applyGainSmooth();
      return true;
    }

    const track = await fetchTrack(filename);
    if (!track || state.desiredFile !== filename) return false;
    return startTrackObject(track, filename);
  }

  function configureFromManifest(manifestObj) {
    if (!manifestObj || !manifestObj.audio) return;
    if (manifestObj.audio.musicBaseUrl) state.musicBaseUrl = manifestObj.audio.musicBaseUrl;
    if (manifestObj.audio.music && typeof manifestObj.audio.music === "object") {
      Object.assign(state.manifestMusic, manifestObj.audio.music);
    }
    if (state.manifestMusic.victory === "fractured_victory_150B_Am_CAP8.json") {
      state.manifestMusic.victory = "neon-victory_136B_Em_CAP8.json";
    }
    if (state.manifestMusic.victory_boss === "fractured_victory_150B_Am_CAP8.json") {
      state.manifestMusic.victory_boss = "neon-victory_136B_Em_CAP8.json";
    }
  }

  function resolveBattleProcContext(gameState) {
    const living = Array.isArray(gameState.enemies) ? gameState.enemies.filter(e => e && e.hp > 0) : [];
    const hasBossOrElite = living.some(e => e.tier === "BOSS" || e.tier === "ELITE");
    const isAct3 = (gameState.act || 1) >= 3;
    const isRaidDistrict = gameState.district === "Dogtown" || gameState.district === "Corpo Plaza";
    if (hasBossOrElite) {
      return { procCtx: (isAct3 ? "act3_raid" : "boss"), hasBossOrElite: true };
    }
    if (isAct3 && isRaidDistrict) {
      return { procCtx: "act3_raid", hasBossOrElite: false };
    }
    if (living.some(e => e.faction === "Voodoo Boys")) return { procCtx: "combat_voodoo", hasBossOrElite: false };
    if (living.some(e => e.faction === "Maelstrom")) return { procCtx: "combat_maelstrom", hasBossOrElite: false };
    if (living.some(e => e.faction === "Arasaka") || (gameState.active && gameState.active.quest && gameState.active.quest.id === "q4")) {
      return { procCtx: "combat_arasaka", hasBossOrElite: false };
    }
    if (living.some(e => e.faction === "Kang Tao")) return { procCtx: "combat_kang_tao", hasBossOrElite: false };
    if (living.some(e => e.faction === "Wraiths")) return { procCtx: "combat_wraiths", hasBossOrElite: false };
    if (living.some(e => e.faction === "6th Street")) return { procCtx: "combat_6th", hasBossOrElite: false };
    if (living.some(e => e.faction === "Animals")) return { procCtx: "combat_animals", hasBossOrElite: false };
    if (living.some(e => e.faction === "Valentinos")) return { procCtx: "combat_valentinos", hasBossOrElite: false };
    if (living.some(e => e.faction === "NCPD")) return { procCtx: "combat_ncpd", hasBossOrElite: false };
    if (living.some(e => e.faction === "BARGHEST")) return { procCtx: "combat_barghest", hasBossOrElite: false };
    if (gameState.district === "Japantown") return { procCtx: "combat_japantown", hasBossOrElite: false };
    if (living.some(e => e.faction === "Tyger Claws")) return { procCtx: "combat_tyger", hasBossOrElite: false };
    return { procCtx: "combat", hasBossOrElite: false };
  }

  function syncToState(gameState, manifestObj) {
    if (manifestObj) configureFromManifest(manifestObj);
    if (!gameState) return;

    const m = state.manifestMusic;
    let targetFile = m.title;
    let mode = "explore";

    if (gameState.phase === "BATTLE") {
      const living = Array.isArray(gameState.enemies) ? gameState.enemies.filter(e => e && e.hp > 0) : [];
      const hasBossOrElite = living.some(e => e.tier === "BOSS" || e.tier === "ELITE");
      mode = hasBossOrElite ? "boss" : "combat";

      if (gameState.battleTrackFile) {
        targetFile = gameState.battleTrackFile;
      } else if (hasBossOrElite) {
        targetFile = m.boss || m.combat;
      } else if (living.some(e => e.faction === "Arasaka") && m.combat_arasaka) {
        targetFile = m.combat_arasaka;
      } else if (gameState.district === "Japantown" && m.combat_japantown) {
        targetFile = m.combat_japantown;
      } else if (living.some(e => e.faction === "Tyger Claws") && m.combat_tyger) {
        targetFile = m.combat_tyger;
      } else {
        targetFile = m.combat;
      }

      const hpPct = (gameState.hp || 0) / Math.max(1, gameState.maxHp || 1);
      const boost = (state.currentTrack && state.currentTrack.reactiveHooks && state.currentTrack.reactiveHooks.intensity && state.currentTrack.reactiveHooks.intensity.hpCriticalBpmBoost) || 1.08;
      state.bpmMultiplier = hpPct < 0.35 ? boost : 1.0;
    } else if (gameState.phase === "VICTORY_SCREEN") {
      targetFile = m.victory_boss || m.victory || "neon-victory_136B_Em_CAP8.json";
      if (targetFile === "fractured_victory_150B_Am_CAP8.json") targetFile = "neon-victory_136B_Em_CAP8.json";
      mode = "victory";
      state.bpmMultiplier = 1.0;
    } else if (gameState.phase === "FLATLINE") {
      targetFile = m.flatline || m.title;
      mode = "flatline";
      state.bpmMultiplier = 1.0;
    } else {
      targetFile = (gameState.phase === "HUB") ? (m.hub || m.title) : (m.board || m.title);
      mode = "explore";
      state.bpmMultiplier = 1.0;
    }

    // Determine procedural context key for HYBRID / PROC modes (all 20 music & 19 drum banks)
    let procCtx = (gameState.act >= 3) ? "act3_explore" : "board";
    let isHeroTrack = (gameState.phase === "SPLASH" || gameState.phase === "TITLE");
    let useProcVictory = false;
    let useProcFlatline = false;

    if (gameState.phase === "BATTLE") {
      const info = resolveBattleProcContext(gameState);
      procCtx = info.procCtx;
      // Keep Hero curated boss track 50% of the time in hybrid (or alternate on boss battles so never repetitive)
      if (info.hasBossOrElite && state.procMode === "hybrid") {
        isHeroTrack = ((gameState.battleNonce || 0) % 2 === 1);
      }
    } else if (gameState.phase === "ACT_DONE" && (gameState.act || 1) >= 3) {
      procCtx = "ending";
    } else if (gameState.phase === "HUB") {
      procCtx = (gameState.act >= 3) ? "act3_explore" : "hub";
    } else if (gameState.phase === "VICTORY_SCREEN") {
      procCtx = "victory";
      const vicTag = "victory:" + (gameState.battleNonce || 0);
      if (state.procMode === "proc") {
        useProcVictory = true;
      } else if (state.procMode === "hybrid") {
        // Alternate Neon Victory & procedural Victory Fanfare bank across consecutive victories
        if (state.lastContextKey !== vicTag && state.lastContextKey !== ("curated:" + vicTag)) {
          state.victoryFlip = (state.victoryFlip || 0) + 1;
        }
        useProcVictory = (state.victoryFlip % 2 === 1);
        if (!useProcVictory) isHeroTrack = true;
      } else {
        isHeroTrack = true;
      }
    } else if (gameState.phase === "FLATLINE") {
      procCtx = "flatline";
      if (state.procMode === "proc") {
        useProcFlatline = true;
      } else if (state.procMode === "hybrid") {
        if (state.lastContextKey !== "flatline" && state.lastContextKey !== "curated:flatline") {
          state.flatlineFlip = (state.flatlineFlip || 0) + 1;
        }
        useProcFlatline = (state.flatlineFlip % 2 === 1);
        if (!useProcFlatline) isHeroTrack = true;
      } else {
        isHeroTrack = true;
      }
    }

    const useProc = !!window.MusicProc && (
      state.procMode === "proc" ||
      (state.procMode === "hybrid" && (!isHeroTrack || useProcVictory || useProcFlatline))
    );

    state.desiredMode = mode;
    if (useProc) {
      const battleKey = (gameState.battleNonce != null) ? ("n" + gameState.battleNonce) : ("b" + (gameState.battleIdx || 1));
      const sceneTag = (gameState.phase === "BATTLE")
        ? (procCtx + ":" + battleKey)
        : (gameState.phase === "VICTORY_SCREEN" ? ("victory:" + (gameState.battleNonce || 0)) : gameState.phase);
      state.lastProcContext = procCtx;
      if (sceneTag !== state.lastContextKey || !state.currentTrack || !state.currentTrack.proceduralMeta) {
        state.lastContextKey = sceneTag;
        playProcedural(procCtx, mode, { avoidFiles: state.lastProcMusicFiles });
      } else if (!transport.playing && state.unlocked && !state.muted) {
        startTrackObject(state.currentTrack, state.currentFile);
      } else {
        applyGainSmooth();
        notifyListeners();
      }
      return;
    }

    state.lastContextKey = (gameState.phase === "VICTORY_SCREEN")
      ? ("curated:victory:" + (gameState.battleNonce || 0))
      : (gameState.phase === "FLATLINE" ? "curated:flatline" : null);
    if (targetFile && (targetFile !== state.desiredFile || (!transport.playing && state.unlocked && !state.muted))) {
      playFile(targetFile, mode);
    } else {
      applyGainSmooth();
      notifyListeners();
    }
  }

  async function playProcedural(contextKey, modeLabel, opts) {
    if (!window.MusicProc) return false;
    const ctxKey = contextKey || state.lastProcContext || "combat";
    const o = Object.assign({}, opts || {});
    if (o.seed == null && state.lockedSeed != null) o.seed = state.lockedSeed;
    const reqTag = "proc:" + ctxKey + ":" + Date.now() + ":" + Math.floor(Math.random() * 999);
    state.desiredFile = reqTag;
    if (modeLabel) state.desiredMode = modeLabel;
    const track = await window.MusicProc.generateForContext(ctxKey, o);
    if (!track || state.desiredFile !== reqTag) return false;
    if (track.proceduralMeta && Array.isArray(track.proceduralMeta.musicFiles)) {
      state.lastProcMusicFiles = track.proceduralMeta.musicFiles.slice();
    }
    return startTrackObject(track, track.trackId);
  }

  function rerollProcedural(contextOverride, forcedGenreFile) {
    const ctxKey = contextOverride || state.lastProcContext || "combat";
    state.lastProcContext = ctxKey;
    return playProcedural(ctxKey, state.desiredMode || "combat", {
      seed: 1000 + Math.floor(Math.random() * 8999),
      forcedGenreFile: forcedGenreFile || null
    });
  }

  function setProcMode(mode) {
    if (mode !== "hybrid" && mode !== "proc" && mode !== "curated") return state.procMode;
    state.procMode = mode;
    state.lastContextKey = null;
    savePrefs();
    notifyListeners();
    if (window.state) syncToState(window.state);
    return state.procMode;
  }

  function getProcMode() {
    return state.procMode;
  }

  function setLockedSeed(seed) {
    state.lockedSeed = (seed === null || seed === "" || isNaN(Number(seed))) ? null : (Number(seed) >>> 0);
    notifyListeners();
    return state.lockedSeed;
  }

  function exportCurrentTrackJson() {
    if (!state.currentTrack || !window.MusicProc) return false;
    return window.MusicProc.exportTrackJson(state.currentTrack);
  }

  function setRhythmBoost(tier) {
    state.rhythmBoostTier = clamp(Math.round(tier || 0), 0, 3);
    if (state.reactiveFilter && state.ctx && !state.muted) {
      const now = state.ctx.currentTime;
      const targetHz = state.rhythmBoostTier >= 3 ? 20000 : (state.rhythmBoostTier >= 2 ? 18500 : 16000);
      try { state.reactiveFilter.frequency.setTargetAtTime(targetHz, now, 0.08); } catch (_) {}
    }
  }

  function triggerNetHackSweep() {
    if (!state.reactiveFilter || !state.ctx || state.muted) return;
    const now = state.ctx.currentTime;
    state.reactiveFilter.frequency.cancelScheduledValues(now);
    state.reactiveFilter.frequency.setValueAtTime(16000, now);
    state.reactiveFilter.frequency.exponentialRampToValueAtTime(1400, now + 0.14);
    state.reactiveFilter.frequency.exponentialRampToValueAtTime(18000, now + 0.72);
  }

  function triggerRelicGlitch(durationMs) {
    state.glitchUntil = performance.now() + (durationMs || 900);
  }

  // Low-HP Turn-Start Bitcrush: crushes the music for the first few notes when V is in the red (HP <= 30%),
  // scaling bitcrush depth & wet mix heavier as V gets closer to Flatline.
  function triggerLowHpBitcrush(hpPct) {
    if (state.muted || !state.ctx || !state.crushShaper || !state.crushWetGain || !state.crushDryGain) return false;
    const pct = clamp(Number(hpPct), 0, 1);
    if (pct > 0.32) return false;

    const severity = clamp((0.32 - pct) / 0.30, 0.16, 1.0);
    const crushAmt = clamp(0.28 + severity * 0.64, 0.25, 0.94);
    state.crushShaper.curve = makeBitcrushCurve(crushAmt);

    const bpm = (state.currentTrack && state.currentTrack.header && state.currentTrack.header.bpm) || 132;
    const beatSec = 60 / clamp(bpm * (state.bpmMultiplier || 1), 60, 220);
    // Crush for ~3-6 notes at turn start (scales up slightly closer to death)
    const holdSec = clamp(beatSec * (1.25 + severity * 1.45), 0.72, 1.95);
    const wetTarget = clamp(0.42 + severity * 0.52, 0.35, 0.95);
    const dryTarget = clamp(1.0 - wetTarget * 0.76, 0.16, 0.85);

    const now = state.ctx.currentTime;
    state.crushWetGain.gain.cancelScheduledValues(now);
    state.crushDryGain.gain.cancelScheduledValues(now);

    state.crushWetGain.gain.setValueAtTime(state.crushWetGain.gain.value, now);
    state.crushDryGain.gain.setValueAtTime(state.crushDryGain.gain.value, now);

    state.crushWetGain.gain.linearRampToValueAtTime(wetTarget, now + 0.04);
    state.crushDryGain.gain.linearRampToValueAtTime(dryTarget, now + 0.04);

    state.crushWetGain.gain.setValueAtTime(wetTarget, now + holdSec);
    state.crushDryGain.gain.setValueAtTime(dryTarget, now + holdSec);

    state.crushWetGain.gain.linearRampToValueAtTime(0.0, now + holdSec + 0.35);
    state.crushDryGain.gain.linearRampToValueAtTime(1.0, now + holdSec + 0.35);
    return true;
  }

  function setDucked(flag) {
    state.ducked = !!flag;
    applyGainSmooth();
  }

  function setMuted(flag) {
    state.muted = !!flag;
    savePrefs();
    if (state.muted) {
      stop();
    } else {
      ensureContext();
      if (state.currentTrack) startTrackObject(state.currentTrack, state.currentFile);
      else if (state.desiredFile) playFile(state.desiredFile, state.desiredMode);
      else notifyListeners();
    }
    return state.muted;
  }

  function toggleMute() {
    return setMuted(!state.muted);
  }

  function setVolume(v) {
    state.volume = clamp(Number(v), 0, 1);
    savePrefs();
    applyGainSmooth();
    notifyListeners();
    return state.volume;
  }

  function listManifestTracks() {
    return Object.assign({}, state.manifestMusic);
  }

  function getStatus() {
    return {
      muted: state.muted,
      volume: state.volume,
      playing: transport.playing,
      currentFile: state.currentFile || state.desiredFile,
      displayName: getDisplayTrackName(),
      desiredMode: state.desiredMode,
      bpmMultiplier: state.bpmMultiplier,
      unlocked: state.unlocked,
      procMode: state.procMode,
      isProcedural: !!(state.currentTrack && state.currentTrack.proceduralMeta),
      procSeed: (state.currentTrack && state.currentTrack.proceduralMeta) ? state.currentTrack.proceduralMeta.seed : null,
      lockedSeed: state.lockedSeed
    };
  }

  function checkLiveBridge() {
    try {
      const raw = localStorage.getItem(AUDIO_BRIDGE_KEY);
      if (!raw) return false;
      const msg = JSON.parse(raw);
      if (msg && msg.kind === "music" && msg.payload) {
        if (typeof window.logMsg === "function") {
          window.logMsg(">> AUDIO BRIDGE: Playing live Studio track [" + (msg.payload.trackId || "studio") + "]");
        }
        return startTrackObject(msg.payload, "studio_bridge_track");
      }
    } catch (_) {}
    return false;
  }

  function armAutoUnlock() {
    if (typeof window === "undefined") return;
    const unlock = () => {
      if (!state.unlocked) {
        ensureContext();
        if (!state.muted && !transport.playing) {
          if (state.currentTrack) startTrackObject(state.currentTrack, state.currentFile);
          else if (state.desiredFile) playFile(state.desiredFile, state.desiredMode);
        }
      }
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    window.addEventListener("storage", e => {
      if (e.key === AUDIO_BRIDGE_KEY) checkLiveBridge();
    });
  }

  loadPrefs();
  armAutoUnlock();

  return {
    configureFromManifest,
    syncToState,
    playFile,
    startTrackObject,
    stop,
    setMuted,
    toggleMute,
    setVolume,
    setDucked,
    setRhythmBoost,
    triggerNetHackSweep,
    triggerRelicGlitch,
    triggerLowHpBitcrush,
    listManifestTracks,
    getDisplayTrackName,
    getStatus,
    onStatusChange,
    checkLiveBridge,
    playProcedural,
    rerollProcedural,
    setProcMode,
    getProcMode,
    setLockedSeed,
    exportCurrentTrackJson
  };
})();
