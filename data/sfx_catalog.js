// ============================================================================
// NIGHT CITY SLAY // DEFAULT 8-BIT SFX CATALOG & EVENT MAP (data/sfx_catalog.js)
// Pure data module — edit, re-map, or append cues here with zero engine drift.
// Incorporates all 19 Audio Studio SFX Creator presets by default, expanded
// with the `item` and `enemy` gameplay cue groups from CP - MDS Audio Spec §5.
// Schema-compatible with audio-studio/src/audio_schema.js (v1.0.0) so exported
// sfx_bank.json files can hot-override or extend cues at runtime.
// ============================================================================
window.NCS_SFX_CATALOG = (() => {
  const SCHEMA_VERSION = "1.0.0";
  const BANK_ID = "ncs_sfx_core";

  // Category gain buses (0.0 - 1.0) — editable or adjustable at runtime
  const CATEGORY_GAINS = {
    weapon: 0.90,
    hack:   0.88,
    status: 0.72,
    item:   0.88,
    enemy:  0.86,
    ui:     0.78,
    relic:  0.90
  };

  // Default 8-bit polyphonic SFX cues (Audio Studio format)
  const CUES = {
    // ========================================================================
    // 1. WEAPONS (Audio Studio Presets)
    // ========================================================================
    sfx_unity_shot: {
      cueId: "sfx_unity_shot",
      name: "Corpo Unity Pistol Shot",
      category: "weapon",
      sourceMode: "synth",
      loop: false,
      gain: 0.90,
      synthEnvelope: {
        wave: "noise", duty: 0.5, attackMs: 2, decayMs: 95, sustain: 0.08, releaseMs: 55,
        pitchStartHz: 1150, pitchEndHz: 140, pitchCurve: "exp",
        fmDepth: 0, fmFreqHz: 0, subLayerWave: "triangle", subLayerMix: 0.55
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 4, pitchJitterCents: 35, filterJitterHz: 320, seed: 101 },
      fxChain: { bitcrush: { on: true, amt: 0.30, count: 1 }, distortion: { on: true, amt: 0.32, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_saratoga_burst: {
      cueId: "sfx_saratoga_burst",
      name: "Militech Saratoga SMG Pop",
      category: "weapon",
      sourceMode: "synth",
      loop: false,
      gain: 0.85,
      synthEnvelope: {
        wave: "noise", duty: 0.5, attackMs: 2, decayMs: 65, sustain: 0.06, releaseMs: 38,
        pitchStartHz: 1550, pitchEndHz: 240, pitchCurve: "exp",
        fmDepth: 0, fmFreqHz: 0, subLayerWave: "square", subLayerMix: 0.42
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 5, pitchJitterCents: 45, filterJitterHz: 420, seed: 108 },
      fxChain: { bitcrush: { on: true, amt: 0.25, count: 1 }, delay: { on: true, amt: 0.16, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_katana_slice: {
      cueId: "sfx_katana_slice",
      name: "Street Kid Katana / Mantis Slice",
      category: "weapon",
      sourceMode: "synth",
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: "saw", duty: 0.5, attackMs: 2, decayMs: 115, sustain: 0.12, releaseMs: 75,
        pitchStartHz: 2200, pitchEndHz: 280, pitchCurve: "exp",
        fmDepth: 520, fmFreqHz: 340, subLayerWave: "noise", subLayerMix: 0.48
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 4, pitchJitterCents: 40, filterJitterHz: 350, seed: 204 },
      fxChain: { flanger: { on: true, amt: 0.34, count: 2 }, distortion: { on: true, amt: 0.25, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: { bleedClickGain: 0.25 } }
    },

    sfx_blunt_impact: {
      cueId: "sfx_blunt_impact",
      name: "Nomad Blunt / Gorilla Slam",
      category: "weapon",
      sourceMode: "synth",
      loop: false,
      gain: 0.96,
      synthEnvelope: {
        wave: "triangle", duty: 0.5, attackMs: 2, decayMs: 185, sustain: 0.12, releaseMs: 110,
        pitchStartHz: 260, pitchEndHz: 42, pitchCurve: "exp",
        fmDepth: 140, fmFreqHz: 68, subLayerWave: "noise", subLayerMix: 0.45
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 3, pitchJitterCents: 28, filterJitterHz: 180, seed: 303 },
      fxChain: { distortion: { on: true, amt: 0.48, count: 2 }, bitcrush: { on: true, amt: 0.28, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_crit_weakpoint: {
      cueId: "sfx_crit_weakpoint",
      name: "CRIT 2x Weakpoint Breach",
      category: "weapon",
      sourceMode: "synth",
      loop: false,
      gain: 0.94,
      synthEnvelope: {
        wave: "square", duty: 0.25, attackMs: 2, decayMs: 165, sustain: 0.35, releaseMs: 140,
        pitchStartHz: 520, pitchEndHz: 1760, pitchCurve: "exp",
        fmDepth: 480, fmFreqHz: 220, subLayerWave: "noise", subLayerMix: 0.35
      },
      mut8Variants: { enabled: false, mode: "round_robin", count: 2, pitchJitterCents: 15, filterJitterHz: 100, seed: 77 },
      fxChain: { delay: { on: true, amt: 0.28, count: 2 }, distortion: { on: true, amt: 0.30, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_armor_shatter: {
      cueId: "sfx_armor_shatter",
      name: "Armor Break / Shield Shatter",
      category: "weapon",
      sourceMode: "synth",
      loop: false,
      gain: 0.92,
      synthEnvelope: {
        wave: "noise", duty: 0.5, attackMs: 2, decayMs: 240, sustain: 0.18, releaseMs: 160,
        pitchStartHz: 2800, pitchEndHz: 320, pitchCurve: "exp",
        fmDepth: 0, fmFreqHz: 0, subLayerWave: "square", subLayerMix: 0.50
      },
      mut8Variants: { enabled: true, mode: "random", count: 3, pitchJitterCents: 30, filterJitterHz: 400, seed: 410 },
      fxChain: { bitcrush: { on: true, amt: 0.42, count: 2 }, reverb: { on: true, amt: 0.26, count: 2 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    // ========================================================================
    // 2. QUICK HACKS & SHOCK CHAIN ARC (Audio Studio Presets)
    // ========================================================================
    sfx_shock_arc: {
      cueId: "sfx_shock_arc",
      name: "Short Circuit / Shock 35% Chain Arc",
      category: "hack",
      sourceMode: "synth",
      loop: false,
      gain: 0.90,
      synthEnvelope: {
        wave: "square", duty: 0.125, attackMs: 2, decayMs: 140, sustain: 0.18, releaseMs: 85,
        pitchStartHz: 1480, pitchEndHz: 310, pitchCurve: "exp",
        fmDepth: 1150, fmFreqHz: 420, subLayerWave: "noise", subLayerMix: 0.45
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 4, pitchJitterCents: 45, filterJitterHz: 350, seed: 512 },
      fxChain: { bitcrush: { on: true, amt: 0.45, count: 2 }, delay: { on: true, amt: 0.22, count: 2 } },
      reactiveHooks: {
        shockChain: { enabled: true, baseQuality: 0.65, chainStepRatio: 0.35, pitchStepSemitones: 2, maxChains: 5, gainDecayPerHop: 0.85 },
        statusMap: { overloadDistortion: 0.25 }
      }
    },

    sfx_ping_sonar: {
      cueId: "sfx_ping_sonar",
      name: "Ping Radar Sweep",
      category: "hack",
      sourceMode: "synth",
      loop: false,
      gain: 0.82,
      synthEnvelope: {
        wave: "sine", duty: 0.5, attackMs: 6, decayMs: 220, sustain: 0.16, releaseMs: 240,
        pitchStartHz: 880, pitchEndHz: 1760, pitchCurve: "exp",
        fmDepth: 90, fmFreqHz: 44, subLayerWave: "none", subLayerMix: 0.20
      },
      mut8Variants: { enabled: false, mode: "round_robin", count: 2, pitchJitterCents: 10, filterJitterHz: 50, seed: 12 },
      fxChain: { delay: { on: true, amt: 0.36, count: 4 }, reverb: { on: true, amt: 0.32, count: 3 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_overheat_ignite: {
      cueId: "sfx_overheat_ignite",
      name: "Overheat / Thermal Spike",
      category: "hack",
      sourceMode: "synth",
      loop: false,
      gain: 0.90,
      synthEnvelope: {
        wave: "saw", duty: 0.5, attackMs: 14, decayMs: 240, sustain: 0.30, releaseMs: 160,
        pitchStartHz: 240, pitchEndHz: 920, pitchCurve: "exp",
        fmDepth: 320, fmFreqHz: 95, subLayerWave: "noise", subLayerMix: 0.52
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 3, pitchJitterCents: 25, filterJitterHz: 280, seed: 601 },
      fxChain: { distortion: { on: true, amt: 0.45, count: 2 }, lowpass: { on: true, amt: 0.24, count: 2 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: { burnFilterHz: 2400 } }
    },

    sfx_contagion_pulse: {
      cueId: "sfx_contagion_pulse",
      name: "Contagion Bio-Pulse",
      category: "hack",
      sourceMode: "synth",
      loop: false,
      gain: 0.86,
      synthEnvelope: {
        wave: "triangle", duty: 0.5, attackMs: 18, decayMs: 280, sustain: 0.24, releaseMs: 180,
        pitchStartHz: 420, pitchEndHz: 135, pitchCurve: "exp",
        fmDepth: 280, fmFreqHz: 18, subLayerWave: "square", subLayerMix: 0.28
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 3, pitchJitterCents: 30, filterJitterHz: 220, seed: 619 },
      fxChain: { phaser: { on: true, amt: 0.55, count: 6 }, reverb: { on: true, amt: 0.28, count: 2 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_malfunction_err: {
      cueId: "sfx_malfunction_err",
      name: "Cyberware Malfunction Stutter",
      category: "hack",
      sourceMode: "synth",
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: "square", duty: 0.25, attackMs: 2, decayMs: 190, sustain: 0.22, releaseMs: 110,
        pitchStartHz: 960, pitchEndHz: 180, pitchCurve: "lin",
        fmDepth: 920, fmFreqHz: 55, subLayerWave: "noise", subLayerMix: 0.35
      },
      mut8Variants: { enabled: true, mode: "random", count: 4, pitchJitterCents: 80, filterJitterHz: 500, seed: 707 },
      fxChain: { bitcrush: { on: true, amt: 0.62, count: 4 }, delay: { on: true, amt: 0.28, count: 3 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: { relicGlitchRate: 0.4 } }
    },

    sfx_detonate_boom: {
      cueId: "sfx_detonate_boom",
      name: "Detonate Grenade 8-Bit Blast",
      category: "hack",
      sourceMode: "synth",
      loop: false,
      gain: 0.98,
      synthEnvelope: {
        wave: "noise", duty: 0.5, attackMs: 3, decayMs: 420, sustain: 0.22, releaseMs: 340,
        pitchStartHz: 950, pitchEndHz: 65, pitchCurve: "exp",
        fmDepth: 0, fmFreqHz: 0, subLayerWave: "triangle", subLayerMix: 0.72
      },
      mut8Variants: { enabled: true, mode: "random", count: 3, pitchJitterCents: 25, filterJitterHz: 200, seed: 777 },
      fxChain: { distortion: { on: true, amt: 0.58, count: 2 }, bitcrush: { on: true, amt: 0.44, count: 2 }, reverb: { on: true, amt: 0.30, count: 3 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    // ========================================================================
    // 3. STATUS EFFECTS (Audio Studio Presets)
    // ========================================================================
    sfx_burn_tick: {
      cueId: "sfx_burn_tick",
      name: "Burn DoT Crackle Tick",
      category: "status",
      sourceMode: "synth",
      loop: false,
      gain: 0.72,
      synthEnvelope: {
        wave: "noise", duty: 0.5, attackMs: 8, decayMs: 110, sustain: 0.14, releaseMs: 65,
        pitchStartHz: 1850, pitchEndHz: 620, pitchCurve: "exp",
        fmDepth: 0, fmFreqHz: 0, subLayerWave: "none", subLayerMix: 0.20
      },
      mut8Variants: { enabled: true, mode: "random", count: 5, pitchJitterCents: 55, filterJitterHz: 480, seed: 801 },
      fxChain: { bitcrush: { on: true, amt: 0.35, count: 2 }, lowpass: { on: true, amt: 0.28, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: { burnFilterHz: 2200 } }
    },

    sfx_bleed_drip: {
      cueId: "sfx_bleed_drip",
      name: "Bleed Status Slash Tick",
      category: "status",
      sourceMode: "synth",
      loop: false,
      gain: 0.76,
      synthEnvelope: {
        wave: "saw", duty: 0.5, attackMs: 2, decayMs: 75, sustain: 0.08, releaseMs: 45,
        pitchStartHz: 780, pitchEndHz: 190, pitchCurve: "exp",
        fmDepth: 160, fmFreqHz: 140, subLayerWave: "noise", subLayerMix: 0.30
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 4, pitchJitterCents: 35, filterJitterHz: 250, seed: 812 },
      fxChain: { lowpass: { on: true, amt: 0.32, count: 2 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: { bleedClickGain: 0.3 } }
    },

    // ========================================================================
    // 4. UI, RELIC & SCREENS (Audio Studio Presets)
    // ========================================================================
    sfx_daemon_tick: {
      cueId: "sfx_daemon_tick",
      name: "Daemon Upload / BIOS Type Tick",
      category: "ui",
      sourceMode: "synth",
      loop: false,
      gain: 0.65,
      synthEnvelope: {
        wave: "square", duty: 0.125, attackMs: 1, decayMs: 26, sustain: 0.05, releaseMs: 18,
        pitchStartHz: 1420, pitchEndHz: 980, pitchCurve: "lin",
        fmDepth: 0, fmFreqHz: 0, subLayerWave: "none", subLayerMix: 0.20
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 4, pitchJitterCents: 40, filterJitterHz: 120, seed: 901 },
      fxChain: { bitcrush: { on: true, amt: 0.20, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_block_armor: {
      cueId: "sfx_block_armor",
      name: "Clothing Block / Armor Up",
      category: "ui",
      sourceMode: "synth",
      loop: false,
      gain: 0.80,
      synthEnvelope: {
        wave: "triangle", duty: 0.5, attackMs: 4, decayMs: 130, sustain: 0.35, releaseMs: 110,
        pitchStartHz: 330, pitchEndHz: 660, pitchCurve: "exp",
        fmDepth: 120, fmFreqHz: 110, subLayerWave: "square", subLayerMix: 0.30
      },
      mut8Variants: { enabled: false, mode: "round_robin", count: 2, pitchJitterCents: 15, filterJitterHz: 80, seed: 905 },
      fxChain: { reverb: { on: true, amt: 0.22, count: 2 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_victory_stinger: {
      cueId: "sfx_victory_stinger",
      name: "Victory Sparkle Chime",
      category: "ui",
      sourceMode: "synth",
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: "square", duty: 0.25, attackMs: 4, decayMs: 320, sustain: 0.45, releaseMs: 340,
        pitchStartHz: 523.25, pitchEndHz: 1046.5, pitchCurve: "exp",
        fmDepth: 45, fmFreqHz: 261, subLayerWave: "triangle", subLayerMix: 0.40
      },
      mut8Variants: { enabled: false, mode: "round_robin", count: 2, pitchJitterCents: 10, filterJitterHz: 80, seed: 920 },
      fxChain: { delay: { on: true, amt: 0.34, count: 3 }, reverb: { on: true, amt: 0.36, count: 3 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_relic_glitch: {
      cueId: "sfx_relic_glitch",
      name: "Relic Biochip Glitch Tear",
      category: "relic",
      sourceMode: "synth",
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: "saw", duty: 0.5, attackMs: 2, decayMs: 210, sustain: 0.26, releaseMs: 140,
        pitchStartHz: 1120, pitchEndHz: 95, pitchCurve: "lin",
        fmDepth: 1650, fmFreqHz: 78, subLayerWave: "noise", subLayerMix: 0.48
      },
      mut8Variants: { enabled: true, mode: "random", count: 6, pitchJitterCents: 110, filterJitterHz: 650, seed: 2077 },
      fxChain: { bitcrush: { on: true, amt: 0.72, count: 5 }, distortion: { on: true, amt: 0.45, count: 2 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: { relicGlitchRate: 0.75, overloadDistortion: 0.4 } }
    },

    sfx_flatline_down: {
      cueId: "sfx_flatline_down",
      name: "Flatline Power-Down Drop",
      category: "relic",
      sourceMode: "synth",
      loop: false,
      gain: 0.94,
      synthEnvelope: {
        wave: "saw", duty: 0.5, attackMs: 5, decayMs: 680, sustain: 0.14, releaseMs: 420,
        pitchStartHz: 620, pitchEndHz: 38, pitchCurve: "exp",
        fmDepth: 220, fmFreqHz: 32, subLayerWave: "triangle", subLayerMix: 0.55
      },
      mut8Variants: { enabled: false, mode: "round_robin", count: 2, pitchJitterCents: 10, filterJitterHz: 50, seed: 999 },
      fxChain: { bitcrush: { on: true, amt: 0.52, count: 3 }, lowpass: { on: true, amt: 0.42, count: 2 }, reverb: { on: true, amt: 0.45, count: 4 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    // ========================================================================
    // 5. BELT ITEMS (Audio Spec §5 — Category: "item")
    // ========================================================================
    sfx_item_heal: {
      cueId: "sfx_item_heal",
      name: "Belt Inhaler Heal (MaxDoc / Bounce Back)",
      category: "item",
      sourceMode: "synth",
      loop: false,
      gain: 0.86,
      synthEnvelope: {
        wave: "triangle", duty: 0.5, attackMs: 12, decayMs: 210, sustain: 0.36, releaseMs: 180,
        pitchStartHz: 392, pitchEndHz: 880, pitchCurve: "exp",
        fmDepth: 40, fmFreqHz: 196, subLayerWave: "noise", subLayerMix: 0.24
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 2, pitchJitterCents: 20, filterJitterHz: 120, seed: 1101 },
      fxChain: { delay: { on: true, amt: 0.22, count: 2 }, reverb: { on: true, amt: 0.28, count: 2 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_item_boost: {
      cueId: "sfx_item_boost",
      name: "Combat Booster / Stim Injection (Black Lace / Tyrosine)",
      category: "item",
      sourceMode: "synth",
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: "saw", duty: 0.5, attackMs: 6, decayMs: 190, sustain: 0.30, releaseMs: 140,
        pitchStartHz: 260, pitchEndHz: 1040, pitchCurve: "exp",
        fmDepth: 220, fmFreqHz: 130, subLayerWave: "noise", subLayerMix: 0.32
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 2, pitchJitterCents: 25, filterJitterHz: 180, seed: 1102 },
      fxChain: { phaser: { on: true, amt: 0.38, count: 4 }, distortion: { on: true, amt: 0.22, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_item_ram_jolt: {
      cueId: "sfx_item_ram_jolt",
      name: "RAM Jolt / Capacity & Breach Shard Surge",
      category: "item",
      sourceMode: "synth",
      loop: false,
      gain: 0.86,
      synthEnvelope: {
        wave: "square", duty: 0.25, attackMs: 2, decayMs: 150, sustain: 0.26, releaseMs: 130,
        pitchStartHz: 440, pitchEndHz: 1760, pitchCurve: "exp",
        fmDepth: 340, fmFreqHz: 220, subLayerWave: "triangle", subLayerMix: 0.30
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 2, pitchJitterCents: 18, filterJitterHz: 140, seed: 1103 },
      fxChain: { bitcrush: { on: true, amt: 0.24, count: 1 }, delay: { on: true, amt: 0.30, count: 3 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_item_grenade_emp: {
      cueId: "sfx_item_grenade_emp",
      name: "EMP Grenade Discharge",
      category: "item",
      sourceMode: "synth",
      loop: false,
      gain: 0.94,
      synthEnvelope: {
        wave: "square", duty: 0.125, attackMs: 3, decayMs: 310, sustain: 0.22, releaseMs: 220,
        pitchStartHz: 1800, pitchEndHz: 110, pitchCurve: "exp",
        fmDepth: 1280, fmFreqHz: 310, subLayerWave: "noise", subLayerMix: 0.56
      },
      mut8Variants: { enabled: true, mode: "random", count: 3, pitchJitterCents: 35, filterJitterHz: 280, seed: 1104 },
      fxChain: { bitcrush: { on: true, amt: 0.50, count: 3 }, distortion: { on: true, amt: 0.38, count: 1 }, reverb: { on: true, amt: 0.24, count: 2 } },
      reactiveHooks: { shockChain: { enabled: true, baseQuality: 0.35, chainStepRatio: 0.35, pitchStepSemitones: 2, maxChains: 4, gainDecayPerHop: 0.85 }, statusMap: {} }
    },

    // ========================================================================
    // 6. ENEMY INTENTS: ARMOR, HEAL, BUFF & DAEMON CAST (Audio Spec §5)
    // ========================================================================
    sfx_enemy_armor_up: {
      cueId: "sfx_enemy_armor_up",
      name: "Enemy Defense / Chrome Plating Clang",
      category: "enemy",
      sourceMode: "synth",
      loop: false,
      gain: 0.86,
      synthEnvelope: {
        wave: "square", duty: 0.375, attackMs: 3, decayMs: 145, sustain: 0.22, releaseMs: 95,
        pitchStartHz: 210, pitchEndHz: 420, pitchCurve: "exp",
        fmDepth: 540, fmFreqHz: 290, subLayerWave: "triangle", subLayerMix: 0.45
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 3, pitchJitterCents: 30, filterJitterHz: 220, seed: 1201 },
      fxChain: { lowpass: { on: true, amt: 0.24, count: 1 }, bitcrush: { on: true, amt: 0.26, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_enemy_heal: {
      cueId: "sfx_enemy_heal",
      name: "Enemy Self-Repair / Painkiller Swell",
      category: "enemy",
      sourceMode: "synth",
      loop: false,
      gain: 0.82,
      synthEnvelope: {
        wave: "triangle", duty: 0.5, attackMs: 28, decayMs: 260, sustain: 0.38, releaseMs: 200,
        pitchStartHz: 220, pitchEndHz: 520, pitchCurve: "exp",
        fmDepth: 65, fmFreqHz: 88, subLayerWave: "sine", subLayerMix: 0.35
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 2, pitchJitterCents: 20, filterJitterHz: 140, seed: 1202 },
      fxChain: { phaser: { on: true, amt: 0.30, count: 2 }, reverb: { on: true, amt: 0.26, count: 2 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_enemy_buff: {
      cueId: "sfx_enemy_buff",
      name: "Enemy Enrage / Juice Up / Damage Buff",
      category: "enemy",
      sourceMode: "synth",
      loop: false,
      gain: 0.88,
      synthEnvelope: {
        wave: "saw", duty: 0.5, attackMs: 12, decayMs: 240, sustain: 0.34, releaseMs: 160,
        pitchStartHz: 145, pitchEndHz: 580, pitchCurve: "exp",
        fmDepth: 280, fmFreqHz: 110, subLayerWave: "square", subLayerMix: 0.38
      },
      mut8Variants: { enabled: true, mode: "round_robin", count: 2, pitchJitterCents: 25, filterJitterHz: 200, seed: 1203 },
      fxChain: { distortion: { on: true, amt: 0.42, count: 2 }, bitcrush: { on: true, amt: 0.22, count: 1 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: {} }
    },

    sfx_enemy_daemon_cast: {
      cueId: "sfx_enemy_daemon_cast",
      name: "Enemy Netrunner Daemon / Status Cast",
      category: "enemy",
      sourceMode: "synth",
      loop: false,
      gain: 0.86,
      synthEnvelope: {
        wave: "square", duty: 0.125, attackMs: 2, decayMs: 210, sustain: 0.24, releaseMs: 130,
        pitchStartHz: 1260, pitchEndHz: 220, pitchCurve: "lin",
        fmDepth: 880, fmFreqHz: 72, subLayerWave: "noise", subLayerMix: 0.36
      },
      mut8Variants: { enabled: true, mode: "random", count: 2, pitchJitterCents: 55, filterJitterHz: 340, seed: 1204 },
      fxChain: { bitcrush: { on: true, amt: 0.54, count: 3 }, delay: { on: true, amt: 0.24, count: 2 } },
      reactiveHooks: { shockChain: { enabled: false }, statusMap: { relicGlitchRate: 0.35 } }
    }
  };

  // High-level semantic event -> Cue ID lookup table.
  // Edit or extend mappings here without touching engine.js or belt_items.js!
  const EVENT_CUE_MAP = {
    // Weapons & Hits
    weapon_firearm:        "sfx_unity_shot",
    weapon_smg:            "sfx_saratoga_burst",
    weapon_edged:          "sfx_katana_slice",
    weapon_blunt:          "sfx_blunt_impact",
    weapon_crit:           "sfx_crit_weakpoint",
    armor_break:           "sfx_armor_shatter",
    player_hit:            "sfx_blunt_impact",

    // Quick Hacks
    hack_default:          "sfx_daemon_tick",
    hack_short_circuit:    "sfx_shock_arc",
    hack_shock_arc:        "sfx_shock_arc",
    hack_ping:             "sfx_ping_sonar",
    hack_overheat:         "sfx_overheat_ignite",
    hack_contagion:        "sfx_contagion_pulse",
    hack_malfunction:      "sfx_malfunction_err",
    hack_reboot_optics:    "sfx_malfunction_err",
    hack_synapse_burnout:  "sfx_shock_arc",
    hack_detonate_grenade: "sfx_detonate_boom",
    hack_cyberpsychosis:   "sfx_relic_glitch",
    hack_suicide:          "sfx_crit_weakpoint",
    hack_system_collapse:  "sfx_flatline_down",

    // Status DoTs
    status_burn:           "sfx_burn_tick",
    status_overheat:       "sfx_burn_tick",
    status_bleed:          "sfx_bleed_drip",
    status_contagion:      "sfx_contagion_pulse",
    status_shock:          "sfx_shock_arc",
    status_blind:          "sfx_malfunction_err",
    status_malfunction:    "sfx_malfunction_err",

    // Belt Items
    item_heal:             "sfx_item_heal",
    item_boost:            "sfx_item_boost",
    item_ram_jolt:         "sfx_item_ram_jolt",
    item_frag:             "sfx_detonate_boom",
    item_emp:              "sfx_item_grenade_emp",

    // Enemy Intents
    enemy_armor_up:        "sfx_enemy_armor_up",
    enemy_heal:            "sfx_enemy_heal",
    enemy_buff:            "sfx_enemy_buff",
    enemy_daemon_cast:     "sfx_enemy_daemon_cast",
    enemy_attack:          "sfx_unity_shot",

    // UI, Clothing, Relic & Screens
    clothing_block:        "sfx_block_armor",
    ui_tick:               "sfx_daemon_tick",
    ui_select:             "sfx_daemon_tick",
    victory:               "sfx_victory_stinger",
    relic_glitch:          "sfx_relic_glitch",
    flatline:              "sfx_flatline_down"
  };

  return {
    SCHEMA_VERSION,
    BANK_ID,
    CATEGORY_GAINS,
    CUES,
    EVENT_CUE_MAP
  };
})();
