// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — DRUM PATTERN BANKS MODULE
// Dedicated Drum Bank Auto-Discovery & Playhead Pattern Inserter
// Dropdown Hierarchy: 1. Genre -> 2. Pattern -> 3. Instrument
// (Insert Full 4-Ch Kit OR isolate a single Kick / Snare / Hats / Cymbal layer!)
// Zero-code-edit drop support: scans audio-studio/banks/drums/ via index.json,
// GitHub Contents API (on GitHub Pages), local directory listing, & user drops.
// Depends on: audio-studio/src/audio_schema.js
// ============================================================================
window.NCS_DRUM_BANKS = (() => {
  const S = window.NCS_AUDIO_SCHEMA;

  const GITHUB_API = 'https://api.github.com/repos/superkinggames/night-city-slay/contents/audio-studio/banks/drums';
  const STORAGE_KEY = 'ncs_audio_studio_user_drum_banks_v1';

  const FALLBACK_BANKS = [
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
    banks: [],
    lastScanSource: 'fallback'
  };

  function normalizeBank(raw) {
    if (!raw || typeof raw !== 'object' || !raw.bankId || !raw.genre || !Array.isArray(raw.patterns)) {
      return null;
    }
    const patterns = raw.patterns.map((p, idx) => ({
      id: p.id || `${raw.bankId}_drm_${idx}`,
      name: p.name || `Drum Pattern ${idx + 1}`,
      length: Math.max(4, Math.round(p.length || 16)),
      kick:   Array.isArray(p.kick)   ? p.kick   : [],
      snare:  Array.isArray(p.snare)  ? p.snare  : [],
      hats:   Array.isArray(p.hats)   ? p.hats   : [],
      cymbal: Array.isArray(p.cymbal) ? p.cymbal : [],
      accents: (p.accents && typeof p.accents === 'object') ? p.accents : {}
    }));
    return {
      bankId: raw.bankId,
      name: raw.name || raw.bankId,
      genre: raw.genre,
      timeSig: raw.timeSig || '4/4',
      patterns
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
    const base = './banks/drums/';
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
    S.showToast(`Loaded Drum Bank: ${clean.name}`);
    return true;
  }

  // --------------------------------------------------------------------------
  // 3-LEVEL DROPDOWN QUERIES: 1. Genre -> 2. Pattern -> 3. Instrument
  // --------------------------------------------------------------------------
  function listGenres() {
    const seen = [];
    for (const b of state.banks) {
      if (b.genre && !seen.includes(b.genre)) seen.push(b.genre);
    }
    return seen;
  }

  function listPatternsForGenre(genre) {
    const out = [];
    for (const b of state.banks) {
      if (genre && b.genre !== genre) continue;
      for (const p of (b.patterns || [])) {
        out.push(Object.assign({}, p, { bankId: b.bankId, bankName: b.name, genre: b.genre }));
      }
    }
    return out;
  }

  function listInstrumentsForPattern(pattern) {
    const opts = [{ id: 'all', label: 'All (Full 4-Ch Kit)' }];
    if (!pattern) {
      S.DRUM_CHANNELS.forEach(ch => opts.push({ id: ch, label: ch.toUpperCase() }));
      return opts;
    }
    for (const ch of S.DRUM_CHANNELS) {
      const cnt = Array.isArray(pattern[ch]) ? pattern[ch].length : 0;
      opts.push({ id: ch, label: `${ch.toUpperCase()} (${cnt} hits)` });
    }
    return opts;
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

  const INSERT_MODES = [
    { id: 'overwrite', label: 'Overwrite at Playhead' },
    { id: 'shift',     label: 'Insert & Shift' },
    { id: 'fill_4',    label: 'Tile 4 Bars from Playhead' },
    { id: 'fill_8',    label: 'Tile 8 Bars from Playhead' }
  ];

  // --------------------------------------------------------------------------
  // PLAYHEAD INSERTION (FULL KIT OR SINGLE DRUM VOICE + 4/8-BAR TILING)
  // --------------------------------------------------------------------------
  function insertPatternAtPlayhead(drumBus, pattern, instrumentScope, playheadStep, insertMode, loopSteps) {
    if (!drumBus || !pattern) return 0;
    const startStep = Math.max(0, Math.round(playheadStep || 0));
    const patLen = Math.max(4, Math.round(pattern.length || 16));
    const maxStep = Math.max(16, loopSteps || 64);
    const targetChannels = (instrumentScope && instrumentScope !== 'all' && S.DRUM_CHANNELS.includes(instrumentScope))
      ? [instrumentScope]
      : S.DRUM_CHANNELS.slice();

    // Determine total span to fill (1 pattern, 4 bars = 64 steps, or 8 bars = 128 steps)
    let spanSteps = patLen;
    if (insertMode === 'fill_4') spanSteps = 64;
    else if (insertMode === 'fill_8') spanSteps = 128;

    if (insertMode === 'shift') {
      drumBus.steps = (drumBus.steps || [])
        .map(s => (targetChannels.includes(s.ch) && s.step >= startStep)
          ? Object.assign({}, s, { step: s.step + spanSteps })
          : s)
        .filter(s => s.step < maxStep);
    } else {
      const endStep = startStep + spanSteps;
      drumBus.steps = (drumBus.steps || []).filter(s =>
        !targetChannels.includes(s.ch) || s.step < startStep || s.step >= endStep
      );
    }

    const accents = pattern.accents || {};
    const reps = Math.max(1, Math.ceil(spanSteps / patLen));
    let inserted = 0;

    for (let r = 0; r < reps; r++) {
      const tileOffset = r * patLen;
      for (const ch of targetChannels) {
        const hitSteps = Array.isArray(pattern[ch]) ? pattern[ch] : [];
        const chAccents = Array.isArray(accents[ch]) ? accents[ch] : [];
        for (const localStep of hitSteps) {
          const offsetInSpan = tileOffset + Math.round(localStep);
          if (offsetInSpan >= spanSteps) continue;
          const targetStep = startStep + offsetInSpan;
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
    }
    drumBus.patternRef = pattern.id || pattern.name || '';
    return inserted;
  }

  function getBanks() { return state.banks; }
  function getMeta() { return { count: state.banks.length, source: state.lastScanSource }; }

  return {
    INSERT_MODES,
    scan,
    registerDroppedBank,
    listGenres,
    listPatternsForGenre,
    listInstrumentsForPattern,
    findPatternById,
    insertPatternAtPlayhead,
    getBanks,
    getMeta
  };
})();
