// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — DRUM KIT & CHANNEL PRESETS
// File 6: audio-studio/data/presets_drums.js
// Classic old-school console drum kits (NES 2A03, Game Boy DMG, C64 SID,
// Genesis/MD, SNES, Atari) + Night City faction kits + individual presets for
// kick, snare, hats, and cymbal + bounded Random & Mut8 mutators.
// Depends on: audio-studio/src/audio_schema.js
// ============================================================================
window.NCS_DRUM_PRESETS = (() => {
  const S = window.NCS_AUDIO_SCHEMA;

  function makeFx(overrides) {
    const fx = S.createDefaultFxChain();
    if (!overrides) return fx;
    Object.keys(overrides).forEach(k => {
      if (fx[k]) fx[k] = Object.assign({}, fx[k], overrides[k]);
    });
    return fx;
  }

  // Full 4-channel Drum Kit Presets (kick, snare, hats, cymbal + Drum Bus FX)
  const KITS = [
    // --- CLASSIC OLD-SCHOOL CONSOLES ---
    {
      id: 'kit_nes_2a03',
      name: 'NES 2A03 Classic Kit',
      category: 'Classic Consoles',
      slug: 'nes-kit',
      gain: 0.86,
      channels: {
        kick:   { tuneHz: 62,   decayMs: 130, punch: 0.80, gain: 0.92, mute: false },
        snare:  { tuneHz: 215,  decayMs: 120, snappy: 0.88, gain: 0.82, mute: false },
        hats:   { toneHz: 8400, decayMs: 36,  openDecayMs: 145, gain: 0.64, mute: false },
        cymbal: { toneHz: 6200, decayMs: 280, metal: 0.78, gain: 0.56, mute: false }
      },
      fx: { bitcrush: { on: true, amt: 0.22, count: 1 } }
    },
    {
      id: 'kit_gb_dmg',
      name: 'Game Boy DMG Pocket Kit',
      category: 'Classic Consoles',
      slug: 'gb-kit',
      gain: 0.84,
      channels: {
        kick:   { tuneHz: 68,   decayMs: 115, punch: 0.85, gain: 0.90, mute: false },
        snare:  { tuneHz: 245,  decayMs: 105, snappy: 0.92, gain: 0.80, mute: false },
        hats:   { toneHz: 9200, decayMs: 28,  openDecayMs: 120, gain: 0.60, mute: false },
        cymbal: { toneHz: 7100, decayMs: 240, metal: 0.85, gain: 0.52, mute: false }
      },
      fx: { bitcrush: { on: true, amt: 0.36, count: 2 } }
    },
    {
      id: 'kit_c64_sid',
      name: 'C64 SID Crunch Kit',
      category: 'Classic Consoles',
      slug: 'c64-kit',
      gain: 0.86,
      channels: {
        kick:   { tuneHz: 54,   decayMs: 155, punch: 0.82, gain: 0.94, mute: false },
        snare:  { tuneHz: 180,  decayMs: 150, snappy: 0.85, gain: 0.84, mute: false },
        hats:   { toneHz: 7200, decayMs: 42,  openDecayMs: 175, gain: 0.62, mute: false },
        cymbal: { toneHz: 4800, decayMs: 340, metal: 0.82, gain: 0.56, mute: false }
      },
      fx: {
        bitcrush: { on: true, amt: 0.30, count: 2 },
        lowpass: { on: true, amt: 0.22, count: 2 }
      }
    },
    {
      id: 'kit_genesis_punch',
      name: 'Genesis / MD Arcade Punch',
      category: 'Classic Consoles',
      slug: 'md-kit',
      gain: 0.88,
      channels: {
        kick:   { tuneHz: 50,   decayMs: 185, punch: 0.92, gain: 0.96, mute: false },
        snare:  { tuneHz: 190,  decayMs: 165, snappy: 0.86, gain: 0.86, mute: false },
        hats:   { toneHz: 8000, decayMs: 45,  openDecayMs: 210, gain: 0.66, mute: false },
        cymbal: { toneHz: 5600, decayMs: 420, metal: 0.74, gain: 0.58, mute: false }
      },
      fx: {
        distortion: { on: true, amt: 0.26, count: 1 },
        reverb: { on: true, amt: 0.18, count: 1 }
      }
    },
    {
      id: 'kit_snes_16',
      name: 'SNES 16-Bit Studio Kit',
      category: 'Classic Consoles',
      slug: 'snes-kit',
      gain: 0.85,
      channels: {
        kick:   { tuneHz: 52,   decayMs: 170, punch: 0.72, gain: 0.92, mute: false },
        snare:  { tuneHz: 200,  decayMs: 155, snappy: 0.76, gain: 0.82, mute: false },
        hats:   { toneHz: 8600, decayMs: 52,  openDecayMs: 220, gain: 0.64, mute: false },
        cymbal: { toneHz: 5800, decayMs: 460, metal: 0.65, gain: 0.58, mute: false }
      },
      fx: {
        lowpass: { on: true, amt: 0.16, count: 1 },
        reverb: { on: true, amt: 0.24, count: 2 }
      }
    },
    {
      id: 'kit_atari_noise',
      name: 'Atari 2600 Raw Noise Kit',
      category: 'Classic Consoles',
      slug: 'atari-kit',
      gain: 0.82,
      channels: {
        kick:   { tuneHz: 74,   decayMs: 95,  punch: 0.90, gain: 0.90, mute: false },
        snare:  { tuneHz: 280,  decayMs: 90,  snappy: 0.95, gain: 0.82, mute: false },
        hats:   { toneHz: 6600, decayMs: 25,  openDecayMs: 95,  gain: 0.62, mute: false },
        cymbal: { toneHz: 4200, decayMs: 210, metal: 0.92, gain: 0.56, mute: false }
      },
      fx: { bitcrush: { on: true, amt: 0.65, count: 4 } }
    },

    // --- STANDARD & NIGHT CITY FACTION KITS ---
    {
      id: 'kit_std_tight',
      name: 'Standard 8-Bit Tight',
      category: 'Standard & Night City',
      slug: 'std-8bit',
      gain: 0.85,
      channels: {
        kick:   { tuneHz: 56,   decayMs: 150, punch: 0.76, gain: 0.92, mute: false },
        snare:  { tuneHz: 195,  decayMs: 135, snappy: 0.80, gain: 0.80, mute: false },
        hats:   { toneHz: 7800, decayMs: 46,  openDecayMs: 185, gain: 0.62, mute: false },
        cymbal: { toneHz: 5200, decayMs: 360, metal: 0.70, gain: 0.55, mute: false }
      },
      fx: {}
    },
    {
      id: 'kit_maelstrom_ind',
      name: 'Maelstrom Industrial Grind',
      category: 'Standard & Night City',
      slug: 'maelstrom-kit',
      gain: 0.90,
      channels: {
        kick:   { tuneHz: 44,   decayMs: 220, punch: 0.98, gain: 1.00, mute: false },
        snare:  { tuneHz: 165,  decayMs: 190, snappy: 0.95, gain: 0.90, mute: false },
        hats:   { toneHz: 6800, decayMs: 55,  openDecayMs: 230, gain: 0.68, mute: false },
        cymbal: { toneHz: 4400, decayMs: 520, metal: 0.92, gain: 0.64, mute: false }
      },
      fx: {
        bitcrush: { on: true, amt: 0.34, count: 2 },
        distortion: { on: true, amt: 0.52, count: 2 }
      }
    },
    {
      id: 'kit_kabuki_synthwave',
      name: 'Kabuki Synthwave Gated',
      category: 'Standard & Night City',
      slug: 'kabuki-kit',
      gain: 0.88,
      channels: {
        kick:   { tuneHz: 48,   decayMs: 195, punch: 0.88, gain: 0.95, mute: false },
        snare:  { tuneHz: 175,  decayMs: 210, snappy: 0.84, gain: 0.88, mute: false },
        hats:   { toneHz: 9400, decayMs: 42,  openDecayMs: 200, gain: 0.60, mute: false },
        cymbal: { toneHz: 6400, decayMs: 480, metal: 0.66, gain: 0.56, mute: false }
      },
      fx: {
        reverb: { on: true, amt: 0.34, count: 2 },
        distortion: { on: true, amt: 0.18, count: 1 }
      }
    },
    {
      id: 'kit_arasaka_clean',
      name: 'Arasaka Precision Tech',
      category: 'Standard & Night City',
      slug: 'arasaka-kit',
      gain: 0.85,
      channels: {
        kick:   { tuneHz: 52,   decayMs: 140, punch: 0.84, gain: 0.92, mute: false },
        snare:  { tuneHz: 220,  decayMs: 110, snappy: 0.78, gain: 0.80, mute: false },
        hats:   { toneHz: 10200, decayMs: 32, openDecayMs: 140, gain: 0.64, mute: false },
        cymbal: { toneHz: 7600, decayMs: 320, metal: 0.62, gain: 0.52, mute: false }
      },
      fx: {
        delay: { on: true, amt: 0.14, count: 2 }
      }
    },
    {
      id: 'kit_afterlife_808bit',
      name: 'Afterlife Sub-808 Bit',
      category: 'Standard & Night City',
      slug: 'afterlife-808',
      gain: 0.88,
      channels: {
        kick:   { tuneHz: 40,   decayMs: 340, punch: 0.72, gain: 0.98, mute: false },
        snare:  { tuneHz: 205,  decayMs: 130, snappy: 0.86, gain: 0.80, mute: false },
        hats:   { toneHz: 8800, decayMs: 35,  openDecayMs: 240, gain: 0.64, mute: false },
        cymbal: { toneHz: 6000, decayMs: 410, metal: 0.72, gain: 0.54, mute: false }
      },
      fx: {
        distortion: { on: true, amt: 0.22, count: 1 }
      }
    },
    {
      id: 'kit_pacifica_lofi',
      name: 'Pacifica Dusty Lo-Fi',
      category: 'Standard & Night City',
      slug: 'pacifica-kit',
      gain: 0.84,
      channels: {
        kick:   { tuneHz: 58,   decayMs: 165, punch: 0.62, gain: 0.90, mute: false },
        snare:  { tuneHz: 170,  decayMs: 160, snappy: 0.70, gain: 0.82, mute: false },
        hats:   { toneHz: 5400, decayMs: 52,  openDecayMs: 170, gain: 0.58, mute: false },
        cymbal: { toneHz: 3900, decayMs: 300, metal: 0.60, gain: 0.52, mute: false }
      },
      fx: {
        bitcrush: { on: true, amt: 0.44, count: 3 },
        lowpass: { on: true, amt: 0.36, count: 1 }
      }
    }
  ];

  // Individual per-drum-channel presets (allows swapping just Kick, Snare, Hats, or Cymbal)
  const CHANNEL_PRESETS = {
    kick: [
      { id: 'k_nes',    name: 'NES Knock',         tuneHz: 62, decayMs: 130, punch: 0.80, gain: 0.92 },
      { id: 'k_808',    name: '808-Bit Sub Boom',  tuneHz: 40, decayMs: 340, punch: 0.70, gain: 0.98 },
      { id: 'k_ind',    name: 'Maelstrom Stomp',   tuneHz: 45, decayMs: 220, punch: 0.98, gain: 1.00 },
      { id: 'k_gb',     name: 'Game Boy Tight',    tuneHz: 70, decayMs: 105, punch: 0.88, gain: 0.90 }
    ],
    snare: [
      { id: 's_nes',    name: 'NES Noise Snap',    tuneHz: 215, decayMs: 120, snappy: 0.88, gain: 0.82 },
      { id: 's_gated',  name: 'Synthwave Fat',     tuneHz: 175, decayMs: 215, snappy: 0.86, gain: 0.88 },
      { id: 's_ind',    name: 'Industrial Clang',  tuneHz: 155, decayMs: 185, snappy: 0.96, gain: 0.90 },
      { id: 's_rim',    name: 'Tight Rim Click',   tuneHz: 310, decayMs: 65,  snappy: 0.62, gain: 0.78 }
    ],
    hats: [
      { id: 'h_tight',  name: 'Crisp 8-Bit Tick',  toneHz: 8400, decayMs: 36, openDecayMs: 145, gain: 0.64 },
      { id: 'h_gb',     name: 'DMG High Chirp',    toneHz: 9600, decayMs: 26, openDecayMs: 115, gain: 0.60 },
      { id: 'h_dusty',  name: 'Pacifica Dusty',    toneHz: 5400, decayMs: 55, openDecayMs: 180, gain: 0.58 },
      { id: 'h_sizzle', name: 'Club Sizzle',       toneHz: 10400, decayMs: 42, openDecayMs: 250, gain: 0.66 }
    ],
    cymbal: [
      { id: 'c_nes',    name: 'NES Crash',         toneHz: 6000, decayMs: 300, metal: 0.78, gain: 0.56 },
      { id: 'c_clang',  name: 'Maelstrom Trash',   toneHz: 4200, decayMs: 520, metal: 0.95, gain: 0.64 },
      { id: 'c_ride',   name: 'Cyber Ride Bell',   toneHz: 7800, decayMs: 240, metal: 0.65, gain: 0.52 },
      { id: 'c_wash',   name: 'Synthwave Wash',    toneHz: 5600, decayMs: 680, metal: 0.68, gain: 0.58 }
    ]
  };

  function getKitById(id) {
    return KITS.find(k => k.id === id) || null;
  }

  function listCategories() {
    const seen = [];
    for (const k of KITS) {
      if (!seen.includes(k.category)) seen.push(k.category);
    }
    return seen;
  }

  function applyKitToDrumBus(drumBus, kitId) {
    const kit = getKitById(kitId);
    if (!drumBus || !kit) return false;
    drumBus.presetId = kit.id;
    drumBus.gain = kit.gain != null ? kit.gain : 0.85;
    drumBus.channelSettings = {
      kick:   Object.assign({}, kit.channels.kick),
      snare:  Object.assign({}, kit.channels.snare),
      hats:   Object.assign({}, kit.channels.hats),
      cymbal: Object.assign({}, kit.channels.cymbal)
    };
    drumBus.fxChain = makeFx(kit.fx);
    return true;
  }

  function applyChannelPreset(drumBus, channel, presetId) {
    if (!drumBus || !CHANNEL_PRESETS[channel]) return false;
    const p = CHANNEL_PRESETS[channel].find(x => x.id === presetId);
    if (!p) return false;
    const curMute = drumBus.channelSettings[channel] ? !!drumBus.channelSettings[channel].mute : false;
    const copy = Object.assign({}, p, { mute: curMute });
    delete copy.id;
    delete copy.name;
    drumBus.channelSettings[channel] = copy;
    return true;
  }

  function randomizeDrumChannel(drumBus, channel, seed) {
    if (!drumBus || !drumBus.channelSettings || !drumBus.channelSettings[channel]) return;
    const rng = (seed !== undefined && seed !== null) ? S.createRng(seed) : Math.random;
    const curMute = !!drumBus.channelSettings[channel].mute;

    if (channel === 'kick') {
      drumBus.channelSettings.kick = {
        tuneHz: Math.round(38 + rng() * 44),
        decayMs: Math.round(90 + rng() * 240),
        punch: Number((0.45 + rng() * 0.55).toFixed(2)),
        gain: Number((0.78 + rng() * 0.22).toFixed(2)),
        mute: curMute
      };
    } else if (channel === 'snare') {
      drumBus.channelSettings.snare = {
        tuneHz: Math.round(140 + rng() * 160),
        decayMs: Math.round(75 + rng() * 175),
        snappy: Number((0.45 + rng() * 0.55).toFixed(2)),
        gain: Number((0.72 + rng() * 0.24).toFixed(2)),
        mute: curMute
      };
    } else if (channel === 'hats') {
      drumBus.channelSettings.hats = {
        toneHz: Math.round(4800 + rng() * 6200),
        decayMs: Math.round(22 + rng() * 55),
        openDecayMs: Math.round(110 + rng() * 180),
        gain: Number((0.50 + rng() * 0.24).toFixed(2)),
        mute: curMute
      };
    } else if (channel === 'cymbal') {
      drumBus.channelSettings.cymbal = {
        toneHz: Math.round(3600 + rng() * 5400),
        decayMs: Math.round(190 + rng() * 480),
        metal: Number((0.45 + rng() * 0.55).toFixed(2)),
        gain: Number((0.45 + rng() * 0.24).toFixed(2)),
        mute: curMute
      };
    }
  }

  function mutateDrumChannel(drumBus, channel, intensity, seed) {
    if (!drumBus || !drumBus.channelSettings || !drumBus.channelSettings[channel]) return;
    const rng = (seed !== undefined && seed !== null) ? S.createRng(seed) : Math.random;
    const amt = S.clamp(intensity != null ? intensity : 0.35, 0.08, 1.0);
    const sc = drumBus.channelSettings[channel];
    const j = (v, span, lo, hi, dec) => {
      const next = S.clamp(v + (rng() * 2 - 1) * span * amt, lo, hi);
      return dec ? Number(next.toFixed(dec)) : Math.round(next);
    };

    if (channel === 'kick') {
      sc.tuneHz = j(sc.tuneHz, 18, 32, 120, 0);
      sc.decayMs = j(sc.decayMs, 80, 60, 420, 0);
      sc.punch = j(sc.punch, 0.28, 0.15, 1.0, 2);
    } else if (channel === 'snare') {
      sc.tuneHz = j(sc.tuneHz, 55, 110, 380, 0);
      sc.decayMs = j(sc.decayMs, 65, 55, 360, 0);
      sc.snappy = j(sc.snappy, 0.28, 0.15, 1.0, 2);
    } else if (channel === 'hats') {
      sc.toneHz = j(sc.toneHz, 2200, 3200, 13000, 0);
      sc.decayMs = j(sc.decayMs, 24, 18, 140, 0);
      sc.openDecayMs = j(sc.openDecayMs, 75, 80, 360, 0);
    } else if (channel === 'cymbal') {
      sc.toneHz = j(sc.toneHz, 1800, 2400, 11500, 0);
      sc.decayMs = j(sc.decayMs, 160, 120, 950, 0);
      sc.metal = j(sc.metal, 0.30, 0.15, 1.0, 2);
    }
  }

  function randomizeDrumBus(drumBus, seed) {
    if (!drumBus) return;
    const base = (seed !== undefined && seed !== null) ? seed : Math.floor(Math.random() * 9999);
    drumBus.presetId = '';
    S.DRUM_CHANNELS.forEach((ch, idx) => randomizeDrumChannel(drumBus, ch, base + idx * 97));
  }

  function mutateDrumBus(drumBus, intensity, seed) {
    if (!drumBus) return;
    const base = (seed !== undefined && seed !== null) ? seed : Math.floor(Math.random() * 9999);
    S.DRUM_CHANNELS.forEach((ch, idx) => mutateDrumChannel(drumBus, ch, intensity, base + idx * 71));
  }

  return {
    KITS,
    CHANNEL_PRESETS,
    getKitById,
    listCategories,
    applyKitToDrumBus,
    applyChannelPreset,
    randomizeDrumChannel,
    mutateDrumChannel,
    randomizeDrumBus,
    mutateDrumBus
  };
})();
