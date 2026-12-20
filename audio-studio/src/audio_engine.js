// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — SYNTH & SEQUENCER ENGINE
// File 3: audio-studio/src/audio_engine.js
// Core Web Audio synthesizer & lookahead scheduler shared by live auditioning
// and OfflineAudioContext .WAV exports (zero drift between preview & render):
// - 8-bit polyphonic synth voices (square/pulse w/ duty, saw, triangle, sine, noise)
// - Hardware Voice Cap (4..32 voices) with oldest / quietest voice stealing
// - 4-channel retro drum synth (kick, snare, hats, cymbal)
// - SFX player: synth transients, WAV-import retro PCM, hybrid, Mut8 round-robin,
//   and Shock 35% quality-scaled chain arc pitch stepping
// - Lookahead multi-track sequencer (AudioContext.currentTime, 96 PPQ, 16th grid)
// - Live AnalyserNode waveform tap for the SFX top waveform viewer
// Depends on: audio-studio/src/audio_schema.js, audio-studio/src/fx_chain.js
// ============================================================================
window.NCS_AUDIO_ENGINE = (() => {
  const S = window.NCS_AUDIO_SCHEMA;
  const FX = window.NCS_FX_CHAIN;

  let liveCtx = null;
  let masterLimiter = null;
  let analyser = null;
  const noiseBufferCache = new WeakMap();
  const pulseWaveCache = new WeakMap();

  // Active live voices for Hardware Voice Cap & voice stealing
  const activeVoices = [];
  const mut8Counters = {}; // cueId -> round-robin index

  // Lookahead multi-track + 32-step Song Sequencer transport state
  const transport = {
    playing: false,
    trackRef: null,
    songMode: true,         // live mirror of seq.enabled (Song Mode vs. Single-Step Loop)
    slotOnlyLock: false,    // true only if caller forces single-slot audition
    currentSeqStep: 0,      // 0..31 (Seq Step 1..32)
    stepInSeq: 0,           // 16th-note step inside current sequence step (0..slotBars*16-1)
    currentStep: 0,         // Local grid step when Song Mode is OFF
    totalSteps: 64,
    nextStepTime: 0,
    timerId: null,
    lookaheadMs: 25,
    scheduleAheadSec: 0.12,
    onStepCallback: null,
    busNodes: null,
    reactiveState: {
      intensity: 'combat',
      statusMod: {}
    }
  };

  // --------------------------------------------------------------------------
  // CONTEXT, ANALYSER & WAVEFORM BUFFERS
  // --------------------------------------------------------------------------
  function ensureContext() {
    if (!liveCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      liveCtx = new AC();
      masterLimiter = FX.createMasterLimiter(liveCtx, 0.9);
      analyser = liveCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.72;
      masterLimiter.output.connect(analyser);
      analyser.connect(liveCtx.destination);
    }
    if (liveCtx.state === 'suspended') {
      liveCtx.resume().catch(() => {});
    }
    return liveCtx;
  }

  function getAnalyser() {
    ensureContext();
    return analyser;
  }

  function getNoiseBuffer(ctx) {
    if (noiseBufferCache.has(ctx)) return noiseBufferCache.get(ctx);
    const sr = ctx.sampleRate || 44100;
    const len = sr * 2;
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    // Retro 15-bit LFSR-style stepped white noise for authentic NES/GB grit
    let lfsr = 0x7FFF;
    for (let i = 0; i < len; i++) {
      if ((i & 1) === 0) {
        const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
      }
      data[i] = (lfsr & 1) ? 0.85 : -0.85;
    }
    noiseBufferCache.set(ctx, buf);
    return buf;
  }

  // Variable-duty NES/GB pulse PeriodicWave (duty 0.125, 0.25, 0.5, 0.75)
  function getPulseWave(ctx, duty) {
    const d = S.clamp(duty != null ? duty : 0.5, 0.1, 0.9);
    const qDuty = Math.round(d * 8) / 8;
    if (Math.abs(qDuty - 0.5) < 0.02) return null; // Native 'square' is 50% duty

    let map = pulseWaveCache.get(ctx);
    if (!map) {
      map = new Map();
      pulseWaveCache.set(ctx, map);
    }
    if (map.has(qDuty)) return map.get(qDuty);

    const harmonics = 32;
    const real = new Float32Array(harmonics + 1);
    const imag = new Float32Array(harmonics + 1);
    for (let n = 1; n <= harmonics; n++) {
      real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * qDuty);
      imag[n] = 0;
    }
    const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    map.set(qDuty, wave);
    return wave;
  }

  // --------------------------------------------------------------------------
  // POLYPHONY HARDWARE CAP & VOICE STEALING
  // --------------------------------------------------------------------------
  function registerVoice(ctx, stopFn, gainEstimate, endTime, capConfig) {
    if (ctx !== liveCtx) return; // Offline renders don't need live voice list cleanup
    const now = ctx.currentTime;
    for (let i = activeVoices.length - 1; i >= 0; i--) {
      if (activeVoices[i].endTime <= now) activeVoices.splice(i, 1);
    }

    const cap = capConfig || { enabled: true, maxVoices: 12, stealPolicy: 'oldest' };
    if (cap.enabled) {
      const maxV = S.clamp(cap.maxVoices || 12, 4, 32);
      while (activeVoices.length >= maxV) {
        let stealIdx = 0;
        if (cap.stealPolicy === 'quietest') {
          let minG = Infinity;
          for (let i = 0; i < activeVoices.length; i++) {
            if (activeVoices[i].gain < minG) {
              minG = activeVoices[i].gain;
              stealIdx = i;
            }
          }
        }
        const victim = activeVoices.splice(stealIdx, 1)[0];
        if (victim && victim.stop) {
          try { victim.stop(now); } catch (_) {}
        }
      }
    }

    activeVoices.push({
      startedAt: now,
      endTime: endTime,
      gain: gainEstimate || 0.5,
      stop: stopFn
    });
  }

  function getActiveVoiceCount() {
    if (!liveCtx) return 0;
    const now = liveCtx.currentTime;
    for (let i = activeVoices.length - 1; i >= 0; i--) {
      if (activeVoices[i].endTime <= now) activeVoices.splice(i, 1);
    }
    return activeVoices.length;
  }

  // --------------------------------------------------------------------------
  // 8-BIT SYNTH NOTE VOICE (LIVE & OFFLINE SAFE)
  // --------------------------------------------------------------------------
  function scheduleSynthNote(ctx, dest, opts) {
    const o = opts || {};
    const t0 = o.time != null ? o.time : ctx.currentTime;
    const dur = Math.max(0.03, o.durationSec || 0.25);
    const freq = S.clamp(o.freqHz || 261.63, 24, 14000);
    const wave = o.wave || 'square';
    const vel = S.clamp((o.vel != null ? o.vel : 100) / 127, 0.05, 1.0);
    const laneGain = S.clamp(o.gain != null ? o.gain : 0.72, 0, 1.2);
    const adsr = o.adsr || { attackMs: 8, decayMs: 120, sustain: 0.55, releaseMs: 110 };

    const atk = Math.max(0.002, (adsr.attackMs || 8) / 1000);
    const dec = Math.max(0.01, (adsr.decayMs || 120) / 1000);
    const sus = S.clamp(adsr.sustain != null ? adsr.sustain : 0.55, 0.02, 1.0);
    const rel = Math.max(0.015, (adsr.releaseMs || 110) / 1000);

    const peakGain = vel * laneGain * 0.42;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peakGain, t0 + atk);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0001, peakGain * sus), t0 + atk + dec);

    const noteOff = t0 + Math.max(dur, atk + 0.01);
    env.gain.setValueAtTime(Math.max(0.0001, peakGain * sus), noteOff);
    env.gain.exponentialRampToValueAtTime(0.0001, noteOff + rel);

    let outNode = env;
    if (ctx.createStereoPanner && o.pan) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(S.clamp(o.pan, -1, 1), t0);
      env.connect(panner);
      outNode = panner;
    }
    outNode.connect(dest);

    let src;
    if (wave === 'noise') {
      src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(S.clamp(freq * 2.2, 180, 12000), t0);
      bp.Q.value = 3.2;
      src.connect(bp);
      bp.connect(env);
    } else {
      src = ctx.createOscillator();
      if (wave === 'square' || wave === 'pulse') {
        const pw = getPulseWave(ctx, o.duty);
        if (pw) src.setPeriodicWave(pw);
        else src.type = 'square';
      } else if (wave === 'saw' || wave === 'sawtooth') {
        src.type = 'sawtooth';
      } else if (wave === 'triangle' || wave === 'tri') {
        src.type = 'triangle';
      } else {
        src.type = 'sine';
      }
      src.frequency.setValueAtTime(freq, t0);
      if (o.detuneCents) src.detune.setValueAtTime(o.detuneCents, t0);
      src.connect(env);
    }

    const endTime = noteOff + rel + 0.03;
    src.start(t0);
    src.stop(endTime);

    registerVoice(ctx, stopT => {
      try {
        env.gain.cancelScheduledValues(stopT);
        env.gain.setTargetAtTime(0.0001, stopT, 0.01);
        src.stop(stopT + 0.03);
      } catch (_) {}
    }, peakGain, endTime, o.capConfig);

    return endTime;
  }

  // --------------------------------------------------------------------------
  // 4-CHANNEL 8-BIT DRUM SYNTHESIZER (KICK, SNARE, HATS, CYMBAL)
  // --------------------------------------------------------------------------
  function scheduleDrumHit(ctx, dest, channel, opts) {
    const o = opts || {};
    const t0 = o.time != null ? o.time : ctx.currentTime;
    const vel = S.clamp((o.vel != null ? o.vel : 108) / 127, 0.08, 1.0);
    const accent = o.accent ? 1.2 : 1.0;
    const cfg = o.settings || {};
    const busGain = S.clamp(o.busGain != null ? o.busGain : 0.85, 0, 1.3);
    const chGain = S.clamp(cfg.gain != null ? cfg.gain : 0.85, 0, 1.3);
    const amp = vel * accent * busGain * chGain * 0.65;

    if (channel === 'kick') {
      const tune = S.clamp(cfg.tuneHz || 56, 32, 130);
      const decay = S.clamp((cfg.decayMs || 160) / 1000, 0.05, 0.55);
      const punch = S.clamp(cfg.punch != null ? cfg.punch : 0.75, 0.1, 1.0);

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(tune * (2.2 + punch * 2.4), t0);
      osc.frequency.exponentialRampToValueAtTime(tune, t0 + 0.045);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, tune * 0.62), t0 + decay);

      g.gain.setValueAtTime(amp, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + decay + 0.02);

      // Click transient for 8-bit knock
      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = 'square';
      click.frequency.setValueAtTime(220 + punch * 260, t0);
      click.frequency.exponentialRampToValueAtTime(70, t0 + 0.018);
      cg.gain.setValueAtTime(amp * 0.35 * punch, t0);
      cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02);
      click.connect(cg);
      cg.connect(dest);
      click.start(t0);
      click.stop(t0 + 0.025);
      return t0 + decay + 0.03;
    }

    if (channel === 'snare') {
      const tune = S.clamp(cfg.tuneHz || 195, 100, 420);
      const decay = S.clamp((cfg.decayMs || 140) / 1000, 0.05, 0.45);
      const snappy = S.clamp(cfg.snappy != null ? cfg.snappy : 0.8, 0.1, 1.0);

      // Noise snap
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1100, t0);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(amp * snappy, t0);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(dest);
      noise.start(t0);
      noise.stop(t0 + decay + 0.02);

      // Body tone
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(tune * 1.45, t0);
      body.frequency.exponentialRampToValueAtTime(tune * 0.65, t0 + decay * 0.65);
      bg.gain.setValueAtTime(amp * 0.6, t0);
      bg.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 0.7);
      body.connect(bg);
      bg.connect(dest);
      body.start(t0);
      body.stop(t0 + decay + 0.02);
      return t0 + decay + 0.03;
    }

    if (channel === 'hats') {
      const tone = S.clamp(cfg.toneHz || 7800, 3000, 14000);
      const decay = S.clamp(((o.accent ? (cfg.openDecayMs || 180) : (cfg.decayMs || 48))) / 1000, 0.02, 0.4);
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(tone, t0);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(amp * 0.72, t0);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(dest);
      noise.start(t0);
      noise.stop(t0 + decay + 0.02);
      return t0 + decay + 0.03;
    }

    // Cymbal (metallic square-ring + filtered noise shimmer)
    const tone = S.clamp(cfg.toneHz || 5200, 2200, 12000);
    const decay = S.clamp((cfg.decayMs || 360) / 1000, 0.1, 1.2);
    const metal = S.clamp(cfg.metal != null ? cfg.metal : 0.7, 0.1, 1.0);

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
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

    const ratios = [1.0, 1.47, 1.93];
    for (const r of ratios) {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(S.clamp((tone * 0.16) * r, 300, 6000), t0);
      og.gain.setValueAtTime(amp * 0.14 * metal, t0);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 0.75);
      osc.connect(og);
      og.connect(dest);
      osc.start(t0);
      osc.stop(t0 + decay + 0.03);
    }
    return t0 + decay + 0.04;
  }

  // --------------------------------------------------------------------------
  // SFX ENGINE (SYNTH, WAV-IMPORT, HYBRID, MUT8 VARIATIONS & SHOCK CHAIN ARC)
  // --------------------------------------------------------------------------
  function computeSfxVariantParams(cue, explicitVariantIdx) {
    const mut = cue.mut8Variants || {};
    if (!mut.enabled) {
      return { pitchCents: 0, filterShiftHz: 0, variantIndex: 0 };
    }
    const count = S.clamp(Math.round(mut.count || 4), 2, 8);
    let idx = explicitVariantIdx;
    if (idx === undefined || idx === null) {
      if (mut.mode === 'random') {
        idx = Math.floor(Math.random() * count);
      } else {
        const key = cue.cueId || 'sfx';
        idx = (mut8Counters[key] || 0) % count;
        mut8Counters[key] = idx + 1;
      }
    }
    const rng = S.createRng((mut.seed || 42) + idx * 131);
    const pitchJitter = S.clamp(mut.pitchJitterCents || 0, 0, 240);
    const filterJitter = S.clamp(mut.filterJitterHz || 0, 0, 2000);
    return {
      pitchCents: (rng() * 2 - 1) * pitchJitter,
      filterShiftHz: (rng() * 2 - 1) * filterJitter,
      variantIndex: idx
    };
  }

  function scheduleSfxCueOnContext(ctx, dest, cue, opts) {
    const o = opts || {};
    const t0 = o.time != null ? o.time : ctx.currentTime;
    const hopIndex = o.hopIndex || 0;
    const shockCfg = cue.reactiveHooks && cue.reactiveHooks.shockChain;
    const statusMap = cue.reactiveHooks && cue.reactiveHooks.statusMap;

    const variant = computeSfxVariantParams(cue, o.variantIndex);
    const chainSemitones = (shockCfg && shockCfg.enabled && hopIndex > 0)
      ? hopIndex * (shockCfg.pitchStepSemitones || 2)
      : 0;
    const chainGainMul = (shockCfg && shockCfg.enabled && hopIndex > 0)
      ? Math.pow(S.clamp(shockCfg.gainDecayPerHop || 0.85, 0.3, 1.0), hopIndex)
      : 1.0;

    const totalPitchCents = variant.pitchCents + chainSemitones * 100;
    const pitchRatio = Math.pow(2, totalPitchCents / 1200);
    const baseGain = S.clamp(cue.gain != null ? cue.gain : 0.85, 0.05, 1.3) * chainGainMul;

    const fxBuilt = FX.buildChain(ctx, cue.fxChain, {
      bpm: 136,
      startTime: t0,
      isSfx: true,
      statusMod: statusMap || {}
    });
    fxBuilt.output.connect(dest);

    let maxEnd = t0 + 0.1;

    // Optional WAV-Import retro PCM layer
    if ((cue.sourceMode === 'wav_import' || cue.sourceMode === 'hybrid') && cue.waveformImport && cue.waveformImport.pcmBase64) {
      const pcmBuf = FX.decodeRetroPcmToBuffer(ctx, cue.waveformImport);
      if (pcmBuf) {
        const src = ctx.createBufferSource();
        src.buffer = pcmBuf;
        src.playbackRate.setValueAtTime(S.clamp(pitchRatio, 0.25, 4.0), t0);
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(baseGain * (cue.sourceMode === 'hybrid' ? 0.72 : 0.95), t0);
        src.connect(wg);
        wg.connect(fxBuilt.input);
        src.start(t0);
        const endT = t0 + (pcmBuf.duration / Math.max(0.25, pitchRatio));
        if (endT > maxEnd) maxEnd = endT;
      }
    }

    // Synth transient envelope layer
    if (cue.sourceMode === 'synth' || cue.sourceMode === 'hybrid') {
      const envCfg = cue.synthEnvelope || {};
      const atk = Math.max(0.002, (envCfg.attackMs || 4) / 1000);
      const dec = Math.max(0.015, (envCfg.decayMs || 120) / 1000);
      const sus = S.clamp(envCfg.sustain != null ? envCfg.sustain : 0.2, 0.01, 1.0);
      const rel = Math.max(0.015, (envCfg.releaseMs || 90) / 1000);
      const totalEnvDur = atk + dec + rel;

      const envGain = ctx.createGain();
      const synthLevel = baseGain * (cue.sourceMode === 'hybrid' ? 0.6 : 0.85);
      envGain.gain.setValueAtTime(0.0001, t0);
      envGain.gain.linearRampToValueAtTime(synthLevel, t0 + atk);
      envGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, synthLevel * sus), t0 + atk + dec);
      envGain.gain.exponentialRampToValueAtTime(0.0001, t0 + totalEnvDur);

      let postFilter = envGain;
      if (Math.abs(variant.filterShiftHz) > 5) {
        const jf = ctx.createBiquadFilter();
        jf.type = 'lowpass';
        jf.frequency.setValueAtTime(S.clamp(6500 + variant.filterShiftHz, 500, 16000), t0);
        envGain.connect(jf);
        postFilter = jf;
      }
      postFilter.connect(fxBuilt.input);

      const pStart = S.clamp((envCfg.pitchStartHz || 520) * pitchRatio, 24, 14000);
      const pEnd = S.clamp((envCfg.pitchEndHz || 110) * pitchRatio, 24, 14000);
      const wave = envCfg.wave || 'square';

      if (wave === 'noise') {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = getNoiseBuffer(ctx);
        nSrc.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(S.clamp(pStart * 2.5, 160, 14000), t0);
        if (envCfg.pitchCurve === 'lin') bp.frequency.linearRampToValueAtTime(S.clamp(pEnd * 2.5, 160, 14000), t0 + atk + dec);
        else bp.frequency.exponentialRampToValueAtTime(S.clamp(pEnd * 2.5, 160, 14000), t0 + atk + dec);
        bp.Q.value = 1.6;
        nSrc.connect(bp);
        bp.connect(envGain);
        nSrc.start(t0);
        nSrc.stop(t0 + totalEnvDur + 0.03);
      } else {
        const osc = ctx.createOscillator();
        if (wave === 'square' || wave === 'pulse') {
          const pw = getPulseWave(ctx, envCfg.duty);
          if (pw) osc.setPeriodicWave(pw);
          else osc.type = 'square';
        } else if (wave === 'saw' || wave === 'sawtooth') {
          osc.type = 'sawtooth';
        } else if (wave === 'triangle' || wave === 'tri') {
          osc.type = 'triangle';
        } else {
          osc.type = 'sine';
        }

        osc.frequency.setValueAtTime(pStart, t0);
        if (Math.abs(pEnd - pStart) > 0.5) {
          if (envCfg.pitchCurve === 'lin') osc.frequency.linearRampToValueAtTime(pEnd, t0 + atk + dec);
          else osc.frequency.exponentialRampToValueAtTime(pEnd, t0 + atk + dec);
        }

        // Optional FM / Ring-Mod grit for EMP, Hack, & Blade clang
        if (envCfg.fmDepth > 0 && envCfg.fmFreqHz > 0) {
          const fmOsc = ctx.createOscillator();
          const fmGain = ctx.createGain();
          fmOsc.type = 'square';
          fmOsc.frequency.setValueAtTime(S.clamp(envCfg.fmFreqHz * pitchRatio, 10, 4000), t0);
          fmGain.gain.setValueAtTime(S.clamp(envCfg.fmDepth, 0, 2500), t0);
          fmOsc.connect(fmGain);
          fmGain.connect(osc.frequency);
          fmOsc.start(t0);
          fmOsc.stop(t0 + totalEnvDur + 0.03);
        }

        osc.connect(envGain);
        osc.start(t0);
        osc.stop(t0 + totalEnvDur + 0.03);
      }

      // Optional Polyphonic Micro-Layer (e.g. noise crack + triangle sub-drop)
      if (envCfg.subLayerWave && envCfg.subLayerWave !== 'none') {
        const subGain = ctx.createGain();
        const subAmt = S.clamp(envCfg.subLayerMix != null ? envCfg.subLayerMix : 0.35, 0.05, 1.0);
        subGain.gain.setValueAtTime(subAmt, t0);
        subGain.connect(envGain);
        if (envCfg.subLayerWave === 'noise') {
          const sn = ctx.createBufferSource();
          sn.buffer = getNoiseBuffer(ctx);
          sn.loop = true;
          sn.connect(subGain);
          sn.start(t0);
          sn.stop(t0 + totalEnvDur + 0.03);
        } else {
          const so = ctx.createOscillator();
          so.type = envCfg.subLayerWave === 'saw' ? 'sawtooth' : envCfg.subLayerWave;
          so.frequency.setValueAtTime(Math.max(28, pStart * 0.5), t0);
          so.frequency.exponentialRampToValueAtTime(Math.max(24, pEnd * 0.5), t0 + atk + dec);
          so.connect(subGain);
          so.start(t0);
          so.stop(t0 + totalEnvDur + 0.03);
        }
      }

      if (t0 + totalEnvDur > maxEnd) maxEnd = t0 + totalEnvDur;
    }

    const totalEnd = maxEnd + fxBuilt.tailSeconds + 0.05;
    if (ctx === liveCtx) {
      setTimeout(() => fxBuilt.dispose(), Math.ceil((totalEnd - t0) * 1000) + 120);
    }
    return { endTime: totalEnd, variantIndex: variant.variantIndex };
  }

  /**
   * Audition an SFX cue live (optionally demonstrating a Shock 35% Chain Arc sequence).
   */
  function playSfxCue(cue, opts) {
    const ctx = ensureContext();
    const o = opts || {};
    const now = ctx.currentTime + 0.01;
    const shockCfg = cue.reactiveHooks && cue.reactiveHooks.shockChain;

    if (o.previewShockChain && shockCfg && shockCfg.enabled) {
      const hops = S.clamp(Math.round(o.chainHops || 3), 1, shockCfg.maxChains || 5);
      let lastRes = null;
      for (let h = 0; h < hops; h++) {
        lastRes = scheduleSfxCueOnContext(ctx, masterLimiter.input, cue, {
          time: now + h * 0.13,
          hopIndex: h,
          variantIndex: o.variantIndex
        });
      }
      return lastRes;
    }

    return scheduleSfxCueOnContext(ctx, masterLimiter.input, cue, {
      time: now,
      hopIndex: o.hopIndex || 0,
      variantIndex: o.variantIndex
    });
  }

  // --------------------------------------------------------------------------
  // MULTI-TRACK + 32-STEP x 16-BAR SONG SEQUENCER (LIVE PLAYBACK)
  // --------------------------------------------------------------------------
  function buildTrackBusGraph(ctx, track, dest, startTime) {
    const synthBusFx = FX.buildChain(ctx, track.busFx && track.busFx.synthBus, {
      bpm: track.header.bpm,
      startTime,
      statusMod: {}
    });
    const drumBusFx = FX.buildChain(ctx, track.busFx && track.busFx.drumBus, {
      bpm: track.header.bpm,
      startTime,
      statusMod: {}
    });

    const laneFxMap = {};
    for (const lane of track.synthLanes) {
      const lfx = FX.buildChain(ctx, lane.fxChain, {
        bpm: track.header.bpm,
        startTime
      });
      lfx.output.connect(synthBusFx.input);
      laneFxMap[lane.laneId] = lfx;
    }

    const drumInsert = FX.buildChain(ctx, track.drumBus && track.drumBus.fxChain, {
      bpm: track.header.bpm,
      startTime
    });
    drumInsert.output.connect(drumBusFx.input);

    synthBusFx.output.connect(dest);
    drumBusFx.output.connect(dest);

    const maxTail = Math.max(
      synthBusFx.tailSeconds,
      drumBusFx.tailSeconds,
      drumInsert.tailSeconds,
      ...Object.values(laneFxMap).map(x => x.tailSeconds)
    );

    function dispose() {
      synthBusFx.dispose();
      drumBusFx.dispose();
      drumInsert.dispose();
      Object.values(laneFxMap).forEach(x => x.dispose());
    }

    return { synthBusFx, drumBusFx, drumInsert, laneFxMap, maxTail, dispose };
  }

  /**
   * Schedule all synth notes and drum hits for a single 16th-note step.
   * When `slotData` is provided (from Song Sequencer), reads notes/drums from
   * that sequence slot (wrapping cleanly across slot.bars up to 16 bars).
   */
  function scheduleTrackStep(ctx, track, busGraph, stepIdx, timeSec, slotData) {
    const bpm = S.clamp(track.header.bpm || 136, 60, 220);
    const stepDurSec = (60 / bpm) / 4; // 16th-note grid

    const slotBars = (slotData && slotData.bars)
      ? S.clamp(slotData.bars, 1, S.BARS_PER_SEQ_STEP)
      : S.clamp((track.header && track.header.loopBars) || 4, 1, S.BARS_PER_SEQ_STEP);
    const localSteps = Math.max(16, slotBars * 16);
    const localStep = ((Math.round(stepIdx) % localSteps) + localSteps) % localSteps;

    const anySolo = track.synthLanes.some(l => l.solo) || (track.drumBus && track.drumBus.solo);
    const capConfig = track.hardwareCap || { enabled: true, maxVoices: 8 };

    // Synth lanes
    for (const lane of track.synthLanes) {
      if (lane.mute) continue;
      if (anySolo && !lane.solo) continue;
      const dest = (busGraph.laneFxMap && busGraph.laneFxMap[lane.laneId])
        ? busGraph.laneFxMap[lane.laneId].input
        : busGraph.synthBusFx.input;

      const laneNotes = (slotData && slotData.synthNotes)
        ? (slotData.synthNotes[lane.laneId] || [])
        : (lane.notes || []);

      for (const note of laneNotes) {
        if (Math.round(note.step) !== localStep) continue;
        const baseMidi = S.noteToMidi(note.pitch);
        const totalOct = (lane.octaveOffset || 0) + (note.octShift || 0);
        const freq = S.midiToFreq(baseMidi, totalOct, 0);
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

    // 4-Channel Drum Bus
    const db = track.drumBus;
    if (db && !db.mute && (!anySolo || db.solo)) {
      const chSettings = db.channelSettings || {};
      const drumSteps = (slotData && Array.isArray(slotData.drumSteps))
        ? slotData.drumSteps
        : (db.steps || []);

      for (const hit of drumSteps) {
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
    return localStep;
  }

  function getSlotBars(slotData, track) {
    const raw = (slotData && slotData.bars)
      ? slotData.bars
      : ((track && track.header && track.header.loopBars) || 4);
    return S.clamp(Math.round(raw), 1, S.BARS_PER_SEQ_STEP);
  }

  function schedulerTick() {
    if (!transport.playing || !transport.trackRef || !liveCtx) return;
    const track = transport.trackRef;
    const seq = S.ensureTrackSequencer(track);
    const bpm = S.clamp(track.header.bpm || 136, 60, 220);
    const stepDurSec = (60 / bpm) / 4;

    // Dynamically honor live Song Mode checkbox toggles mid-playback
    const isSongMode = !!(seq && seq.enabled && !transport.slotOnlyLock);
    if (isSongMode !== transport.songMode) {
      if (isSongMode) {
        transport.currentSeqStep = seq ? seq.activeStep : 0;
        transport.stepInSeq = transport.currentStep;
      } else {
        const activeSteps = Math.max(16, getSlotBars(null, track) * 16);
        transport.currentStep = transport.stepInSeq % activeSteps;
      }
      transport.songMode = isSongMode;
    }

    while (transport.nextStepTime < liveCtx.currentTime + transport.scheduleAheadSec) {
      const runTime = transport.nextStepTime;
      let seqStepToRun = transport.currentSeqStep;
      let localStepToShow = transport.currentStep;
      let stepInSeqNow = transport.stepInSeq;
      let barsInSeqNow = getSlotBars(null, track);

      if (transport.songMode && seq) {
        // Fetch current sequence step (syncing active editor slot so edits play live)
        let slotData = (seqStepToRun === seq.activeStep)
          ? S.syncActiveSlotFromTrack(track)
          : seq.slots[seqStepToRun];

        // Empty sequence steps immediately wrap back to Step 1 (index 0)
        if (!S.isSlotNonEmpty(slotData) && seqStepToRun > 0) {
          seqStepToRun = 0;
          transport.currentSeqStep = 0;
          transport.stepInSeq = 0;
          stepInSeqNow = 0;
          slotData = (0 === seq.activeStep) ? S.syncActiveSlotFromTrack(track) : seq.slots[0];
        }

        // Play this sequence step's own bar count (e.g., 4 bars = 64 steps, up to 16 bars)
        barsInSeqNow = getSlotBars(slotData, track);
        const slotTotalSteps = Math.max(16, barsInSeqNow * 16);
        if (stepInSeqNow >= slotTotalSteps) {
          stepInSeqNow = stepInSeqNow % slotTotalSteps;
          transport.stepInSeq = stepInSeqNow;
        }

        if (S.isSlotNonEmpty(slotData)) {
          localStepToShow = scheduleTrackStep(liveCtx, track, transport.busNodes, stepInSeqNow, runTime, slotData);
        } else {
          localStepToShow = stepInSeqNow;
        }

        // Advance step within this sequence slot; once all its bars finish, move to next step!
        transport.stepInSeq++;
        if (transport.stepInSeq >= slotTotalSteps) {
          transport.stepInSeq = 0;
          const candidateNext = (transport.currentSeqStep + 1) % S.SEQ_STEPS;
          const nextSlot = (candidateNext === seq.activeStep)
            ? S.syncActiveSlotFromTrack(track)
            : seq.slots[candidateNext];
          // Empty next sequence step -> wrap back to Step 1 (index 0)
          transport.currentSeqStep = S.isSlotNonEmpty(nextSlot) ? candidateNext : 0;
        }
      } else {
        // Song Mode UNCHECKED: loop whichever song sequencer step is currently selected
        barsInSeqNow = getSlotBars(null, track);
        transport.totalSteps = Math.max(16, barsInSeqNow * 16);
        localStepToShow = transport.currentStep % transport.totalSteps;
        scheduleTrackStep(liveCtx, track, transport.busNodes, localStepToShow, runTime, null);
        transport.currentStep = (localStepToShow + 1) % transport.totalSteps;
        seqStepToRun = seq ? seq.activeStep : 0;
        stepInSeqNow = localStepToShow;
      }

      if (typeof transport.onStepCallback === 'function') {
        const delayMs = Math.max(0, (runTime - liveCtx.currentTime) * 1000);
        const cbStep = localStepToShow;
        const cbMeta = {
          seqStep: seqStepToRun,
          stepInSeq: stepInSeqNow,
          barInSeq: Math.floor(stepInSeqNow / 16) + 1,
          barsInSeq: barsInSeqNow,
          songMode: transport.songMode
        };
        setTimeout(() => {
          if (transport.playing) transport.onStepCallback(cbStep, cbMeta);
        }, delayMs);
      }

      transport.nextStepTime += stepDurSec;
    }
  }

  function startTrack(track, startStep, onStep, opts) {
    stopTrack();
    const o = opts || {};
    const ctx = ensureContext();
    const seq = S.ensureTrackSequencer(track);
    if (seq) S.syncActiveSlotFromTrack(track);

    transport.trackRef = track;
    transport.slotOnlyLock = !!o.slotOnly;
    transport.songMode = !!(seq && seq.enabled && !o.slotOnly);
    transport.totalSteps = Math.max(16, getSlotBars(null, track) * 16);

    const initSeq = (o.startSeqStep !== undefined && o.startSeqStep !== null)
      ? S.clamp(o.startSeqStep, 0, S.SEQ_STEPS - 1)
      : (seq ? seq.activeStep : 0);

    // If starting Song Mode on an empty step > 0, jump back to Step 1 (0)
    if (transport.songMode && seq && initSeq > 0 && !S.isSlotNonEmpty(seq.slots[initSeq])) {
      transport.currentSeqStep = 0;
      transport.stepInSeq = 0;
    } else {
      transport.currentSeqStep = initSeq;
      const initSlot = seq ? seq.slots[initSeq] : null;
      const initSlotSteps = Math.max(16, getSlotBars(initSlot, track) * 16);
      transport.stepInSeq = S.clamp(startStep || 0, 0, initSlotSteps - 1);
    }

    transport.currentStep = S.clamp(startStep || 0, 0, transport.totalSteps - 1);
    transport.onStepCallback = onStep || null;
    transport.nextStepTime = ctx.currentTime + 0.04;
    transport.busNodes = buildTrackBusGraph(ctx, track, masterLimiter.input, transport.nextStepTime);
    transport.playing = true;
    transport.timerId = setInterval(schedulerTick, transport.lookaheadMs);
    schedulerTick();
  }

  function stopTrack() {
    transport.playing = false;
    if (transport.timerId) {
      clearInterval(transport.timerId);
      transport.timerId = null;
    }
    if (transport.busNodes) {
      transport.busNodes.dispose();
      transport.busNodes = null;
    }
  }

  function isPlaying() {
    return transport.playing;
  }

  function auditionNote(lane, pitchName, octShift) {
    const ctx = ensureContext();
    const baseMidi = S.noteToMidi(pitchName);
    const freq = S.midiToFreq(baseMidi, (lane.octaveOffset || 0) + (octShift || 0), 0);
    const lfx = FX.buildChain(ctx, lane.fxChain, { startTime: ctx.currentTime });
    lfx.output.connect(masterLimiter.input);
    const endT = scheduleSynthNote(ctx, lfx.input, {
      time: ctx.currentTime + 0.005,
      freqHz: freq,
      durationSec: 0.24,
      wave: lane.wave,
      duty: lane.duty,
      vel: 110,
      gain: lane.gain,
      adsr: lane.adsr
    });
    setTimeout(() => lfx.dispose(), Math.ceil((endT - ctx.currentTime + lfx.tailSeconds) * 1000) + 120);
  }

  function auditionDrum(drumBus, channel) {
    const ctx = ensureContext();
    const dfx = FX.buildChain(ctx, drumBus && drumBus.fxChain, { startTime: ctx.currentTime });
    dfx.output.connect(masterLimiter.input);
    const sc = (drumBus && drumBus.channelSettings && drumBus.channelSettings[channel]) || {};
    const endT = scheduleDrumHit(ctx, dfx.input, channel, {
      time: ctx.currentTime + 0.005,
      vel: 115,
      accent: false,
      busGain: drumBus ? drumBus.gain : 0.85,
      settings: sc
    });
    setTimeout(() => dfx.dispose(), Math.ceil((endT - ctx.currentTime + dfx.tailSeconds) * 1000) + 120);
  }

  // --------------------------------------------------------------------------
  // OFFLINE RENDERERS (BIT-EXACT .WAV & WAVEFORM VIEWER)
  // --------------------------------------------------------------------------
  async function renderSfxToBuffer(cue, opts) {
    const o = opts || {};
    const sr = o.sampleRate || 44100;
    const envCfg = cue.synthEnvelope || {};
    const envDur = ((envCfg.attackMs || 4) + (envCfg.decayMs || 120) + (envCfg.releaseMs || 90)) / 1000;
    const wavDur = (cue.waveformImport && cue.waveformImport.durationMs) ? (cue.waveformImport.durationMs / 1000) : 0;
    const estDur = Math.max(0.25, envDur, wavDur) + (o.previewShockChain ? 0.65 : 0) + 1.4;
    const totalFrames = Math.ceil(sr * Math.min(8.0, estDur));

    const off = new OfflineAudioContext(2, totalFrames, sr);
    const lim = FX.createMasterLimiter(off, 0.92);
    lim.output.connect(off.destination);

    const shockCfg = cue.reactiveHooks && cue.reactiveHooks.shockChain;
    let endTime = 0.2;
    if (o.previewShockChain && shockCfg && shockCfg.enabled) {
      const hops = S.clamp(Math.round(o.chainHops || 3), 1, shockCfg.maxChains || 5);
      for (let h = 0; h < hops; h++) {
        const res = scheduleSfxCueOnContext(off, lim.input, cue, {
          time: 0.01 + h * 0.13,
          hopIndex: h,
          variantIndex: o.variantIndex != null ? o.variantIndex : 0
        });
        endTime = Math.max(endTime, res.endTime);
      }
    } else {
      const res = scheduleSfxCueOnContext(off, lim.input, cue, {
        time: 0.01,
        hopIndex: 0,
        variantIndex: o.variantIndex != null ? o.variantIndex : 0
      });
      endTime = res.endTime;
    }

    const rendered = await off.startRendering();
    const keepLen = Math.min(rendered.length, Math.max(Math.floor(sr * 0.12), Math.ceil(endTime * sr)));
    const trimmed = off.createBuffer(rendered.numberOfChannels, keepLen, sr);
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      trimmed.getChannelData(ch).set(rendered.getChannelData(ch).subarray(0, keepLen));
    }
    return trimmed;
  }

  async function renderTrackToBuffer(track, opts) {
    const o = opts || {};
    const sr = o.sampleRate || 44100;
    const bpm = S.clamp(track.header.bpm || 136, 60, 220);
    const stepDurSec = (60 / bpm) / 4;
    const seq = S.ensureTrackSequencer(track);
    if (seq) S.syncActiveSlotFromTrack(track);

    const useSongSeq = !!(seq && seq.enabled && !o.slotOnly);
    const tailSec = o.includeTail !== false ? 1.2 : 0.05;

    if (useSongSeq) {
      const chain = S.getPlayableSequenceChain(track);
      // Render each sequence step for its own bar length (e.g., 4 bars each), capped at 360s for mobile safety
      const slotPlans = chain.map(seqIdx => {
        const slotData = seq.slots[seqIdx];
        const steps = Math.max(16, getSlotBars(slotData, track) * 16);
        return { seqIdx, slotData, steps };
      });
      const rawSteps = slotPlans.reduce((sum, p) => sum + p.steps, 0);
      const maxSafeSteps = Math.floor(360 / stepDurSec);
      const totalSteps = Math.min(rawSteps, maxSafeSteps);
      const totalFrames = Math.ceil(sr * (totalSteps * stepDurSec + tailSec));

      const off = new OfflineAudioContext(2, totalFrames, sr);
      const lim = FX.createMasterLimiter(off, (track.busFx && track.busFx.master) ? track.busFx.master.gain : 0.9);
      lim.output.connect(off.destination);

      const busGraph = buildTrackBusGraph(off, track, lim.input, 0);
      let globalStep = 0;
      for (const plan of slotPlans) {
        for (let local = 0; local < plan.steps && globalStep < totalSteps; local++) {
          if (S.isSlotNonEmpty(plan.slotData)) {
            scheduleTrackStep(off, track, busGraph, local, 0.01 + globalStep * stepDurSec, plan.slotData);
          }
          globalStep++;
        }
      }
      return off.startRendering();
    }

    const totalSteps = Math.max(16, (track.header.loopBars || 4) * 16);
    const totalFrames = Math.ceil(sr * (totalSteps * stepDurSec + tailSec));
    const off = new OfflineAudioContext(2, totalFrames, sr);
    const lim = FX.createMasterLimiter(off, (track.busFx && track.busFx.master) ? track.busFx.master.gain : 0.9);
    lim.output.connect(off.destination);

    const busGraph = buildTrackBusGraph(off, track, lim.input, 0);
    for (let s = 0; s < totalSteps; s++) {
      scheduleTrackStep(off, track, busGraph, s, 0.01 + s * stepDurSec, null);
    }
    return off.startRendering();
  }

  return {
    ensureContext,
    getAnalyser,
    getActiveVoiceCount,
    playSfxCue,
    startTrack,
    stopTrack,
    isPlaying,
    auditionNote,
    auditionDrum,
    renderSfxToBuffer,
    renderTrackToBuffer
  };
})();
