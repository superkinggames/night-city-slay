// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — SHARED WEB AUDIO FX CHAIN
// File 2: audio-studio/src/fx_chain.js
// Builds real-time AND OfflineAudioContext-safe insert & bus FX graphs so live
// auditioning and exported .WAV renders sound 100% identical.
// Supports: Bitcrush, Distortion/Overdrive, Lowpass, Phaser, Flanger, Delay,
// Reverb (procedural impulse response — zero external files), & Peak Limiter.
// Depends on: audio-studio/src/audio_schema.js
// ============================================================================
window.NCS_FX_CHAIN = (() => {
  const S = window.NCS_AUDIO_SCHEMA;

  // Cache deterministic WaveShaper curves to avoid regenerating on every note
  const distortionCurveCache = new Map();
  const bitcrushCurveCache = new Map();

  function getDistortionCurve(amount, count) {
    const amt = S.clamp(amount, 0.01, 1);
    const stages = S.clamp(Math.round(count || 1), 1, 4);
    const key = `${Math.round(amt * 100)}_${stages}`;
    if (distortionCurveCache.has(key)) return distortionCurveCache.get(key);

    const k = (amt * 85 + 8) * (0.7 + stages * 0.35);
    const samples = 2048;
    const curve = new Float32Array(samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    distortionCurveCache.set(key, curve);
    return curve;
  }

  // Stepped amplitude quantization curve (true 8-bit / 4-bit crunch, Offline-safe!)
  function getBitcrushCurve(amount, count) {
    const amt = S.clamp(amount, 0.01, 1);
    const mult = S.clamp(Math.round(count || 1), 1, 8);
    const key = `${Math.round(amt * 100)}_${mult}`;
    if (bitcrushCurveCache.has(key)) return bitcrushCurveCache.get(key);

    // Higher amount/count -> fewer discrete amplitude steps (64 down to 3 levels)
    const intensity = S.clamp(amt * (0.75 + mult * 0.12), 0.05, 1);
    const steps = Math.max(3, Math.round(48 * Math.pow(1 - intensity, 1.8) + 3));
    const samples = 2048;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.round(x * steps) / steps;
    }
    bitcrushCurveCache.set(key, curve);
    return curve;
  }

  // Deterministic procedural stereo reverb impulse response (works offline & live)
  function createImpulseResponse(ctx, decaySec, seed) {
    const sr = ctx.sampleRate || 44100;
    const len = Math.max(1024, Math.floor(sr * S.clamp(decaySec, 0.15, 3.2)));
    const buf = ctx.createBuffer(2, len, sr);
    const rng = S.createRng(seed || 2077);

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.35);
        const white = rng() * 2 - 1;
        // Gentle retro dark plate damping
        lp = lp * 0.42 + white * 0.58;
        data[i] = lp * env;
      }
    }
    return buf;
  }

  /**
   * Create a reusable Master Peak Guard / Limiter node to prevent clipping on
   * Pixel 11 Pro XL speakers when polyphony + distortion + Mut8 stack.
   */
  function createMasterLimiter(ctx, masterGainVal) {
    const input = ctx.createGain();
    input.gain.value = S.clamp(masterGainVal != null ? masterGainVal : 0.9, 0, 1.5);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -3.0;
    comp.knee.value = 6.0;
    comp.ratio.value = 14.0;
    comp.attack.value = 0.002;
    comp.release.value = 0.09;

    const output = ctx.createGain();
    output.gain.value = 0.96;

    input.connect(comp);
    comp.connect(output);

    return { input, output, comp };
  }

  /**
   * Build a complete modular FX chain from a schema `fxChain` config object.
   * Signal flow:
   *   Input -> Bitcrush -> Distortion -> Lowpass -> Phaser -> Flanger -> Delay -> Reverb -> Output
   *
   * Returns `{ input, output, lfos[], tailSeconds, dispose() }`.
   * Works identically on real-time AudioContext and OfflineAudioContext!
   */
  function buildChain(ctx, fxConfig, opts) {
    const cfg = fxConfig || {};
    const o = opts || {};
    const bpm = S.clamp(o.bpm || 136, 60, 220);
    const startTime = o.startTime != null ? o.startTime : ctx.currentTime;
    const statusMod = o.statusMod || {};

    const input = ctx.createGain();
    let cursor = input;
    const lfos = [];
    let tailSeconds = 0.05;

    // 1. BITCRUSH (Stepped 8-bit amplitude quantization + optional pre-emphasis)
    const bc = cfg.bitcrush;
    if (bc && bc.on && bc.amt > 0) {
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const mixOut = ctx.createGain();
      const shaper = ctx.createWaveShaper();
      const extraCrush = statusMod.overloadDistortion ? Number(statusMod.overloadDistortion) : 0;
      const amt = S.clamp(bc.amt + extraCrush * 0.35, 0.01, 1);

      shaper.curve = getBitcrushCurve(amt, bc.count || 1);
      shaper.oversample = 'none'; // Preserve crunchy 8-bit aliasing!

      // Mild high-shelf aliasing bite
      const bite = ctx.createBiquadFilter();
      bite.type = 'lowpass';
      bite.frequency.value = S.clamp(16000 - amt * 11500, 1800, 16000);

      dry.gain.value = 1 - amt * 0.85;
      wet.gain.value = amt * 0.95;

      cursor.connect(dry);
      dry.connect(mixOut);
      cursor.connect(shaper);
      shaper.connect(bite);
      bite.connect(wet);
      wet.connect(mixOut);
      cursor = mixOut;
    }

    // 2. DISTORTION / OVERDRIVE
    const dist = cfg.distortion || cfg.overdrive;
    if (dist && dist.on && dist.amt > 0) {
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const mixOut = ctx.createGain();
      const preGain = ctx.createGain();
      const shaper = ctx.createWaveShaper();
      const postGain = ctx.createGain();

      const amt = S.clamp(dist.amt, 0.01, 1);
      preGain.gain.value = 1 + amt * 2.4;
      shaper.curve = getDistortionCurve(amt, dist.count || 1);
      shaper.oversample = '2x';
      postGain.gain.value = 1 / (1 + amt * 0.65);

      dry.gain.value = 1 - amt * 0.75;
      wet.gain.value = amt * 0.85;

      cursor.connect(dry);
      dry.connect(mixOut);
      cursor.connect(preGain);
      preGain.connect(shaper);
      shaper.connect(postGain);
      postGain.connect(wet);
      wet.connect(mixOut);
      cursor = mixOut;
    }

    // 3. LOWPASS / TONE FILTER (also honors reactive burnFilterHz / netHack status mod)
    const lp = cfg.lowpass;
    const forcedCutoff = statusMod.burnFilterHz ? Number(statusMod.burnFilterHz) : 0;
    if ((lp && lp.on && lp.amt > 0) || forcedCutoff > 0) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      const amt = (lp && lp.on) ? S.clamp(lp.amt, 0, 1) : 0;
      const baseHz = forcedCutoff > 0
        ? S.clamp(forcedCutoff, 220, 18000)
        : S.clamp(18000 * Math.pow(0.035, amt), 260, 18000);
      const qBoost = (lp && lp.count) ? S.clamp(lp.count, 1, 4) * 1.4 : 1.2;
      filter.frequency.value = baseHz;
      filter.Q.value = qBoost;
      cursor.connect(filter);
      cursor = filter;
    }

    // 4. PHASER (Cascaded all-pass filters swept by LFO; count = 2..8 stages)
    const ph = cfg.phaser;
    if (ph && ph.on && ph.amt > 0) {
      const amt = S.clamp(ph.amt, 0.01, 1);
      const stages = S.clamp(Math.round(ph.count || 4), 2, 8);
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const mixOut = ctx.createGain();

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.35 + amt * 2.4;
      lfoGain.gain.value = 320 + amt * 1100;
      lfo.connect(lfoGain);

      let stageCursor = cursor;
      for (let i = 0; i < stages; i++) {
        const ap = ctx.createBiquadFilter();
        ap.type = 'allpass';
        ap.frequency.value = 450 + i * 240;
        ap.Q.value = 0.8 + amt * 1.5;
        lfoGain.connect(ap.frequency);
        stageCursor.connect(ap);
        stageCursor = ap;
      }

      dry.gain.value = 1 - amt * 0.45;
      wet.gain.value = amt * 0.72;
      cursor.connect(dry);
      dry.connect(mixOut);
      stageCursor.connect(wet);
      wet.connect(mixOut);

      lfo.start(startTime);
      lfos.push(lfo);
      cursor = mixOut;
    }

    // 5. FLANGER (Short modulated delay line with feedback; count = 1..4 depth multiplier)
    const fl = cfg.flanger;
    if (fl && fl.on && fl.amt > 0) {
      const amt = S.clamp(fl.amt, 0.01, 1);
      const depthMul = S.clamp(Math.round(fl.count || 1), 1, 4);
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const fb = ctx.createGain();
      const mixOut = ctx.createGain();
      const delay = ctx.createDelay(0.05);
      delay.delayTime.value = 0.004 + amt * 0.004;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'triangle';
      lfo.frequency.value = 0.25 + amt * 1.6;
      lfoGain.gain.value = Math.min(0.006, (0.0015 + amt * 0.002) * (0.7 + depthMul * 0.2));
      lfo.connect(lfoGain);
      lfoGain.connect(delay.delayTime);

      fb.gain.value = S.clamp(0.2 + amt * 0.52, 0.1, 0.78);
      dry.gain.value = 1 - amt * 0.35;
      wet.gain.value = amt * 0.65;

      cursor.connect(dry);
      dry.connect(mixOut);
      cursor.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(mixOut);

      lfo.start(startTime);
      lfos.push(lfo);
      tailSeconds = Math.max(tailSeconds, 0.18);
      cursor = mixOut;
    }

    // 6. DELAY (Tempo-synced dotted-8th or slapback echo; count = 1..8 repeats)
    const dly = cfg.delay;
    if (dly && dly.on && dly.amt > 0) {
      const amt = S.clamp(dly.amt, 0.01, 1);
      const repeats = S.clamp(Math.round(dly.count || 3), 1, 8);
      const beatSec = 60 / bpm;
      const delayTime = o.isSfx
        ? S.clamp(0.055 + amt * 0.12, 0.04, 0.25)
        : S.clamp(beatSec * 0.75, 0.12, 0.75); // Dotted 8th cyberpunk pulse

      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const fb = ctx.createGain();
      const damp = ctx.createBiquadFilter();
      const mixOut = ctx.createGain();
      const delayNode = ctx.createDelay(1.0);

      delayNode.delayTime.value = delayTime;
      damp.type = 'lowpass';
      damp.frequency.value = 4800;
      // Scale feedback cleanly from repeat count so count=1 is slapback, count=8 is long echo
      fb.gain.value = S.clamp(0.16 + (repeats / 8) * 0.62, 0.15, 0.78);
      dry.gain.value = 1.0;
      wet.gain.value = amt * 0.68;

      cursor.connect(dry);
      dry.connect(mixOut);
      cursor.connect(delayNode);
      delayNode.connect(damp);
      damp.connect(fb);
      fb.connect(delayNode);
      damp.connect(wet);
      wet.connect(mixOut);

      tailSeconds = Math.max(tailSeconds, Math.min(2.5, delayTime * (repeats + 1)));
      cursor = mixOut;
    }

    // 7. REVERB (Procedural algorithmic plate Convolver; count = 1..6 room size)
    const rev = cfg.reverb;
    if (rev && rev.on && rev.amt > 0) {
      const amt = S.clamp(rev.amt, 0.01, 1);
      const size = S.clamp(Math.round(rev.count || 2), 1, 6);
      const decaySec = S.clamp(0.32 + size * 0.36 + amt * 0.35, 0.35, 2.8);

      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const mixOut = ctx.createGain();
      const conv = ctx.createConvolver();
      conv.buffer = createImpulseResponse(ctx, decaySec, 2077 + size * 31);

      dry.gain.value = 1 - amt * 0.35;
      wet.gain.value = amt * 0.72;

      cursor.connect(dry);
      dry.connect(mixOut);
      cursor.connect(conv);
      conv.connect(wet);
      wet.connect(mixOut);

      tailSeconds = Math.max(tailSeconds, decaySec * 0.85);
      cursor = mixOut;
    }

    const output = ctx.createGain();
    cursor.connect(output);

    function dispose() {
      for (const osc of lfos) {
        try { osc.stop(); } catch (_) {}
        try { osc.disconnect(); } catch (_) {}
      }
      try { input.disconnect(); } catch (_) {}
      try { output.disconnect(); } catch (_) {}
    }

    return { input, output, lfos, tailSeconds, dispose };
  }

  /**
   * Pure-JS offline 8-bit / 16-bit PCM downsampler & bitcrusher for WAV-to-Game
   * conversion in the SFX Lab (Audio Spec: bitDepth 8|16, targetRate 11025|22050|44100).
   */
  function convertBufferToRetroPcm(audioBuffer, opts) {
    const o = opts || {};
    const srcRate = audioBuffer.sampleRate || 44100;
    const targetRate = [11025, 22050, 44100].includes(o.targetRate) ? o.targetRate : 22050;
    const bitDepth = (o.bitDepth === 16) ? 16 : 8;
    const normalize = o.normalize !== false;

    const totalMs = (audioBuffer.length / srcRate) * 1000;
    const startMs = S.clamp(o.trimStartMs || 0, 0, totalMs);
    const endMs = S.clamp(o.trimEndMs != null && o.trimEndMs > startMs ? o.trimEndMs : totalMs, startMs + 10, totalMs);

    const startSample = Math.floor((startMs / 1000) * srcRate);
    const endSample = Math.min(audioBuffer.length, Math.ceil((endMs / 1000) * srcRate));
    const srcLen = Math.max(1, endSample - startSample);

    // Downmix to mono for compact game-ready SFX
    const mono = new Float32Array(srcLen);
    const numCh = audioBuffer.numberOfChannels || 1;
    for (let ch = 0; ch < numCh; ch++) {
      const chData = audioBuffer.getChannelData(ch);
      for (let i = 0; i < srcLen; i++) {
        mono[i] += chData[startSample + i] / numCh;
      }
    }

    // Resample via nearest-neighbor (authentic retro crunch)
    const ratio = srcRate / targetRate;
    const outLen = Math.max(1, Math.floor(srcLen / ratio));
    const resampled = new Float32Array(outLen);
    let peak = 0;
    for (let i = 0; i < outLen; i++) {
      const idx = Math.min(srcLen - 1, Math.floor(i * ratio));
      const v = mono[idx];
      resampled[i] = v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }

    // Normalize with slight headroom (-0.5 dB)
    const scale = (normalize && peak > 0.0001) ? (0.94 / peak) : 1.0;

    // Quantize to 8-bit unsigned or 16-bit signed PCM bytes for compact Base64 JSON storage
    let bytes;
    const previewFloat = new Float32Array(outLen);
    if (bitDepth === 8) {
      bytes = new Uint8Array(outLen);
      for (let i = 0; i < outLen; i++) {
        const v = S.clamp(resampled[i] * scale, -1, 1);
        const u8 = Math.round((v * 0.5 + 0.5) * 255);
        bytes[i] = u8;
        previewFloat[i] = (u8 / 255) * 2 - 1;
      }
    } else {
      bytes = new Uint8Array(outLen * 2);
      const dv = new DataView(bytes.buffer);
      for (let i = 0; i < outLen; i++) {
        const v = S.clamp(resampled[i] * scale, -1, 1);
        const s16 = Math.round(v * 32767);
        dv.setInt16(i * 2, s16, true);
        previewFloat[i] = s16 / 32767;
      }
    }

    // Encode bytes to Base64 safely in chunks
    let binary = '';
    const chunk = 8192;
    for (let i = 0; i < bytes.length; i += chunk) {
      const slice = bytes.subarray(i, Math.min(i + chunk, bytes.length));
      binary += String.fromCharCode.apply(null, slice);
    }

    return {
      bitDepth,
      targetRate,
      sampleCount: outLen,
      durationMs: Math.round((outLen / targetRate) * 1000),
      trimStartMs: Math.round(startMs),
      trimEndMs: Math.round(endMs),
      normalize,
      pcmBase64: btoa(binary),
      previewFloat
    };
  }

  /**
   * Decode a stored `waveformImport` Base64 PCM block back into a playable AudioBuffer.
   */
  function decodeRetroPcmToBuffer(ctx, wfImport) {
    if (!wfImport || !wfImport.pcmBase64) return null;
    const binary = atob(wfImport.pcmBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const rate = wfImport.targetRate || 22050;
    const is16 = wfImport.bitDepth === 16;
    const count = is16 ? Math.floor(bytes.length / 2) : bytes.length;
    if (count <= 0) return null;

    const buf = ctx.createBuffer(1, count, rate);
    const out = buf.getChannelData(0);
    if (is16) {
      const dv = new DataView(bytes.buffer);
      for (let i = 0; i < count; i++) out[i] = dv.getInt16(i * 2, true) / 32767;
    } else {
      for (let i = 0; i < count; i++) out[i] = (bytes[i] / 255) * 2 - 1;
    }
    return buf;
  }

  return {
    createMasterLimiter,
    buildChain,
    convertBufferToRetroPcm,
    decodeRetroPcmToBuffer
  };
})();
