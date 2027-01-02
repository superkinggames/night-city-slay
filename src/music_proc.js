// ============================================================================
// NIGHT CITY SLAY // LIVE PROCEDURAL 8-BIT MUSIC GENERATOR (src/music_proc.js)
// Auto-discovers Audio Studio pattern banks (audio-studio/banks/{music,drums}/)
// and synthesizes complete Audio Studio v1.1 multi-slot tracks in-memory for
// window.GameMusic.startTrackObject() — with exact Audio Studio synth/drum
// patches, harmonic key transposition, drum cross-breeding, 1-bar fill
// injection, 8-slot evolving song arrangements, deterministic seeds, and
// one-click .JSON export.
// ============================================================================
window.MusicProc = (() => {
  const MUSIC_BANKS_BASE = "./audio-studio/banks/music/";
  const DRUM_BANKS_BASE  = "./audio-studio/banks/drums/";
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const NOTE_SEMI = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };

  const CYBER_PREFIX = ["NEON", "CHROME", "ZERO", "BLACKWALL", "WATSON", "KABUKI", "SYNTH", "GHOST", "PULSE", "STATIC", "APEX", "CYBER", "ICE", "RELIC", "VECTOR"];
  const CYBER_SUFFIX = ["BREACH", "SPIKE", "DRIFT", "ECHO", "BURN", "GRID", "RUNNER", "SIGNAL", "RAID", "STATIC", "CHROME", "DAEMON", "CORE", "OVERDRIVE", "NOIR"];

  function makeFx(overrides) {
    const fx = {
      bitcrush:   { on: false, amt: 0.40, count: 1 },
      distortion: { on: false, amt: 0.35, count: 1 },
      lowpass:    { on: false, amt: 0.25, count: 1 },
      phaser:     { on: false, amt: 0.35, count: 4 },
      flanger:    { on: false, amt: 0.30, count: 1 },
      delay:      { on: false, amt: 0.25, count: 3 },
      reverb:     { on: false, amt: 0.25, count: 2 }
    };
    if (overrides) {
      Object.keys(overrides).forEach(k => {
        if (fx[k]) fx[k] = Object.assign({}, fx[k], overrides[k]);
      });
    }
    return fx;
  }

  // Exact Audio Studio Synth Presets (from audio-studio/data/presets_synths.js)
  const SYNTH_PATCHES = {
    lead: [
      { id: "nes_pulse_25",    wave: "square",   duty: 0.25,  octaveOffset: 0, adsr: { attackMs: 4, decayMs: 110, sustain: 0.62, releaseMs: 85 },  gain: 0.72, pan: 0.12,  fx: { delay: { on: true, amt: 0.20, count: 2 } } },
      { id: "gb_dmg_square",   wave: "square",   duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 5, decayMs: 130, sustain: 0.50, releaseMs: 90 },  gain: 0.70, pan: 0.10,  fx: { bitcrush: { on: true, amt: 0.22, count: 1 } } },
      { id: "c64_sid_lead",    wave: "saw",      duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 6, decayMs: 160, sustain: 0.68, releaseMs: 120 }, gain: 0.68, pan: 0.14,  fx: { lowpass: { on: true, amt: 0.30, count: 2 }, phaser: { on: true, amt: 0.28, count: 4 } } },
      { id: "std_cyber_saw",   wave: "saw",      duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 10, decayMs: 180, sustain: 0.65, releaseMs: 150 }, gain: 0.70, pan: 0.10, fx: { flanger: { on: true, amt: 0.26, count: 2 }, delay: { on: true, amt: 0.24, count: 3 } } },
      { id: "atari_grit_lead", wave: "square",   duty: 0.375, octaveOffset: 0, adsr: { attackMs: 2, decayMs: 100, sustain: 0.55, releaseMs: 50 },  gain: 0.66, pan: 0.08,  fx: { bitcrush: { on: true, amt: 0.45, count: 2 } } }
    ],
    arp: [
      { id: "nes_pulse_125",   wave: "square",   duty: 0.125, octaveOffset: 0, adsr: { attackMs: 2, decayMs: 75,  sustain: 0.28, releaseMs: 55 },  gain: 0.64, pan: -0.18, fx: { delay: { on: true, amt: 0.24, count: 2 } } },
      { id: "std_tyger_arp",   wave: "saw",      duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 3, decayMs: 90,  sustain: 0.30, releaseMs: 95 },  gain: 0.62, pan: 0.20,  fx: { delay: { on: true, amt: 0.32, count: 4 }, lowpass: { on: true, amt: 0.18, count: 1 } } },
      { id: "std_acid_square", wave: "square",   duty: 0.25,  octaveOffset: 0, adsr: { attackMs: 2, decayMs: 85,  sustain: 0.20, releaseMs: 65 },  gain: 0.68, pan: -0.14, fx: { lowpass: { on: true, amt: 0.40, count: 3 }, distortion: { on: true, amt: 0.26, count: 1 } } },
      { id: "gb_wave_pluck",   wave: "triangle", duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 2, decayMs: 95,  sustain: 0.18, releaseMs: 65 },  gain: 0.72, pan: -0.15, fx: { bitcrush: { on: true, amt: 0.30, count: 2 } } }
    ],
    bass: [
      { id: "genesis_fm_bass", wave: "square",   duty: 0.25,  octaveOffset: 0, adsr: { attackMs: 2, decayMs: 115, sustain: 0.42, releaseMs: 70 },  gain: 0.86, pan: 0,     fx: { distortion: { on: true, amt: 0.32, count: 1 }, lowpass: { on: true, amt: 0.44, count: 1 } } },
      { id: "c64_sid_bass",    wave: "saw",      duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 4, decayMs: 130, sustain: 0.72, releaseMs: 80 },  gain: 0.84, pan: 0,     fx: { lowpass: { on: true, amt: 0.54, count: 2 }, distortion: { on: true, amt: 0.26, count: 1 } } },
      { id: "nes_tri_bass",    wave: "triangle", duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 3, decayMs: 90,  sustain: 0.85, releaseMs: 60 },  gain: 0.90, pan: 0,     fx: {} },
      { id: "std_sub_sine",    wave: "sine",     duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 8, decayMs: 140, sustain: 0.88, releaseMs: 110 }, gain: 0.92, pan: 0,     fx: {} }
    ],
    pad: [
      { id: "snes_warm_pad",      wave: "triangle", duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 140, decayMs: 320, sustain: 0.76, releaseMs: 420 }, gain: 0.62, pan: 0,     fx: { lowpass: { on: true, amt: 0.38, count: 1 }, reverb: { on: true, amt: 0.40, count: 3 } } },
      { id: "pad_lush_poly",      wave: "saw",      duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 220, decayMs: 420, sustain: 0.78, releaseMs: 520 }, gain: 0.54, pan: 0,     fx: { lowpass: { on: true, amt: 0.58, count: 1 }, phaser: { on: true, amt: 0.30, count: 4 }, reverb: { on: true, amt: 0.44, count: 3 } } },
      { id: "pad_kabuki_rain",    wave: "sine",     duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 260, decayMs: 380, sustain: 0.80, releaseMs: 600 }, gain: 0.58, pan: 0,     fx: { flanger: { on: true, amt: 0.24, count: 2 }, delay: { on: true, amt: 0.26, count: 3 }, reverb: { on: true, amt: 0.46, count: 4 } } },
      { id: "pad_blackwall_drone",wave: "square",   duty: 0.125, octaveOffset: 0, adsr: { attackMs: 280, decayMs: 420, sustain: 0.80, releaseMs: 520 }, gain: 0.52, pan: 0,     fx: { lowpass: { on: true, amt: 0.66, count: 2 }, bitcrush: { on: true, amt: 0.34, count: 2 }, reverb: { on: true, amt: 0.42, count: 3 } } },
      { id: "pad_arasaka_strings",wave: "saw",      duty: 0.5,   octaveOffset: 0, adsr: { attackMs: 180, decayMs: 280, sustain: 0.74, releaseMs: 460 }, gain: 0.56, pan: -0.08, fx: { lowpass: { on: true, amt: 0.46, count: 1 }, flanger: { on: true, amt: 0.32, count: 2 }, reverb: { on: true, amt: 0.36, count: 3 } } }
    ]
  };

  // Exact Audio Studio Drum Kits (from audio-studio/data/presets_drums.js)
  const DRUM_KITS = {
    kit_nes_2a03: {
      id: "kit_nes_2a03", gain: 0.86,
      channels: { kick: { tuneHz: 62, decayMs: 130, punch: 0.80, gain: 0.92, mute: false }, snare: { tuneHz: 215, decayMs: 120, snappy: 0.88, gain: 0.82, mute: false }, hats: { toneHz: 8400, decayMs: 36, openDecayMs: 145, gain: 0.64, mute: false }, cymbal: { toneHz: 6200, decayMs: 280, metal: 0.78, gain: 0.56, mute: false } },
      fx: { bitcrush: { on: true, amt: 0.22, count: 1 } }
    },
    kit_genesis_punch: {
      id: "kit_genesis_punch", gain: 0.88,
      channels: { kick: { tuneHz: 50, decayMs: 185, punch: 0.92, gain: 0.96, mute: false }, snare: { tuneHz: 190, decayMs: 165, snappy: 0.86, gain: 0.86, mute: false }, hats: { toneHz: 8000, decayMs: 45, openDecayMs: 210, gain: 0.66, mute: false }, cymbal: { toneHz: 5600, decayMs: 420, metal: 0.74, gain: 0.58, mute: false } },
      fx: { distortion: { on: true, amt: 0.24, count: 1 }, reverb: { on: true, amt: 0.16, count: 1 } }
    },
    kit_maelstrom_ind: {
      id: "kit_maelstrom_ind", gain: 0.90,
      channels: { kick: { tuneHz: 44, decayMs: 220, punch: 0.98, gain: 1.00, mute: false }, snare: { tuneHz: 165, decayMs: 190, snappy: 0.95, gain: 0.90, mute: false }, hats: { toneHz: 6800, decayMs: 55, openDecayMs: 230, gain: 0.68, mute: false }, cymbal: { toneHz: 4400, decayMs: 520, metal: 0.92, gain: 0.64, mute: false } },
      fx: { bitcrush: { on: true, amt: 0.34, count: 2 }, distortion: { on: true, amt: 0.48, count: 2 } }
    },
    kit_kabuki_synthwave: {
      id: "kit_kabuki_synthwave", gain: 0.88,
      channels: { kick: { tuneHz: 48, decayMs: 195, punch: 0.88, gain: 0.95, mute: false }, snare: { tuneHz: 175, decayMs: 210, snappy: 0.84, gain: 0.88, mute: false }, hats: { toneHz: 9400, decayMs: 42, openDecayMs: 200, gain: 0.60, mute: false }, cymbal: { toneHz: 6400, decayMs: 480, metal: 0.66, gain: 0.56, mute: false } },
      fx: { reverb: { on: true, amt: 0.32, count: 2 }, distortion: { on: true, amt: 0.16, count: 1 } }
    },
    kit_arasaka_clean: {
      id: "kit_arasaka_clean", gain: 0.85,
      channels: { kick: { tuneHz: 52, decayMs: 140, punch: 0.84, gain: 0.92, mute: false }, snare: { tuneHz: 220, decayMs: 110, snappy: 0.78, gain: 0.80, mute: false }, hats: { toneHz: 10200, decayMs: 32, openDecayMs: 140, gain: 0.64, mute: false }, cymbal: { toneHz: 7600, decayMs: 320, metal: 0.62, gain: 0.52, mute: false } },
      fx: { delay: { on: true, amt: 0.14, count: 2 } }
    },
    kit_afterlife_808bit: {
      id: "kit_afterlife_808bit", gain: 0.88,
      channels: { kick: { tuneHz: 40, decayMs: 340, punch: 0.72, gain: 0.98, mute: false }, snare: { tuneHz: 205, decayMs: 130, snappy: 0.86, gain: 0.80, mute: false }, hats: { toneHz: 8800, decayMs: 35, openDecayMs: 240, gain: 0.64, mute: false }, cymbal: { toneHz: 6000, decayMs: 410, metal: 0.72, gain: 0.54, mute: false } },
      fx: { distortion: { on: true, amt: 0.22, count: 1 } }
    },
    kit_pacifica_lofi: {
      id: "kit_pacifica_lofi", gain: 0.84,
      channels: { kick: { tuneHz: 58, decayMs: 165, punch: 0.62, gain: 0.90, mute: false }, snare: { tuneHz: 170, decayMs: 160, snappy: 0.70, gain: 0.82, mute: false }, hats: { toneHz: 5400, decayMs: 52, openDecayMs: 170, gain: 0.58, mute: false }, cymbal: { toneHz: 3900, decayMs: 300, metal: 0.60, gain: 0.52, mute: false } },
      fx: { bitcrush: { on: true, amt: 0.42, count: 3 }, lowpass: { on: true, amt: 0.34, count: 1 } }
    }
  };

  // Explicit Music-to-Drum Bank Pairing (covers all 20 Music & 19 Drum Banks in repo)
  const BANK_DRUM_MAP = {
    "cyberpunk_8bit.json":              "night_city_drums.json",
    "dance_industrial.json":            "dance_industrial_drums.json",
    "dark_ambient.json":                "dark_ambient_drums.json",
    "dark_club.json":                   "dark_club_drums.json",
    "dark_cyberpunk_nightlife.json":    "cyberpunk_nightlife_drums.json",
    "dark_cyberpunk_raid.json":         "dark_cyberpunk_raid_drums.json",
    "dark_cyberpunk_sludge_metal.json": "dark_cyberpunk_sludge_metal_drums.json",
    "dark_cyberpunk_techno.json":       "dark_cyberpunk_techno_drums.json",
    "dark_dnb.json":                    "dark_dnb_drums.json",
    "dark_idm.json":                    "dark_idm_drums.json",
    "dark_lofi_hiphop.json":            "dark_lofi_hiphop_drums.json",
    "darker_cyberpunk_ambient.json":          "darker_cyberpunk_ambient_drums.json",
    "darker_cyberpunk_minimalist_club.json":  "darker_cyberpunk_minimalist_club_drums.json",
    "darker_cyberpunk_techno.json":     "darker_cyberpunk_techno_drums.json",
    "defeat_flatline.json":             "defeat_flatline_drums.json",
    "glitch_hop.json":                  "glitch_hop_drums.json",
    "industrial_metal.json":            "industrial_metal_drums.json",
    "nes_boss_rpg.json":                "night_city_drums.json",
    "sleazy_club.json":                 "sleazy_club_drums.json",
    "victory_fanfare.json":             "victory_fanfare_drums.json",
    "warez_demoscene_90s.json":         "warez_demoscene_drums.json"
  };

  // Context-to-Bank Recipes (ALL 20 Music Banks & 19 Drum Banks actively routed)
  const RECIPES = {
    board: {
      musicFiles: ["dark_lofi_hiphop.json", "dark_cyberpunk_nightlife.json", "dark_ambient.json", "darker_cyberpunk_ambient.json", "cyberpunk_8bit.json", "warez_demoscene_90s.json"],
      drumFiles:  ["dark_lofi_hiphop_drums.json", "cyberpunk_nightlife_drums.json", "dark_ambient_drums.json", "darker_cyberpunk_ambient_drums.json", "night_city_drums.json", "warez_demoscene_drums.json"],
      kits:       ["kit_pacifica_lofi", "kit_afterlife_808bit", "kit_kabuki_synthwave"],
      bpmMin: 86, bpmMax: 108, keys: ["Cm", "Fm", "Am", "Dm"]
    },
    hub: {
      musicFiles: ["dark_cyberpunk_nightlife.json", "darker_cyberpunk_minimalist_club.json", "dark_lofi_hiphop.json", "dark_ambient.json", "darker_cyberpunk_ambient.json", "glitch_hop.json", "sleazy_club.json"],
      drumFiles:  ["cyberpunk_nightlife_drums.json", "darker_cyberpunk_minimalist_club_drums.json", "dark_lofi_hiphop_drums.json", "dark_ambient_drums.json", "darker_cyberpunk_ambient_drums.json", "glitch_hop_drums.json", "sleazy_club_drums.json"],
      kits:       ["kit_pacifica_lofi", "kit_afterlife_808bit", "kit_arasaka_clean"],
      bpmMin: 88, bpmMax: 106, keys: ["Cm", "Am", "Fm", "Gm"]
    },
    act3_explore: {
      musicFiles: ["darker_cyberpunk_ambient.json", "darker_cyberpunk_minimalist_club.json", "dark_ambient.json", "dark_cyberpunk_nightlife.json", "dark_cyberpunk_techno.json"],
      drumFiles:  ["darker_cyberpunk_ambient_drums.json", "darker_cyberpunk_minimalist_club_drums.json", "dark_ambient_drums.json", "cyberpunk_nightlife_drums.json", "dark_cyberpunk_techno_drums.json"],
      kits:       ["kit_arasaka_clean", "kit_pacifica_lofi", "kit_afterlife_808bit"],
      bpmMin: 82, bpmMax: 112, keys: ["Cm", "Bm", "Dm", "Fm"]
    },
    ending: {
      musicFiles: ["darker_cyberpunk_ambient.json", "dark_ambient.json", "dark_lofi_hiphop.json"],
      drumFiles:  ["darker_cyberpunk_ambient_drums.json", "dark_ambient_drums.json", "dark_lofi_hiphop_drums.json"],
      kits:       ["kit_arasaka_clean", "kit_pacifica_lofi"],
      bpmMin: 74, bpmMax: 96, keys: ["Cm", "Am", "Fm", "Bm"]
    },
    combat: {
      musicFiles: ["dark_cyberpunk_techno.json", "cyberpunk_8bit.json", "dark_cyberpunk_sludge_metal.json", "glitch_hop.json", "dark_club.json", "industrial_metal.json", "warez_demoscene_90s.json"],
      drumFiles:  ["dark_cyberpunk_techno_drums.json", "night_city_drums.json", "dark_cyberpunk_sludge_metal_drums.json", "glitch_hop_drums.json", "dark_club_drums.json", "warez_demoscene_drums.json"],
      kits:       ["kit_kabuki_synthwave", "kit_genesis_punch", "kit_nes_2a03", "kit_afterlife_808bit"],
      bpmMin: 122, bpmMax: 144, keys: ["Cm", "Dm", "Em", "Gm"]
    },
    combat_maelstrom: {
      musicFiles: ["darker_cyberpunk_techno.json", "dark_cyberpunk_sludge_metal.json", "industrial_metal.json", "dance_industrial.json", "dark_club.json"],
      drumFiles:  ["darker_cyberpunk_techno_drums.json", "dark_cyberpunk_sludge_metal_drums.json", "industrial_metal_drums.json", "dance_industrial_drums.json", "dark_club_drums.json"],
      kits:       ["kit_maelstrom_ind", "kit_genesis_punch"],
      bpmMin: 132, bpmMax: 150, keys: ["Dm", "Em", "Cm"]
    },
    combat_tyger: {
      musicFiles: ["dark_cyberpunk_techno.json", "dark_cyberpunk_nightlife.json", "dark_club.json", "sleazy_club.json", "cyberpunk_8bit.json", "warez_demoscene_90s.json"],
      drumFiles:  ["dark_cyberpunk_techno_drums.json", "cyberpunk_nightlife_drums.json", "dark_club_drums.json", "sleazy_club_drums.json", "night_city_drums.json", "warez_demoscene_drums.json"],
      kits:       ["kit_kabuki_synthwave", "kit_afterlife_808bit", "kit_genesis_punch"],
      bpmMin: 124, bpmMax: 144, keys: ["Dm", "Em", "Fm", "Cm"]
    },
    combat_japantown: {
      musicFiles: ["dark_cyberpunk_techno.json", "dark_dnb.json", "cyberpunk_8bit.json", "dark_club.json", "sleazy_club.json"],
      drumFiles:  ["dark_cyberpunk_techno_drums.json", "dark_dnb_drums.json", "dark_club_drums.json", "sleazy_club_drums.json", "night_city_drums.json"],
      kits:       ["kit_kabuki_synthwave", "kit_arasaka_clean", "kit_genesis_punch"],
      bpmMin: 136, bpmMax: 158, keys: ["Em", "Dm", "Cm", "Bm"]
    },
    combat_arasaka: {
      musicFiles: ["darker_cyberpunk_techno.json", "dark_idm.json", "dark_dnb.json", "cyberpunk_8bit.json", "warez_demoscene_90s.json"],
      drumFiles:  ["darker_cyberpunk_techno_drums.json", "dark_idm_drums.json", "dark_dnb_drums.json", "night_city_drums.json", "warez_demoscene_drums.json"],
      kits:       ["kit_arasaka_clean", "kit_nes_2a03", "kit_genesis_punch"],
      bpmMin: 132, bpmMax: 156, keys: ["Bm", "Em", "Cm", "Dm"]
    },
    combat_voodoo: {
      musicFiles: ["darker_cyberpunk_techno.json", "warez_demoscene_90s.json", "dark_idm.json", "glitch_hop.json", "dark_dnb.json"],
      drumFiles:  ["darker_cyberpunk_techno_drums.json", "warez_demoscene_drums.json", "dark_idm_drums.json", "glitch_hop_drums.json", "dark_dnb_drums.json"],
      kits:       ["kit_arasaka_clean", "kit_nes_2a03", "kit_afterlife_808bit"],
      bpmMin: 128, bpmMax: 150, keys: ["Gm", "Fm", "Cm", "Dm"]
    },
    combat_wraiths: {
      musicFiles: ["industrial_metal.json", "dance_industrial.json", "dark_cyberpunk_sludge_metal.json", "cyberpunk_8bit.json"],
      drumFiles:  ["industrial_metal_drums.json", "dance_industrial_drums.json", "dark_cyberpunk_sludge_metal_drums.json", "night_city_drums.json"],
      kits:       ["kit_maelstrom_ind", "kit_genesis_punch"],
      bpmMin: 128, bpmMax: 146, keys: ["Dm", "Em", "Am"]
    },
    combat_6th: {
      musicFiles: ["dark_cyberpunk_techno.json", "dance_industrial.json", "cyberpunk_8bit.json", "glitch_hop.json"],
      drumFiles:  ["dark_cyberpunk_techno_drums.json", "dance_industrial_drums.json", "night_city_drums.json", "glitch_hop_drums.json"],
      kits:       ["kit_genesis_punch", "kit_kabuki_synthwave"],
      bpmMin: 124, bpmMax: 142, keys: ["Em", "Dm", "Gm"]
    },
    combat_animals: {
      musicFiles: ["dark_cyberpunk_techno.json", "dance_industrial.json", "industrial_metal.json", "dark_club.json"],
      drumFiles:  ["dark_cyberpunk_techno_drums.json", "dance_industrial_drums.json", "industrial_metal_drums.json", "dark_club_drums.json"],
      kits:       ["kit_maelstrom_ind", "kit_afterlife_808bit"],
      bpmMin: 128, bpmMax: 148, keys: ["Cm", "Dm", "Fm"]
    },
    combat_valentinos: {
      musicFiles: ["dark_cyberpunk_nightlife.json", "dark_cyberpunk_techno.json", "sleazy_club.json", "glitch_hop.json", "dark_club.json"],
      drumFiles:  ["cyberpunk_nightlife_drums.json", "dark_cyberpunk_techno_drums.json", "sleazy_club_drums.json", "glitch_hop_drums.json", "dark_club_drums.json"],
      kits:       ["kit_afterlife_808bit", "kit_kabuki_synthwave"],
      bpmMin: 118, bpmMax: 138, keys: ["Am", "Dm", "Em"]
    },
    combat_kang_tao: {
      musicFiles: ["dark_cyberpunk_techno.json", "dark_idm.json", "warez_demoscene_90s.json", "dark_dnb.json"],
      drumFiles:  ["dark_cyberpunk_techno_drums.json", "dark_idm_drums.json", "warez_demoscene_drums.json", "dark_dnb_drums.json"],
      kits:       ["kit_arasaka_clean", "kit_nes_2a03"],
      bpmMin: 134, bpmMax: 154, keys: ["Bm", "Cm", "Em"]
    },
    combat_ncpd: {
      musicFiles: ["dark_cyberpunk_techno.json", "dark_dnb.json", "cyberpunk_8bit.json", "dance_industrial.json"],
      drumFiles:  ["dark_cyberpunk_techno_drums.json", "dark_dnb_drums.json", "night_city_drums.json", "dance_industrial_drums.json"],
      kits:       ["kit_genesis_punch", "kit_arasaka_clean"],
      bpmMin: 136, bpmMax: 156, keys: ["Cm", "Gm", "Dm"]
    },
    combat_barghest: {
      musicFiles: ["darker_cyberpunk_techno.json", "dark_cyberpunk_raid.json", "dark_cyberpunk_sludge_metal.json", "industrial_metal.json", "dark_dnb.json", "dance_industrial.json"],
      drumFiles:  ["darker_cyberpunk_techno_drums.json", "dark_cyberpunk_raid_drums.json", "dark_cyberpunk_sludge_metal_drums.json", "industrial_metal_drums.json", "dark_dnb_drums.json", "dance_industrial_drums.json"],
      kits:       ["kit_maelstrom_ind", "kit_genesis_punch"],
      bpmMin: 138, bpmMax: 158, keys: ["Dm", "Bm", "Cm"]
    },
    act3_raid: {
      musicFiles: ["darker_cyberpunk_techno.json", "dark_cyberpunk_raid.json", "dark_cyberpunk_techno.json", "industrial_metal.json", "dark_dnb.json", "nes_boss_rpg.json"],
      drumFiles:  ["darker_cyberpunk_techno_drums.json", "dark_cyberpunk_raid_drums.json", "dark_cyberpunk_techno_drums.json", "industrial_metal_drums.json", "dark_dnb_drums.json"],
      kits:       ["kit_maelstrom_ind", "kit_arasaka_clean", "kit_genesis_punch"],
      bpmMin: 140, bpmMax: 162, keys: ["Dm", "Em", "Cm", "Bm"]
    },
    boss: {
      musicFiles: ["darker_cyberpunk_techno.json", "dark_cyberpunk_raid.json", "dark_cyberpunk_sludge_metal.json", "dark_cyberpunk_techno.json", "nes_boss_rpg.json", "industrial_metal.json", "dark_dnb.json", "dance_industrial.json", "warez_demoscene_90s.json"],
      drumFiles:  ["darker_cyberpunk_techno_drums.json", "dark_cyberpunk_raid_drums.json", "dark_cyberpunk_sludge_metal_drums.json", "dark_cyberpunk_techno_drums.json", "industrial_metal_drums.json", "dance_industrial_drums.json", "dark_dnb_drums.json", "warez_demoscene_drums.json", "night_city_drums.json"],
      kits:       ["kit_maelstrom_ind", "kit_genesis_punch", "kit_nes_2a03"],
      bpmMin: 140, bpmMax: 162, keys: ["Em", "Dm", "Cm", "Bm"]
    },
    victory: {
      musicFiles: ["victory_fanfare.json"],
      drumFiles:  ["victory_fanfare_drums.json"],
      kits:       ["kit_kabuki_synthwave", "kit_nes_2a03", "kit_genesis_punch"],
      bpmMin: 126, bpmMax: 142, keys: ["Em", "Am", "Cm", "Dm"]
    },
    flatline: {
      musicFiles: ["defeat_flatline.json", "darker_cyberpunk_ambient.json", "dark_ambient.json"],
      drumFiles:  ["defeat_flatline_drums.json", "darker_cyberpunk_ambient_drums.json", "dark_ambient_drums.json"],
      kits:       ["kit_pacifica_lofi", "kit_arasaka_clean"],
      bpmMin: 74, bpmMax: 92, keys: ["Cm", "Fm", "Am"]
    }
  };

  // Offline minimal fallback banks if fetch fails (e.g. file://)
  const FALLBACK_MUSIC = {
    bankId: "fallback_cyber_core",
    genre: "Dark Synthwave / Cyberpunk",
    chords: [
      { id: "fb_bass", instrument: "Bass", key: "Cm", bars: 1, notes: [
        { step: 0, pitch: "C4", octShift: -2, durSteps: 2, vel: 116 }, { step: 2, pitch: "C4", octShift: -1, durSteps: 2, vel: 94 },
        { step: 4, pitch: "C4", octShift: -2, durSteps: 2, vel: 112 }, { step: 6, pitch: "D#4", octShift: -2, durSteps: 2, vel: 100 },
        { step: 8, pitch: "G4", octShift: -3, durSteps: 2, vel: 114 }, { step: 10, pitch: "G4", octShift: -2, durSteps: 2, vel: 96 },
        { step: 12, pitch: "A#4", octShift: -3, durSteps: 2, vel: 112 }, { step: 14, pitch: "G4", octShift: -3, durSteps: 2, vel: 104 }
      ]},
      { id: "fb_arp", instrument: "Arp", key: "Cm", bars: 1, notes: [
        { step: 0, pitch: "C4", octShift: 0, durSteps: 2, vel: 104 }, { step: 2, pitch: "D#4", octShift: 0, durSteps: 2, vel: 96 },
        { step: 4, pitch: "G4", octShift: 0, durSteps: 2, vel: 102 }, { step: 6, pitch: "C4", octShift: 1, durSteps: 2, vel: 108 },
        { step: 8, pitch: "G4", octShift: 0, durSteps: 2, vel: 98 }, { step: 10, pitch: "D#4", octShift: 0, durSteps: 2, vel: 94 },
        { step: 12, pitch: "G4", octShift: 0, durSteps: 2, vel: 102 }, { step: 14, pitch: "A#4", octShift: 0, durSteps: 2, vel: 106 }
      ]},
      { id: "fb_lead", instrument: "Lead", key: "Cm", bars: 2, notes: [
        { step: 0, pitch: "G4", octShift: 0, durSteps: 3, vel: 114 }, { step: 4, pitch: "A#4", octShift: 0, durSteps: 2, vel: 110 },
        { step: 6, pitch: "C4", octShift: 1, durSteps: 4, vel: 118 }, { step: 12, pitch: "A#4", octShift: 0, durSteps: 2, vel: 106 },
        { step: 16, pitch: "G4", octShift: 0, durSteps: 4, vel: 112 }, { step: 22, pitch: "D#4", octShift: 0, durSteps: 2, vel: 104 },
        { step: 24, pitch: "F4", octShift: 0, durSteps: 4, vel: 110 }, { step: 28, pitch: "G4", octShift: 0, durSteps: 4, vel: 116 }
      ]},
      { id: "fb_pad", instrument: "Pad", key: "Cm", bars: 2, notes: [
        { step: 0, pitch: "C4", octShift: 0, durSteps: 16, vel: 90 }, { step: 0, pitch: "D#4", octShift: 0, durSteps: 16, vel: 86 },
        { step: 0, pitch: "G4", octShift: 0, durSteps: 16, vel: 88 }, { step: 16, pitch: "G#4", octShift: -1, durSteps: 16, vel: 90 },
        { step: 16, pitch: "C4", octShift: 0, durSteps: 16, vel: 86 }, { step: 16, pitch: "D#4", octShift: 0, durSteps: 16, vel: 88 }
      ]}
    ]
  };

  const FALLBACK_DRUMS = {
    bankId: "fallback_drums",
    genre: "Dark Synthwave / Cyberpunk",
    patterns: [
      { id: "fb_drive", name: "Drive", length: 16, kick: [0, 4, 8, 12], snare: [4, 12], hats: [0, 2, 4, 6, 8, 10, 12, 14], cymbal: [0], accents: { hats: [2, 6, 10, 14] } },
      { id: "fb_fill",  name: "1-Bar Fill", length: 16, kick: [0, 4, 8, 12, 14], snare: [4, 10, 11, 12, 13, 14, 15], hats: [0, 2, 4, 6, 8], cymbal: [0, 12, 15], accents: { snare: [12, 14, 15] } }
    ]
  };

  const cache = {
    music: {},
    drums: {},
    musicIndex: null,
    drumIndex: null
  };

  function createRng(seed) {
    let s = (Number(seed) >>> 0) || 1337;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(arr, rng) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor(rng() * arr.length)];
  }

  function keyToSemi(keyStr) {
    const m = /^([A-Ga-g])([#b]?)/.exec(String(keyStr || "Cm").trim());
    if (!m) return 0;
    const k = m[1].toUpperCase() + (m[2] || "");
    return NOTE_SEMI[k] != null ? NOTE_SEMI[k] : 0;
  }

  function pitchToMidi(pitch, octShift) {
    const m = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(String(pitch || "C4").trim());
    if (!m) return 60;
    const k = m[1].toUpperCase() + (m[2] || "");
    const semi = NOTE_SEMI[k] != null ? NOTE_SEMI[k] : 0;
    const oct = parseInt(m[3], 10) + (octShift || 0);
    return (oct + 1) * 12 + semi;
  }

  function midiToPitchOct4(midi) {
    const clamped = Math.max(24, Math.min(108, Math.round(midi)));
    const semi = ((clamped % 12) + 12) % 12;
    const oct = Math.floor(clamped / 12) - 1;
    return {
      pitch: NOTE_NAMES[semi] + "4",
      octShift: oct - 4
    };
  }

  function inferInstrument(pat) {
    if (pat && pat.instrument) return String(pat.instrument).toLowerCase();
    const s = ((pat && pat.id) + " " + (pat && pat.name)).toLowerCase();
    if (s.indexOf("bass") !== -1 || s.indexOf("sub") !== -1) return "bass";
    if (s.indexOf("arp") !== -1) return "arp";
    if (s.indexOf("pad") !== -1 || s.indexOf("chord") !== -1 || s.indexOf("drone") !== -1) return "pad";
    return "lead";
  }

  async function fetchJsonSafe(url) {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function loadBankFile(kind, filename) {
    const store = kind === "drums" ? cache.drums : cache.music;
    if (store[filename]) return store[filename];
    const base = kind === "drums" ? DRUM_BANKS_BASE : MUSIC_BANKS_BASE;
    const data = await fetchJsonSafe(base + encodeURIComponent(filename));
    if (data) store[filename] = data;
    return data;
  }

  async function ensureIndexLoaded() {
    if (!cache.musicIndex) {
      const idx = await fetchJsonSafe(MUSIC_BANKS_BASE + "index.json");
      cache.musicIndex = (idx && Array.isArray(idx.banks)) ? idx.banks : [];
    }
    if (!cache.drumIndex) {
      const idx = await fetchJsonSafe(DRUM_BANKS_BASE + "index.json");
      cache.drumIndex = (idx && Array.isArray(idx.banks)) ? idx.banks : [];
    }
  }

  function tileAndTransposeNotes(pattern, targetKey, totalSteps, opts, rng) {
    if (!pattern || !Array.isArray(pattern.notes) || !pattern.notes.length) return [];
    const o = opts || {};
    const srcSemi = keyToSemi(pattern.key || "Cm");
    const dstSemi = keyToSemi(targetKey || "Cm");
    let delta = dstSemi - srcSemi;
    if (delta > 6) delta -= 12;
    if (delta < -6) delta += 12;
    const octExtra = (o.octDelta || 0) * 12;

    const patSteps = Math.max(16, (pattern.bars || 1) * 16);
    const reps = Math.max(1, Math.ceil(totalSteps / patSteps));
    const out = [];

    for (let r = 0; r < reps; r++) {
      const off = r * patSteps;
      for (let i = 0; i < pattern.notes.length; i++) {
        const n = pattern.notes[i];
        const step = off + Math.round(n.step || 0);
        if (step < 0 || step >= totalSteps) continue;
        if (o.thinChance && rng() < o.thinChance) continue;

        let midi = pitchToMidi(n.pitch, n.octShift) + delta + octExtra;
        if (o.octJumpChance && rng() < o.octJumpChance) midi += 12;
        const norm = midiToPitchOct4(midi);

        const velJitter = o.velJitter ? Math.round((rng() * 2 - 1) * o.velJitter) : 0;
        const vel = Math.max(40, Math.min(125, (n.vel != null ? n.vel : 100) + velJitter));

        out.push({
          step: step,
          pitch: norm.pitch,
          octShift: norm.octShift,
          durSteps: Math.max(1, Math.min(totalSteps - step, Math.round(n.durSteps || 2))),
          vel: vel
        });
      }
    }
    return out;
  }

  function buildDrumBarSteps(grooveA, grooveB, barOffset, channelsAllowed, useFill, fillPat) {
    const out = [];
    const src = (useFill && fillPat) ? fillPat : grooveA;
    const hatSrc = (useFill && fillPat) ? fillPat : (grooveB || grooveA);
    const chList = channelsAllowed || ["kick", "snare", "hats", "cymbal"];

    for (let c = 0; c < chList.length; c++) {
      const ch = chList[c];
      const pat = (ch === "hats" || ch === "cymbal") ? hatSrc : src;
      if (!pat || !Array.isArray(pat[ch])) continue;
      const acc = (pat.accents && Array.isArray(pat.accents[ch])) ? pat.accents[ch] : [];
      for (let i = 0; i < pat[ch].length; i++) {
        const local = Math.round(pat[ch][i]);
        if (local < 0 || local >= 16) continue;
        const isAcc = acc.includes(local);
        out.push({
          ch: ch,
          step: barOffset + local,
          vel: isAcc ? 122 : 104,
          accent: isAcc
        });
      }
    }
    return out;
  }

  function build4BarDrums(grooveA, grooveB, fillPat, opts) {
    const o = opts || {};
    let steps = [];
    for (let bar = 0; bar < 4; bar++) {
      const isFillBar = !!o.fillOnBar4 && bar === 3 && !!fillPat;
      const chs = o.channels || ["kick", "snare", "hats", "cymbal"];
      steps = steps.concat(buildDrumBarSteps(grooveA, grooveB, bar * 16, chs, isFillBar, fillPat));
    }
    if (o.crashOnStart && !steps.some(s => s.ch === "cymbal" && s.step === 0)) {
      steps.push({ ch: "cymbal", step: 0, vel: 118, accent: true });
    }
    return steps;
  }

  function buildTrackTitle(seed, rng) {
    const a = pick(CYBER_PREFIX, rng) || "NEON";
    let b = pick(CYBER_SUFFIX, rng) || "PULSE";
    if (b === a) b = "BREACH";
    return a + " " + b + " #" + (seed % 10000);
  }

  function cloneLanePatch(laneId, label, patch) {
    return {
      laneId: laneId,
      name: label,
      presetId: patch.id || "",
      wave: patch.wave || "square",
      duty: patch.duty != null ? patch.duty : 0.5,
      octaveOffset: patch.octaveOffset || 0,
      adsr: Object.assign({}, patch.adsr),
      gain: patch.gain != null ? patch.gain : 0.72,
      pan: patch.pan != null ? patch.pan : 0,
      mute: false,
      solo: false,
      fxChain: makeFx(patch.fx),
      notes: []
    };
  }

  async function generateForContext(contextKey, options) {
    const o = options || {};
    const seed = (o.seed != null) ? (Number(o.seed) >>> 0) : (1000 + Math.floor(Math.random() * 8999));
    const rng = createRng(seed);
    const recipe = RECIPES[contextKey] || RECIPES.combat;

    await ensureIndexLoaded();

    let musicFiles = recipe.musicFiles.slice();
    let drumFiles = recipe.drumFiles.slice();

    // Optional forced genre override from FX Lab
    if (o.forcedGenreFile) {
      musicFiles = [o.forcedGenreFile];
      const mappedDrum = BANK_DRUM_MAP[o.forcedGenreFile] || o.forcedGenreFile.replace(/\.json$/i, "_drums.json");
      if (mappedDrum) drumFiles = [mappedDrum];
    }

    // Anti-repeat bank avoidance so consecutive battles sound distinctly different
    const avoidSet = new Set(Array.isArray(o.avoidFiles) ? o.avoidFiles : []);
    const freshMusic = (!o.forcedGenreFile && avoidSet.size > 0)
      ? musicFiles.filter(f => !avoidSet.has(f))
      : musicFiles;
    const mPool = freshMusic.length ? freshMusic : musicFiles;

    // Pick 1-2 compatible music banks & aligned drum bank to load lazily
    const mFile1 = pick(mPool, rng);
    const secondaryPool = musicFiles.filter(f => f !== mFile1 && !avoidSet.has(f));
    const mFile2 = secondaryPool.length
      ? pick(secondaryPool, rng)
      : (musicFiles.length > 1 ? pick(musicFiles.filter(f => f !== mFile1), rng) : mFile1);

    const pairedDrum = BANK_DRUM_MAP[mFile1];
    const dFile1 = (pairedDrum && (o.forcedGenreFile || rng() < 0.72)) ? pairedDrum : pick(drumFiles, rng);

    const [mb1, mb2, db1] = await Promise.all([
      loadBankFile("music", mFile1),
      mFile2 !== mFile1 ? loadBankFile("music", mFile2) : Promise.resolve(null),
      loadBankFile("drums", dFile1)
    ]);

    const musicBanks = [mb1, mb2].filter(Boolean);
    if (!musicBanks.length) musicBanks.push(FALLBACK_MUSIC);
    const drumBank = db1 || FALLBACK_DRUMS;

    // Collect patterns by instrument role
    const byRole = { lead: [], arp: [], bass: [], pad: [] };
    musicBanks.forEach(bank => {
      const list = Array.isArray(bank.chords) ? bank.chords : (Array.isArray(bank.patterns) ? bank.patterns : []);
      list.forEach(p => {
        const role = inferInstrument(p);
        if (byRole[role]) byRole[role].push(p);
      });
    });

    // Ensure every role has at least 1 candidate via fallback
    ["lead", "arp", "bass", "pad"].forEach(r => {
      if (!byRole[r].length) {
        const fb = FALLBACK_MUSIC.chords.find(p => inferInstrument(p) === r);
        if (fb) byRole[r].push(fb);
      }
    });

    // Separate drum grooves vs. 1-bar fills
    const allDrums = Array.isArray(drumBank.patterns) && drumBank.patterns.length ? drumBank.patterns : FALLBACK_DRUMS.patterns;
    const fills = allDrums.filter(p => /fill/i.test((p.id || "") + " " + (p.name || "")));
    const grooves = allDrums.filter(p => !/fill/i.test((p.id || "") + " " + (p.name || "")));
    const groovePool = grooves.length ? grooves : allDrums;

    const grooveA = pick(groovePool, rng);
    const grooveB = (groovePool.length > 1 && rng() < 0.65) ? pick(groovePool.filter(g => g !== grooveA), rng) : grooveA;
    const fillPat = fills.length ? pick(fills, rng) : FALLBACK_DRUMS.patterns[1];

    const targetKey = pick(recipe.keys, rng) || "Cm";
    const bpm = Math.round(recipe.bpmMin + rng() * (recipe.bpmMax - recipe.bpmMin));

    // Pick 1 primary pattern per role (+ optional secondary B-section variation)
    const bassPat = pick(byRole.bass, rng);
    const arpPat  = pick(byRole.arp, rng);
    const leadPat = pick(byRole.lead, rng);
    const padPat  = pick(byRole.pad, rng);
    const leadAlt = byRole.lead.length > 1 ? pick(byRole.lead.filter(p => p !== leadPat), rng) : leadPat;

    const bassFull = tileAndTransposeNotes(bassPat, targetKey, 64, {}, rng);
    const arpFull  = tileAndTransposeNotes(arpPat,  targetKey, 64, {}, rng);
    const padFull  = tileAndTransposeNotes(padPat,  targetKey, 64, {}, rng);
    const leadA    = tileAndTransposeNotes(leadPat, targetKey, 64, {}, rng);
    const leadB    = tileAndTransposeNotes(leadAlt, targetKey, 64, { velJitter: 10, octJumpChance: 0.10 }, rng);
    const arpBreak = tileAndTransposeNotes(arpPat,  targetKey, 64, { thinChance: 0.25 }, rng);

    // Evolving 8-slot arrangement (each slot = 4 bars = 64 steps)
    const isChill = (contextKey === "board" || contextKey === "hub" || contextKey === "flatline");
    const isVictory = (contextKey === "victory");
    const isFlatline = (contextKey === "flatline");
    const slots = [
      { id: 0, label: "S1", bars: 4, synthNotes: { lead: isVictory ? leadA : [], arp: isVictory ? arpFull : [], bass: bassFull, pad: padFull }, drumSteps: build4BarDrums(grooveA, grooveB, fillPat, { channels: isVictory ? ["kick", "snare", "hats", "cymbal"] : (isFlatline ? ["kick"] : (isChill ? ["hats"] : ["kick", "hats"])), crashOnStart: isVictory }) },
      { id: 1, label: "S2", bars: 4, synthNotes: { lead: [],    arp: arpFull,  bass: bassFull, pad: []      }, drumSteps: build4BarDrums(grooveA, grooveB, fillPat, { crashOnStart: true }) },
      { id: 2, label: "S3", bars: 4, synthNotes: { lead: [],    arp: arpFull,  bass: bassFull, pad: padFull }, drumSteps: build4BarDrums(grooveA, grooveB, fillPat, { fillOnBar4: true }) },
      { id: 3, label: "S4", bars: 4, synthNotes: { lead: leadA, arp: arpFull,  bass: bassFull, pad: []      }, drumSteps: build4BarDrums(grooveA, grooveB, fillPat, { crashOnStart: true }) },
      { id: 4, label: "S5", bars: 4, synthNotes: { lead: leadB, arp: arpFull,  bass: bassFull, pad: padFull }, drumSteps: build4BarDrums(grooveA, grooveB, fillPat, { fillOnBar4: true }) },
      { id: 5, label: "S6", bars: 4, synthNotes: { lead: [],    arp: arpBreak, bass: [],       pad: padFull }, drumSteps: build4BarDrums(grooveA, grooveB, fillPat, { channels: ["hats", "cymbal"], fillOnBar4: !isChill }) },
      { id: 6, label: "S7", bars: 4, synthNotes: { lead: leadA, arp: arpFull,  bass: bassFull, pad: padFull }, drumSteps: build4BarDrums(grooveA, grooveB, fillPat, { crashOnStart: true }) },
      { id: 7, label: "S8", bars: 4, synthNotes: { lead: leadB, arp: [],       bass: bassFull, pad: padFull }, drumSteps: build4BarDrums(grooveA, grooveB, fillPat, { fillOnBar4: true }) }
    ];

    const kitId = pick(recipe.kits, rng) || "kit_kabuki_synthwave";
    const kit = DRUM_KITS[kitId] || DRUM_KITS.kit_kabuki_synthwave;
    const title = buildTrackTitle(seed, rng);
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

    return {
      schemaVersion: "1.1.0",
      trackId: "proc_" + contextKey + "_" + seed,
      proceduralMeta: {
        seed: seed,
        context: contextKey,
        musicFiles: [mFile1, mFile2].filter(Boolean),
        drumFile: dFile1,
        musicBanks: musicBanks.map(b => b.bankId),
        drumBank: drumBank.bankId,
        kitId: kit.id
      },
      header: {
        title: title,
        actScope: "Act 1",
        bpm: bpm,
        ppq: 96,
        timeSig: "4/4",
        key: targetKey,
        loopBars: 4
      },
      sequencer: {
        enabled: true,
        stepsCount: 32,
        barsPerStep: 16,
        activeStep: 0,
        slots: slots
      },
      hardwareCap: { enabled: true, maxVoices: 8, chiptuneStrict: false },
      synthLanes: [
        cloneLanePatch("lead", "LEAD", pick(SYNTH_PATCHES.lead, rng)),
        cloneLanePatch("arp",  "ARP",  pick(SYNTH_PATCHES.arp,  rng)),
        cloneLanePatch("bass", "BASS", pick(SYNTH_PATCHES.bass, rng)),
        cloneLanePatch("pad",  "PAD",  pick(SYNTH_PATCHES.pad,  rng))
      ],
      drumBus: {
        channels: ["kick", "snare", "hats", "cymbal"],
        presetId: kit.id,
        patternRef: grooveA ? grooveA.id : "",
        gain: kit.gain,
        mute: false,
        solo: false,
        channelSettings: {
          kick:   Object.assign({}, kit.channels.kick),
          snare:  Object.assign({}, kit.channels.snare),
          hats:   Object.assign({}, kit.channels.hats),
          cymbal: Object.assign({}, kit.channels.cymbal)
        },
        fxChain: makeFx(kit.fx),
        steps: slots[1].drumSteps.slice()
      },
      busFx: {
        synthBus: makeFx(),
        drumBus:  makeFx(),
        master:   { limiter: true, gain: 0.9 }
      },
      reactiveHooks: {
        intensity: { exploreGain: 0.78, combatLowPassHz: 16000, bossLayerUnmute: true, hpCriticalBpmBoost: 1.08 },
        statusMod: { relicGlitch: "detune_stutter", overload: "bitcrush_up", netHack: "lowpass_sweep" }
      },
      exportNaming: {
        presetSlug: slug,
        lockedFallbackName: slug,
        tokenFlags: ["bpm", "key", "cap"],
        jsonExport: slug + "_" + bpm + "B_" + targetKey + "_CAP8.json"
      }
    };
  }

  function exportTrackJson(track) {
    if (!track) return false;
    const filename = (track.exportNaming && track.exportNaming.jsonExport)
      ? track.exportNaming.jsonExport
      : ("ncs-proc_" + ((track.header && track.header.bpm) || 136) + "B_" + ((track.header && track.header.key) || "Cm") + "_CAP8.json");
    const blob = new Blob([JSON.stringify(track, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return filename;
  }

  function listGenreFiles() {
    return [
      { label: "Cyberpunk 8-Bit",          file: "cyberpunk_8bit.json" },
      { label: "Dark Cyberpunk Raid",      file: "dark_cyberpunk_raid.json" },
      { label: "Dark Cyberpunk Techno",    file: "dark_cyberpunk_techno.json" },
      { label: "Darker Cyberpunk Techno",  file: "darker_cyberpunk_techno.json" },
      { label: "Dark Cyberpunk Nightlife", file: "dark_cyberpunk_nightlife.json" },
      { label: "Dark Cyberpunk Sludge",    file: "dark_cyberpunk_sludge_metal.json" },
      { label: "Darker Cyberpunk Ambient", file: "darker_cyberpunk_ambient.json" },
      { label: "Darker Minimalist Club",   file: "darker_cyberpunk_minimalist_club.json" },
      { label: "Dark Club",                file: "dark_club.json" },
      { label: "Sleazy Club",              file: "sleazy_club.json" },
      { label: "Industrial Metal",         file: "industrial_metal.json" },
      { label: "Dance Industrial",         file: "dance_industrial.json" },
      { label: "Dark DnB",                 file: "dark_dnb.json" },
      { label: "Dark IDM",                 file: "dark_idm.json" },
      { label: "Glitch Hop",               file: "glitch_hop.json" },
      { label: "Dark Lo-Fi",               file: "dark_lofi_hiphop.json" },
      { label: "Dark Ambient",             file: "dark_ambient.json" },
      { label: "NES Boss RPG",             file: "nes_boss_rpg.json" },
      { label: "Warez Demoscene",          file: "warez_demoscene_90s.json" },
      { label: "Victory Fanfare",          file: "victory_fanfare.json" },
      { label: "Defeat Flatline",          file: "defeat_flatline.json" }
    ];
  }

  return {
    generateForContext,
    exportTrackJson,
    listGenreFiles
  };
})();
