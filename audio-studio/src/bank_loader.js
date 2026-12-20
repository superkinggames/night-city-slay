// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — AUTO-DISCOVERABLE BANK LOADER
// File 8: audio-studio/src/bank_loader.js
// Implements Audio Spec Section 3 (Auto-Discoverable Pattern Banks):
// - Scans audio-studio/banks/music/ & audio-studio/banks/drums/ via index.json
// - Zero-code-edit drop support: ALSO scans GitHub repo folder contents API
//   (when hosted on GitHub Pages) or HTML directory listing (on local dev server)
//   so dropping ANY new *.json pattern file into banks/{music,drums}/ makes it
//   appear automatically on next load or Refresh!
// - Supports in-browser drag/drop JSON banks + built-in offline fallback banks
// - Inserts Genre Chords & Drum Patterns at Playhead (Overwrite OR Insert & Shift)
// Depends on: audio-studio/src/audio_schema.js
// ============================================================================
window.NCS_BANK_LOADER = (() => {
  const S = window.NCS_AUDIO_SCHEMA;

  const GITHUB_BANKS_API = {
    music: 'https://api.github.com/repos/superkinggames/night-city-slay/contents/audio-studio/banks/music',
    drums: 'https://api.github.com/repos/superkinggames/night-city-slay/contents/audio-studio/banks/drums'
  };

  const USER_BANKS_STORAGE_KEY = 'ncs_audio_studio_user_banks_v1';

  // Built-in offline fallback banks (so file:// works seamlessly without a server)
  const FALLBACK_MUSIC_BANKS = [
  {
    "bankId": "cyberpunk_8bit_core",
    "name": "Cyberpunk 8-Bit Core Chords & Arps",
    "genre": "Dark Synthwave / Cyberpunk",
    "bpmDefault": 136,
    "tags": [
      "watson",
      "kabuki",
      "boss",
      "combat"
    ],
    "chords": [
      {
        "id": "sw_kabuki_cm",
        "name": "Kabuki Neon Drive (Cm - Ab - Eb - Bb)",
        "key": "Cm",
        "bars": 4,
        "notes": [
          {
            "step": 0,
            "pitch": "C4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 96
          },
          {
            "step": 0,
            "pitch": "D#4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 90
          },
          {
            "step": 0,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 92
          },
          {
            "step": 16,
            "pitch": "G#4",
            "octShift": -1,
            "durSteps": 16,
            "vel": 94
          },
          {
            "step": 16,
            "pitch": "C4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 90
          },
          {
            "step": 16,
            "pitch": "D#4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 92
          },
          {
            "step": 32,
            "pitch": "D#4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 96
          },
          {
            "step": 32,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 90
          },
          {
            "step": 32,
            "pitch": "A#4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 92
          },
          {
            "step": 48,
            "pitch": "A#4",
            "octShift": -1,
            "durSteps": 16,
            "vel": 94
          },
          {
            "step": 48,
            "pitch": "D4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 90
          },
          {
            "step": 48,
            "pitch": "F4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 92
          }
        ]
      },
      {
        "id": "sw_cyber_arp16",
        "name": "Netrunner 16th Arp (Cm - Fm - G7)",
        "key": "Cm",
        "bars": 2,
        "notes": [
          {
            "step": 0,
            "pitch": "C4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 106
          },
          {
            "step": 2,
            "pitch": "D#4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 96
          },
          {
            "step": 4,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 102
          },
          {
            "step": 6,
            "pitch": "C4",
            "octShift": 1,
            "durSteps": 2,
            "vel": 110
          },
          {
            "step": 8,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 98
          },
          {
            "step": 10,
            "pitch": "D#4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 94
          },
          {
            "step": 12,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 100
          },
          {
            "step": 14,
            "pitch": "D#4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 92
          },
          {
            "step": 16,
            "pitch": "F4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 106
          },
          {
            "step": 18,
            "pitch": "G#4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 96
          },
          {
            "step": 20,
            "pitch": "C4",
            "octShift": 1,
            "durSteps": 2,
            "vel": 104
          },
          {
            "step": 22,
            "pitch": "G#4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 96
          },
          {
            "step": 24,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 108
          },
          {
            "step": 26,
            "pitch": "B4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 100
          },
          {
            "step": 28,
            "pitch": "D4",
            "octShift": 1,
            "durSteps": 2,
            "vel": 108
          },
          {
            "step": 30,
            "pitch": "B4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 100
          }
        ]
      },
      {
        "id": "sw_driving_bass",
        "name": "Cyber Chase Octave Bass (Cm)",
        "key": "Cm",
        "bars": 2,
        "notes": [
          {
            "step": 0,
            "pitch": "C4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 112
          },
          {
            "step": 2,
            "pitch": "C4",
            "octShift": -1,
            "durSteps": 2,
            "vel": 92
          },
          {
            "step": 4,
            "pitch": "C4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 108
          },
          {
            "step": 6,
            "pitch": "C4",
            "octShift": -1,
            "durSteps": 2,
            "vel": 92
          },
          {
            "step": 8,
            "pitch": "C4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 110
          },
          {
            "step": 10,
            "pitch": "D#4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 96
          },
          {
            "step": 12,
            "pitch": "G4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 106
          },
          {
            "step": 14,
            "pitch": "F4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 96
          },
          {
            "step": 16,
            "pitch": "G#4",
            "octShift": -3,
            "durSteps": 2,
            "vel": 112
          },
          {
            "step": 18,
            "pitch": "G#4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 92
          },
          {
            "step": 20,
            "pitch": "G#4",
            "octShift": -3,
            "durSteps": 2,
            "vel": 108
          },
          {
            "step": 22,
            "pitch": "G#4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 92
          },
          {
            "step": 24,
            "pitch": "A#4",
            "octShift": -3,
            "durSteps": 2,
            "vel": 112
          },
          {
            "step": 26,
            "pitch": "A#4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 94
          },
          {
            "step": 28,
            "pitch": "G4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 110
          },
          {
            "step": 30,
            "pitch": "B4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 100
          }
        ]
      }
    ]
  },
  {
    "bankId": "nes_boss_rpg_chords",
    "name": "Classic 8-Bit RPG & Boss Chords",
    "genre": "8-Bit Boss / Chiptune RPG",
    "bpmDefault": 152,
    "tags": [
      "nes",
      "boss",
      "victory",
      "shop"
    ],
    "chords": [
      {
        "id": "boss_phrygian_riff",
        "name": "Boss Phrygian Tension (Em - F - G - F)",
        "key": "Em",
        "bars": 2,
        "notes": [
          {
            "step": 0,
            "pitch": "E4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 116
          },
          {
            "step": 0,
            "pitch": "B4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 104
          },
          {
            "step": 4,
            "pitch": "F4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 112
          },
          {
            "step": 4,
            "pitch": "C4",
            "octShift": 1,
            "durSteps": 4,
            "vel": 102
          },
          {
            "step": 8,
            "pitch": "E4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 114
          },
          {
            "step": 12,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 118
          },
          {
            "step": 16,
            "pitch": "F4",
            "octShift": 0,
            "durSteps": 6,
            "vel": 114
          },
          {
            "step": 22,
            "pitch": "E4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 106
          },
          {
            "step": 24,
            "pitch": "D4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 112
          },
          {
            "step": 28,
            "pitch": "D#4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 118
          }
        ]
      },
      {
        "id": "hub_misty_chill",
        "name": "Safehouse / Misty Chill (Am7 - Fmaj7 - Dm7 - E7)",
        "key": "Am",
        "bars": 4,
        "notes": [
          {
            "step": 0,
            "pitch": "A4",
            "octShift": -1,
            "durSteps": 16,
            "vel": 84
          },
          {
            "step": 0,
            "pitch": "C4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 80
          },
          {
            "step": 0,
            "pitch": "E4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 82
          },
          {
            "step": 0,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 76
          },
          {
            "step": 16,
            "pitch": "F4",
            "octShift": -1,
            "durSteps": 16,
            "vel": 84
          },
          {
            "step": 16,
            "pitch": "A4",
            "octShift": -1,
            "durSteps": 16,
            "vel": 80
          },
          {
            "step": 16,
            "pitch": "C4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 82
          },
          {
            "step": 16,
            "pitch": "E4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 76
          },
          {
            "step": 32,
            "pitch": "D4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 84
          },
          {
            "step": 32,
            "pitch": "F4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 80
          },
          {
            "step": 32,
            "pitch": "A4",
            "octShift": 0,
            "durSteps": 16,
            "vel": 82
          },
          {
            "step": 48,
            "pitch": "E4",
            "octShift": -1,
            "durSteps": 16,
            "vel": 84
          },
          {
            "step": 48,
            "pitch": "G#4",
            "octShift": -1,
            "durSteps": 16,
            "vel": 80
          },
          {
            "step": 48,
            "pitch": "B4",
            "octShift": -1,
            "durSteps": 16,
            "vel": 82
          }
        ]
      },
      {
        "id": "victory_fanfare_c",
        "name": "Victory Fanfare Triad (C - G - C)",
        "key": "C",
        "bars": 1,
        "notes": [
          {
            "step": 0,
            "pitch": "C4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 112
          },
          {
            "step": 2,
            "pitch": "E4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 114
          },
          {
            "step": 4,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 116
          },
          {
            "step": 6,
            "pitch": "C4",
            "octShift": 1,
            "durSteps": 4,
            "vel": 122
          },
          {
            "step": 10,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 110
          },
          {
            "step": 12,
            "pitch": "C4",
            "octShift": 1,
            "durSteps": 4,
            "vel": 124
          },
          {
            "step": 12,
            "pitch": "E4",
            "octShift": 1,
            "durSteps": 4,
            "vel": 116
          }
        ]
      }
    ]
  }
];

  const FALLBACK_DRUM_BANKS = [
  {
    "bankId": "night_city_drums_core",
    "name": "Night City 8-Bit Drum Grooves",
    "genre": "Dark Synthwave / Cyberpunk",
    "timeSig": "4/4",
    "patterns": [
      {
        "id": "nc_synthwave_drive",
        "name": "Kabuki Synthwave Drive (16-step)",
        "length": 16,
        "kick": [
          0,
          4,
          8,
          12
        ],
        "snare": [
          4,
          12
        ],
        "hats": [
          0,
          2,
          4,
          6,
          8,
          10,
          12,
          14
        ],
        "cymbal": [
          0
        ],
        "accents": {
          "hats": [
            2,
            6,
            10,
            14
          ]
        }
      },
      {
        "id": "nc_maelstrom_industrial",
        "name": "Maelstrom Industrial Stomp (16-step)",
        "length": 16,
        "kick": [
          0,
          3,
          6,
          8,
          10,
          14
        ],
        "snare": [
          4,
          12,
          15
        ],
        "hats": [
          0,
          1,
          2,
          4,
          5,
          6,
          8,
          9,
          10,
          12,
          13,
          14
        ],
        "cymbal": [
          0,
          8
        ],
        "accents": {
          "kick": [
            0,
            8
          ],
          "snare": [
            4,
            12
          ]
        }
      },
      {
        "id": "nc_afterlife_break",
        "name": "Afterlife Cyber-Breakbeat (16-step)",
        "length": 16,
        "kick": [
          0,
          6,
          10
        ],
        "snare": [
          4,
          12
        ],
        "hats": [
          0,
          2,
          4,
          6,
          8,
          10,
          12,
          14,
          15
        ],
        "cymbal": [
          0
        ],
        "accents": {
          "hats": [
            14
          ]
        }
      },
      {
        "id": "nc_boss_doubletime",
        "name": "Boss Chase Double-Time (16-step)",
        "length": 16,
        "kick": [
          0,
          2,
          6,
          8,
          10,
          14
        ],
        "snare": [
          4,
          12
        ],
        "hats": [
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15
        ],
        "cymbal": [
          0,
          4,
          8,
          12
        ],
        "accents": {
          "snare": [
            4,
            12
          ]
        }
      },
      {
        "id": "nc_hub_downtempo",
        "name": "Safehouse Lo-Fi Pulse (16-step)",
        "length": 16,
        "kick": [
          0,
          10
        ],
        "snare": [
          4,
          12
        ],
        "hats": [
          0,
          4,
          6,
          8,
          12,
          14
        ],
        "cymbal": [],
        "accents": {
          "hats": [
            6,
            14
          ]
        }
      },
      {
        "id": "nc_fill_cyber_roll",
        "name": "1-Bar Boss Snare/Crash Fill (16-step)",
        "length": 16,
        "kick": [
          0,
          4,
          8,
          12,
          14
        ],
        "snare": [
          4,
          10,
          11,
          12,
          13,
          14,
          15
        ],
        "hats": [
          0,
          2,
          4,
          6,
          8
        ],
        "cymbal": [
          0,
          12,
          15
        ],
        "accents": {
          "snare": [
            12,
            14,
            15
          ]
        }
      }
    ]
  }
];

  const state = {
    musicBanks: [],
    drumBanks: [],
    lastScanSource: 'fallback',
    lastScanCount: 0
  };

  // --------------------------------------------------------------------------
  // DEDUPLICATION & STORAGE HELPERS
  // --------------------------------------------------------------------------
  function mergeBanksById(targetList, incomingBank, kind) {
    if (!S.validatePatternBank(incomingBank, kind)) {
      console.warn(`Skipped malformed ${kind} pattern bank:`, incomingBank && incomingBank.bankId);
      return false;
    }
    const idx = targetList.findIndex(b => b.bankId === incomingBank.bankId);
    if (idx !== -1) targetList[idx] = incomingBank; // Newest wins
    else targetList.push(incomingBank);
    return true;
  }

  function loadUserBanksFromStorage() {
    try {
      const raw = localStorage.getItem(USER_BANKS_STORAGE_KEY);
      if (!raw) return { music: [], drums: [] };
      const parsed = JSON.parse(raw);
      return {
        music: Array.isArray(parsed.music) ? parsed.music : [],
        drums: Array.isArray(parsed.drums) ? parsed.drums : []
      };
    } catch (_) {
      return { music: [], drums: [] };
    }
  }

  function saveUserBankToStorage(bank, kind) {
    if (!S.validatePatternBank(bank, kind)) return false;
    const stored = loadUserBanksFromStorage();
    const list = kind === 'drums' ? stored.drums : stored.music;
    mergeBanksById(list, bank, kind);
    try {
      localStorage.setItem(USER_BANKS_STORAGE_KEY, JSON.stringify(stored));
      return true;
    } catch (_) {
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // ZERO-CODE-EDIT DISCOVERY: index.json + Local Dir Scan + GitHub Folder Scan
  // --------------------------------------------------------------------------
  async function fetchJsonSafe(url) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function discoverFolderFiles(kind) {
    const base = `./banks/${kind}/`;
    const fileUrls = new Map(); // filename -> fetch url

    // 1. Check index.json manifest first
    const manifest = await fetchJsonSafe(`${base}index.json`);
    if (manifest) {
      const entries = Array.isArray(manifest) ? manifest : (Array.isArray(manifest.banks) ? manifest.banks : []);
      for (const entry of entries) {
        const fname = typeof entry === 'string' ? entry : (entry && entry.file);
        if (fname && fname.endsWith('.json') && fname !== 'index.json') {
          fileUrls.set(fname, `${base}${encodeURIComponent(fname)}`);
        }
      }
    }

    // 2. If hosted on GitHub Pages (or http/https), also query GitHub Contents API
    // so any newly dropped *.json file is auto-detected even before editing index.json!
    if (typeof location !== 'undefined' && /^https?:/i.test(location.protocol)) {
      try {
        const ghRes = await fetch(GITHUB_BANKS_API[kind]);
        if (ghRes.ok) {
          const items = await ghRes.json();
          if (Array.isArray(items)) {
            for (const item of items) {
              if (item && item.type === 'file' && item.name && item.name.endsWith('.json') && item.name !== 'index.json') {
                if (!fileUrls.has(item.name)) {
                  fileUrls.set(item.name, item.download_url || `${base}${encodeURIComponent(item.name)}`);
                }
              }
            }
          }
        }
      } catch (_) {}

      // 3. Local dev server HTML directory listing fallback (python -m http.server, etc.)
      if (fileUrls.size === 0) {
        try {
          const dirRes = await fetch(base);
          if (dirRes.ok) {
            const html = await dirRes.text();
            const matches = html.match(/href="([^"]+\.json)"/gi) || [];
            for (const m of matches) {
              const fname = m.replace(/^href="/i, '').replace(/"$/, '').split('/').pop();
              if (fname && fname !== 'index.json') {
                fileUrls.set(fname, `${base}${encodeURIComponent(fname)}`);
              }
            }
          }
        } catch (_) {}
      }
    }

    return Array.from(fileUrls.values());
  }

  async function scanAllBanks() {
    const musicList = JSON.parse(JSON.stringify(FALLBACK_MUSIC_BANKS));
    const drumList = JSON.parse(JSON.stringify(FALLBACK_DRUM_BANKS));
    let remoteLoaded = 0;

    // Scan music folder
    const musicUrls = await discoverFolderFiles('music');
    for (const url of musicUrls) {
      const data = await fetchJsonSafe(url);
      if (data && mergeBanksById(musicList, data, 'music')) remoteLoaded++;
    }

    // Scan drums folder
    const drumUrls = await discoverFolderFiles('drums');
    for (const url of drumUrls) {
      const data = await fetchJsonSafe(url);
      if (data && mergeBanksById(drumList, data, 'drums')) remoteLoaded++;
    }

    // Merge user-dropped custom banks from localStorage
    const userBanks = loadUserBanksFromStorage();
    userBanks.music.forEach(b => mergeBanksById(musicList, b, 'music'));
    userBanks.drums.forEach(b => mergeBanksById(drumList, b, 'drums'));

    state.musicBanks = musicList;
    state.drumBanks = drumList;
    state.lastScanSource = remoteLoaded > 0 ? 'repo+local' : 'built-in';
    state.lastScanCount = musicList.length + drumList.length;
    return {
      musicBanks: state.musicBanks,
      drumBanks: state.drumBanks,
      remoteLoaded
    };
  }

  function registerDroppedBankJson(parsedJson) {
    if (!parsedJson || typeof parsedJson !== 'object') {
      S.showToast('Invalid pattern bank JSON');
      return null;
    }
    const kind = Array.isArray(parsedJson.chords) ? 'music' : (Array.isArray(parsedJson.patterns) ? 'drums' : null);
    if (!kind || !S.validatePatternBank(parsedJson, kind)) {
      S.showToast('Bank JSON missing required fields (bankId, genre, chords[]/patterns[])');
      return null;
    }
    if (kind === 'music') mergeBanksById(state.musicBanks, parsedJson, 'music');
    else mergeBanksById(state.drumBanks, parsedJson, 'drums');
    saveUserBankToStorage(parsedJson, kind);
    S.showToast(`Loaded ${kind} bank: ${parsedJson.name || parsedJson.bankId}`);
    return kind;
  }

  // --------------------------------------------------------------------------
  // PATTERN INSERTION AT PLAYHEAD (OVERWRITE vs. INSERT & SHIFT)
  // --------------------------------------------------------------------------
  function insertChordPatternAtPlayhead(lane, chordPattern, playheadStep, insertMode, loopSteps) {
    if (!lane || !chordPattern || !Array.isArray(chordPattern.notes)) return 0;
    const startStep = Math.max(0, Math.round(playheadStep || 0));
    const patSteps = Math.max(16, (chordPattern.bars || 1) * 16);
    const maxStep = Math.max(16, loopSteps || 64);

    if (insertMode === 'shift') {
      // Shift existing notes at/after playhead downstream
      lane.notes = lane.notes
        .map(n => n.step >= startStep ? Object.assign({}, n, { step: n.step + patSteps }) : n)
        .filter(n => n.step < maxStep);
    } else {
      // Overwrite window [startStep, startStep + patSteps)
      const endStep = startStep + patSteps;
      lane.notes = lane.notes.filter(n => n.step < startStep || n.step >= endStep);
    }

    let inserted = 0;
    for (const n of chordPattern.notes) {
      const targetStep = startStep + Math.round(n.step || 0);
      if (targetStep < 0 || targetStep >= maxStep) continue;
      lane.notes.push({
        step: targetStep,
        pitch: n.pitch || 'C4',
        octShift: S.clamp(n.octShift || 0, S.OCTAVE_MIN, S.OCTAVE_MAX),
        durSteps: Math.max(1, Math.min(maxStep - targetStep, Math.round(n.durSteps || 4))),
        vel: S.clamp(n.vel != null ? n.vel : 100, 1, 127)
      });
      inserted++;
    }
    return inserted;
  }

  function insertDrumPatternAtPlayhead(drumBus, drumPattern, playheadStep, insertMode, loopSteps) {
    if (!drumBus || !drumPattern) return 0;
    const startStep = Math.max(0, Math.round(playheadStep || 0));
    const patLen = Math.max(4, Math.round(drumPattern.length || 16));
    const maxStep = Math.max(16, loopSteps || 64);

    if (insertMode === 'shift') {
      drumBus.steps = (drumBus.steps || [])
        .map(s => s.step >= startStep ? Object.assign({}, s, { step: s.step + patLen }) : s)
        .filter(s => s.step < maxStep);
    } else {
      const endStep = startStep + patLen;
      drumBus.steps = (drumBus.steps || []).filter(s => s.step < startStep || s.step >= endStep);
    }

    const accents = drumPattern.accents || {};
    let inserted = 0;
    for (const ch of S.DRUM_CHANNELS) {
      const hitSteps = Array.isArray(drumPattern[ch]) ? drumPattern[ch] : [];
      const chAccents = Array.isArray(accents[ch]) ? accents[ch] : [];
      for (const localStep of hitSteps) {
        const targetStep = startStep + Math.round(localStep);
        if (targetStep < 0 || targetStep >= maxStep) continue;
        const isAcc = chAccents.includes(localStep);
        drumBus.steps.push({
          ch,
          step: targetStep,
          vel: isAcc ? 122 : 104,
          accent: isAcc
        });
        inserted++;
      }
    }
    drumBus.patternRef = drumPattern.id || drumPattern.name || '';
    return inserted;
  }

  function getMusicBanks() { return state.musicBanks; }
  function getDrumBanks() { return state.drumBanks; }
  function getScanMeta() {
    return { source: state.lastScanSource, count: state.lastScanCount };
  }

  return {
    scanAllBanks,
    registerDroppedBankJson,
    insertChordPatternAtPlayhead,
    insertDrumPatternAtPlayhead,
    getMusicBanks,
    getDrumBanks,
    getScanMeta
  };
})();
