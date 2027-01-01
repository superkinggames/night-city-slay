// ============================================================================
// NIGHT CITY SLAY // SHARED SAM VOICE & FX CORE (src/sam_voice.js)
// Shared by BOTH Night City Slay (index.html) and Audio Studio
// (audio-studio/index.html) to guarantee 100% zero drift between Studio
// auditioning, .WAV renders, and in-game narration / enemy SFX barks.
//
// Features:
//   - Wraps window.SamJs (src/vendor/samjs.js) with safe English -> Phoneme
//     Lexicon preprocessing & automatic clause chunking (no buffer overflows)
//   - Converts SAM 22050 Hz PCM into Web Audio AudioBuffer (with LRU cache)
//   - Routes audio through the 7-slot modular FX rack (Bitcrush, Distortion,
//     Lowpass, Phaser, Flanger, Delay, Reverb) using window.NCS_FX_CHAIN when
//     available (Studio) or an identical built-in graph (Game)
//   - Supports real-time playback AND OfflineAudioContext rendering for .WAV
// ============================================================================
window.SamVoice = (function () {
  const SAM_SAMPLE_RATE = 22050;
  const MAX_CACHE_ITEMS = 64;
  const pcmCache = new Map(); // cacheKey -> Float32Array (raw 22050Hz SAM PCM)
  const reverbCache = new WeakMap();

  const DEFAULT_FX = {
    bitcrush:   { on: false, amt: 0.25, count: 1 },
    distortion: { on: false, amt: 0.20, count: 1 },
    lowpass:    { on: false, amt: 0.25, count: 1 },
    phaser:     { on: false, amt: 0.25, count: 3 },
    flanger:    { on: false, amt: 0.20, count: 1 },
    delay:      { on: false, amt: 0.20, count: 2 },
    reverb:     { on: false, amt: 0.18, count: 2 }
  };

  const DEFAULT_VOICE = {
    id: "mikoshi_narrator",
    label: "Mikoshi Narrator",
    role: "narration",
    pitch: 64,
    speed: 72,
    mouth: 128,
    throat: 128,
    singmode: false,
    phonetic: false,
    playbackRate: 1.0,
    jitterPct: 0,
    gain: 0.92,
    fxChain: clone(DEFAULT_FX)
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function clone(obj) {
    return obj ? JSON.parse(JSON.stringify(obj)) : {};
  }

  function normalizeVoice(v) {
    const src = v || {};
    const out = {
      id: String(src.id || "custom_voice"),
      label: String(src.label || src.id || "Custom Voice"),
      role: src.role || "narration",
      pitch: clamp(Math.round(src.pitch != null ? src.pitch : 64), 0, 255),
      speed: clamp(Math.round(src.speed != null ? src.speed : 72), 16, 255),
      mouth: clamp(Math.round(src.mouth != null ? src.mouth : 128), 0, 255),
      throat: clamp(Math.round(src.throat != null ? src.throat : 128), 0, 255),
      singmode: !!src.singmode,
      phonetic: !!src.phonetic,
      playbackRate: clamp(Number(src.playbackRate != null ? src.playbackRate : 1.0), 0.45, 2.2),
      jitterPct: clamp(Number(src.jitterPct != null ? src.jitterPct : 0), 0, 30),
      gain: clamp(Number(src.gain != null ? src.gain : 0.92), 0.05, 1.5),
      fxChain: {}
    };
    const inFx = src.fxChain || {};
    Object.keys(DEFAULT_FX).forEach(k => {
      const d = DEFAULT_FX[k];
      const f = inFx[k] || {};
      out.fxChain[k] = {
        on: !!f.on,
        amt: clamp(Number(f.amt != null ? f.amt : d.amt), 0, 1),
        count: clamp(Math.round(f.count != null ? f.count : d.count), 1, 8)
      };
    });
    return out;
  }

  // --------------------------------------------------------------------------
  // LEXICON PREPROCESSING & CLAUSE CHUNKING
  // --------------------------------------------------------------------------
  function applyLexicon(text, lexicon) {
    let out = String(text || "");
    if (!out.trim()) return "";
    // Clean diegetic terminal tokens before English -> Phonemes
    out = out
      .replace(/\[\!\]/g, "alert. ")
      .replace(/\/\/+/g, ", ")
      .replace(/->|>>>|>>|==/g, ", ")
      .replace(/[_*#|<>]/g, " ")
      .replace(/0x[0-9a-fA-F]+/g, "hex fault")
      .replace(/§\d+(\.\d+)?/g, "section")
      .replace(/E\$/gi, "eddies ")
      .replace(/F\*\*\*/gi, "fuhk");

    if (lexicon && typeof lexicon === "object") {
      // Sort longest keys first so multi-word entries ("Night City") match before single words
      const keys = Object.keys(lexicon).sort((a, b) => b.length - a.length);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const rep = lexicon[k];
        if (!k || typeof rep !== "string") continue;
        const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp("\\b" + escaped + "\\b", "gi");
        out = out.replace(re, rep);
      }
    }
    return out.replace(/\s+/g, " ").trim();
  }

  function sanitizeForSamEnglish(str) {
    return String(str || "")
      .replace(/[^A-Za-z0-9 .,?!'-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitIntoChunks(text, isPhonetic) {
    const clean = String(text || "").trim();
    if (!clean) return [];
    const maxLen = isPhonetic ? 140 : 88;
    if (clean.length <= maxLen) return [clean];

    const clauses = clean.split(/(?<=[.!?,;:])\s+/);
    const out = [];
    let buf = "";
    for (let i = 0; i < clauses.length; i++) {
      const part = clauses[i].trim();
      if (!part) continue;
      if ((buf + " " + part).trim().length <= maxLen) {
        buf = (buf ? (buf + " ") : "") + part;
      } else {
        if (buf) out.push(buf);
        if (part.length <= maxLen) {
          buf = part;
        } else {
          // Hard word wrap for very long clauses
          const words = part.split(/\s+/);
          let cur = "";
          for (let w = 0; w < words.length; w++) {
            if ((cur + " " + words[w]).trim().length <= maxLen) {
              cur = (cur ? (cur + " ") : "") + words[w];
            } else {
              if (cur) out.push(cur);
              cur = words[w];
            }
          }
          buf = cur;
        }
      }
    }
    if (buf) out.push(buf);
    return out;
  }

  function textToPhonemes(text, lexicon) {
    if (typeof window.SamJs !== "function" || typeof window.SamJs.convert !== "function") {
      return "";
    }
    const prepped = sanitizeForSamEnglish(applyLexicon(text, lexicon));
    if (!prepped) return "";
    try {
      const ph = window.SamJs.convert(prepped);
      return typeof ph === "string" ? ph.trim() : "";
    } catch (_) {
      return "";
    }
  }

  // --------------------------------------------------------------------------
  // RAW SAM PCM SYNTHESIS (22050 Hz Float32Array + LRU CACHE)
  // --------------------------------------------------------------------------
  function synthesizeRawPcm(text, voiceProfile, opts) {
    if (typeof window.SamJs !== "function") return null;
    const o = opts || {};
    const v = normalizeVoice(voiceProfile);
    const isPhonetic = (o.phonetic !== undefined) ? !!o.phonetic : !!v.phonetic;
    const sourceText = isPhonetic
      ? String(text || "").trim().toUpperCase()
      : sanitizeForSamEnglish(applyLexicon(text, o.lexicon));
    if (!sourceText) return null;

    const cacheKey = [
      v.pitch, v.speed, v.mouth, v.throat, v.singmode ? 1 : 0, isPhonetic ? 1 : 0, sourceText
    ].join("|");

    if (pcmCache.has(cacheKey)) {
      const hit = pcmCache.get(cacheKey);
      pcmCache.delete(cacheKey);
      pcmCache.set(cacheKey, hit);
      return hit;
    }

    const sam = new window.SamJs({
      pitch: v.pitch,
      speed: v.speed,
      mouth: v.mouth,
      throat: v.throat,
      singmode: v.singmode,
      phonetic: isPhonetic,
      debug: false
    });

    const chunks = splitIntoChunks(sourceText, isPhonetic);
    const pieces = [];
    let totalLen = 0;
    const gapSamples = Math.floor(SAM_SAMPLE_RATE * 0.065);

    for (let i = 0; i < chunks.length; i++) {
      try {
        const chunkStr = chunks[i];
        const f32 = sam.buf32(chunkStr, isPhonetic);
        if (f32 && f32.length > 0) {
          pieces.push(f32);
          totalLen += f32.length + (i < chunks.length - 1 ? gapSamples : 0);
        }
      } catch (err) {
        // Skip malformed chunk gracefully
      }
    }

    if (!pieces.length || totalLen <= 0) return null;

    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (let i = 0; i < pieces.length; i++) {
      merged.set(pieces[i], offset);
      offset += pieces[i].length + (i < pieces.length - 1 ? gapSamples : 0);
    }

    // Remove DC offset and normalize raw SAM PCM gently to ~0.82 peak
    let sum = 0;
    for (let i = 0; i < merged.length; i++) sum += merged[i];
    const dc = sum / merged.length;
    let peak = 0;
    for (let i = 0; i < merged.length; i++) {
      merged[i] -= dc;
      const a = Math.abs(merged[i]);
      if (a > peak) peak = a;
    }
    if (peak > 0.001) {
      const scale = 0.82 / peak;
      for (let i = 0; i < merged.length; i++) merged[i] *= scale;
    }

    pcmCache.set(cacheKey, merged);
    if (pcmCache.size > MAX_CACHE_ITEMS) {
      const oldestKey = pcmCache.keys().next().value;
      pcmCache.delete(oldestKey);
    }
    return merged;
  }

  function pcmToAudioBuffer(ctx, pcm) {
    if (!ctx || !pcm || !pcm.length) return null;
    const buf = ctx.createBuffer(1, pcm.length, SAM_SAMPLE_RATE);
    buf.getChannelData(0).set(pcm);
    return buf;
  }

  // --------------------------------------------------------------------------
  // SHARED 7-SLOT FX GRAPH (Uses window.NCS_FX_CHAIN if loaded, else built-in)
  // --------------------------------------------------------------------------
  function makeBitcrushCurve(amt, count) {
    const intensity = clamp(amt * (0.75 + (count || 1) * 0.12), 0.05, 1);
    const steps = Math.max(3, Math.round(48 * Math.pow(1 - intensity, 1.8) + 3));
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = (i * 2) / 1024 - 1;
      curve[i] = Math.round(x * steps) / steps;
    }
    return curve;
  }

  function makeDistortionCurve(amt, count) {
    const k = (amt * 85 + 8) * (0.7 + (count || 1) * 0.35);
    const curve = new Float32Array(1024);
    const deg = Math.PI / 180;
    for (let i = 0; i < 1024; i++) {
      const x = (i * 2) / 1024 - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  function getImpulse(ctx, decaySec, seed) {
    let map = reverbCache.get(ctx);
    if (!map) { map = new Map(); reverbCache.set(ctx, map); }
    const key = Math.round(decaySec * 100) + "_" + (seed || 2077);
    if (map.has(key)) return map.get(key);
    const sr = ctx.sampleRate || 44100;
    const len = Math.max(1024, Math.floor(sr * clamp(decaySec, 0.15, 2.8)));
    const buf = ctx.createBuffer(2, len, sr);
    let a = (seed || 2077) >>> 0;
    function rnd() {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.35);
        lp = lp * 0.42 + (rnd() * 2 - 1) * 0.58;
        data[i] = lp * env;
      }
    }
    map.set(key, buf);
    return buf;
  }

  function buildVoiceFxChain(ctx, fxChain, startTime) {
    if (window.NCS_FX_CHAIN && typeof window.NCS_FX_CHAIN.buildChain === "function") {
      return window.NCS_FX_CHAIN.buildChain(ctx, fxChain, {
        bpm: 120,
        startTime: startTime,
        isSfx: true
      });
    }

    const cfg = fxChain || {};
    const input = ctx.createGain();
    let cursor = input;
    const lfos = [];
    let tailSeconds = 0.06;

    // 1. Bitcrush
    if (cfg.bitcrush && cfg.bitcrush.on && cfg.bitcrush.amt > 0.01) {
      const amt = clamp(cfg.bitcrush.amt, 0.01, 1);
      const dry = ctx.createGain(), wet = ctx.createGain(), out = ctx.createGain();
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeBitcrushCurve(amt, cfg.bitcrush.count || 1);
      const bite = ctx.createBiquadFilter();
      bite.type = "lowpass";
      bite.frequency.value = clamp(15000 - amt * 10500, 1800, 15000);
      dry.gain.value = 1 - amt * 0.82;
      wet.gain.value = amt * 0.92;
      cursor.connect(dry); dry.connect(out);
      cursor.connect(shaper); shaper.connect(bite); bite.connect(wet); wet.connect(out);
      cursor = out;
    }

    // 2. Distortion
    if (cfg.distortion && cfg.distortion.on && cfg.distortion.amt > 0.01) {
      const amt = clamp(cfg.distortion.amt, 0.01, 1);
      const dry = ctx.createGain(), wet = ctx.createGain(), out = ctx.createGain();
      const pre = ctx.createGain(), post = ctx.createGain();
      const shaper = ctx.createWaveShaper();
      pre.gain.value = 1 + amt * 2.2;
      shaper.curve = makeDistortionCurve(amt, cfg.distortion.count || 1);
      shaper.oversample = "2x";
      post.gain.value = 1 / (1 + amt * 0.65);
      dry.gain.value = 1 - amt * 0.72;
      wet.gain.value = amt * 0.85;
      cursor.connect(dry); dry.connect(out);
      cursor.connect(pre); pre.connect(shaper); shaper.connect(post); post.connect(wet); wet.connect(out);
      cursor = out;
    }

    // 3. Lowpass
    if (cfg.lowpass && cfg.lowpass.on && cfg.lowpass.amt > 0.01) {
      const amt = clamp(cfg.lowpass.amt, 0, 1);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = clamp(14000 * Math.pow(0.05, amt), 320, 14000);
      lp.Q.value = clamp((cfg.lowpass.count || 1) * 1.3, 0.8, 6);
      cursor.connect(lp);
      cursor = lp;
    }

    // 4. Phaser
    if (cfg.phaser && cfg.phaser.on && cfg.phaser.amt > 0.01) {
      const amt = clamp(cfg.phaser.amt, 0.01, 1);
      const stages = clamp(Math.round(cfg.phaser.count || 3), 2, 8);
      const dry = ctx.createGain(), wet = ctx.createGain(), out = ctx.createGain();
      const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.4 + amt * 2.2;
      lfoG.gain.value = 300 + amt * 950;
      lfo.connect(lfoG);
      let stCur = cursor;
      for (let i = 0; i < stages; i++) {
        const ap = ctx.createBiquadFilter();
        ap.type = "allpass";
        ap.frequency.value = 450 + i * 260;
        ap.Q.value = 1.0 + amt * 1.4;
        lfoG.connect(ap.frequency);
        stCur.connect(ap);
        stCur = ap;
      }
      dry.gain.value = 1 - amt * 0.42;
      wet.gain.value = amt * 0.70;
      cursor.connect(dry); dry.connect(out);
      stCur.connect(wet); wet.connect(out);
      lfo.start(startTime);
      lfos.push(lfo);
      cursor = out;
    }

    // 5. Flanger
    if (cfg.flanger && cfg.flanger.on && cfg.flanger.amt > 0.01) {
      const amt = clamp(cfg.flanger.amt, 0.01, 1);
      const dry = ctx.createGain(), wet = ctx.createGain(), fb = ctx.createGain(), out = ctx.createGain();
      const dly = ctx.createDelay(0.05);
      dly.delayTime.value = 0.004 + amt * 0.004;
      const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
      lfo.type = "triangle";
      lfo.frequency.value = 0.3 + amt * 1.5;
      lfoG.gain.value = Math.min(0.0055, 0.0015 + amt * 0.002 * (cfg.flanger.count || 1));
      lfo.connect(lfoG);
      lfoG.connect(dly.delayTime);
      fb.gain.value = clamp(0.2 + amt * 0.5, 0.1, 0.75);
      dry.gain.value = 1 - amt * 0.35;
      wet.gain.value = amt * 0.65;
      cursor.connect(dry); dry.connect(out);
      cursor.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(out);
      lfo.start(startTime);
      lfos.push(lfo);
      tailSeconds = Math.max(tailSeconds, 0.16);
      cursor = out;
    }

    // 6. Delay
    if (cfg.delay && cfg.delay.on && cfg.delay.amt > 0.01) {
      const amt = clamp(cfg.delay.amt, 0.01, 1);
      const reps = clamp(Math.round(cfg.delay.count || 2), 1, 8);
      const dTime = clamp(0.065 + amt * 0.11, 0.045, 0.24);
      const dry = ctx.createGain(), wet = ctx.createGain(), fb = ctx.createGain(), out = ctx.createGain();
      const dly = ctx.createDelay(0.8);
      const damp = ctx.createBiquadFilter();
      dly.delayTime.value = dTime;
      damp.type = "lowpass";
      damp.frequency.value = 4600;
      fb.gain.value = clamp(0.16 + (reps / 8) * 0.56, 0.15, 0.72);
      dry.gain.value = 1.0;
      wet.gain.value = amt * 0.60;
      cursor.connect(dry); dry.connect(out);
      cursor.connect(dly); dly.connect(damp); damp.connect(fb); fb.connect(dly); damp.connect(wet); wet.connect(out);
      tailSeconds = Math.max(tailSeconds, Math.min(1.8, dTime * (reps + 1)));
      cursor = out;
    }

    // 7. Reverb
    if (cfg.reverb && cfg.reverb.on && cfg.reverb.amt > 0.01) {
      const amt = clamp(cfg.reverb.amt, 0.01, 1);
      const size = clamp(Math.round(cfg.reverb.count || 2), 1, 6);
      const decay = clamp(0.32 + size * 0.30 + amt * 0.30, 0.30, 2.2);
      const dry = ctx.createGain(), wet = ctx.createGain(), out = ctx.createGain();
      const conv = ctx.createConvolver();
      conv.buffer = getImpulse(ctx, decay, 2077 + size * 31);
      dry.gain.value = 1 - amt * 0.32;
      wet.gain.value = amt * 0.68;
      cursor.connect(dry); dry.connect(out);
      cursor.connect(conv); conv.connect(wet); wet.connect(out);
      tailSeconds = Math.max(tailSeconds, decay * 0.8);
      cursor = out;
    }

    const output = ctx.createGain();
    cursor.connect(output);

    function dispose() {
      lfos.forEach(osc => { try { osc.stop(); osc.disconnect(); } catch (_) {} });
      try { input.disconnect(); output.disconnect(); } catch (_) {}
    }

    return { input, output, tailSeconds, dispose };
  }

  // --------------------------------------------------------------------------
  // LIVE PLAYBACK & OFFLINE RENDERING
  // --------------------------------------------------------------------------
  function speakToBus(ctx, dest, text, voiceProfile, opts) {
    const o = opts || {};
    const v = normalizeVoice(voiceProfile);
    const pcm = synthesizeRawPcm(text, v, { lexicon: o.lexicon, phonetic: o.phonetic });
    if (!pcm) return null;

    const buf = pcmToAudioBuffer(ctx, pcm);
    if (!buf) return null;

    const t0 = o.time != null ? o.time : (ctx.currentTime + 0.01);
    const jit = (v.jitterPct > 0 && !o.noJitter)
      ? (1 + ((Math.random() * 2 - 1) * (v.jitterPct / 100)))
      : 1.0;
    const rate = clamp(v.playbackRate * jit, 0.42, 2.4);

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(rate, t0);

    const gainNode = ctx.createGain();
    const vol = clamp(v.gain * (o.gainScale != null ? o.gainScale : 1.0), 0.02, 1.5);
    gainNode.gain.setValueAtTime(vol, t0);

    const fx = buildVoiceFxChain(ctx, v.fxChain, t0);
    src.connect(gainNode);
    gainNode.connect(fx.input);
    fx.output.connect(dest);

    const durationSec = (buf.duration / rate);
    const totalSec = durationSec + fx.tailSeconds + 0.08;
    let stopped = false;

    const cleanupTimer = setTimeout(() => {
      fx.dispose();
      try { src.disconnect(); gainNode.disconnect(); } catch (_) {}
    }, Math.ceil(totalSec * 1000) + 150);

    const donePromise = new Promise(resolve => {
      src.onended = () => {
        if (!stopped && typeof o.onEnded === "function") o.onEnded();
        resolve(true);
      };
    });

    src.start(t0);

    function stop() {
      if (stopped) return;
      stopped = true;
      clearTimeout(cleanupTimer);
      try {
        gainNode.gain.cancelScheduledValues(ctx.currentTime);
        gainNode.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.015);
        src.stop(ctx.currentTime + 0.04);
      } catch (_) {}
      setTimeout(() => fx.dispose(), 80);
    }

    return {
      stop,
      durationSec,
      totalSec,
      playbackRate: rate,
      done: donePromise
    };
  }

  async function renderToBuffer(text, voiceProfile, opts) {
    const o = opts || {};
    const v = normalizeVoice(voiceProfile);
    const pcm = synthesizeRawPcm(text, v, { lexicon: o.lexicon, phonetic: o.phonetic });
    if (!pcm) return null;

    const sr = o.sampleRate || 22050;
    const rate = clamp(v.playbackRate, 0.45, 2.2);
    const baseDur = (pcm.length / SAM_SAMPLE_RATE) / rate;
    const tailPad = (v.fxChain.reverb.on ? 1.4 : 0) + (v.fxChain.delay.on ? 0.9 : 0) + 0.25;
    const totalSec = Math.min(20, Math.max(0.2, baseDur + tailPad));
    const totalFrames = Math.ceil(sr * totalSec);

    const off = new OfflineAudioContext(2, totalFrames, sr);
    const buf = pcmToAudioBuffer(off, pcm);
    const src = off.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(rate, 0.01);

    const g = off.createGain();
    g.gain.setValueAtTime(v.gain, 0.01);

    const fx = buildVoiceFxChain(off, v.fxChain, 0.01);
    src.connect(g);
    g.connect(fx.input);
    fx.output.connect(off.destination);
    src.start(0.01);

    const rendered = await off.startRendering();
    const keepLen = Math.min(rendered.length, Math.max(Math.floor(sr * 0.12), Math.ceil((baseDur + fx.tailSeconds + 0.08) * sr)));
    const trimmed = off.createBuffer(rendered.numberOfChannels, keepLen, sr);
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      trimmed.getChannelData(ch).set(rendered.getChannelData(ch).subarray(0, keepLen));
    }
    return trimmed;
  }

  function clearCache() {
    pcmCache.clear();
  }

  return {
    SAM_SAMPLE_RATE,
    DEFAULT_FX,
    DEFAULT_VOICE,
    normalizeVoice,
    applyLexicon,
    textToPhonemes,
    synthesizeRawPcm,
    speakToBus,
    renderToBuffer,
    clearCache
  };
})();
