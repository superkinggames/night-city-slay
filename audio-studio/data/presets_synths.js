// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — SYNTH & PAD PRESETS
// File 5: audio-studio/data/presets_synths.js
// Standard synths, lush 8-bit pads, classic old-school console patches
// (NES 2A03, Game Boy DMG, C64 SID, Genesis/MD, SNES, PC Engine, Atari),
// plus bounded Random & Mut8 mutators for individual synth lanes.
// Depends on: audio-studio/src/audio_schema.js
// ============================================================================
window.NCS_SYNTH_PRESETS = (() => {
  const S = window.NCS_AUDIO_SCHEMA;

  function makeFx(overrides) {
    const fx = S.createDefaultFxChain();
    if (!overrides) return fx;
    Object.keys(overrides).forEach(k => {
      if (fx[k]) {
        fx[k] = Object.assign({}, fx[k], overrides[k]);
      }
    });
    return fx;
  }

  const PRESETS = [
    // --- CLASSIC OLD-SCHOOL CONSOLES ---
    {
      id: 'nes_pulse_25',
      name: 'NES 2A03 Pulse 25% Lead',
      category: 'Classic Consoles',
      slug: 'nes-pulse25',
      wave: 'square',
      duty: 0.25,
      octaveOffset: 0,
      adsr: { attackMs: 4, decayMs: 110, sustain: 0.62, releaseMs: 85 },
      gain: 0.74,
      pan: 0,
      fx: {}
    },
    {
      id: 'nes_pulse_125',
      name: 'NES 2A03 Nasal 12.5% Arp',
      category: 'Classic Consoles',
      slug: 'nes-pulse125',
      wave: 'square',
      duty: 0.125,
      octaveOffset: 0,
      adsr: { attackMs: 2, decayMs: 75, sustain: 0.28, releaseMs: 55 },
      gain: 0.68,
      pan: 0.15,
      fx: { delay: { on: true, amt: 0.22, count: 2 } }
    },
    {
      id: 'nes_tri_bass',
      name: 'NES 2A03 Triangle Bass',
      category: 'Classic Consoles',
      slug: 'nes-tribass',
      wave: 'triangle',
      duty: 0.5,
      octaveOffset: -1,
      adsr: { attackMs: 3, decayMs: 90, sustain: 0.85, releaseMs: 60 },
      gain: 0.92,
      pan: 0,
      fx: {}
    },
    {
      id: 'gb_dmg_square',
      name: 'Game Boy DMG Hero Square',
      category: 'Classic Consoles',
      slug: 'gb-hero',
      wave: 'square',
      duty: 0.5,
      octaveOffset: 0,
      adsr: { attackMs: 5, decayMs: 130, sustain: 0.50, releaseMs: 90 },
      gain: 0.72,
      pan: 0,
      fx: { bitcrush: { on: true, amt: 0.24, count: 1 } }
    },
    {
      id: 'gb_wave_pluck',
      name: 'Game Boy Wave Pluck',
      category: 'Classic Consoles',
      slug: 'gb-pluck',
      wave: 'triangle',
      duty: 0.5,
      octaveOffset: 0,
      adsr: { attackMs: 2, decayMs: 95, sustain: 0.18, releaseMs: 65 },
      gain: 0.78,
      pan: -0.15,
      fx: { bitcrush: { on: true, amt: 0.35, count: 2 } }
    },
    {
      id: 'c64_sid_lead',
      name: 'C64 SID Razor Saw Lead',
      category: 'Classic Consoles',
      slug: 'c64-sid-lead',
      wave: 'saw',
      duty: 0.5,
      octaveOffset: 0,
      adsr: { attackMs: 6, decayMs: 160, sustain: 0.68, releaseMs: 120 },
      gain: 0.70,
      pan: 0,
      fx: {
        lowpass: { on: true, amt: 0.32, count: 2 },
        phaser: { on: true, amt: 0.30, count: 4 }
      }
    },
    {
      id: 'c64_sid_bass',
      name: 'C64 SID Growl Bass',
      category: 'Classic Consoles',
      slug: 'c64-sid-bass',
      wave: 'saw',
      duty: 0.5,
      octaveOffset: -1,
      adsr: { attackMs: 4, decayMs: 130, sustain: 0.72, releaseMs: 80 },
      gain: 0.84,
      pan: 0,
      fx: {
        lowpass: { on: true, amt: 0.55, count: 2 },
        distortion: { on: true, amt: 0.28, count: 1 }
      }
    },
    {
      id: 'genesis_fm_bass',
      name: 'Genesis / MD Punch Bass',
      category: 'Classic Consoles',
      slug: 'md-bass',
      wave: 'square',
      duty: 0.25,
      octaveOffset: -1,
      adsr: { attackMs: 2, decayMs: 115, sustain: 0.42, releaseMs: 70 },
      gain: 0.86,
      pan: 0,
      fx: {
        distortion: { on: true, amt: 0.34, count: 1 },
        lowpass: { on: true, amt: 0.45, count: 1 }
      }
    },
    {
      id: 'snes_warm_pad',
      name: 'SNES 16-Bit Warm Pad',
      category: 'Classic Consoles',
      slug: 'snes-pad',
      wave: 'triangle',
      duty: 0.5,
      octaveOffset: 0,
      adsr: { attackMs: 140, decayMs: 320, sustain: 0.76, releaseMs: 420 },
      gain: 0.66,
      pan: 0,
      fx: {
        lowpass: { on: true, amt: 0.38, count: 1 },
        reverb: { on: true, amt: 0.42, count: 3 }
      }
    },
    {
      id: 'pce_chime_bell',
      name: 'PC Engine Crystal Chime',
      category: 'Classic Consoles',
      slug: 'pce-chime',
      wave: 'sine',
      duty: 0.5,
      octaveOffset: 1,
      adsr: { attackMs: 3, decayMs: 260, sustain: 0.16, releaseMs: 280 },
      gain: 0.70,
      pan: 0.2,
      fx: {
        delay: { on: true, amt: 0.32, count: 3 },
        reverb: { on: true, amt: 0.28, count: 2 }
      }
    },
    {
      id: 'atari_grit_lead',
      name: 'Atari 2600 Lo-Fi Grit',
      category: 'Classic Consoles',
      slug: 'atari-grit',
      wave: 'square',
      duty: 0.375,
      octaveOffset: 0,
      adsr: { attackMs: 2, decayMs: 100, sustain: 0.55, releaseMs: 50 },
      gain: 0.68,
      pan: 0,
      fx: { bitcrush: { on: true, amt: 0.62, count: 3 } }
    },

    // --- STANDARD SYNTHS & NIGHT CITY LEADS ---
    {
      id: 'std_cyber_saw',
      name: 'Cyberpunk Neon Saw',
      category: 'Standard Synths',
      slug: 'cyber-saw',
      wave: 'saw',
      duty: 0.5,
      octaveOffset: 0,
      adsr: { attackMs: 10, decayMs: 180, sustain: 0.65, releaseMs: 150 },
      gain: 0.72,
      pan: 0,
      fx: {
        flanger: { on: true, amt: 0.28, count: 2 },
        delay: { on: true, amt: 0.25, count: 3 }
      }
    },
    {
      id: 'std_acid_square',
      name: 'Acid Square Staccato',
      category: 'Standard Synths',
      slug: 'acid-sq',
      wave: 'square',
      duty: 0.25,
      octaveOffset: 0,
      adsr: { attackMs: 2, decayMs: 85, sustain: 0.20, releaseMs: 65 },
      gain: 0.74,
      pan: -0.1,
      fx: {
        lowpass: { on: true, amt: 0.42, count: 3 },
        distortion: { on: true, amt: 0.30, count: 1 }
      }
    },
    {
      id: 'std_sub_sine',
      name: 'Pure Sub-Zero Sine Bass',
      category: 'Standard Synths',
      slug: 'sub-sine',
      wave: 'sine',
      duty: 0.5,
      octaveOffset: -2,
      adsr: { attackMs: 8, decayMs: 140, sustain: 0.88, releaseMs: 110 },
      gain: 0.95,
      pan: 0,
      fx: {}
    },
    {
      id: 'std_tyger_arp',
      name: 'Tyger Claws Bright Arp',
      category: 'Standard Synths',
      slug: 'tyger-arp',
      wave: 'saw',
      duty: 0.5,
      octaveOffset: 1,
      adsr: { attackMs: 3, decayMs: 90, sustain: 0.30, releaseMs: 95 },
      gain: 0.66,
      pan: 0.18,
      fx: {
        delay: { on: true, amt: 0.35, count: 4 },
        lowpass: { on: true, amt: 0.18, count: 1 }
      }
    },
    {
      id: 'std_maelstrom_noise',
      name: 'Maelstrom Noise Perc-Lead',
      category: 'Standard Synths',
      slug: 'mael-noise',
      wave: 'noise',
      duty: 0.5,
      octaveOffset: 0,
      adsr: { attackMs: 2, decayMs: 95, sustain: 0.12, releaseMs: 70 },
      gain: 0.64,
      pan: 0,
      fx: {
        bitcrush: { on: true, amt: 0.45, count: 2 },
        distortion: { on: true, amt: 0.40, count: 2 }
      }
    },

    // --- PADS & ATMOSPHERES ---
    {
      id: 'pad_lush_poly',
      name: 'Lush 8-Bit Poly Pad',
      category: 'Pads & Atmos',
      slug: 'lush-pad',
      wave: 'saw',
      duty: 0.5,
      octaveOffset: 0,
      adsr: { attackMs: 220, decayMs: 420, sustain: 0.78, releaseMs: 520 },
      gain: 0.56,
      pan: 0,
      fx: {
        lowpass: { on: true, amt: 0.58, count: 1 },
        phaser: { on: true, amt: 0.32, count: 4 },
        reverb: { on: true, amt: 0.48, count: 4 }
      }
    },
    {
      id: 'pad_kabuki_rain',
      name: 'Kabuki Rain Sine Pad',
      category: 'Pads & Atmos',
      slug: 'kabuki-pad',
      wave: 'sine',
      duty: 0.5,
      octaveOffset: 0,
      adsr: { attackMs: 260, decayMs: 380, sustain: 0.80, releaseMs: 600 },
      gain: 0.62,
      pan: 0,
      fx: {
        flanger: { on: true, amt: 0.25, count: 2 },
        delay: { on: true, amt: 0.28, count: 3 },
        reverb: { on: true, amt: 0.52, count: 5 }
      }
    },
    {
      id: 'pad_blackwall_drone',
      name: 'Blackwall Dark Drone',
      category: 'Pads & Atmos',
      slug: 'blackwall-pad',
      wave: 'square',
      duty: 0.125,
      octaveOffset: -1,
      adsr: { attackMs: 300, decayMs: 450, sustain: 0.82, releaseMs: 550 },
      gain: 0.54,
      pan: 0,
      fx: {
        lowpass: { on: true, amt: 0.66, count: 2 },
        bitcrush: { on: true, amt: 0.38, count: 2 },
        reverb: { on: true, amt: 0.45, count: 4 }
      }
    },
    {
      id: 'pad_arasaka_strings',
      name: 'Arasaka Cold Strings',
      category: 'Pads & Atmos',
      slug: 'arasaka-str',
      wave: 'saw',
      duty: 0.5,
      octaveOffset: 0,
      adsr: { attackMs: 180, decayMs: 280, sustain: 0.74, releaseMs: 460 },
      gain: 0.58,
      pan: -0.1,
      fx: {
        lowpass: { on: true, amt: 0.46, count: 1 },
        flanger: { on: true, amt: 0.34, count: 2 },
        reverb: { on: true, amt: 0.38, count: 3 }
      }
    }
  ];

  function getById(id) {
    return PRESETS.find(p => p.id === id) || null;
  }

  function listCategories() {
    const seen = [];
    for (const p of PRESETS) {
      if (!seen.includes(p.category)) seen.push(p.category);
    }
    return seen;
  }

  function applyPresetToLane(lane, presetId) {
    const preset = getById(presetId);
    if (!lane || !preset) return false;
    lane.presetId = preset.id;
    lane.wave = preset.wave;
    lane.duty = preset.duty != null ? preset.duty : 0.5;
    lane.octaveOffset = S.clamp(preset.octaveOffset || 0, S.OCTAVE_MIN, S.OCTAVE_MAX);
    lane.adsr = Object.assign({}, preset.adsr);
    lane.gain = preset.gain != null ? preset.gain : 0.72;
    lane.pan = preset.pan != null ? preset.pan : 0;
    lane.fxChain = makeFx(preset.fx);
    return true;
  }

  /**
   * Randomize a synth lane cleanly within musical 8-bit bounds (never alters notes).
   */
  function randomizeLane(lane, seed) {
    if (!lane) return;
    const rng = (seed !== undefined && seed !== null) ? S.createRng(seed) : Math.random;
    const waves = ['square', 'saw', 'triangle', 'sine', 'square', 'saw']; // Bias melodic waves over noise
    const duties = [0.125, 0.25, 0.375, 0.5, 0.75];

    lane.presetId = '';
    lane.wave = waves[Math.floor(rng() * waves.length)];
    lane.duty = duties[Math.floor(rng() * duties.length)];
    lane.adsr = {
      attackMs: Math.round(2 + Math.pow(rng(), 2) * 180),
      decayMs: Math.round(50 + rng() * 320),
      sustain: Number((0.15 + rng() * 0.75).toFixed(2)),
      releaseMs: Math.round(45 + rng() * 380)
    };
    lane.gain = Number((0.55 + rng() * 0.32).toFixed(2));
    lane.pan = Number(((rng() * 2 - 1) * 0.35).toFixed(2));

    // Toggle 1-2 tasteful FX slots
    const fx = S.createDefaultFxChain();
    const ids = S.FX_CATALOG.map(x => x.id);
    const fxCount = 1 + Math.floor(rng() * 2);
    for (let i = 0; i < fxCount; i++) {
      const pick = ids[Math.floor(rng() * ids.length)];
      const meta = S.FX_CATALOG.find(x => x.id === pick);
      fx[pick].on = true;
      fx[pick].amt = Number((0.18 + rng() * 0.42).toFixed(2));
      fx[pick].count = Math.round(meta.minCount + rng() * (meta.maxCount - meta.minCount));
    }
    lane.fxChain = fx;
  }

  /**
   * Mut8: subtly evolve current synth lane settings around existing values
   * so you can audition close cyberpunk variations without wrecking your patch.
   */
  function mutateLane(lane, intensity, seed) {
    if (!lane) return;
    const rng = (seed !== undefined && seed !== null) ? S.createRng(seed) : Math.random;
    const amt = S.clamp(intensity != null ? intensity : 0.35, 0.08, 1.0);
    const jitter = (val, span, min, max, decimals) => {
      const next = S.clamp(val + (rng() * 2 - 1) * span * amt, min, max);
      return decimals ? Number(next.toFixed(decimals)) : Math.round(next);
    };

    // Occasional duty cycle or wave flip on heavier Mut8
    if (lane.wave === 'square' && rng() < 0.45) {
      const duties = [0.125, 0.25, 0.375, 0.5, 0.75];
      lane.duty = duties[Math.floor(rng() * duties.length)];
    } else if (rng() < amt * 0.35) {
      const pool = ['square', 'saw', 'triangle', 'sine'];
      lane.wave = pool[Math.floor(rng() * pool.length)];
    }

    lane.adsr.attackMs = jitter(lane.adsr.attackMs, 60, 2, 400, 0);
    lane.adsr.decayMs = jitter(lane.adsr.decayMs, 140, 25, 800, 0);
    lane.adsr.sustain = jitter(lane.adsr.sustain, 0.35, 0.05, 1.0, 2);
    lane.adsr.releaseMs = jitter(lane.adsr.releaseMs, 180, 25, 1000, 0);
    lane.gain = jitter(lane.gain, 0.18, 0.35, 1.0, 2);

    if (lane.fxChain) {
      for (const meta of S.FX_CATALOG) {
        const slot = lane.fxChain[meta.id];
        if (!slot) continue;
        if (slot.on) {
          slot.amt = jitter(slot.amt, 0.28, 0.05, 0.85, 2);
          if (rng() < 0.3) {
            slot.count = S.clamp(slot.count + (rng() < 0.5 ? -1 : 1), meta.minCount, meta.maxCount);
          }
        } else if (rng() < amt * 0.14) {
          slot.on = true;
          slot.amt = Number((0.16 + rng() * 0.28).toFixed(2));
        }
      }
    }
  }

  return {
    PRESETS,
    getById,
    listCategories,
    applyPresetToLane,
    randomizeLane,
    mutateLane
  };
})();
