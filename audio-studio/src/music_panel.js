// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — MUSIC LAB & BOOT CONTROLLER
// File 13: audio-studio/src/music_panel.js
// Controls the Right Pane (Music Lab) AND boots the entire 3-Pane Studio:
// - All Music Lab modules collapsible with persisted open/closed state
// - MIDI (.mid/.midi) drag-and-drop / file-select importer
// - Global Transport Settings (BPM slider+box, Key, Loop Bars, Hardware Cap)
// - Active Synth Lane Editor OR 4-Channel Drum Bus Editor:
//     * Built-in console/faction presets + User Saved patch-only presets
//       (Save / Load / Delete / Export without wiping lane notes or drum hits)
//     * Sliders + numeric textboxes, Random, Mut8, & per-lane/bus FX
// - Split Auto-Discoverable Pattern Banks:
//     * Synth Pattern Bank (1. Genre -> 2. Instrument -> 3. Pattern) with
//       color-synced Insert button matching the selected synth track
//     * Drum Pattern Bank (1. Genre -> 2. Pattern -> 3. Instrument) with its
//       own Insert dropdown (Overwrite / Insert & Shift / Tile 4B / Tile 8B)
//       and Red (#FF0055) Insert button matching the Drum Bus
// - 4-Tier Setup Save/Load (instrument, drum_bus, synth_bus, full_track)
// - Composable Music Export Bar (Preset Slug OR Cyberpunk fallback, tokens,
//   Game .JSON, .WAV, & Send to Live Game bridge)
// - Topbar Transport (Play/Stop, Undo/Redo, Voice Meter, Smart Drop/Import)
// Depends on: all prior audio-studio/data/* and audio-studio/src/* modules
// ============================================================================
window.NCS_MUSIC_PANEL = (() => {
  const S = window.NCS_AUDIO_SCHEMA;
  const ENG = window.NCS_AUDIO_ENGINE;
  const EXP = window.NCS_AUDIO_EXPORT;
  const SYN_P = window.NCS_SYNTH_PRESETS;
  const DRM_P = window.NCS_DRUM_PRESETS;
  const SYN_BANKS = window.NCS_SYNTH_BANKS;
  const DRM_BANKS = window.NCS_DRUM_BANKS;
  const MIDI = window.NCS_MIDI_IO;
  const PRESET_IO = window.NCS_PRESET_IO;

  const KEYS_LIST = ['Cm', 'Dm', 'Em', 'Fm', 'Gm', 'Am', 'Bm', 'C', 'D', 'E', 'F', 'G', 'A', 'Chrom'];

  const LANE_COLORS = {
    lead: '#00F0FF',
    arp:  '#FCEE0A',
    bass: '#FF0055',
    pad:  '#00FF9D'
  };

  const CARDS_STORAGE_KEY = 'ncs_audio_studio_music_cards_v1';

  function loadCardStates() {
    const defaults = {
      midi: true,
      editor: true,
      synthBank: true,
      drumBank: true,
      busFx: false,
      exportSave: true
    };
    try {
      const raw = localStorage.getItem(CARDS_STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return Object.assign(defaults, parsed && typeof parsed === 'object' ? parsed : {});
    } catch (_) {
      return defaults;
    }
  }

  function persistCardStates(map) {
    try {
      localStorage.setItem(CARDS_STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  const ui = {
    container: null,
    getTrack: null,
    getActiveLaneId: null,
    setActiveLaneId: null,
    getPlayheadStep: null,
    onBeforeEdit: null,
    onTrackChanged: null,
    selectedDrumCh: 'kick',
    selectedSynthGenre: '',
    selectedSynthInstrument: '',
    selectedSynthPatternId: '',
    selectedDrumGenre: '',
    selectedDrumPatternId: '',
    selectedDrumInstrument: 'all',
    synthInsertMode: 'overwrite', // overwrite | shift
    drumInsertMode: 'overwrite',  // overwrite | shift | fill_4 | fill_8
    busFxTab: 'synthBus',         // synthBus | drumBus
    midiQuantize: '1/16',
    openCards: loadCardStates()
  };

  function getActiveLane(track) {
    if (!track || !track.synthLanes || !track.synthLanes.length) return null;
    const aid = ui.getActiveLaneId ? ui.getActiveLaneId() : track.synthLanes[0].laneId;
    if (aid === '__drums__') return null;
    return track.synthLanes.find(l => l.laneId === aid) || track.synthLanes[0];
  }

  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function sliderRowHtml(bindKey, label, min, max, step, val, unit) {
    return (
      `<div class="ctrl-row">` +
        `<span class="ctrl-lbl">${label}</span>` +
        `<input type="range" class="ctrl-range" data-mus-bind="${bindKey}" min="${min}" max="${max}" step="${step}" value="${val}" />` +
        `<input type="number" class="ctrl-num" data-mus-bind="${bindKey}" min="${min}" max="${max}" step="${step}" value="${val}" />` +
        (unit ? `<span class="ctrl-unit">${unit}</span>` : '') +
      `</div>`
    );
  }

  function renderFxRowsHtml(fxChain, prefix) {
    return S.FX_CATALOG.map(meta => {
      const slot = (fxChain && fxChain[meta.id]) || { on: false, amt: meta.defaultAmt / 100, count: meta.defaultCount };
      const pct = Math.round((slot.amt || 0) * 100);
      return (
        `<div class="fx-slot-row ${slot.on ? 'is-on' : ''}">` +
          `<label class="fx-chk-lbl" title="${meta.desc}"><input type="checkbox" data-${prefix}-fx-on="${meta.id}" ${slot.on ? 'checked' : ''} /> ${meta.label}</label>` +
          `<input type="range" class="ctrl-range" data-${prefix}-fx-amt="${meta.id}" min="0" max="100" step="1" value="${pct}" />` +
          `<input type="number" class="ctrl-num" data-${prefix}-fx-amt="${meta.id}" min="0" max="100" step="1" value="${pct}" />` +
          `<span class="ctrl-unit">%</span>` +
          `<input type="number" class="ctrl-num tiny" data-${prefix}-fx-cnt="${meta.id}" min="${meta.minCount}" max="${meta.maxCount}" step="1" value="${slot.count || meta.defaultCount}" title="Amount / Stages / Taps (${meta.minCount}..${meta.maxCount})" />` +
        `</div>`
      );
    }).join('');
  }

  function updateExportPreview() {
    if (!ui.container || !ui.getTrack) return;
    const track = ui.getTrack();
    if (!track) return;
    const activeLane = getActiveLane(track) || track.synthLanes[0];
    const baseName = EXP.getTrackExportBaseName(track, activeLane);
    const el = ui.container.querySelector('#musExportPreview');
    if (el) el.textContent = baseName;
  }

  function renderSynthEditorHtml(lane) {
    const userPresets = PRESET_IO.listInstrumentPresets('synth');
    const userGroup = userPresets.length
      ? `<optgroup label="User Saved (${userPresets.length})">` +
          userPresets.map(nm => {
            const val = `user:${nm}`;
            return `<option value="${escapeAttr(val)}" ${lane.presetId === val ? 'selected' : ''}>★ ${escapeAttr(nm)}</option>`;
          }).join('') +
        `</optgroup>`
      : '';

    const presetGroups = SYN_P.listCategories().map(cat => {
      const opts = SYN_P.PRESETS.filter(p => p.category === cat)
        .map(p => `<option value="${p.id}" ${lane.presetId === p.id ? 'selected' : ''}>${p.name}</option>`)
        .join('');
      return `<optgroup label="${cat}">${opts}</optgroup>`;
    }).join('');

    const isUserSelected = typeof lane.presetId === 'string' && lane.presetId.startsWith('user:');
    const currentUserName = isUserSelected ? lane.presetId.slice(5) : '';

    return (
      `<div class="stack-xs mt-1">` +
        `<div class="btn-row">` +
          `<select id="musSynthPresetSel" class="mini-select flex-1"><option value="">-- Classic Console / User Synth Preset --</option>${userGroup}${presetGroups}</select>` +
          `<button type="button" id="musLaneRndBtn" class="btn-dark tiny" title="Randomize synth patch">RND</button>` +
          `<button type="button" id="musLaneMut8Btn" class="btn-neon-pink tiny" title="Mut8 subtle patch variation">MUT8</button>` +
        `</div>` +
        `<div class="btn-row inst-preset-bar">` +
          `<input id="musSynthPresetNameInp" type="text" class="mini-input flex-1" placeholder="Save synth patch as..." value="${escapeAttr(currentUserName)}" />` +
          `<button type="button" id="musSaveSynthPresetBtn" class="btn-neon-green tiny" title="Save current synth tone/ADSR/FX as reusable preset (without notes)">Save</button>` +
          `<button type="button" id="musExpSynthPresetBtn" class="btn-dark tiny" ${!isUserSelected ? 'disabled' : ''} title="Export selected User Saved synth preset (.JSON)">Exp</button>` +
          `<button type="button" id="musDelSynthPresetBtn" class="btn-dark tiny danger" ${!isUserSelected ? 'disabled' : ''} title="Delete selected User Saved synth preset">✕</button>` +
        `</div>` +
        `<div class="grid-2">` +
          `<label class="mini-field">Wave<select id="musLaneWaveSel" class="mini-select">` +
            S.SYNTH_WAVES.map(w => `<option value="${w}" ${lane.wave === w ? 'selected' : ''}>${w.toUpperCase()}</option>`).join('') +
          `</select></label>` +
          `<label class="mini-field">Oct Shift<select id="musLaneOctSel" class="mini-select">` +
            Array.from({ length: 17 }, (_, i) => i - 8).map(o => `<option value="${o}" ${(lane.octaveOffset || 0) === o ? 'selected' : ''}>${o > 0 ? '+' + o : o}</option>`).join('') +
          `</select></label>` +
        `</div>` +
        sliderRowHtml('laneGain', 'Gain', 0.05, 1.2, 0.01, lane.gain, '') +
        sliderRowHtml('laneDuty', 'Duty', 0.125, 0.75, 0.125, lane.duty || 0.5, '') +
        sliderRowHtml('lanePan', 'Pan', -1, 1, 0.05, lane.pan || 0, '') +
        sliderRowHtml('laneAtk', 'Attack', 2, 400, 2, lane.adsr.attackMs, 'ms') +
        sliderRowHtml('laneDec', 'Decay', 20, 800, 5, lane.adsr.decayMs, 'ms') +
        sliderRowHtml('laneSus', 'Sustain', 0.05, 1.0, 0.01, lane.adsr.sustain, '') +
        sliderRowHtml('laneRel', 'Release', 20, 1000, 5, lane.adsr.releaseMs, 'ms') +
        `<div class="sub-hdr">LANE INSERT FX (MIX % &amp; COUNT)</div>` +
        renderFxRowsHtml(lane.fxChain, 'lane') +
      `</div>`
    );
  }

  function renderDrumEditorHtml(track) {
    const db = track.drumBus;
    const ch = ui.selectedDrumCh || 'kick';
    const sc = (db.channelSettings && db.channelSettings[ch]) || {};

    const userKits = PRESET_IO.listInstrumentPresets('drum_kit');
    const userGroup = userKits.length
      ? `<optgroup label="User Saved (${userKits.length})">` +
          userKits.map(nm => {
            const val = `user:${nm}`;
            return `<option value="${escapeAttr(val)}" ${db.presetId === val ? 'selected' : ''}>★ ${escapeAttr(nm)}</option>`;
          }).join('') +
        `</optgroup>`
      : '';

    const kitGroups = DRM_P.listCategories().map(cat => {
      const opts = DRM_P.KITS.filter(k => k.category === cat)
        .map(k => `<option value="${k.id}" ${db.presetId === k.id ? 'selected' : ''}>${k.name}</option>`)
        .join('');
      return `<optgroup label="${cat}">${opts}</optgroup>`;
    }).join('');

    const isUserKit = typeof db.presetId === 'string' && db.presetId.startsWith('user:');
    const currentUserKitName = isUserKit ? db.presetId.slice(5) : '';

    const chPresets = (DRM_P.CHANNEL_PRESETS[ch] || [])
      .map(p => `<option value="${p.id}">${p.name}</option>`)
      .join('');

    const chTabs = S.DRUM_CHANNELS.map(c =>
      `<button type="button" class="tab-chip ${c === ch ? 'is-active' : ''}" data-mus-drum-tab="${c}">${c.toUpperCase()}</button>`
    ).join('');

    let chSliders = '';
    if (ch === 'kick') {
      chSliders =
        sliderRowHtml('drmTune', 'Tune', 32, 130, 1, sc.tuneHz || 56, 'Hz') +
        sliderRowHtml('drmDecay', 'Decay', 50, 480, 5, sc.decayMs || 160, 'ms') +
        sliderRowHtml('drmPunch', 'Punch', 0.1, 1.0, 0.02, sc.punch != null ? sc.punch : 0.75, '') +
        sliderRowHtml('drmChGain', 'Gain', 0.1, 1.2, 0.02, sc.gain != null ? sc.gain : 0.92, '');
    } else if (ch === 'snare') {
      chSliders =
        sliderRowHtml('drmTune', 'Tune', 100, 400, 5, sc.tuneHz || 195, 'Hz') +
        sliderRowHtml('drmDecay', 'Decay', 50, 420, 5, sc.decayMs || 140, 'ms') +
        sliderRowHtml('drmSnappy', 'Snappy', 0.1, 1.0, 0.02, sc.snappy != null ? sc.snappy : 0.80, '') +
        sliderRowHtml('drmChGain', 'Gain', 0.1, 1.2, 0.02, sc.gain != null ? sc.gain : 0.80, '');
    } else if (ch === 'hats') {
      chSliders =
        sliderRowHtml('drmTone', 'Tone', 3000, 14000, 100, sc.toneHz || 7800, 'Hz') +
        sliderRowHtml('drmDecay', 'Closed', 18, 160, 2, sc.decayMs || 48, 'ms') +
        sliderRowHtml('drmOpenDecay', 'Open', 80, 380, 5, sc.openDecayMs || 190, 'ms') +
        sliderRowHtml('drmChGain', 'Gain', 0.1, 1.2, 0.02, sc.gain != null ? sc.gain : 0.62, '');
    } else {
      chSliders =
        sliderRowHtml('drmTone', 'Tone', 2200, 12000, 100, sc.toneHz || 5200, 'Hz') +
        sliderRowHtml('drmDecay', 'Decay', 100, 1100, 10, sc.decayMs || 360, 'ms') +
        sliderRowHtml('drmMetal', 'Metal', 0.1, 1.0, 0.02, sc.metal != null ? sc.metal : 0.70, '') +
        sliderRowHtml('drmChGain', 'Gain', 0.1, 1.2, 0.02, sc.gain != null ? sc.gain : 0.55, '');
    }

    return (
      `<div class="stack-xs mt-1">` +
        `<div class="btn-row">` +
          `<select id="musDrumKitSel" class="mini-select flex-1"><option value="">-- Classic Console / User Drum Kit --</option>${userGroup}${kitGroups}</select>` +
          `<button type="button" id="musDrumBusRndBtn" class="btn-dark tiny" title="Randomize entire Drum Kit">RND</button>` +
          `<button type="button" id="musDrumBusMut8Btn" class="btn-neon-pink tiny" title="Mut8 entire Drum Kit">MUT8</button>` +
        `</div>` +
        `<div class="btn-row inst-preset-bar">` +
          `<input id="musDrumKitNameInp" type="text" class="mini-input flex-1" placeholder="Save drum kit preset as..." value="${escapeAttr(currentUserKitName)}" />` +
          `<button type="button" id="musSaveDrumPresetBtn" class="btn-neon-green tiny" title="Save current 4-channel drum kit tuning & FX (without drum steps)">Save</button>` +
          `<button type="button" id="musExpDrumPresetBtn" class="btn-dark tiny" ${!isUserKit ? 'disabled' : ''} title="Export selected User Saved drum kit (.JSON)">Exp</button>` +
          `<button type="button" id="musDelDrumPresetBtn" class="btn-dark tiny danger" ${!isUserKit ? 'disabled' : ''} title="Delete selected User Saved drum kit">✕</button>` +
        `</div>` +
        sliderRowHtml('drmBusGain', 'Bus Vol', 0.1, 1.2, 0.02, db.gain != null ? db.gain : 0.85, '') +
        `<div class="tab-chip-row">${chTabs}</div>` +
        `<div class="btn-row">` +
          `<select id="musDrumChPresetSel" class="mini-select flex-1"><option value="">-- ${ch.toUpperCase()} Preset --</option>${chPresets}</select>` +
          `<button type="button" id="musDrumChAudBtn" class="btn-neon-yellow tiny">▶ HIT</button>` +
          `<button type="button" id="musDrumChRndBtn" class="btn-dark tiny">RND</button>` +
          `<button type="button" id="musDrumChMut8Btn" class="btn-neon-pink tiny">M8</button>` +
        `</div>` +
        chSliders +
        `<div class="sub-hdr">DRUM INSERT FX (MIX % &amp; COUNT)</div>` +
        renderFxRowsHtml(db.fxChain, 'drminsert') +
      `</div>`
    );
  }

  function render() {
    if (!ui.container || !ui.getTrack) return;
    const track = ui.getTrack();
    if (!track) return;

    const activeLane = getActiveLane(track);
    const activeLaneId = ui.getActiveLaneId ? ui.getActiveLaneId() : track.synthLanes[0].laneId;
    const targetSynthLane = activeLane || track.synthLanes[0];
    const synthColor = LANE_COLORS[targetSynthLane.laneId] || '#00F0FF';

    // Module 1: Synth Bank (1. Genre -> 2. Instrument -> 3. Pattern)
    const synthGenres = SYN_BANKS.listGenres();
    if (!ui.selectedSynthGenre && synthGenres.length) ui.selectedSynthGenre = synthGenres[0];
    const synthInstruments = SYN_BANKS.listInstrumentsForGenre(ui.selectedSynthGenre);
    if (!synthInstruments.includes(ui.selectedSynthInstrument)) {
      ui.selectedSynthInstrument = synthInstruments[0] || 'Lead';
    }
    const synthPatterns = SYN_BANKS.listPatternsFor(ui.selectedSynthGenre, ui.selectedSynthInstrument);
    if (!synthPatterns.some(p => p.id === ui.selectedSynthPatternId)) {
      ui.selectedSynthPatternId = synthPatterns[0] ? synthPatterns[0].id : '';
    }

    // Module 2: Drum Bank (1. Genre -> 2. Pattern -> 3. Instrument)
    const drumGenres = DRM_BANKS.listGenres();
    if (!ui.selectedDrumGenre && drumGenres.length) ui.selectedDrumGenre = drumGenres[0];
    const drumPatterns = DRM_BANKS.listPatternsForGenre(ui.selectedDrumGenre);
    if (!drumPatterns.some(p => p.id === ui.selectedDrumPatternId)) {
      ui.selectedDrumPatternId = drumPatterns[0] ? drumPatterns[0].id : '';
    }
    const activeDrumPat = drumPatterns.find(p => p.id === ui.selectedDrumPatternId) || drumPatterns[0] || null;
    const drumInstruments = DRM_BANKS.listInstrumentsForPattern(activeDrumPat);
    if (!drumInstruments.some(i => i.id === ui.selectedDrumInstrument)) {
      ui.selectedDrumInstrument = 'all';
    }

    const drumModes = Array.isArray(DRM_BANKS.INSERT_MODES) ? DRM_BANKS.INSERT_MODES : [
      { id: 'overwrite', label: 'Overwrite at Playhead' },
      { id: 'shift',     label: 'Insert & Shift' },
      { id: 'fill_4',    label: 'Tile 4 Bars from Playhead' },
      { id: 'fill_8',    label: 'Tile 8 Bars from Playhead' }
    ];

    const synMeta = SYN_BANKS.getMeta();
    const drmMeta = DRM_BANKS.getMeta();
    const scope = (track.saveScopes && track.saveScopes.scope) ? track.saveScopes.scope : 'full_track';
    const savedList = PRESET_IO.listSetups(scope);

    const tokenFlags = (track.exportNaming && track.exportNaming.tokenFlags) || ['bpm', 'key', 'cap'];
    const tokenList = [
      { id: 'bpm',  label: 'BPM' },
      { id: 'key',  label: 'Key' },
      { id: 'oct',  label: 'Oct' },
      { id: 'wave', label: 'Wave' },
      { id: 'fx',   label: 'FX' },
      { id: 'cap',  label: 'Cap' }
    ];
    const tokenChecksHtml = tokenList.map(t =>
      `<label class="tok-chk"><input type="checkbox" data-mus-tok="${t.id}" ${tokenFlags.includes(t.id) ? 'checked' : ''} /> ${t.label}</label>`
    ).join('');

    const laneTabs = track.synthLanes.map(l =>
      `<button type="button" class="tab-chip ${l.laneId === activeLaneId ? 'is-active' : ''}" data-mus-lane-tab="${l.laneId}">${l.name}</button>`
    ).join('') + `<button type="button" class="tab-chip ${activeLaneId === '__drums__' ? 'is-active' : ''}" data-mus-lane-tab="__drums__">DRUMS</button>`;

    const busFxObj = ui.busFxTab === 'drumBus' ? track.busFx.drumBus : track.busFx.synthBus;
    const oc = ui.openCards;

    ui.container.innerHTML =
      // 1. COLLAPSIBLE: MIDI IMPORT & GLOBAL TRACK SETTINGS
      `<details class="studio-card" data-mus-card="midi" ${oc.midi ? 'open' : ''}>` +
        `<summary class="card-title-row">` +
          `<span class="title-cyan">MUSIC LAB &amp; MIDI IMPORT</span>` +
          `<span class="card-caret">▾</span>` +
        `</summary>` +
        `<div class="stack-xs mt-1">` +
          `<div class="btn-row">` +
            `<span class="ctrl-lbl">Quant:</span>` +
            `<select id="musMidiQuantSel" class="mini-select flex-1" title="MIDI import quantize grid"><option value="1/16" ${ui.midiQuantize === '1/16' ? 'selected' : ''}>1/16 Snap</option><option value="1/32" ${ui.midiQuantize === '1/32' ? 'selected' : ''}>1/32 Snap</option></select>` +
          `</div>` +
          `<div id="musMidiDropzone" class="dropzone">` +
            `<span>${track.midiImport ? `MIDI: ${track.midiImport.origFilename} (${track.midiImport.importedNoteCount}n / ${track.midiImport.importedDrumCount}d)` : 'Drop .MID/.MIDI here or click to import'}</span>` +
            `<input id="musMidiFileInput" type="file" accept=".mid,.midi" class="hidden" />` +
          `</div>` +
          sliderRowHtml('bpm', 'BPM', 60, 220, 1, track.header.bpm || 136, '') +
          `<div class="grid-3">` +
            `<label class="mini-field">Key<select id="musKeySel" class="mini-select">${KEYS_LIST.map(k => `<option value="${k}" ${track.header.key === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>` +
            `<label class="mini-field">Bars<select id="musBarsSel" class="mini-select">${[1, 2, 4, 8, 16].map(b => `<option value="${b}" ${track.header.loopBars === b ? 'selected' : ''}>${b} Bar${b > 1 ? 's' : ''}</option>`).join('')}</select></label>` +
            `<label class="mini-field">Cap<input id="musCapNum" type="number" class="mini-input" min="4" max="32" value="${track.hardwareCap.maxVoices || 8}" /></label>` +
          `</div>` +
          `<label class="tok-chk"><input type="checkbox" id="musCapEnableChk" ${track.hardwareCap.enabled ? 'checked' : ''} /> Hardware Polyphony Cap (${track.hardwareCap.maxVoices || 8} voices)</label>` +
        `</div>` +
      `</details>` +

      // 2. COLLAPSIBLE: ACTIVE SYNTH / DRUM INSTRUMENT EDITOR (+ SAVE/LOAD PRESETS)
      `<details class="studio-card" data-mus-card="editor" ${oc.editor ? 'open' : ''}>` +
        `<summary class="card-title-row"><span class="title-yellow">INSTRUMENT EDITOR: ${activeLane ? activeLane.name : 'DRUM BUS'}</span><span class="card-caret">▾</span></summary>` +
        `<div class="tab-chip-row mt-1">${laneTabs}</div>` +
        (activeLane ? renderSynthEditorHtml(activeLane) : renderDrumEditorHtml(track)) +
      `</details>` +

      // 3A. COLLAPSIBLE: SYNTH PATTERN BANK MODULE (1. Genre -> 2. Instrument -> 3. Pattern)
      `<details class="studio-card" data-mus-card="synthBank" ${oc.synthBank ? 'open' : ''}>` +
        `<summary class="card-title-row">` +
          `<span class="title-cyan">SYNTH PATTERN BANK (${synMeta.count} AUTO-FOUND)</span>` +
          `<span class="btn-row">` +
            `<button type="button" id="musRefreshSynthBanksBtn" class="btn-dark tiny" title="Rescan audio-studio/banks/music/">↻ Scan</button>` +
            `<span class="card-caret">▾</span>` +
          `</span>` +
        `</summary>` +
        `<div class="stack-xs mt-1">` +
          `<label class="mini-field">1. Genre<select id="musSynthGenreSel" class="full-select">${synthGenres.map(g => `<option value="${escapeAttr(g)}" ${g === ui.selectedSynthGenre ? 'selected' : ''}>${escapeAttr(g)}</option>`).join('')}</select></label>` +
          `<label class="mini-field">2. Instrument<select id="musSynthInstSel" class="full-select">${synthInstruments.map(inst => `<option value="${escapeAttr(inst)}" ${inst === ui.selectedSynthInstrument ? 'selected' : ''}>${escapeAttr(inst)}</option>`).join('')}</select></label>` +
          `<label class="mini-field">3. Pattern<select id="musSynthPatSel" class="full-select">${synthPatterns.map(p => `<option value="${escapeAttr(p.id)}" ${p.id === ui.selectedSynthPatternId ? 'selected' : ''}>${escapeAttr(p.name)}</option>`).join('')}</select></label>` +
          `<div class="btn-row">` +
            `<select id="musSynthInsertModeSel" class="mini-select flex-1">` +
              `<option value="overwrite" ${ui.synthInsertMode === 'overwrite' ? 'selected' : ''}>Overwrite at Playhead</option>` +
              `<option value="shift" ${ui.synthInsertMode === 'shift' ? 'selected' : ''}>Insert &amp; Shift</option>` +
            `</select>` +
            `<button type="button" id="musInsertSynthBtn" class="btn-synth-insert lane-accent-${targetSynthLane.laneId} tiny" style="--insert-color:${synthColor};" title="Insert synth pattern into ${targetSynthLane.name} at playhead">+ Insert → ${targetSynthLane.name}</button>` +
          `</div>` +
        `</div>` +
      `</details>` +

      // 3B. COLLAPSIBLE: DRUM PATTERN BANK MODULE (1. Genre -> 2. Pattern -> 3. Instrument + Dedicated Dropdown + Red Button)
      `<details class="studio-card" data-mus-card="drumBank" ${oc.drumBank ? 'open' : ''}>` +
        `<summary class="card-title-row">` +
          `<span class="title-pink">DRUM PATTERN BANK (${drmMeta.count} AUTO-FOUND)</span>` +
          `<span class="btn-row">` +
            `<button type="button" id="musRefreshDrumBanksBtn" class="btn-dark tiny" title="Rescan audio-studio/banks/drums/">↻ Scan</button>` +
            `<span class="card-caret">▾</span>` +
          `</span>` +
        `</summary>` +
        `<div class="stack-xs mt-1">` +
          `<label class="mini-field">1. Genre<select id="musDrumGenreSel" class="full-select">${drumGenres.map(g => `<option value="${escapeAttr(g)}" ${g === ui.selectedDrumGenre ? 'selected' : ''}>${escapeAttr(g)}</option>`).join('')}</select></label>` +
          `<label class="mini-field">2. Pattern<select id="musDrumPatSel" class="full-select">${drumPatterns.map(p => `<option value="${escapeAttr(p.id)}" ${p.id === ui.selectedDrumPatternId ? 'selected' : ''}>${escapeAttr(p.name)}</option>`).join('')}</select></label>` +
          `<label class="mini-field">3. Instrument<select id="musDrumInstSel" class="full-select">${drumInstruments.map(i => `<option value="${escapeAttr(i.id)}" ${i.id === ui.selectedDrumInstrument ? 'selected' : ''}>${escapeAttr(i.label)}</option>`).join('')}</select></label>` +
          `<div class="btn-row">` +
            `<select id="musDrumInsertModeSel" class="mini-select flex-1">` +
              drumModes.map(m => `<option value="${m.id}" ${ui.drumInsertMode === m.id ? 'selected' : ''}>${m.label}</option>`).join('') +
            `</select>` +
            `<button type="button" id="musInsertDrumBtn" class="btn-drum-insert tiny" title="Insert drum pattern into Drum Bus">+ Insert → DRUMS</button>` +
          `</div>` +
        `</div>` +
      `</details>` +

      // 4. COLLAPSIBLE: MASTER BUS EFFECTS MODULE (SYNTH BUS & DRUM BUS)
      `<details class="studio-card" data-mus-card="busFx" ${oc.busFx ? 'open' : ''}>` +
        `<summary class="card-title-row"><span class="title-cyan">BUS EFFECTS (SYNTH / DRUM BUS)</span><span class="card-caret">▾</span></summary>` +
        `<div class="tab-chip-row mt-1">` +
          `<button type="button" class="tab-chip ${ui.busFxTab === 'synthBus' ? 'is-active' : ''}" data-mus-busfx-tab="synthBus">SYNTH BUS FX</button>` +
          `<button type="button" class="tab-chip ${ui.busFxTab === 'drumBus' ? 'is-active' : ''}" data-mus-busfx-tab="drumBus">DRUM BUS FX</button>` +
        `</div>` +
        `<div class="stack-xs mt-1">${renderFxRowsHtml(busFxObj, 'bus')}</div>` +
      `</details>` +

      // 5. COLLAPSIBLE: 4-TIER SETUP SAVE/LOAD & COMPOSABLE MUSIC EXPORT
      `<details class="studio-card" data-mus-card="exportSave" ${oc.exportSave ? 'open' : ''}>` +
        `<summary class="card-title-row">` +
          `<span class="title-yellow">4-TIER SAVE &amp; EXPORT (GAME + .WAV)</span>` +
          `<span class="btn-row">` +
            `<button type="button" id="musRollNameBtn" class="btn-dark tiny" title="Roll random Cyberpunk Library name">Roll Name</button>` +
            `<span class="card-caret">▾</span>` +
          `</span>` +
        `</summary>` +
        `<div class="stack-xs mt-1">` +
          `<label class="mini-field">Save / Export Scope<select id="musScopeSel" class="full-select">` +
            `<option value="full_track" ${scope === 'full_track' ? 'selected' : ''}>Full Multi-Track (FULL)</option>` +
            `<option value="synth_bus" ${scope === 'synth_bus' ? 'selected' : ''}>All Synth Tracks as Whole (SYNBUS)</option>` +
            `<option value="drum_bus" ${scope === 'drum_bus' ? 'selected' : ''}>Drum Tracks as Whole (DRUM)</option>` +
            `<option value="instrument" ${scope === 'instrument' ? 'selected' : ''}>Active Individual Instrument (INST)</option>` +
          `</select></label>` +
          `<input id="musExportSlugInput" type="text" class="full-input" placeholder="Preset slug (blank = Cyberpunk Name Library)" value="${escapeAttr((track.exportNaming && track.exportNaming.presetSlug) || '')}" />` +
          `<div class="tok-wrap">${tokenChecksHtml}</div>` +
          `<div class="export-preview-line">File: <strong id="musExportPreview"></strong></div>` +
          `<div class="grid-2">` +
            `<button type="button" id="musExportJsonBtn" class="btn-neon-yellow">Game (.JSON)</button>` +
            `<button type="button" id="musExportWavBtn" class="btn-neon-pink">Export (.WAV)</button>` +
          `</div>` +
          `<button type="button" id="musSendGameBtn" class="btn-neon-cyan full-btn">Test Track in Live Game</button>` +
          `<div class="divider"></div>` +
          `<div class="btn-row">` +
            `<input id="musSetupNameInput" type="text" class="mini-input flex-1" placeholder="Setup name..." />` +
            `<button type="button" id="musSaveSetupBtn" class="btn-neon-green tiny">Save</button>` +
          `</div>` +
          `<div class="btn-row">` +
            `<select id="musSavedSetupSel" class="mini-select flex-1"><option value="">-- Saved ${scope} (${savedList.length}) --</option>` +
              savedList.map(n => `<option value="${escapeAttr(n)}">${escapeAttr(n)}</option>`).join('') +
            `</select>` +
            `<button type="button" id="musLoadSetupBtn" class="btn-dark tiny">Load</button>` +
            `<button type="button" id="musDelSetupBtn" class="btn-dark tiny danger">✕</button>` +
          `</div>` +
        `</div>` +
      `</details>`;

    bindEvents();
    updateExportPreview();
  }

  function applyMusicBinding(key, rawVal) {
    const track = ui.getTrack();
    if (!track) return;
    const v = parseFloat(rawVal);
    if (Number.isNaN(v)) return;
    const lane = getActiveLane(track);
    const ch = ui.selectedDrumCh || 'kick';
    const sc = track.drumBus.channelSettings[ch];

    if (key === 'bpm') track.header.bpm = S.clamp(Math.round(v), 60, 220);
    else if (key === 'laneGain' && lane) lane.gain = S.clamp(v, 0.05, 1.2);
    else if (key === 'laneDuty' && lane) lane.duty = S.clamp(v, 0.125, 0.75);
    else if (key === 'lanePan' && lane) lane.pan = S.clamp(v, -1, 1);
    else if (key === 'laneAtk' && lane) lane.adsr.attackMs = S.clamp(Math.round(v), 2, 400);
    else if (key === 'laneDec' && lane) lane.adsr.decayMs = S.clamp(Math.round(v), 20, 800);
    else if (key === 'laneSus' && lane) lane.adsr.sustain = S.clamp(v, 0.05, 1.0);
    else if (key === 'laneRel' && lane) lane.adsr.releaseMs = S.clamp(Math.round(v), 20, 1000);
    else if (key === 'drmBusGain') track.drumBus.gain = S.clamp(v, 0.1, 1.2);
    else if (sc) {
      if (key === 'drmTune') sc.tuneHz = Math.round(v);
      else if (key === 'drmTone') sc.toneHz = Math.round(v);
      else if (key === 'drmDecay') sc.decayMs = Math.round(v);
      else if (key === 'drmOpenDecay') sc.openDecayMs = Math.round(v);
      else if (key === 'drmPunch') sc.punch = v;
      else if (key === 'drmSnappy') sc.snappy = v;
      else if (key === 'drmMetal') sc.metal = v;
      else if (key === 'drmChGain') sc.gain = v;
    }
    updateExportPreview();
  }

  function bindFxGroup(root, prefix, fxTarget) {
    if (!fxTarget) return;
    root.querySelectorAll(`[data-${prefix}-fx-on]`).forEach(chk => {
      chk.addEventListener('change', e => {
        const id = chk.getAttribute(`data-${prefix}-fx-on`);
        if (!fxTarget[id]) fxTarget[id] = { on: false, amt: 0.3, count: 1 };
        fxTarget[id].on = e.target.checked;
        chk.closest('.fx-slot-row')?.classList.toggle('is-on', e.target.checked);
        updateExportPreview();
      });
    });
    root.querySelectorAll(`[data-${prefix}-fx-amt]`).forEach(el => {
      el.addEventListener('input', e => {
        const id = el.getAttribute(`data-${prefix}-fx-amt`);
        const pct = S.clamp(parseInt(e.target.value, 10) || 0, 0, 100);
        root.querySelectorAll(`[data-${prefix}-fx-amt="${id}"]`).forEach(p => { if (p !== e.target) p.value = pct; });
        if (!fxTarget[id]) fxTarget[id] = { on: true, amt: pct / 100, count: 1 };
        fxTarget[id].amt = pct / 100;
        updateExportPreview();
      });
    });
    root.querySelectorAll(`[data-${prefix}-fx-cnt]`).forEach(el => {
      el.addEventListener('input', e => {
        const id = el.getAttribute(`data-${prefix}-fx-cnt`);
        if (fxTarget[id]) fxTarget[id].count = S.clamp(parseInt(e.target.value, 10) || 1, 1, 8);
        updateExportPreview();
      });
    });
  }

  async function handleMidiImport(file) {
    const track = ui.getTrack();
    if (!file || !track) return;
    try {
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      await MIDI.importMidiFile(file, track, { quantizeGrid: ui.midiQuantize });
      S.syncActiveSlotFromTrack(track);
      if (ui.onTrackChanged) ui.onTrackChanged();
      render();
    } catch (err) {
      console.error('MIDI import error:', err);
      S.showToast(err.message || 'MIDI import failed');
    }
  }

  function bindEvents() {
    const root = ui.container;
    if (!root) return;
    const track = ui.getTrack();
    const activeLane = getActiveLane(track);

    // Persist collapsible module open/closed state across all re-renders
    root.querySelectorAll('details[data-mus-card]').forEach(det => {
      det.addEventListener('toggle', () => {
        const key = det.dataset.musCard;
        ui.openCards[key] = det.open;
        persistCardStates(ui.openCards);
      });
    });

    // MIDI Dropzone & Upload
    const dz = root.querySelector('#musMidiDropzone');
    const midInp = root.querySelector('#musMidiFileInput');
    dz?.addEventListener('click', () => midInp && midInp.click());
    dz?.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drag-over'); });
    dz?.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
    dz?.addEventListener('drop', e => {
      e.preventDefault();
      dz.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleMidiImport(e.dataTransfer.files[0]);
      }
    });
    midInp?.addEventListener('change', e => {
      if (e.target.files && e.target.files[0]) handleMidiImport(e.target.files[0]);
      e.target.value = '';
    });
    root.querySelector('#musMidiQuantSel')?.addEventListener('change', e => { ui.midiQuantize = e.target.value; });

    // Global settings
    root.querySelector('#musKeySel')?.addEventListener('change', e => { track.header.key = e.target.value; updateExportPreview(); });
    root.querySelector('#musBarsSel')?.addEventListener('change', e => {
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      track.header.loopBars = parseInt(e.target.value, 10) || 4;
      S.syncActiveSlotFromTrack(track);
      if (ui.onTrackChanged) ui.onTrackChanged();
    });
    root.querySelector('#musCapEnableChk')?.addEventListener('change', e => {
      track.hardwareCap.enabled = e.target.checked;
      updateExportPreview();
    });
    root.querySelector('#musCapNum')?.addEventListener('input', e => {
      track.hardwareCap.maxVoices = S.clamp(parseInt(e.target.value, 10) || 8, 4, 32);
      updateExportPreview();
    });

    // Lane tabs
    root.querySelectorAll('[data-mus-lane-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (ui.setActiveLaneId) ui.setActiveLaneId(btn.dataset.musLaneTab);
        if (ui.onTrackChanged) ui.onTrackChanged();
        render();
      });
    });

    // Synth lane controls & In-Place User Synth Presets
    if (activeLane) {
      root.querySelector('#musSynthPresetSel')?.addEventListener('change', e => {
        const val = e.target.value;
        if (!val) return;
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        if (val.startsWith('user:')) {
          PRESET_IO.applySynthPreset(val, activeLane);
        } else {
          SYN_P.applyPresetToLane(activeLane, val);
        }
        ENG.auditionNote(activeLane, 'C4', 0);
        if (ui.onTrackChanged) ui.onTrackChanged();
        render();
      });
      root.querySelector('#musSaveSynthPresetBtn')?.addEventListener('click', () => {
        const inp = root.querySelector('#musSynthPresetNameInp');
        const name = (inp && inp.value.trim()) || `${activeLane.name.toLowerCase()}-${S.rollCyberpunkName()}`;
        if (PRESET_IO.saveSynthPreset(name, activeLane)) {
          render();
        }
      });
      root.querySelector('#musExpSynthPresetBtn')?.addEventListener('click', () => {
        if (typeof activeLane.presetId === 'string' && activeLane.presetId.startsWith('user:')) {
          PRESET_IO.exportInstrumentPresetJson('synth', activeLane.presetId);
        }
      });
      root.querySelector('#musDelSynthPresetBtn')?.addEventListener('click', () => {
        if (typeof activeLane.presetId === 'string' && activeLane.presetId.startsWith('user:')) {
          if (PRESET_IO.deleteSynthPreset(activeLane.presetId)) {
            activeLane.presetId = '';
            render();
          }
        }
      });
      root.querySelector('#musLaneRndBtn')?.addEventListener('click', () => {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        SYN_P.randomizeLane(activeLane);
        ENG.auditionNote(activeLane, 'C4', 0);
        if (ui.onTrackChanged) ui.onTrackChanged();
        render();
      });
      root.querySelector('#musLaneMut8Btn')?.addEventListener('click', () => {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        SYN_P.mutateLane(activeLane, 0.35);
        ENG.auditionNote(activeLane, 'C4', 0);
        if (ui.onTrackChanged) ui.onTrackChanged();
        render();
      });
      root.querySelector('#musLaneWaveSel')?.addEventListener('change', e => {
        activeLane.wave = e.target.value;
        ENG.auditionNote(activeLane, 'C4', 0);
        if (ui.onTrackChanged) ui.onTrackChanged();
        updateExportPreview();
      });
      root.querySelector('#musLaneOctSel')?.addEventListener('change', e => {
        activeLane.octaveOffset = S.clamp(parseInt(e.target.value, 10) || 0, S.OCTAVE_MIN, S.OCTAVE_MAX);
        ENG.auditionNote(activeLane, 'C4', 0);
        if (ui.onTrackChanged) ui.onTrackChanged();
        updateExportPreview();
      });
      bindFxGroup(root, 'lane', activeLane.fxChain);
    } else {
      // Drum Bus controls & In-Place User Drum Kit Presets
      root.querySelector('#musDrumKitSel')?.addEventListener('change', e => {
        const val = e.target.value;
        if (!val) return;
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        if (val.startsWith('user:')) {
          PRESET_IO.applyDrumKitPreset(val, track.drumBus);
        } else {
          DRM_P.applyKitToDrumBus(track.drumBus, val);
        }
        ENG.auditionDrum(track.drumBus, ui.selectedDrumCh);
        if (ui.onTrackChanged) ui.onTrackChanged();
        render();
      });
      root.querySelector('#musSaveDrumPresetBtn')?.addEventListener('click', () => {
        const inp = root.querySelector('#musDrumKitNameInp');
        const name = (inp && inp.value.trim()) || `kit-${S.rollCyberpunkName()}`;
        if (PRESET_IO.saveDrumKitPreset(name, track.drumBus)) {
          render();
        }
      });
      root.querySelector('#musExpDrumPresetBtn')?.addEventListener('click', () => {
        if (typeof track.drumBus.presetId === 'string' && track.drumBus.presetId.startsWith('user:')) {
          PRESET_IO.exportInstrumentPresetJson('drum_kit', track.drumBus.presetId);
        }
      });
      root.querySelector('#musDelDrumPresetBtn')?.addEventListener('click', () => {
        if (typeof track.drumBus.presetId === 'string' && track.drumBus.presetId.startsWith('user:')) {
          if (PRESET_IO.deleteDrumKitPreset(track.drumBus.presetId)) {
            track.drumBus.presetId = '';
            render();
          }
        }
      });
      root.querySelector('#musDrumBusRndBtn')?.addEventListener('click', () => {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        DRM_P.randomizeDrumBus(track.drumBus);
        ENG.auditionDrum(track.drumBus, ui.selectedDrumCh);
        render();
      });
      root.querySelector('#musDrumBusMut8Btn')?.addEventListener('click', () => {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        DRM_P.mutateDrumBus(track.drumBus, 0.35);
        ENG.auditionDrum(track.drumBus, ui.selectedDrumCh);
        render();
      });
      root.querySelectorAll('[data-mus-drum-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          ui.selectedDrumCh = btn.dataset.musDrumTab;
          ENG.auditionDrum(track.drumBus, ui.selectedDrumCh);
          render();
        });
      });
      root.querySelector('#musDrumChPresetSel')?.addEventListener('change', e => {
        if (!e.target.value) return;
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        DRM_P.applyChannelPreset(track.drumBus, ui.selectedDrumCh, e.target.value);
        ENG.auditionDrum(track.drumBus, ui.selectedDrumCh);
        render();
      });
      root.querySelector('#musDrumChAudBtn')?.addEventListener('click', () => ENG.auditionDrum(track.drumBus, ui.selectedDrumCh));
      root.querySelector('#musDrumChRndBtn')?.addEventListener('click', () => {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        DRM_P.randomizeDrumChannel(track.drumBus, ui.selectedDrumCh);
        ENG.auditionDrum(track.drumBus, ui.selectedDrumCh);
        render();
      });
      root.querySelector('#musDrumChMut8Btn')?.addEventListener('click', () => {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        DRM_P.mutateDrumChannel(track.drumBus, ui.selectedDrumCh, 0.35);
        ENG.auditionDrum(track.drumBus, ui.selectedDrumCh);
        render();
      });
      bindFxGroup(root, 'drminsert', track.drumBus.fxChain);
    }

    // Bidirectional Sliders + Textboxes
    root.querySelectorAll('[data-mus-bind]').forEach(el => {
      el.addEventListener('input', e => {
        const key = el.dataset.musBind;
        const val = e.target.value;
        root.querySelectorAll(`[data-mus-bind="${key}"]`).forEach(peer => {
          if (peer !== e.target) peer.value = val;
        });
        applyMusicBinding(key, val);
      });
    });

    // Synth Pattern Bank Controls (1. Genre -> 2. Instrument -> 3. Pattern)
    root.querySelector('#musRefreshSynthBanksBtn')?.addEventListener('click', async e => {
      e.preventDefault();
      e.stopPropagation();
      const list = await SYN_BANKS.scan();
      S.showToast(`Scanned Synth Banks: ${list.length} found`);
      render();
    });
    root.querySelector('#musSynthInsertModeSel')?.addEventListener('change', e => { ui.synthInsertMode = e.target.value; });
    root.querySelector('#musSynthGenreSel')?.addEventListener('change', e => {
      ui.selectedSynthGenre = e.target.value;
      ui.selectedSynthInstrument = '';
      ui.selectedSynthPatternId = '';
      render();
    });
    root.querySelector('#musSynthInstSel')?.addEventListener('change', e => {
      ui.selectedSynthInstrument = e.target.value;
      ui.selectedSynthPatternId = '';
      render();
    });
    root.querySelector('#musSynthPatSel')?.addEventListener('change', e => {
      ui.selectedSynthPatternId = e.target.value;
    });
    root.querySelector('#musInsertSynthBtn')?.addEventListener('click', () => {
      const selId = root.querySelector('#musSynthPatSel')?.value || ui.selectedSynthPatternId;
      const pat = SYN_BANKS.findPatternById(selId);
      const targetLane = activeLane || track.synthLanes[0];
      if (!pat || !targetLane) return;

      if (ui.onBeforeEdit) ui.onBeforeEdit();
      const playhead = ui.getPlayheadStep ? ui.getPlayheadStep() : 0;
      const loopSteps = Math.max(16, (track.header.loopBars || 4) * 16);
      const count = SYN_BANKS.insertPatternAtPlayhead(targetLane, pat, playhead, ui.synthInsertMode, loopSteps);
      track.bankRefs.musicBankId = pat.bankId || '';
      track.bankRefs.chordPresetId = pat.id;
      if (pat.key) track.header.key = pat.key;
      S.syncActiveSlotFromTrack(track);
      S.showToast(`Inserted "${pat.name}" into ${targetLane.name} (${count} notes) at step ${playhead}`);
      if (ui.onTrackChanged) ui.onTrackChanged();
      render();
    });

    // Drum Pattern Bank Controls (1. Genre -> 2. Pattern -> 3. Instrument + Dedicated Dropdown)
    root.querySelector('#musRefreshDrumBanksBtn')?.addEventListener('click', async e => {
      e.preventDefault();
      e.stopPropagation();
      const list = await DRM_BANKS.scan();
      S.showToast(`Scanned Drum Banks: ${list.length} found`);
      render();
    });
    root.querySelector('#musDrumInsertModeSel')?.addEventListener('change', e => { ui.drumInsertMode = e.target.value; });
    root.querySelector('#musDrumGenreSel')?.addEventListener('change', e => {
      ui.selectedDrumGenre = e.target.value;
      ui.selectedDrumPatternId = '';
      render();
    });
    root.querySelector('#musDrumPatSel')?.addEventListener('change', e => {
      ui.selectedDrumPatternId = e.target.value;
      render();
    });
    root.querySelector('#musDrumInstSel')?.addEventListener('change', e => {
      ui.selectedDrumInstrument = e.target.value;
    });
    root.querySelector('#musInsertDrumBtn')?.addEventListener('click', () => {
      const selId = root.querySelector('#musDrumPatSel')?.value || ui.selectedDrumPatternId;
      const dPat = DRM_BANKS.findPatternById(selId);
      if (!dPat) return;

      if (ui.onBeforeEdit) ui.onBeforeEdit();
      const playhead = ui.getPlayheadStep ? ui.getPlayheadStep() : 0;

      // Auto-expand track loopBars when tiling 4 or 8 bars so every bar fits cleanly
      if (ui.drumInsertMode === 'fill_8') {
        const neededBars = Math.ceil((playhead + 128) / 16);
        const targetBars = neededBars <= 8 ? 8 : 16;
        if ((track.header.loopBars || 4) < targetBars) {
          track.header.loopBars = targetBars;
        }
      } else if (ui.drumInsertMode === 'fill_4') {
        const neededBars = Math.ceil((playhead + 64) / 16);
        const targetBars = neededBars <= 4 ? 4 : (neededBars <= 8 ? 8 : 16);
        if ((track.header.loopBars || 4) < targetBars) {
          track.header.loopBars = targetBars;
        }
      }

      const loopSteps = Math.max(16, (track.header.loopBars || 4) * 16);
      const count = DRM_BANKS.insertPatternAtPlayhead(track.drumBus, dPat, ui.selectedDrumInstrument, playhead, ui.drumInsertMode, loopSteps);
      track.bankRefs.drumBankId = dPat.bankId || '';
      track.bankRefs.drumPatternId = dPat.id;
      S.syncActiveSlotFromTrack(track);
      const modeTag = ui.drumInsertMode === 'fill_8' ? ' [8B]' : (ui.drumInsertMode === 'fill_4' ? ' [4B]' : '');
      S.showToast(`Inserted "${dPat.name}" [${ui.selectedDrumInstrument.toUpperCase()}]${modeTag} (${count} hits)`);
      if (ui.onTrackChanged) ui.onTrackChanged();
      render();
    });

    // Bus FX Tabs & Controls
    root.querySelectorAll('[data-mus-busfx-tab]').forEach(btn => {
      btn.addEventListener('click', () => { ui.busFxTab = btn.dataset.musBusfxTab; render(); });
    });
    bindFxGroup(root, 'bus', ui.busFxTab === 'drumBus' ? track.busFx.drumBus : track.busFx.synthBus);

    // 4-Tier Save / Load & Composable Export
    root.querySelector('#musScopeSel')?.addEventListener('change', e => {
      track.saveScopes.scope = e.target.value;
      render();
    });
    root.querySelector('#musExportSlugInput')?.addEventListener('input', e => {
      track.exportNaming.presetSlug = e.target.value;
      updateExportPreview();
    });
    root.querySelector('#musRollNameBtn')?.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      track.exportNaming.presetSlug = '';
      track.exportNaming.lockedFallbackName = S.rollCyberpunkName();
      const inp = root.querySelector('#musExportSlugInput');
      if (inp) inp.value = '';
      updateExportPreview();
      S.showToast(`Rolled name: ${track.exportNaming.lockedFallbackName}`);
    });
    root.querySelectorAll('[data-mus-tok]').forEach(chk => {
      chk.addEventListener('change', () => {
        const flags = [];
        root.querySelectorAll('[data-mus-tok]:checked').forEach(c => flags.push(c.dataset.musTok));
        track.exportNaming.tokenFlags = flags;
        updateExportPreview();
      });
    });

    root.querySelector('#musExportJsonBtn')?.addEventListener('click', () => {
      EXP.exportTrackJson(track, activeLane || track.synthLanes[0]);
    });
    root.querySelector('#musExportWavBtn')?.addEventListener('click', () => {
      EXP.exportTrackWav(track, activeLane || track.synthLanes[0]);
    });
    root.querySelector('#musSendGameBtn')?.addEventListener('click', () => {
      EXP.sendToLiveGame('music', track, track.trackId);
    });

    root.querySelector('#musSaveSetupBtn')?.addEventListener('click', () => {
      const scope = track.saveScopes.scope || 'full_track';
      const name = root.querySelector('#musSetupNameInput')?.value.trim()
        || track.exportNaming.presetSlug
        || S.rollCyberpunkName();
      if (PRESET_IO.saveScopedMusicSetup(scope, name, track, activeLane || track.synthLanes[0])) {
        render();
      }
    });
    root.querySelector('#musLoadSetupBtn')?.addEventListener('click', () => {
      const scope = track.saveScopes.scope || 'full_track';
      const name = root.querySelector('#musSavedSetupSel')?.value;
      if (!name) return;
      const loaded = PRESET_IO.loadSetup(scope, name);
      if (loaded) {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        PRESET_IO.applyScopedMusicPayload(loaded, track, activeLane || track.synthLanes[0]);
        S.syncActiveSlotFromTrack(track);
        if (ui.onTrackChanged) ui.onTrackChanged();
        render();
        S.showToast(`Loaded ${scope}: ${name}`);
      }
    });
    root.querySelector('#musDelSetupBtn')?.addEventListener('click', () => {
      const scope = track.saveScopes.scope || 'full_track';
      const name = root.querySelector('#musSavedSetupSel')?.value;
      if (name && PRESET_IO.deleteSetup(scope, name)) render();
    });
  }

  function init(config) {
    ui.container = config.container;
    ui.getTrack = config.getTrack;
    ui.getActiveLaneId = config.getActiveLaneId;
    ui.setActiveLaneId = config.setActiveLaneId;
    ui.getPlayheadStep = config.getPlayheadStep;
    ui.onBeforeEdit = config.onBeforeEdit;
    ui.onTrackChanged = config.onTrackChanged;
    render();
  }

  return {
    init,
    render,
    handleMidiImport
  };
})();

// ============================================================================
// STUDIO BOOT CONTROLLER (Wires Topbar, Global Drop, Keyboard Shortcuts & State)
// ============================================================================
window.NCS_AUDIO_APP = (() => {
  const S = window.NCS_AUDIO_SCHEMA;
  const ENG = window.NCS_AUDIO_ENGINE;
  const SYN_P = window.NCS_SYNTH_PRESETS;
  const DRM_P = window.NCS_DRUM_PRESETS;
  const SFX_P = window.NCS_SFX_PRESETS;
  const SYN_BANKS = window.NCS_SYNTH_BANKS;
  const DRM_BANKS = window.NCS_DRUM_BANKS;
  const PRESET_IO = window.NCS_PRESET_IO;
  const LANES = window.NCS_LANES_UI;
  const SFX_UI = window.NCS_SFX_PANEL;
  const MUS_UI = window.NCS_MUSIC_PANEL;

  const appState = {
    sfxBank: S.createDefaultSfxBank('ncs_sfx_core'),
    activeCue: S.createDefaultSfxCue('sfx_shock_arc'),
    track: S.createDefaultTrack('kabuki_neon_01'),
    activeLaneId: 'lead'
  };

  function captureSnapshot() {
    PRESET_IO.pushSnapshot({
      activeCue: appState.activeCue,
      track: appState.track,
      activeLaneId: appState.activeLaneId
    });
    updateHistoryButtons();
  }

  function restoreSnapshot(snap) {
    if (!snap) return;
    if (snap.activeCue) appState.activeCue = snap.activeCue;
    if (snap.track) appState.track = snap.track;
    if (snap.activeLaneId) appState.activeLaneId = snap.activeLaneId;
    LANES.render();
    SFX_UI.render();
    MUS_UI.render();
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    const counts = PRESET_IO.getHistoryCounts();
    const uBtn = S.$('btnUndo');
    const rBtn = S.$('btnRedo');
    if (uBtn) uBtn.disabled = counts.undo === 0;
    if (rBtn) rBtn.disabled = counts.redo === 0;
  }

  function updatePlayButtonUI() {
    const btn = S.$('btnPlayStop');
    if (!btn) return;
    const playing = ENG.isPlaying();
    btn.textContent = playing ? '■ STOP' : '▶ PLAY TRACK';
    btn.classList.toggle('is-playing', playing);
  }

  function togglePlayTrack() {
    if (ENG.isPlaying()) {
      ENG.stopTrack();
      LANES.setLiveStep(-1);
      updatePlayButtonUI();
    } else {
      ENG.startTrack(appState.track, LANES.getPlayheadStep(), (step, meta) => {
        LANES.setLiveStep(step, meta);
      });
      updatePlayButtonUI();
    }
  }

  function seedStarterDemo() {
    SFX_P.applyPresetToCue(appState.activeCue, 'sfx_shock_arc');
    appState.sfxBank.cues[appState.activeCue.cueId] = JSON.parse(JSON.stringify(appState.activeCue));

    SYN_P.applyPresetToLane(appState.track.synthLanes[0], 'nes_pulse_25');
    SYN_P.applyPresetToLane(appState.track.synthLanes[1], 'std_tyger_arp');
    SYN_P.applyPresetToLane(appState.track.synthLanes[2], 'nes_tri_bass');
    SYN_P.applyPresetToLane(appState.track.synthLanes[3], 'snes_warm_pad');
    DRM_P.applyKitToDrumBus(appState.track.drumBus, 'kit_kabuki_synthwave');

    const arpPat = SYN_BANKS.findPatternById('sw_cyber_arp16');
    const bassPat = SYN_BANKS.findPatternById('sw_driving_bass');
    const padPat = SYN_BANKS.findPatternById('sw_kabuki_cm');
    if (arpPat) SYN_BANKS.insertPatternAtPlayhead(appState.track.synthLanes[1], arpPat, 0, 'overwrite', 64);
    if (bassPat) SYN_BANKS.insertPatternAtPlayhead(appState.track.synthLanes[2], bassPat, 0, 'overwrite', 64);
    if (padPat) SYN_BANKS.insertPatternAtPlayhead(appState.track.synthLanes[3], padPat, 0, 'overwrite', 64);
    appState.track.synthLanes[2].visibleOctave = 2;

    const drv = DRM_BANKS.findPatternById('nc_synthwave_drive');
    if (drv) {
      for (let bar = 0; bar < 4; bar++) {
        DRM_BANKS.insertPatternAtPlayhead(appState.track.drumBus, drv, 'all', bar * 16, 'overwrite', 64);
      }
    }
    S.syncActiveSlotFromTrack(appState.track);
  }

  async function handleSmartFile(file) {
    if (!file) return;
    const lower = (file.name || '').toLowerCase();
    if (lower.endsWith('.mid') || lower.endsWith('.midi')) {
      await MUS_UI.handleMidiImport(file);
    } else if (lower.endsWith('.wav') || (file.type && file.type.startsWith('audio/'))) {
      await SFX_UI.handleWavFile(file);
    } else if (lower.endsWith('.json')) {
      captureSnapshot();
      const res = await PRESET_IO.importJsonFile(file, {
        sfxBank: appState.sfxBank,
        track: appState.track,
        activeLane: appState.track.synthLanes.find(l => l.laneId === appState.activeLaneId) || appState.track.synthLanes[0],
        setActiveCue: c => { appState.activeCue = c; }
      });
      if (res) {
        LANES.render();
        SFX_UI.render();
        MUS_UI.render();
      }
    } else {
      S.showToast('Unsupported file (drop .WAV, .MID, or .JSON)');
    }
  }

  async function boot() {
    await Promise.all([SYN_BANKS.scan(), DRM_BANKS.scan()]);
    seedStarterDemo();

    LANES.init({
      container: S.$('lanesRoot'),
      getTrack: () => appState.track,
      getActiveLaneId: () => appState.activeLaneId,
      setActiveLaneId: id => {
        appState.activeLaneId = id;
        MUS_UI.render();
      },
      onBeforeEdit: captureSnapshot,
      onTrackChanged: () => {
        MUS_UI.render();
      }
    });

    SFX_UI.init({
      container: S.$('sfxPanelRoot'),
      getBank: () => appState.sfxBank,
      getCue: () => appState.activeCue,
      setCue: c => { appState.activeCue = c; },
      onBeforeEdit: captureSnapshot
    });

    MUS_UI.init({
      container: S.$('musicPanelRoot'),
      getTrack: () => appState.track,
      getActiveLaneId: () => appState.activeLaneId,
      setActiveLaneId: id => { appState.activeLaneId = id; },
      getPlayheadStep: () => LANES.getPlayheadStep(),
      onBeforeEdit: captureSnapshot,
      onTrackChanged: () => {
        LANES.render();
      }
    });

    // Topbar controls
    S.$('btnPlayStop')?.addEventListener('click', togglePlayTrack);
    S.$('btnRewind')?.addEventListener('click', () => {
      LANES.setPlayheadStep(0);
      if (ENG.isPlaying()) {
        togglePlayTrack();
        togglePlayTrack();
      }
    });
    S.$('btnUndo')?.addEventListener('click', () => {
      const prev = PRESET_IO.undo({ activeCue: appState.activeCue, track: appState.track, activeLaneId: appState.activeLaneId });
      restoreSnapshot(prev);
    });
    S.$('btnRedo')?.addEventListener('click', () => {
      const next = PRESET_IO.redo({ activeCue: appState.activeCue, track: appState.track, activeLaneId: appState.activeLaneId });
      restoreSnapshot(next);
    });
    S.$('smartImportInput')?.addEventListener('change', e => {
      if (e.target.files && e.target.files[0]) handleSmartFile(e.target.files[0]);
      e.target.value = '';
    });

    // Global drag & drop (.WAV, .MID, .JSON)
    window.addEventListener('dragover', e => e.preventDefault());
    window.addEventListener('drop', e => {
      if (e.target.closest('#sfxWavDropzone') || e.target.closest('#musMidiDropzone')) return;
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleSmartFile(e.dataTransfer.files[0]);
      }
    });

    // Keyboard shortcuts (Space = Play/Stop, Ctrl+Z / Ctrl+Y = Undo/Redo)
    window.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayTrack();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          restoreSnapshot(PRESET_IO.redo({ activeCue: appState.activeCue, track: appState.track, activeLaneId: appState.activeLaneId }));
        } else {
          restoreSnapshot(PRESET_IO.undo({ activeCue: appState.activeCue, track: appState.track, activeLaneId: appState.activeLaneId }));
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        restoreSnapshot(PRESET_IO.redo({ activeCue: appState.activeCue, track: appState.track, activeLaneId: appState.activeLaneId }));
      }
    });

    // Live active voice counter pill
    setInterval(() => {
      const el = S.$('voiceMeterPill');
      if (!el) return;
      const v = ENG.getActiveVoiceCount();
      const cap = appState.track.hardwareCap.enabled ? appState.track.hardwareCap.maxVoices : '∞';
      el.textContent = `VOICES: ${v}/${cap}`;
    }, 180);

    updateHistoryButtons();
    updatePlayButtonUI();
  }

  return { boot, appState, togglePlayTrack };
})();

window.addEventListener('DOMContentLoaded', () => {
  if (window.NCS_AUDIO_APP && typeof window.NCS_AUDIO_APP.boot === 'function') {
    window.NCS_AUDIO_APP.boot();
  }
});
