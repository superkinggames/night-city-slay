// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — SYNTH PATTERN BANKS MODULE
// Dedicated Synth Bank Auto-Discovery & Playhead Pattern Inserter
// Dropdown Hierarchy: 1. Genre -> 2. Instrument -> 3. Pattern
// Zero-code-edit drop support: scans audio-studio/banks/music/ via index.json,
// GitHub Contents API (on GitHub Pages), local directory listing, & user drops.
// Depends on: audio-studio/src/audio_schema.js
// ============================================================================
window.NCS_SYNTH_BANKS = (() => {
  const S = window.NCS_AUDIO_SCHEMA;

  const GITHUB_API = 'https://api.github.com/repos/superkinggames/night-city-slay/contents/audio-studio/banks/music';
  const STORAGE_KEY = 'ncs_audio_studio_user_synth_banks_v1';

  const FALLBACK_BANKS = [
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
        ],
        "instrument": "Pad"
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
        ],
        "instrument": "Arp"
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
        ],
        "instrument": "Bass"
      },
      {
        "id": "sw_neon_lead",
        "name": "Watson Neon Lead Hook (Cm)",
        "instrument": "Lead",
        "key": "Cm",
        "bars": 2,
        "notes": [
          {
            "step": 0,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 3,
            "vel": 114
          },
          {
            "step": 4,
            "pitch": "A#4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 110
          },
          {
            "step": 6,
            "pitch": "C4",
            "octShift": 1,
            "durSteps": 4,
            "vel": 118
          },
          {
            "step": 12,
            "pitch": "A#4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 108
          },
          {
            "step": 14,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 106
          },
          {
            "step": 16,
            "pitch": "F4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 112
          },
          {
            "step": 20,
            "pitch": "D#4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 110
          },
          {
            "step": 24,
            "pitch": "D4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 108
          },
          {
            "step": 28,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 4,
            "vel": 116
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
        ],
        "instrument": "Lead"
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
        ],
        "instrument": "Pad"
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
        ],
        "instrument": "Lead"
      },
      {
        "id": "boss_gallop_bass",
        "name": "Boss Gallop Bass (Em - F - G)",
        "instrument": "Bass",
        "key": "Em",
        "bars": 2,
        "notes": [
          {
            "step": 0,
            "pitch": "E4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 118
          },
          {
            "step": 2,
            "pitch": "E4",
            "octShift": -2,
            "durSteps": 1,
            "vel": 96
          },
          {
            "step": 3,
            "pitch": "E4",
            "octShift": -2,
            "durSteps": 1,
            "vel": 102
          },
          {
            "step": 4,
            "pitch": "F4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 116
          },
          {
            "step": 6,
            "pitch": "F4",
            "octShift": -2,
            "durSteps": 1,
            "vel": 96
          },
          {
            "step": 7,
            "pitch": "F4",
            "octShift": -2,
            "durSteps": 1,
            "vel": 102
          },
          {
            "step": 8,
            "pitch": "E4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 116
          },
          {
            "step": 10,
            "pitch": "E4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 100
          },
          {
            "step": 12,
            "pitch": "G4",
            "octShift": -2,
            "durSteps": 4,
            "vel": 120
          },
          {
            "step": 16,
            "pitch": "F4",
            "octShift": -2,
            "durSteps": 2,
            "vel": 116
          },
          {
            "step": 18,
            "pitch": "F4",
            "octShift": -2,
            "durSteps": 1,
            "vel": 96
          },
          {
            "step": 19,
            "pitch": "F4",
            "octShift": -2,
            "durSteps": 1,
            "vel": 102
          },
          {
            "step": 20,
            "pitch": "E4",
            "octShift": -2,
            "durSteps": 4,
            "vel": 114
          },
          {
            "step": 24,
            "pitch": "D4",
            "octShift": -2,
            "durSteps": 4,
            "vel": 114
          },
          {
            "step": 28,
            "pitch": "B4",
            "octShift": -3,
            "durSteps": 4,
            "vel": 120
          }
        ]
      },
      {
        "id": "rpg_castle_arp",
        "name": "8-Bit Castle Minor Arp (Em)",
        "instrument": "Arp",
        "key": "Em",
        "bars": 1,
        "notes": [
          {
            "step": 0,
            "pitch": "E4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 104
          },
          {
            "step": 2,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 96
          },
          {
            "step": 4,
            "pitch": "B4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 106
          },
          {
            "step": 6,
            "pitch": "E4",
            "octShift": 1,
            "durSteps": 2,
            "vel": 112
          },
          {
            "step": 8,
            "pitch": "B4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 100
          },
          {
            "step": 10,
            "pitch": "G4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 96
          },
          {
            "step": 12,
            "pitch": "F#4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 102
          },
          {
            "step": 14,
            "pitch": "B4",
            "octShift": 0,
            "durSteps": 2,
            "vel": 104
          }
        ]
      }
    ]
  }
];

  const state = {
    banks: [],
    lastScanSource: 'fallback'
  };

  function inferInstrument(pat) {
    if (pat && pat.instrument && String(pat.instrument).trim()) {
      return String(pat.instrument).trim();
    }
    const label = `${(pat && pat.id) || ''} ${(pat && pat.name) || ''}`.toLowerCase();
    if (label.includes('bass') || label.includes('sub')) return 'Bass';
    if (label.includes('arp')) return 'Arp';
    if (label.includes('pad') || label.includes('chill') || label.includes('chord') || label.includes('drive')) return 'Pad';
    return 'Lead';
  }

  function normalizeBank(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const list = Array.isArray(raw.patterns) ? raw.patterns : (Array.isArray(raw.chords) ? raw.chords : null);
    if (!raw.bankId || !raw.genre || !list) return null;

    const normalizedPatterns = list.map((p, idx) => ({
      id: p.id || `${raw.bankId}_pat_${idx}`,
      name: p.name || `Pattern ${idx + 1}`,
      instrument: inferInstrument(p),
      key: p.key || raw.key || 'Cm',
      bars: Math.max(1, Math.round(p.bars || 1)),
      notes: Array.isArray(p.notes) ? p.notes : []
    }));

    return {
      bankId: raw.bankId,
      name: raw.name || raw.bankId,
      genre: raw.genre,
      bpmDefault: raw.bpmDefault || 136,
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      chords: normalizedPatterns,
      patterns: normalizedPatterns
    };
  }

  function mergeBank(targetList, rawBank) {
    const clean = normalizeBank(rawBank);
    if (!clean) return false;
    const idx = targetList.findIndex(b => b.bankId === clean.bankId);
    if (idx !== -1) targetList[idx] = clean;
    else targetList.push(clean);
    return true;
  }

  function loadUserBanks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveUserBank(bank) {
    const clean = normalizeBank(bank);
    if (!clean) return false;
    const list = loadUserBanks();
    mergeBank(list, clean);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (_) {
      return false;
    }
  }

  async function fetchJsonSafe(url) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function discoverUrls() {
    const base = './banks/music/';
    const urls = new Map();

    const manifest = await fetchJsonSafe(`${base}index.json`);
    if (manifest) {
      const entries = Array.isArray(manifest) ? manifest : (Array.isArray(manifest.banks) ? manifest.banks : []);
      for (const entry of entries) {
        const fname = typeof entry === 'string' ? entry : (entry && entry.file);
        if (fname && fname.endsWith('.json') && fname !== 'index.json') {
          urls.set(fname, `${base}${encodeURIComponent(fname)}`);
        }
      }
    }

    if (typeof location !== 'undefined' && /^https?:/i.test(location.protocol)) {
      try {
        const ghRes = await fetch(GITHUB_API);
        if (ghRes.ok) {
          const items = await ghRes.json();
          if (Array.isArray(items)) {
            for (const item of items) {
              if (item && item.type === 'file' && item.name && item.name.endsWith('.json') && item.name !== 'index.json') {
                if (!urls.has(item.name)) {
                  urls.set(item.name, item.download_url || `${base}${encodeURIComponent(item.name)}`);
                }
              }
            }
          }
        }
      } catch (_) {}

      if (urls.size === 0) {
        try {
          const dirRes = await fetch(base);
          if (dirRes.ok) {
            const html = await dirRes.text();
            const matches = html.match(/href="([^"]+\.json)"/gi) || [];
            for (const m of matches) {
              const fname = m.replace(/^href="/i, '').replace(/"$/, '').split('/').pop();
              if (fname && fname !== 'index.json') {
                urls.set(fname, `${base}${encodeURIComponent(fname)}`);
              }
            }
          }
        } catch (_) {}
      }
    }
    return Array.from(urls.values());
  }

  async function scan() {
    const list = [];
    FALLBACK_BANKS.forEach(b => mergeBank(list, JSON.parse(JSON.stringify(b))));

    let remoteCount = 0;
    const urls = await discoverUrls();
    for (const url of urls) {
      const data = await fetchJsonSafe(url);
      if (data && mergeBank(list, data)) remoteCount++;
    }

    loadUserBanks().forEach(b => mergeBank(list, b));
    state.banks = list;
    state.lastScanSource = remoteCount > 0 ? 'repo+local' : 'built-in';
    return state.banks;
  }

  function registerDroppedBank(parsedJson) {
    const clean = normalizeBank(parsedJson);
    if (!clean) return false;
    mergeBank(state.banks, clean);
    saveUserBank(clean);
    S.showToast(`Loaded Synth Bank: ${clean.name}`);
    return true;
  }

  // --------------------------------------------------------------------------
  // 3-LEVEL DROPDOWN QUERIES: 1. Genre -> 2. Instrument -> 3. Pattern
  // --------------------------------------------------------------------------
  function listGenres() {
    const seen = [];
    for (const b of state.banks) {
      if (b.genre && !seen.includes(b.genre)) seen.push(b.genre);
    }
    return seen;
  }

  function listInstrumentsForGenre(genre) {
    const seen = [];
    const order = ['Lead', 'Arp', 'Bass', 'Pad'];
    for (const b of state.banks) {
      if (genre && b.genre !== genre) continue;
      for (const p of (b.patterns || [])) {
        const inst = p.instrument || 'Lead';
        if (!seen.includes(inst)) seen.push(inst);
      }
    }
    return seen.sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }

  function listPatternsFor(genre, instrument) {
    const out = [];
    for (const b of state.banks) {
      if (genre && b.genre !== genre) continue;
      for (const p of (b.patterns || [])) {
        if (instrument && instrument !== 'All' && p.instrument !== instrument) continue;
        out.push(Object.assign({}, p, { bankId: b.bankId, bankName: b.name, genre: b.genre }));
      }
    }
    return out;
  }

  function findPatternById(patternId) {
    for (const b of state.banks) {
      for (const p of (b.patterns || [])) {
        if (p.id === patternId) {
          return Object.assign({}, p, { bankId: b.bankId, genre: b.genre });
        }
      }
    }
    return null;
  }

  // --------------------------------------------------------------------------
  // PLAYHEAD INSERTION (OVERWRITE vs. INSERT & SHIFT)
  // --------------------------------------------------------------------------
  function insertPatternAtPlayhead(lane, pattern, playheadStep, insertMode, loopSteps) {
    if (!lane || !pattern || !Array.isArray(pattern.notes)) return 0;
    const startStep = Math.max(0, Math.round(playheadStep || 0));
    const patSteps = Math.max(16, (pattern.bars || 1) * 16);
    const maxStep = Math.max(16, loopSteps || 64);

    if (insertMode === 'shift') {
      lane.notes = lane.notes
        .map(n => n.step >= startStep ? Object.assign({}, n, { step: n.step + patSteps }) : n)
        .filter(n => n.step < maxStep);
    } else {
      const endStep = startStep + patSteps;
      lane.notes = lane.notes.filter(n => n.step < startStep || n.step >= endStep);
    }

    let inserted = 0;
    for (const n of pattern.notes) {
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

  function getBanks() { return state.banks; }
  function getMeta() { return { count: state.banks.length, source: state.lastScanSource }; }

  return {
    scan,
    registerDroppedBank,
    listGenres,
    listInstrumentsForGenre,
    listPatternsFor,
    findPatternById,
    insertPatternAtPlayhead,
    getBanks,
    getMeta
  };
})();
