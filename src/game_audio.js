// ============================================================================
// NIGHT CITY SLAY // RUNTIME 8-BIT POLYPHONIC SFX ENGINE (src/game_audio.js)
// Lightweight, drift-proof Web Audio player for the live game.
// - Loads all default presets from window.NCS_SFX_CATALOG automatically
// - Mirrors Audio Studio synthesis (variable-duty pulse, saw, tri, sine, 15-bit
//   LFSR noise, FM bursts, sub-layers, Mut8 round-robin/random jitter, Shock
//   35% chain-arc +2st hop stepping, and full insert FX chain)
// - Expandable & editable at runtime:
//     * GameAudio.registerCue(cueId, cueObj)
//     * GameAudio.registerBank(sfxBankJson)   (direct Audio Studio export!)
//     * GameAudio.loadExternalBank(url)
//     * GameAudio.mapEvent(eventName, cueId)
//     * Auto-listens to Audio Studio live bridge (localStorage: ncs_audio_live_bridge)
// Depends on: data/sfx_catalog.js (optional graceful fallback if omitted)
// ============================================================================
window.GameAudio = (() => {
  const AUDIO_BRIDGE_KEY = "ncs_audio_live_bridge";
  const PREFS_KEY = "ncs_game_audio_prefs_v1";
  const MAX_POLYPHONY = 12;

  const state = {
    ctx: null,
    masterGain: null,
    limiter: null,
    noiseBuffer: null,
    reverbCache: {},
    waveCache: {},
    cues: {},
    eventMap: {},
    categoryGains: {},
    roundRobinIdx: {},
    activeVoices: [],
    muted: false,
    masterVolume: 0.78,
    unlocked: false,
    bridgeCueCount: 0
  };

  // --------------------------------------------------------------------------
  // UTILITIES & SEEDED PRNG (Matches audio-studio/src/audio_schema.js)
  // --------------------------------------------------------------------------
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function createRng(seed) {
    let a = (Number(seed) || 1337) >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clone(obj) {
    return obj ? JSON.parse(JSON.stringify(obj)) : null;
  }

  // --------------------------------------------------------------------------
  // PREFS PERSISTENCE (Mute / Master Volume)
  // --------------------------------------------------------------------------
  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (typeof p.muted === "boolean") state.muted = p.muted;
      if (typeof p.masterVolume === "number") state.masterVolume = clamp(p.masterVolume, 0, 1);
    } catch (_) {}
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        muted: state.muted,
        masterVolume: state.masterVolume
      }));
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // CATALOG BOOTSTRAP & EXPANDABLE REGISTRY API
  // --------------------------------------------------------------------------
  function initFromCatalog() {
    const cat = window.NCS_SFX_CATALOG;
    if (!cat) return;
    if (cat.CATEGORY_GAINS) {
      Object.assign(state.categoryGains, cat.CATEGORY_GAINS);
    }
    if (cat.CUES) {
      Object.keys(cat.CUES).forEach(id => {
        state.cues[id] = clone(cat.CUES[id]);
      });
    }
    if (cat.EVENT_CUE_MAP) {
      Object.assign(state.eventMap, cat.EVENT_CUE_MAP);
    }
  }

  function registerCue(cueId, cueDef) {
    if (!cueId || !cueDef || typeof cueDef !== "object") return false;
    const copy = clone(cueDef);
    copy.cueId = cueId;
    state.cues[cueId] = copy;
    return true;
  }

  function registerBank(bankJson) {
    if (!bankJson || typeof bankJson !== "object") return 0;
    let count = 0;
    if (bankJson.cues && typeof bankJson.cues === "object") {
      Object.keys(bankJson.cues).forEach(id => {
        if (registerCue(id, bankJson.cues[id])) count++;
      });
    } else if (bankJson.cueId && (bankJson.synthEnvelope || bankJson.waveformImport)) {
      if (registerCue(bankJson.cueId, bankJson)) count++;
    }
    return count;
  }

  async function loadExternalBank(url) {
    try {
      const res = await fetch(url, { cache: "no-cache" });
      if (!res.ok) return 0;
      const json = await res.json();
      return registerBank(json);
    } catch (_) {
      return 0;
    }
  }

  function mapEvent(eventName, cueId) {
    if (!eventName || !cueId) return;
    state.eventMap[eventName] = cueId;
  }

  function listCues() {
    return Object.keys(state.cues);
  }

  function getCue(cueId) {
    return state.cues[cueId] || null;
  }

  // --------------------------------------------------------------------------
  // AUDIO STUDIO LIVE BRIDGE (localStorage: ncs_audio_live_bridge)
  // --------------------------------------------------------------------------
  function loadAudioStudioBridge() {
    try {
      const raw = localStorage.getItem(AUDIO_BRIDGE_KEY);
      if (!raw) { state.bridgeCueCount = 0; return 0; }
      const msg = JSON.parse(raw);
      if (!msg || typeof msg !== "object") return 0;
      if (msg.kind === "sfx" && msg.payload) {
        const added = registerBank(msg.payload);
        state.bridgeCueCount = added;
        return added;
      }
    } catch (_) {}
    return 0;
  }

  if (typeof window !== "undefined") {
    window.addEventListener("storage", e => {
      if (e.key === AUDIO_BRIDGE_KEY) {
        const count = loadAudioStudioBridge();
        if (count > 0 && typeof window.logMsg === "function") {
          window.logMsg(">> AUDIO BRIDGE: Loaded " + count + " live SFX cue(s) from Studio!");
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // WEB AUDIO CONTEXT, LIMITER & 8-BIT WAVEFORM GENERATORS
  // --------------------------------------------------------------------------
  function ensureContext() {
    if (!state.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      state.ctx = new AC();

      const lim = state.ctx.createDynamicsCompressor();
      lim.threshold.value = -1.5;
      lim.knee.value = 3;
      lim.ratio.value = 16;
      lim.attack.value = 0.002;
      lim.release.value = 0.08;

      const mg = state.ctx.createGain();
      mg.gain.value = state.muted ? 0 : state.masterVolume;

      mg.connect(lim);
      lim.connect(state.ctx.destination);

      state.masterGain = mg;
      state.limiter = lim;
    }
    if (state.ctx.state === "suspended") {
      state.ctx.resume().catch(() => {});
    }
    state.unlocked = true;
    return state.ctx;
  }

  function getLfsrNoiseBuffer(ctx) {
    if (state.noiseBuffer && state.noiseBuffer.sampleRate === ctx.sampleRate) {
      return state.noiseBuffer;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lfsr = 0x7FFF;
    let hold = 0;
    const stepSamples = Math.max(1, Math.round(ctx.sampleRate / 18000));
    for (let i = 0; i < len; i++) {
      if (i % stepSamples === 0) {
        const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
        hold = (lfsr & 1) ? 0.85 : -0.85;
      }
      data[i] = hold;
    }
    state.noiseBuffer = buf;
    return buf;
  }

  function getPulseWave(ctx, duty) {
    const key = "p_" + (Math.round((duty || 0.5) * 1000));
    if (state.waveCache[key]) return state.waveCache[key];
    const harmonics = 32;
    const real = new Float32Array(harmonics);
    const imag = new Float32Array(harmonics);
    const d = clamp(duty || 0.5, 0.08, 0.92);
    for (let n = 1; n < harmonics; n++) {
      imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * d);
    }
    const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    state.waveCache[key] = wave;
    return wave;
  }

  function createOsc(ctx, wave, duty, freqHz) {
    const osc = ctx.createOscillator();
    const w = String(wave || "square").toLowerCase();
    if (w === "square" || w === "pulse") {
      const d = clamp(duty != null ? duty : 0.5, 0.125, 0.875);
      if (Math.abs(d - 0.5) < 0.01) osc.type = "square";
      else osc.setPeriodicWave(getPulseWave(ctx, d));
    } else if (w === "saw" || w === "sawtooth") {
      osc.type = "sawtooth";
    } else if (w === "tri" || w === "triangle") {
      osc.type = "triangle";
    } else {
      osc.type = "sine";
    }
    osc.frequency.value = clamp(freqHz || 440, 24, 14000);
    return osc;
  }

  function decodeRetroPcmToBuffer(ctx, wfImport) {
    if (!wfImport || !wfImport.pcmBase64) return null;
    try {
      const bin = atob(wfImport.pcmBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const rate = wfImport.targetRate || 22050;
      const is16 = wfImport.bitDepth === 16;
      const sampleCount = is16 ? Math.floor(bytes.length / 2) : bytes.length;
      if (sampleCount <= 0) return null;
      const buf = ctx.createBuffer(1, sampleCount, rate);
      const ch = buf.getChannelData(0);
      if (is16) {
        const dv = new DataView(bytes.buffer);
        for (let i = 0; i < sampleCount; i++) ch[i] = dv.getInt16(i * 2, true) / 32768;
      } else {
        for (let i = 0; i < sampleCount; i++) ch[i] = (bytes[i] - 128) / 128;
      }
      return buf;
    } catch (_) {
      return null;
    }
  }

  // --------------------------------------------------------------------------
  // COMPACT INSERT FX CHAIN (Mirrors audio-studio/src/fx_chain.js)
  // --------------------------------------------------------------------------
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
    const rng = createRng(4099 + Math.round(seconds * 100));
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 2.4);
        data[i] = (rng() * 2 - 1) * decay * 0.65;
      }
    }
    state.reverbCache[key] = buf;
    return buf;
  }

  function buildInsertFx(ctx, fxChain, destination, filterJitterHz, statusMap) {
    const input = ctx.createGain();
    let tail = input;
    const fx = fxChain || {};

    // 1. Bitcrush
    if (fx.bitcrush && fx.bitcrush.on && fx.bitcrush.amt > 0.01) {
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeBitcrushCurve(clamp(fx.bitcrush.amt, 0, 1));
      tail.connect(shaper);
      tail = shaper;
    }

    // 2. Distortion / Overdrive (+ optional reactive overload boost)
    const ovdAmt = (fx.distortion && fx.distortion.on ? fx.distortion.amt : 0) +
      (statusMap && statusMap.overloadDistortion ? statusMap.overloadDistortion * 0.45 : 0);
    if (ovdAmt > 0.02) {
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeDistortionCurve(clamp(ovdAmt, 0, 1));
      shaper.oversample = "2x";
      tail.connect(shaper);
      tail = shaper;
    }

    // 3. Lowpass Filter (+ Mut8 filter jitter or Burn filter hook)
    const hasLp = (fx.lowpass && fx.lowpass.on) || (statusMap && statusMap.burnFilterHz > 0) || Math.abs(filterJitterHz || 0) > 10;
    if (hasLp) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      let baseHz = 9500;
      if (fx.lowpass && fx.lowpass.on) {
        baseHz = 11000 * Math.pow(0.06, clamp(fx.lowpass.amt, 0, 1));
      }
      if (statusMap && statusMap.burnFilterHz > 0) {
        baseHz = Math.min(baseHz, statusMap.burnFilterHz);
      }
      lp.frequency.value = clamp(baseHz + (filterJitterHz || 0), 220, 15000);
      lp.Q.value = (fx.lowpass && fx.lowpass.count) ? clamp(fx.lowpass.count * 1.4, 0.7, 7) : 1.0;
      tail.connect(lp);
      tail = lp;
    }

    // 4. Phaser (allpass cascade)
    if (fx.phaser && fx.phaser.on && fx.phaser.amt > 0.02) {
      const stages = clamp(Math.round(fx.phaser.count || 2), 1, 6);
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const mix = ctx.createGain();
      dry.gain.value = 1 - fx.phaser.amt * 0.45;
      wet.gain.value = fx.phaser.amt * 0.65;
      tail.connect(dry);
      dry.connect(mix);

      let apTail = tail;
      for (let i = 0; i < stages; i++) {
        const ap = ctx.createBiquadFilter();
        ap.type = "allpass";
        ap.frequency.value = 420 + i * 380;
        ap.Q.value = 1.6;
        apTail.connect(ap);
        apTail = ap;
      }
      apTail.connect(wet);
      wet.connect(mix);
      tail = mix;
    }

    // 5. Flanger (short modulated delay)
    if (fx.flanger && fx.flanger.on && fx.flanger.amt > 0.02) {
      const d = ctx.createDelay(0.05);
      d.delayTime.value = 0.004 + fx.flanger.amt * 0.006;
      const wet = ctx.createGain();
      wet.gain.value = fx.flanger.amt * 0.55;
      const mix = ctx.createGain();
      tail.connect(mix);
      tail.connect(d);
      d.connect(wet);
      wet.connect(mix);
      tail = mix;
    }

    // 6. Slapback / Echo Delay
    if (fx.delay && fx.delay.on && fx.delay.amt > 0.02) {
      const taps = clamp(Math.round(fx.delay.count || 2), 1, 6);
      const d = ctx.createDelay(0.5);
      d.delayTime.value = 0.075 + clamp(fx.delay.amt, 0, 1) * 0.065;
      const fb = ctx.createGain();
      fb.gain.value = clamp(0.18 + taps * 0.09, 0.15, 0.62);
      const wet = ctx.createGain();
      wet.gain.value = clamp(fx.delay.amt * 0.60, 0.08, 0.55);
      const mix = ctx.createGain();
      tail.connect(mix);
      tail.connect(d);
      d.connect(fb);
      fb.connect(d);
      d.connect(wet);
      wet.connect(mix);
      tail = mix;
    }

    // 7. Procedural Reverb
    if (fx.reverb && fx.reverb.on && fx.reverb.amt > 0.02) {
      const revLen = clamp(0.28 + (fx.reverb.count || 2) * 0.18, 0.25, 1.4);
      const conv = ctx.createConvolver();
      conv.buffer = getReverbImpulse(ctx, revLen);
      const wet = ctx.createGain();
      wet.gain.value = clamp(fx.reverb.amt * 0.55, 0.06, 0.52);
      const mix = ctx.createGain();
      tail.connect(mix);
      tail.connect(conv);
      conv.connect(wet);
      wet.connect(mix);
      tail = mix;
    }

    tail.connect(destination);
    return input;
  }

  // --------------------------------------------------------------------------
  // POLYPHONY VOICE CAP TRACKER (Mobile-Safe 12-Voice Ceiling)
  // --------------------------------------------------------------------------
  function registerVoice(stopFn, endTime) {
    const now = state.ctx ? state.ctx.currentTime : 0;
    state.activeVoices = state.activeVoices.filter(v => v.endTime > now);
    while (state.activeVoices.length >= MAX_POLYPHONY) {
      const oldest = state.activeVoices.shift();
      try { oldest.stop(); } catch (_) {}
    }
    state.activeVoices.push({ stop: stopFn, endTime: endTime });
  }

  // --------------------------------------------------------------------------
  // CORE CUE SYNTHESIS & PLAYBACK
  // --------------------------------------------------------------------------
  function playCue(cueId, opts) {
    if (state.muted) return false;
    const cue = state.cues[cueId];
    if (!cue) return false;
    const ctx = ensureContext();
    if (!ctx || !state.masterGain) return false;

    const o = opts || {};
    const now = ctx.currentTime + (o.delaySec || 0);
    const catGain = state.categoryGains[cue.category] != null ? state.categoryGains[cue.category] : 0.85;

    // Mut8 deterministic round-robin / random jitter
    let pitchCents = o.pitchCents || 0;
    let filterJitterHz = 0;
    const m8 = cue.mut8Variants;
    if (m8 && m8.enabled) {
      const count = Math.max(2, m8.count || 3);
      let idx = 0;
      if (m8.mode === "random") {
        idx = Math.floor(Math.random() * count);
      } else {
        idx = (state.roundRobinIdx[cueId] || 0) % count;
        state.roundRobinIdx[cueId] = idx + 1;
      }
      const rng = createRng((m8.seed || 42) + idx * 131);
      pitchCents += (rng() * 2 - 1) * (m8.pitchJitterCents || 0);
      filterJitterHz += (rng() * 2 - 1) * (m8.filterJitterHz || 0);
    }

    // Shock Chain Arc hop stepping (+2st per jump, 0.85^hop gain decay)
    let hopGainMult = 1.0;
    if (typeof o.chainHop === "number" && o.chainHop > 0) {
      const sc = (cue.reactiveHooks && cue.reactiveHooks.shockChain) || {};
      const stepSt = sc.pitchStepSemitones != null ? sc.pitchStepSemitones : 2;
      const decay = sc.gainDecayPerHop != null ? sc.gainDecayPerHop : 0.85;
      pitchCents += o.chainHop * stepSt * 100;
      hopGainMult = Math.pow(decay, o.chainHop);
    }

    const pitchMult = Math.pow(2, pitchCents / 1200);
    const totalGain = clamp((cue.gain != null ? cue.gain : 0.85) * catGain * hopGainMult * (o.gainScale || 1), 0.02, 1.15);

    const outBus = ctx.createGain();
    outBus.gain.value = totalGain;
    outBus.connect(state.masterGain);

    const statusMap = (cue.reactiveHooks && cue.reactiveHooks.statusMap) || {};
    let effectiveFx = cue.fxChain;
    const useCritDelay = !!(o.critDelay || cueId === "sfx_weapon_crit");
    if (useCritDelay) {
      effectiveFx = Object.assign({}, cue.fxChain || {}, {
        delay: { on: true, amt: 0.56, count: 3 }
      });
    }
    const fxInput = buildInsertFx(ctx, effectiveFx, outBus, filterJitterHz, statusMap);

    const mode = cue.sourceMode || "synth";
    const stopHandles = [];
    let maxEnd = now + 0.15;

    // A. WAV/PCM Import Playback (when sourceMode is wav_import or hybrid)
    if ((mode === "wav_import" || mode === "hybrid") && cue.waveformImport) {
      const buf = decodeRetroPcmToBuffer(ctx, cue.waveformImport);
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = clamp(pitchMult, 0.35, 3.0);
        src.connect(fxInput);
        src.start(now);
        const dur = buf.duration / src.playbackRate.value;
        maxEnd = Math.max(maxEnd, now + dur + 0.1);
        stopHandles.push(() => { try { src.stop(); } catch (_) {} });
      }
    }

    // B. 8-Bit Synth Transient Playback
    if ((mode === "synth" || mode === "hybrid" || !cue.waveformImport) && cue.synthEnvelope) {
      const e = cue.synthEnvelope;
      const atk = Math.max(0.001, (e.attackMs || 2) / 1000);
      const dec = Math.max(0.015, (e.decayMs || 100) / 1000);
      const rel = Math.max(0.015, (e.releaseMs || 60) / 1000);
      const sus = clamp(e.sustain != null ? e.sustain : 0.15, 0.01, 1.0);
      const totalDur = atk + dec + rel;
      const endT = now + totalDur + 0.04;
      maxEnd = Math.max(maxEnd, endT);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(1.0, now + atk);
      env.gain.exponentialRampToValueAtTime(Math.max(0.001, sus), now + atk + dec);
      env.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);
      env.connect(fxInput);

      const pStart = clamp((e.pitchStartHz || 440) * pitchMult, 28, 14000);
      const pEnd = clamp((e.pitchEndHz || pStart) * pitchMult, 24, 14000);

      // Primary voice (LFSR noise or oscillator)
      if (String(e.wave).toLowerCase() === "noise") {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = getLfsrNoiseBuffer(ctx);
        nSrc.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.Q.value = 1.1;
        bp.frequency.setValueAtTime(pStart, now);
        if (e.pitchCurve === "lin") bp.frequency.linearRampToValueAtTime(pEnd, now + atk + dec);
        else bp.frequency.exponentialRampToValueAtTime(Math.max(30, pEnd), now + atk + dec);
        nSrc.connect(bp);
        bp.connect(env);
        nSrc.start(now);
        nSrc.stop(endT);
        stopHandles.push(() => { try { nSrc.stop(); } catch (_) {} });
      } else {
        const osc = createOsc(ctx, e.wave, e.duty, pStart);
        osc.frequency.setValueAtTime(pStart, now);
        if (e.pitchCurve === "lin") osc.frequency.linearRampToValueAtTime(pEnd, now + atk + dec);
        else osc.frequency.exponentialRampToValueAtTime(Math.max(24, pEnd), now + atk + dec);

        // Optional FM / Ring-Mod transient burst
        if (e.fmDepth > 0 && e.fmFreqHz > 0) {
          const mod = ctx.createOscillator();
          mod.type = "square";
          mod.frequency.setValueAtTime(clamp(e.fmFreqHz * pitchMult, 8, 4000), now);
          const modGain = ctx.createGain();
          modGain.gain.setValueAtTime(e.fmDepth, now);
          modGain.gain.exponentialRampToValueAtTime(1, now + atk + dec);
          mod.connect(modGain);
          modGain.connect(osc.frequency);
          mod.start(now);
          mod.stop(endT);
          stopHandles.push(() => { try { mod.stop(); } catch (_) {} });
        }

        osc.connect(env);
        osc.start(now);
        osc.stop(endT);
        stopHandles.push(() => { try { osc.stop(); } catch (_) {} });
      }

      // Optional Polyphonic Sub-Layer
      if (e.subLayerWave && e.subLayerWave !== "none" && (e.subLayerMix || 0) > 0.02) {
        const subGain = ctx.createGain();
        subGain.gain.value = clamp(e.subLayerMix, 0, 0.9);
        subGain.connect(env);

        if (e.subLayerWave === "noise") {
          const sn = ctx.createBufferSource();
          sn.buffer = getLfsrNoiseBuffer(ctx);
          sn.loop = true;
          sn.connect(subGain);
          sn.start(now);
          sn.stop(endT);
          stopHandles.push(() => { try { sn.stop(); } catch (_) {} });
        } else {
          const subStart = clamp(pStart * 0.5, 28, 6000);
          const subEnd = clamp(pEnd * 0.5, 24, 6000);
          const subOsc = createOsc(ctx, e.subLayerWave, 0.5, subStart);
          subOsc.frequency.setValueAtTime(subStart, now);
          subOsc.frequency.exponentialRampToValueAtTime(Math.max(24, subEnd), now + atk + dec);
          subOsc.connect(subGain);
          subOsc.start(now);
          subOsc.stop(endT);
          stopHandles.push(() => { try { subOsc.stop(); } catch (_) {} });
        }
      }
    }

    registerVoice(() => stopHandles.forEach(fn => fn()), maxEnd + (useCritDelay ? 0.65 : 0.35));
    return true;
  }

  // --------------------------------------------------------------------------
  // SEMANTIC EVENT DISPATCHER (Used by engine.js, belt_items.js, enemy_ai.js)
  // --------------------------------------------------------------------------
  function playEvent(eventName, opts) {
    const cueId = state.eventMap[eventName] || state.cues[eventName] && eventName;
    if (!cueId) return false;
    return playCue(cueId, opts);
  }

  function playWeaponCard(card, isCrit, armorBroken) {
    if (!card) return;
    let ev = "weapon_firearm";
    if (card.actionFx === "blood" || card.weaponClass === "Edged") ev = "weapon_edged";
    else if (card.actionFx === "impact" || card.weaponClass === "Blunt") ev = "weapon_blunt";
    else if (card.actionFx === "shock") ev = "hack_short_circuit";
    else if ((card.hits || 1) > 1) ev = "weapon_smg";

    playEvent(ev, isCrit ? { critDelay: true } : undefined);
    if (isCrit) playEvent("weapon_crit", { delaySec: 0.045, critDelay: true });
    if (armorBroken) playEvent("armor_break", { delaySec: 0.08 });
  }

  function playQuickHack(hackName) {
    if (!hackName) return playEvent("hack_default");
    const slug = "hack_" + String(hackName).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    if (state.eventMap[slug]) return playEvent(slug);
    if (slug.indexOf("short_circuit") !== -1) return playEvent("hack_short_circuit");
    if (slug.indexOf("overheat") !== -1) return playEvent("hack_overheat");
    if (slug.indexOf("contagion") !== -1) return playEvent("hack_contagion");
    if (slug.indexOf("malfunction") !== -1) return playEvent("hack_malfunction");
    if (slug.indexOf("ping") !== -1) return playEvent("hack_ping");
    return playEvent("hack_default");
  }

  function setMuted(flag) {
    state.muted = !!flag;
    if (state.masterGain && state.ctx) {
      state.masterGain.gain.setTargetAtTime(state.muted ? 0 : state.masterVolume, state.ctx.currentTime, 0.015);
    }
    savePrefs();
    return state.muted;
  }

  function toggleMute() {
    return setMuted(!state.muted);
  }

  function setMasterVolume(vol) {
    state.masterVolume = clamp(Number(vol), 0, 1);
    if (state.masterGain && state.ctx && !state.muted) {
      state.masterGain.gain.setTargetAtTime(state.masterVolume, state.ctx.currentTime, 0.015);
    }
    savePrefs();
    return state.masterVolume;
  }

  function getStatus() {
    return {
      muted: state.muted,
      masterVolume: state.masterVolume,
      cueCount: Object.keys(state.cues).length,
      bridgeCueCount: state.bridgeCueCount,
      unlocked: state.unlocked
    };
  }

  // Unlock AudioContext cleanly on first user gesture (required by mobile browsers)
  function armAutoUnlock() {
    if (typeof window === "undefined") return;
    const unlock = () => {
      if (!state.unlocked && !state.muted) ensureContext();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
  }

  loadPrefs();
  initFromCatalog();
  loadAudioStudioBridge();
  armAutoUnlock();

  return {
    playCue,
    playEvent,
    playWeaponCard,
    playQuickHack,
    registerCue,
    registerBank,
    loadExternalBank,
    mapEvent,
    listCues,
    getCue,
    setMuted,
    toggleMute,
    setMasterVolume,
    getStatus,
    reloadBridge: loadAudioStudioBridge
  };
})();
