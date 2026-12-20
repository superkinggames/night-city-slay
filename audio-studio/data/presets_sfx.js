// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — COMBAT & UI SFX PRESETS
// File 7: audio-studio/data/presets_sfx.js
// Game-aligned 8-bit polyphonic SFX recipes mapped to Night City Slay weapons,
// Quick Hacks, Status Effects (incl. Shock 35% Chain Arc pitch stepping),
// Crits, Armor Break, Daemon Upload, Victory, and Flatline + Random / Mut8.
// Depends on: audio-studio/src/audio_schema.js
// ============================================================================
window.NCS_SFX_PRESETS = (() => {
  const S = window.NCS_AUDIO_SCHEMA;

  function makeFx(overrides) {
    const fx = S.createDefaultFxChain();
    if (!overrides) return fx;
    Object.keys(overrides).forEach(k => {
      if (fx[k]) fx[k] = Object.assign({}, fx[k], overrides[k]);
    });
    return fx;
  }

  const PRESETS = [
    // --- WEAPONS ---
    {
      id: 'sfx_unity_shot',
      name: 'Corpo Unity Pistol Shot',
      category: 'weapon',
      slug: 'unity-shot',
      loop: false,
      gain: 0.90,
      synthEnvelope: {
        wave: 'noise', duty: 0.5, attackMs: 2, decayMs: 95, sustain: 0.08, releaseMs: 55,
        pitchStartHz: 1150, pitchEndHz: 140, pitchCurve: 'exp',
        fmDepth: 0, fmFreqHz: 0, subLayerWave: 'triangle', subLayerMix: 0.55
      },
      mut8Variants: { enabled: true, mode: 'round_robin', count: 4, pitchJitterCents: 35, filterJitterHz: 320, seed: 101 },
      fx: { bitcrush: { on: true, amt: 0.30, count: 1 }, distortion: { on: true, amt: 0.32, count: 1 } },
      shockChain: { enabled: false },
      statusMap: {}
    },
    {
      id: 'sfx_saratoga_burst',
      name: 'Militech Saratoga SMG Pop',
      category: 'weapon',
      slug: 'saratoga-pop',
      loop: false,
      gain: 0.85,
      synthEnvelope: {
        wave: 'noise', duty: 0.5, attackMs: 2, decayMs: 65, sustain: 0.06, releaseMs: 38,
        pitchStartHz: 1550, pitchEndHz: 240, pitchCurve: 'exp',
        fmDepth: 0, fmFreqHz: 0, subLayerWave: 'square', subLayerMix: 0.42
      },
      mut8Variants: { enabled: true, mode: 'round_robin', count: 5, pitchJitterCents: 45, filterJitterHz: 420, seed: 108 },
      fx: { bitcrush: { on: true, amt: 0.25, count: 1 }, delay: { on: true, amt: 0.16, count: 1 } },
      shockChain: { enabled: false },
      statusMap: {}
    },
    {
      id: 'sfx_katana_slice',
      name: 'Street Kid Katana / Mantis Slice',
      category: 'weapon',
      slug: 'mantis-slice',
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: 'saw', duty: 0.5, attackMs: 2, decayMs: 115, sustain: 0.12, releaseMs: 75,
        pitchStartHz: 2200, pitchEndHz: 280, pitchCurve: 'exp',
        fmDepth: 520, fmFreqHz: 340, subLayerWave: 'noise', subLayerMix: 0.48
      },
      mut8Variants: { enabled: true, mode: 'round_robin', count: 4, pitchJitterCents: 40, filterJitterHz: 350, seed: 204 },
      fx: { flanger: { on: true, amt: 0.34, count: 2 }, distortion: { on: true, amt: 0.25, count: 1 } },
      shockChain: { enabled: false },
      statusMap: { bleedClickGain: 0.25 }
    },
    {
      id: 'sfx_blunt_impact',
      name: 'Nomad Blunt / Gorilla Slam',
      category: 'weapon',
      slug: 'gorilla-slam',
      loop: false,
      gain: 0.96,
      synthEnvelope: {
        wave: 'triangle', duty: 0.5, attackMs: 2, decayMs: 185, sustain: 0.12, releaseMs: 110,
        pitchStartHz: 260, pitchEndHz: 42, pitchCurve: 'exp',
        fmDepth: 140, fmFreqHz: 68, subLayerWave: 'noise', subLayerMix: 0.45
      },
      mut8Variants: { enabled: true, mode: 'round_robin', count: 3, pitchJitterCents: 28, filterJitterHz: 180, seed: 303 },
      fx: { distortion: { on: true, amt: 0.48, count: 2 }, bitcrush: { on: true, amt: 0.28, count: 1 } },
      shockChain: { enabled: false },
      statusMap: {}
    },
    {
      id: 'sfx_crit_weakpoint',
      name: 'CRIT 2x Weakpoint Breach',
      category: 'weapon',
      slug: 'crit-breach',
      loop: false,
      gain: 0.94,
      synthEnvelope: {
        wave: 'square', duty: 0.25, attackMs: 2, decayMs: 165, sustain: 0.35, releaseMs: 140,
        pitchStartHz: 520, pitchEndHz: 1760, pitchCurve: 'exp',
        fmDepth: 480, fmFreqHz: 220, subLayerWave: 'noise', subLayerMix: 0.35
      },
      mut8Variants: { enabled: false, mode: 'round_robin', count: 2, pitchJitterCents: 15, filterJitterHz: 100, seed: 77 },
      fx: { delay: { on: true, amt: 0.28, count: 2 }, distortion: { on: true, amt: 0.30, count: 1 } },
      shockChain: { enabled: false },
      statusMap: {}
    },
    {
      id: 'sfx_armor_shatter',
      name: 'Armor Break / Shield Shatter',
      category: 'weapon',
      slug: 'armor-break',
      loop: false,
      gain: 0.92,
      synthEnvelope: {
        wave: 'noise', duty: 0.5, attackMs: 2, decayMs: 240, sustain: 0.18, releaseMs: 160,
        pitchStartHz: 2800, pitchEndHz: 320, pitchCurve: 'exp',
        fmDepth: 0, fmFreqHz: 0, subLayerWave: 'square', subLayerMix: 0.50
      },
      mut8Variants: { enabled: true, mode: 'random', count: 3, pitchJitterCents: 30, filterJitterHz: 400, seed: 410 },
      fx: { bitcrush: { on: true, amt: 0.42, count: 2 }, reverb: { on: true, amt: 0.26, count: 2 } },
      shockChain: { enabled: false },
      statusMap: {}
    },

    // --- QUICK HACKS & SHOCK CHAIN ARC ---
    {
      id: 'sfx_shock_arc',
      name: 'Short Circuit / Shock 35% Chain Arc',
      category: 'hack',
      slug: 'shock-arc',
      loop: false,
      gain: 0.90,
      synthEnvelope: {
        wave: 'square', duty: 0.125, attackMs: 2, decayMs: 140, sustain: 0.18, releaseMs: 85,
        pitchStartHz: 1480, pitchEndHz: 310, pitchCurve: 'exp',
        fmDepth: 1150, fmFreqHz: 420, subLayerWave: 'noise', subLayerMix: 0.45
      },
      mut8Variants: { enabled: true, mode: 'round_robin', count: 4, pitchJitterCents: 45, filterJitterHz: 350, seed: 512 },
      fx: { bitcrush: { on: true, amt: 0.45, count: 2 }, delay: { on: true, amt: 0.22, count: 2 } },
      shockChain: { enabled: true, baseQuality: 0.65, chainStepRatio: 0.35, pitchStepSemitones: 2, maxChains: 5, gainDecayPerHop: 0.85 },
      statusMap: { overloadDistortion: 0.25 }
    },
    {
      id: 'sfx_ping_sonar',
      name: 'Ping Radar Sweep',
      category: 'hack',
      slug: 'ping-sweep',
      loop: false,
      gain: 0.82,
      synthEnvelope: {
        wave: 'sine', duty: 0.5, attackMs: 6, decayMs: 220, sustain: 0.16, releaseMs: 240,
        pitchStartHz: 880, pitchEndHz: 1760, pitchCurve: 'exp',
        fmDepth: 90, fmFreqHz: 44, subLayerWave: 'none', subLayerMix: 0.2
      },
      mut8Variants: { enabled: false, mode: 'round_robin', count: 2, pitchJitterCents: 10, filterJitterHz: 50, seed: 12 },
      fx: { delay: { on: true, amt: 0.36, count: 4 }, reverb: { on: true, amt: 0.32, count: 3 } },
      shockChain: { enabled: false },
      statusMap: {}
    },
    {
      id: 'sfx_overheat_ignite',
      name: 'Overheat / Thermal Spike',
      category: 'hack',
      slug: 'overheat-burn',
      loop: false,
      gain: 0.90,
      synthEnvelope: {
        wave: 'saw', duty: 0.5, attackMs: 14, decayMs: 240, sustain: 0.30, releaseMs: 160,
        pitchStartHz: 240, pitchEndHz: 920, pitchCurve: 'exp',
        fmDepth: 320, fmFreqHz: 95, subLayerWave: 'noise', subLayerMix: 0.52
      },
      mut8Variants: { enabled: true, mode: 'round_robin', count: 3, pitchJitterCents: 25, filterJitterHz: 280, seed: 601 },
      fx: { distortion: { on: true, amt: 0.45, count: 2 }, lowpass: { on: true, amt: 0.24, count: 2 } },
      shockChain: { enabled: false },
      statusMap: { burnFilterHz: 2400 }
    },
    {
      id: 'sfx_contagion_pulse',
      name: 'Contagion Bio-Pulse',
      category: 'hack',
      slug: 'contagion-bio',
      loop: false,
      gain: 0.86,
      synthEnvelope: {
        wave: 'triangle', duty: 0.5, attackMs: 18, decayMs: 280, sustain: 0.24, releaseMs: 180,
        pitchStartHz: 420, pitchEndHz: 135, pitchCurve: 'exp',
        fmDepth: 280, fmFreqHz: 18, subLayerWave: 'square', subLayerMix: 0.28
      },
      mut8Variants: { enabled: true, mode: 'round_robin', count: 3, pitchJitterCents: 30, filterJitterHz: 220, seed: 619 },
      fx: { phaser: { on: true, amt: 0.55, count: 6 }, reverb: { on: true, amt: 0.28, count: 2 } },
      shockChain: { enabled: false },
      statusMap: {}
    },
    {
      id: 'sfx_malfunction_err',
      name: 'Cyberware Malfunction Stutter',
      category: 'hack',
      slug: 'malfunction-err',
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: 'square', duty: 0.25, attackMs: 2, decayMs: 190, sustain: 0.22, releaseMs: 110,
        pitchStartHz: 960, pitchEndHz: 180, pitchCurve: 'lin',
        fmDepth: 920, fmFreqHz: 55, subLayerWave: 'noise', subLayerMix: 0.35
      },
      mut8Variants: { enabled: true, mode: 'random', count: 4, pitchJitterCents: 80, filterJitterHz: 500, seed: 707 },
      fx: { bitcrush: { on: true, amt: 0.62, count: 4 }, delay: { on: true, amt: 0.28, count: 3 } },
      shockChain: { enabled: false },
      statusMap: { relicGlitchRate: 0.4 }
    },
    {
      id: 'sfx_detonate_boom',
      name: 'Detonate Grenade 8-Bit Blast',
      category: 'hack',
      slug: 'detonate-boom',
      loop: false,
      gain: 0.98,
      synthEnvelope: {
        wave: 'noise', duty: 0.5, attackMs: 3, decayMs: 420, sustain: 0.22, releaseMs: 340,
        pitchStartHz: 950, pitchEndHz: 65, pitchCurve: 'exp',
        fmDepth: 0, fmFreqHz: 0, subLayerWave: 'triangle', subLayerMix: 0.72
      },
      mut8Variants: { enabled: true, mode: 'random', count: 3, pitchJitterCents: 25, filterJitterHz: 200, seed: 777 },
      fx: { distortion: { on: true, amt: 0.58, count: 2 }, bitcrush: { on: true, amt: 0.44, count: 2 }, reverb: { on: true, amt: 0.30, count: 3 } },
      shockChain: { enabled: false },
      statusMap: {}
    },

    // --- STATUS EFFECTS ---
    {
      id: 'sfx_burn_tick',
      name: 'Burn DoT Crackle Tick',
      category: 'status',
      slug: 'burn-tick',
      loop: true,
      gain: 0.72,
      synthEnvelope: {
        wave: 'noise', duty: 0.5, attackMs: 8, decayMs: 110, sustain: 0.14, releaseMs: 65,
        pitchStartHz: 1850, pitchEndHz: 620, pitchCurve: 'exp',
        fmDepth: 0, fmFreqHz: 0, subLayerWave: 'none', subLayerMix: 0.2
      },
      mut8Variants: { enabled: true, mode: 'random', count: 5, pitchJitterCents: 55, filterJitterHz: 480, seed: 801 },
      fx: { bitcrush: { on: true, amt: 0.35, count: 2 }, lowpass: { on: true, amt: 0.28, count: 1 } },
      shockChain: { enabled: false },
      statusMap: { burnFilterHz: 2200 }
    },
    {
      id: 'sfx_bleed_drip',
      name: 'Bleed Status Slash Tick',
      category: 'status',
      slug: 'bleed-tick',
      loop: false,
      gain: 0.76,
      synthEnvelope: {
        wave: 'saw', duty: 0.5, attackMs: 2, decayMs: 75, sustain: 0.08, releaseMs: 45,
        pitchStartHz: 780, pitchEndHz: 190, pitchCurve: 'exp',
        fmDepth: 160, fmFreqHz: 140, subLayerWave: 'noise', subLayerMix: 0.30
      },
      mut8Variants: { enabled: true, mode: 'round_robin', count: 4, pitchJitterCents: 35, filterJitterHz: 250, seed: 812 },
      fx: { lowpass: { on: true, amt: 0.32, count: 2 } },
      shockChain: { enabled: false },
      statusMap: { bleedClickGain: 0.3 }
    },

    // --- UI, RELIC & SCREENS ---
    {
      id: 'sfx_daemon_tick',
      name: 'Daemon Upload / BIOS Type Tick',
      category: 'ui',
      slug: 'daemon-tick',
      loop: false,
      gain: 0.65,
      synthEnvelope: {
        wave: 'square', duty: 0.125, attackMs: 1, decayMs: 26, sustain: 0.05, releaseMs: 18,
        pitchStartHz: 1420, pitchEndHz: 980, pitchCurve: 'lin',
        fmDepth: 0, fmFreqHz: 0, subLayerWave: 'none', subLayerMix: 0.2
      },
      mut8Variants: { enabled: true, mode: 'round_robin', count: 4, pitchJitterCents: 40, filterJitterHz: 120, seed: 901 },
      fx: { bitcrush: { on: true, amt: 0.20, count: 1 } },
      shockChain: { enabled: false },
      statusMap: {}
    },
    {
      id: 'sfx_block_armor',
      name: 'Clothing Block / Armor Up',
      category: 'ui',
      slug: 'armor-up',
      loop: false,
      gain: 0.80,
      synthEnvelope: {
        wave: 'triangle', duty: 0.5, attackMs: 4, decayMs: 130, sustain: 0.35, releaseMs: 110,
        pitchStartHz: 330, pitchEndHz: 660, pitchCurve: 'exp',
        fmDepth: 120, fmFreqHz: 110, subLayerWave: 'square', subLayerMix: 0.30
      },
      mut8Variants: { enabled: false, mode: 'round_robin', count: 2, pitchJitterCents: 15, filterJitterHz: 80, seed: 905 },
      fx: { reverb: { on: true, amt: 0.22, count: 2 } },
      shockChain: { enabled: false },
      statusMap: {}
    },
    {
      id: 'sfx_victory_stinger',
      name: 'Victory Sparkle Chime',
      category: 'ui',
      slug: 'victory-chime',
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: 'square', duty: 0.25, attackMs: 4, decayMs: 320, sustain: 0.45, releaseMs: 340,
        pitchStartHz: 523.25, pitchEndHz: 1046.5, pitchCurve: 'exp',
        fmDepth: 45, fmFreqHz: 261, subLayerWave: 'triangle', subLayerMix: 0.40
      },
      mut8Variants: { enabled: false, mode: 'round_robin', count: 2, pitchJitterCents: 10, filterJitterHz: 80, seed: 920 },
      fx: { delay: { on: true, amt: 0.34, count: 3 }, reverb: { on: true, amt: 0.36, count: 3 } },
      shockChain: { enabled: false },
      statusMap: {}
    },
    {
      id: 'sfx_relic_glitch',
      name: 'Relic Biochip Glitch Tear',
      category: 'relic',
      slug: 'relic-glitch',
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: 'saw', duty: 0.5, attackMs: 2, decayMs: 210, sustain: 0.26, releaseMs: 140,
        pitchStartHz: 1120, pitchEndHz: 95, pitchCurve: 'lin',
        fmDepth: 1650, fmFreqHz: 78, subLayerWave: 'noise', subLayerMix: 0.48
      },
      mut8Variants: { enabled: true, mode: 'random', count: 6, pitchJitterCents: 110, filterJitterHz: 650, seed: 2077 },
      fx: { bitcrush: { on: true, amt: 0.72, count: 5 }, distortion: { on: true, amt: 0.45, count: 2 } },
      shockChain: { enabled: false },
      statusMap: { relicGlitchRate: 0.75, overloadDistortion: 0.4 }
    },
    {
      id: 'sfx_flatline_down',
      name: 'Flatline Power-Down Drop',
      category: 'relic',
      slug: 'flatline-drop',
      loop: false,
      gain: 0.94,
      synthEnvelope: {
        wave: 'saw', duty: 0.5, attackMs: 5, decayMs: 680, sustain: 0.14, releaseMs: 420,
        pitchStartHz: 620, pitchEndHz: 38, pitchCurve: 'exp',
        fmDepth: 220, fmFreqHz: 32, subLayerWave: 'triangle', subLayerMix: 0.55
      },
      mut8Variants: { enabled: false, mode: 'round_robin', count: 2, pitchJitterCents: 10, filterJitterHz: 50, seed: 999 },
      fx: { bitcrush: { on: true, amt: 0.52, count: 3 }, lowpass: { on: true, amt: 0.42, count: 2 }, reverb: { on: true, amt: 0.45, count: 4 } },
      shockChain: { enabled: false },
      statusMap: {}
    }
  ];

  function getById(id) {
    return PRESETS.find(p => p.id === id) || null;
  }

  function listCategories() {
    return ['weapon', 'hack', 'status', 'ui', 'relic'];
  }

  function applyPresetToCue(cue, presetId) {
    const p = getById(presetId);
    if (!cue || !p) return false;
    cue.cueId = p.id;
    cue.category = p.category;
    if (cue.sourceMode === 'wav_import' && !cue.waveformImport) {
      cue.sourceMode = 'synth';
    } else if (cue.sourceMode !== 'hybrid') {
      cue.sourceMode = 'synth';
    }
    cue.loop = !!p.loop;
    cue.gain = p.gain != null ? p.gain : 0.85;
    cue.synthEnvelope = Object.assign({}, p.synthEnvelope);
    cue.mut8Variants = Object.assign({}, p.mut8Variants);
    cue.fxChain = makeFx(p.fx);
    cue.reactiveHooks.shockChain = Object.assign(
      { enabled: false, baseQuality: 0.5, chainStepRatio: 0.35, pitchStepSemitones: 2, maxChains: 5, gainDecayPerHop: 0.85 },
      p.shockChain || {}
    );
    cue.reactiveHooks.statusMap = Object.assign(
      { burnFilterHz: 0, bleedClickGain: 0, relicGlitchRate: 0, overloadDistortion: 0 },
      p.statusMap || {}
    );
    if (!cue.exportMeta) cue.exportMeta = { presetSlug: '', lockedFallbackName: '', tokenFlags: ['wave', 'fx'], lastExport: '' };
    cue.exportMeta.presetSlug = p.slug;
    return true;
  }

  function randomizeCue(cue, seed) {
    if (!cue) return;
    const rng = (seed !== undefined && seed !== null) ? S.createRng(seed) : Math.random;
    const waves = ['square', 'saw', 'triangle', 'sine', 'noise'];
    const subs = ['none', 'none', 'triangle', 'noise', 'square'];
    const duties = [0.125, 0.25, 0.5, 0.75];

    cue.synthEnvelope = {
      wave: waves[Math.floor(rng() * waves.length)],
      duty: duties[Math.floor(rng() * duties.length)],
      attackMs: Math.round(1 + Math.pow(rng(), 2) * 45),
      decayMs: Math.round(35 + rng() * 340),
      sustain: Number((0.05 + rng() * 0.45).toFixed(2)),
      releaseMs: Math.round(25 + rng() * 240),
      pitchStartHz: Math.round(120 + rng() * 2200),
      pitchEndHz: Math.round(45 + rng() * 1400),
      pitchCurve: rng() < 0.75 ? 'exp' : 'lin',
      fmDepth: rng() < 0.5 ? Math.round(60 + rng() * 1200) : 0,
      fmFreqHz: rng() < 0.5 ? Math.round(24 + rng() * 480) : 0,
      subLayerWave: subs[Math.floor(rng() * subs.length)],
      subLayerMix: Number((0.2 + rng() * 0.45).toFixed(2))
    };

    const fx = S.createDefaultFxChain();
    const fxPool = ['bitcrush', 'distortion', 'lowpass', 'phaser', 'flanger', 'delay', 'reverb'];
    const count = 1 + Math.floor(rng() * 2);
    for (let i = 0; i < count; i++) {
      const id = fxPool[Math.floor(rng() * fxPool.length)];
      const meta = S.FX_CATALOG.find(x => x.id === id);
      fx[id].on = true;
      fx[id].amt = Number((0.18 + rng() * 0.48).toFixed(2));
      fx[id].count = Math.round(meta.minCount + rng() * (meta.maxCount - meta.minCount));
    }
    cue.fxChain = fx;
    // Clear preset slug so Cyberpunk fallback name library kicks in if user hasn't typed a custom name
    if (cue.exportMeta) {
      cue.exportMeta.presetSlug = '';
      cue.exportMeta.lockedFallbackName = S.rollCyberpunkName();
    }
  }

  function mutateCue(cue, intensity, seed) {
    if (!cue || !cue.synthEnvelope) return;
    const rng = (seed !== undefined && seed !== null) ? S.createRng(seed) : Math.random;
    const amt = S.clamp(intensity != null ? intensity : 0.35, 0.08, 1.0);
    const e = cue.synthEnvelope;
    const j = (v, span, lo, hi, dec) => {
      const next = S.clamp(v + (rng() * 2 - 1) * span * amt, lo, hi);
      return dec ? Number(next.toFixed(dec)) : Math.round(next);
    };

    e.attackMs = j(e.attackMs, 18, 1, 200, 0);
    e.decayMs = j(e.decayMs, 95, 20, 900, 0);
    e.sustain = j(e.sustain, 0.25, 0.02, 0.95, 2);
    e.releaseMs = j(e.releaseMs, 80, 15, 800, 0);
    e.pitchStartHz = j(e.pitchStartHz, Math.max(80, e.pitchStartHz * 0.45), 35, 6000, 0);
    e.pitchEndHz = j(e.pitchEndHz, Math.max(40, e.pitchEndHz * 0.45), 28, 5000, 0);
    if (e.fmDepth > 0 || rng() < amt * 0.25) {
      e.fmDepth = j(e.fmDepth, 320, 0, 2200, 0);
      e.fmFreqHz = j(e.fmFreqHz || 90, 140, 10, 1200, 0);
    }

    if (cue.mut8Variants) {
      cue.mut8Variants.seed = (Math.round(cue.mut8Variants.seed || 42) + 37) % 9999 + 1;
    }
  }

  return {
    PRESETS,
    getById,
    listCategories,
    applyPresetToCue,
    randomizeCue,
    mutateCue
  };
})();
