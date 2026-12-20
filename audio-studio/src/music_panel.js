// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — MUSIC LAB & BOOT CONTROLLER
// File 13: audio-studio/src/music_panel.js
// Controls the Right Pane (Music Lab) AND boots the entire 3-Pane Studio:
// - MIDI (.mid/.midi) drag-and-drop / file-select importer
// - Global Transport Settings (BPM slider+box, Key, Loop Bars, Hardware Cap)
// - Active Synth Lane Editor OR 4-Channel Drum Bus Editor (presets, sliders +
//   numeric textboxes, Random, Mut8, & per-lane/bus FX checkboxes + counts)
// - Auto-Discoverable Genre Chord & Drum Pattern Inserter at Playhead
//   (Overwrite OR Insert & Shift + Refresh Banks + JSON Bank Drop)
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
  const BANKS = window.NCS_BANK_LOADER;
  const MIDI = window.NCS_MIDI_IO;
  const PRESET_IO = window.NCS_PRESET_IO;

  const KEYS_LIST = ['Cm', 'Dm', 'Em', 'Fm', 'Gm', 'Am', 'Bm', 'C', 'D', 'E', 'F', 'G', 'A', 'Chrom'];

  const ui = {
    container: null,
    getTrack: null,
    getActiveLaneId: null,
    setActiveLaneId: null,
    getPlayheadStep: null,
    onBeforeEdit: null,
    onTrackChanged: null,
    selectedDrumCh: 'kick',
    selectedMusicBankId: '',
    selectedChordId: '',
    selectedDrumBankId: '',
    selectedDrumPatternId: '',
    insertMode: 'overwrite', // overwrite | shift
    busFxTab: 'synthBus',    // synthBus | drumBus
    midiQuantize: '1/16'
  };

  function getActiveLane(track) {
    if (!track || !track.synthLanes || !track.synthLanes.length) return null;
    const aid = ui.getActiveLaneId ? ui.getActiveLaneId() : track.synthLanes[0].laneId;
    if (aid === '__drums__') return null;
    return track.synthLanes.find(l => l.laneId === aid) || track.synthLanes[0];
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
    const presetGroups = SYN_P.listCategories().map(cat => {
      const opts = SYN_P.PRESETS.filter(p => p.category === cat)
        .map(p => `<option value="${p.id}" ${lane.presetId === p.id ? 'selected' : ''}>${p.name}</option>`)
        .join('');
      return `<optgroup label="${cat}">${opts}</optgroup>`;
    }).join('');

    return (
      `<div class="stack-xs mt-1">` +
        `<div class="btn-row">` +
          `<select id="musSynthPresetSel" class="mini-select flex-1"><option value="">-- Classic Console / Synth Preset --</option>${presetGroups}</select>` +
          `<button type="button" id="musLaneRndBtn" class="btn-dark tiny" title="Randomize synth patch">RND</button>` +
          `<button type="button" id="musLaneMut8Btn" class="btn-neon-pink tiny" title="Mut8 subtle patch variation">MUT8</button>` +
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

    const kitGroups = DRM_P.listCategories().map(cat => {
      const opts = DRM_P.KITS.filter(k => k.category === cat)
        .map(k => `<option value="${k.id}" ${db.presetId === k.id ? 'selected' : ''}>${k.name}</option>`)
        .join('');
      return `<optgroup label="${cat}">${opts}</optgroup>`;
    }).join('');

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
          `<select id="musDrumKitSel" class="mini-select flex-1"><option value="">-- Classic Console / Faction Drum Kit --</option>${kitGroups}</select>` +
          `<button type="button" id="musDrumBusRndBtn" class="btn-dark tiny" title="Randomize entire Drum Kit">RND</button>` +
          `<button type="button" id="musDrumBusMut8Btn" class="btn-neon-pink tiny" title="Mut8 entire Drum Kit">MUT8</button>` +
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

    // Auto-discovered pattern banks
    const musicBanks = BANKS.getMusicBanks();
    const drumBanks = BANKS.getDrumBanks();
    if (!ui.selectedMusicBankId && musicBanks.length) ui.selectedMusicBankId = musicBanks[0].bankId;
    if (!ui.selectedDrumBankId && drumBanks.length) ui.selectedDrumBankId = drumBanks[0].bankId;

    const curMusicBank = musicBanks.find(b => b.bankId === ui.selectedMusicBankId) || musicBanks[0];
    const curDrumBank = drumBanks.find(b => b.bankId === ui.selectedDrumBankId) || drumBanks[0];

    const chordOpts = (curMusicBank && Array.isArray(curMusicBank.chords) ? curMusicBank.chords : [])
      .map(c => `<option value="${c.id}" ${ui.selectedChordId === c.id ? 'selected' : ''}>${c.name}</option>`)
      .join('');
    const drumPatOpts = (curDrumBank && Array.isArray(curDrumBank.patterns) ? curDrumBank.patterns : [])
      .map(p => `<option value="${p.id}" ${ui.selectedDrumPatternId === p.id ? 'selected' : ''}>${p.name}</option>`)
      .join('');

    const scanMeta = BANKS.getScanMeta();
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

    ui.container.innerHTML =
      // 1. MIDI IMPORT & GLOBAL TRACK SETTINGS
      `<div class="studio-card">` +
        `<div class="card-title-row">` +
          `<span class="title-cyan">MUSIC LAB &amp; MIDI IMPORT</span>` +
          `<select id="musMidiQuantSel" class="mini-select" title="MIDI import quantize grid"><option value="1/16" ${ui.midiQuantize === '1/16' ? 'selected' : ''}>1/16 Snap</option><option value="1/32" ${ui.midiQuantize === '1/32' ? 'selected' : ''}>1/32 Snap</option></select>` +
        `</div>` +
        `<div id="musMidiDropzone" class="dropzone">` +
          `<span>${track.midiImport ? `MIDI: ${track.midiImport.origFilename} (${track.midiImport.importedNoteCount}n / ${track.midiImport.importedDrumCount}d)` : 'Drop .MID/.MIDI here or click to import'}</span>` +
          `<input id="musMidiFileInput" type="file" accept=".mid,.midi" class="hidden" />` +
        `</div>` +
        `<div class="stack-xs mt-1">` +
          sliderRowHtml('bpm', 'BPM', 60, 220, 1, track.header.bpm || 136, '') +
          `<div class="grid-3">` +
            `<label class="mini-field">Key<select id="musKeySel" class="mini-select">${KEYS_LIST.map(k => `<option value="${k}" ${track.header.key === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>` +
            `<label class="mini-field">Bars<select id="musBarsSel" class="mini-select">${[1, 2, 4, 8, 16].map(b => `<option value="${b}" ${track.header.loopBars === b ? 'selected' : ''}>${b} Bar${b > 1 ? 's' : ''}</option>`).join('')}</select></label>` +
            `<label class="mini-field">Cap<input id="musCapNum" type="number" class="mini-input" min="4" max="32" value="${track.hardwareCap.maxVoices || 8}" /></label>` +
          `</div>` +
          `<label class="tok-chk"><input type="checkbox" id="musCapEnableChk" ${track.hardwareCap.enabled ? 'checked' : ''} /> Hardware Polyphony Cap (${track.hardwareCap.maxVoices || 8} voices)</label>` +
        `</div>` +
      `</div>` +

      // 2. ACTIVE SYNTH / DRUM INSTRUMENT EDITOR
      `<details open class="studio-card">` +
        `<summary class="card-title-row"><span class="title-yellow">INSTRUMENT EDITOR: ${activeLane ? activeLane.name : 'DRUM BUS'}</span><span>▾</span></summary>` +
        `<div class="tab-chip-row mt-1">${laneTabs}</div>` +
        (activeLane ? renderSynthEditorHtml(activeLane) : renderDrumEditorHtml(track)) +
      `</details>` +

      // 3. AUTO-DISCOVERABLE PATTERN BANKS (GENRE CHORDS & DRUMS AT PLAYHEAD)
      `<details open class="studio-card">` +
        `<summary class="card-title-row">` +
          `<span class="title-green">PATTERN BANKS (${scanMeta.count} AUTO-FOUND)</span>` +
          `<button type="button" id="musRefreshBanksBtn" class="btn-dark tiny" title="Rescan audio-studio/banks/ for newly dropped JSON banks">↻ Scan</button>` +
        `</summary>` +
        `<div class="stack-xs mt-1">` +
          `<div class="btn-row">` +
            `<span class="ctrl-lbl">Mode:</span>` +
            `<select id="musInsertModeSel" class="mini-select flex-1">` +
              `<option value="overwrite" ${ui.insertMode === 'overwrite' ? 'selected' : ''}>Overwrite at Playhead</option>` +
              `<option value="shift" ${ui.insertMode === 'shift' ? 'selected' : ''}>Insert &amp; Shift Downstream</option>` +
            `</select>` +
          `</div>` +
          `<div class="sub-hdr">GENRE CHORDS &amp; ARPS → ACTIVE SYNTH LANE</div>` +
          `<select id="musChordBankSel" class="full-select">${musicBanks.map(b => `<option value="${b.bankId}" ${b.bankId === ui.selectedMusicBankId ? 'selected' : ''}>${b.genre} — ${b.name}</option>`).join('')}</select>` +
          `<div class="btn-row">` +
            `<select id="musChordPatSel" class="mini-select flex-1">${chordOpts}</select>` +
            `<button type="button" id="musInsertChordBtn" class="btn-neon-cyan tiny">+ Insert</button>` +
          `</div>` +
          `<div class="sub-hdr">GENRE DRUM PATTERNS → 4-CH DRUM BUS</div>` +
          `<select id="musDrumBankSel" class="full-select">${drumBanks.map(b => `<option value="${b.bankId}" ${b.bankId === ui.selectedDrumBankId ? 'selected' : ''}>${b.genre} — ${b.name}</option>`).join('')}</select>` +
          `<div class="btn-row">` +
            `<select id="musDrumPatSel" class="mini-select flex-1">${drumPatOpts}</select>` +
            `<button type="button" id="musInsertDrumBtn" class="btn-neon-yellow tiny">+ Insert</button>` +
          `</div>` +
        `</div>` +
      `</details>` +

      // 4. MASTER BUS EFFECTS MODULE (SYNTH BUS & DRUM BUS)
      `<details class="studio-card">` +
        `<summary class="card-title-row"><span class="title-cyan">BUS EFFECTS (SYNTH / DRUM BUS)</span><span>▾</span></summary>` +
        `<div class="tab-chip-row mt-1">` +
          `<button type="button" class="tab-chip ${ui.busFxTab === 'synthBus' ? 'is-active' : ''}" data-mus-busfx-tab="synthBus">SYNTH BUS FX</button>` +
          `<button type="button" class="tab-chip ${ui.busFxTab === 'drumBus' ? 'is-active' : ''}" data-mus-busfx-tab="drumBus">DRUM BUS FX</button>` +
        `</div>` +
        `<div class="stack-xs mt-1">${renderFxRowsHtml(busFxObj, 'bus')}</div>` +
      `</details>` +

      // 5. 4-TIER SETUP SAVE/LOAD & COMPOSABLE MUSIC EXPORT
      `<div class="studio-card">` +
        `<div class="card-title-row">` +
          `<span class="title-yellow">4-TIER SAVE &amp; EXPORT (GAME + .WAV)</span>` +
          `<button type="button" id="musRollNameBtn" class="btn-dark tiny" title="Roll random Cyberpunk Library name">Roll Name</button>` +
        `</div>` +
        `<div class="stack-xs mt-1">` +
          `<label class="mini-field">Save / Export Scope<select id="musScopeSel" class="full-select">` +
            `<option value="full_track" ${scope === 'full_track' ? 'selected' : ''}>Full Multi-Track (FULL)</option>` +
            `<option value="synth_bus" ${scope === 'synth_bus' ? 'selected' : ''}>All Synth Tracks as Whole (SYNBUS)</option>` +
            `<option value="drum_bus" ${scope === 'drum_bus' ? 'selected' : ''}>Drum Tracks as Whole (DRUM)</option>` +
            `<option value="instrument" ${scope === 'instrument' ? 'selected' : ''}>Active Individual Instrument (INST)</option>` +
          `</select></label>` +
          `<input id="musExportSlugInput" type="text" class="full-input" placeholder="Preset slug (blank = Cyberpunk Name Library)" value="${(track.exportNaming && track.exportNaming.presetSlug) || ''}" />` +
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
              savedList.map(n => `<option value="${n}">${n}</option>`).join('') +
            `</select>` +
            `<button type="button" id="musLoadSetupBtn" class="btn-dark tiny">Load</button>` +
            `<button type="button" id="musDelSetupBtn" class="btn-dark tiny danger">✕</button>` +
          `</div>` +
        `</div>` +
      `</div>`;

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

    // Synth lane controls
    if (activeLane) {
      root.querySelector('#musSynthPresetSel')?.addEventListener('change', e => {
        if (!e.target.value) return;
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        SYN_P.applyPresetToLane(activeLane, e.target.value);
        ENG.auditionNote(activeLane, 'C4', 0);
        if (ui.onTrackChanged) ui.onTrackChanged();
        render();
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
      // Drum Bus controls
      root.querySelector('#musDrumKitSel')?.addEventListener('change', e => {
        if (!e.target.value) return;
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        DRM_P.applyKitToDrumBus(track.drumBus, e.target.value);
        ENG.auditionDrum(track.drumBus, ui.selectedDrumCh);
        if (ui.onTrackChanged) ui.onTrackChanged();
        render();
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

    // Pattern Bank Controls
    root.querySelector('#musRefreshBanksBtn')?.addEventListener('click', async e => {
      e.preventDefault();
      e.stopPropagation();
      const res = await BANKS.scanAllBanks();
      S.showToast(`Scanned banks: ${res.musicBanks.length} music, ${res.drumBanks.length} drum`);
      render();
    });
    root.querySelector('#musInsertModeSel')?.addEventListener('change', e => { ui.insertMode = e.target.value; });
    root.querySelector('#musChordBankSel')?.addEventListener('change', e => {
      ui.selectedMusicBankId = e.target.value;
      ui.selectedChordId = '';
      render();
    });
    root.querySelector('#musChordPatSel')?.addEventListener('change', e => { ui.selectedChordId = e.target.value; });
    root.querySelector('#musInsertChordBtn')?.addEventListener('click', () => {
      const mBanks = BANKS.getMusicBanks();
      const bank = mBanks.find(b => b.bankId === ui.selectedMusicBankId) || mBanks[0];
      if (!bank || !bank.chords || !bank.chords.length) return;
      const selId = root.querySelector('#musChordPatSel')?.value;
      const chordPat = bank.chords.find(c => c.id === selId) || bank.chords[0];
      const targetLane = activeLane || track.synthLanes[0];
      if (!targetLane) return;

      if (ui.onBeforeEdit) ui.onBeforeEdit();
      const playhead = ui.getPlayheadStep ? ui.getPlayheadStep() : 0;
      const loopSteps = Math.max(16, (track.header.loopBars || 4) * 16);
      const count = BANKS.insertChordPatternAtPlayhead(targetLane, chordPat, playhead, ui.insertMode, loopSteps);
      track.bankRefs.musicBankId = bank.bankId;
      track.bankRefs.chordPresetId = chordPat.id;
      if (chordPat.key) track.header.key = chordPat.key;
      S.showToast(`Inserted "${chordPat.name}" (${count} notes) at step ${playhead}`);
      if (ui.onTrackChanged) ui.onTrackChanged();
      render();
    });

    root.querySelector('#musDrumBankSel')?.addEventListener('change', e => {
      ui.selectedDrumBankId = e.target.value;
      ui.selectedDrumPatternId = '';
      render();
    });
    root.querySelector('#musDrumPatSel')?.addEventListener('change', e => { ui.selectedDrumPatternId = e.target.value; });
    root.querySelector('#musInsertDrumBtn')?.addEventListener('click', () => {
      const dBanks = BANKS.getDrumBanks();
      const bank = dBanks.find(b => b.bankId === ui.selectedDrumBankId) || dBanks[0];
      if (!bank || !bank.patterns || !bank.patterns.length) return;
      const selId = root.querySelector('#musDrumPatSel')?.value;
      const dPat = bank.patterns.find(p => p.id === selId) || bank.patterns[0];

      if (ui.onBeforeEdit) ui.onBeforeEdit();
      const playhead = ui.getPlayheadStep ? ui.getPlayheadStep() : 0;
      const loopSteps = Math.max(16, (track.header.loopBars || 4) * 16);
      const count = BANKS.insertDrumPatternAtPlayhead(track.drumBus, dPat, playhead, ui.insertMode, loopSteps);
      track.bankRefs.drumBankId = bank.bankId;
      track.bankRefs.drumPatternId = dPat.id;
      S.showToast(`Inserted "${dPat.name}" (${count} hits) at step ${playhead}`);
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
    root.querySelector('#musRollNameBtn')?.addEventListener('click', () => {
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
  const BANKS = window.NCS_BANK_LOADER;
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
      ENG.startTrack(appState.track, LANES.getPlayheadStep(), step => {
        LANES.setLiveStep(step);
      });
      updatePlayButtonUI();
    }
  }

  function seedStarterDemo() {
    // Seed default SFX cue (Shock 35% Chain Arc) into bank
    SFX_P.applyPresetToCue(appState.activeCue, 'sfx_shock_arc');
    appState.sfxBank.cues[appState.activeCue.cueId] = JSON.parse(JSON.stringify(appState.activeCue));

    // Seed starter console synth patches & Kabuki Synthwave kit so Play works right away
    SYN_P.applyPresetToLane(appState.track.synthLanes[0], 'nes_pulse_25');
    SYN_P.applyPresetToLane(appState.track.synthLanes[1], 'std_tyger_arp');
    SYN_P.applyPresetToLane(appState.track.synthLanes[2], 'nes_tri_bass');
    SYN_P.applyPresetToLane(appState.track.synthLanes[3], 'snes_warm_pad');
    DRM_P.applyKitToDrumBus(appState.track.drumBus, 'kit_kabuki_synthwave');

    // Populate 2 bars of starter Cyberpunk arp, bass, and drum groove
    const mBanks = BANKS.getMusicBanks();
    const dBanks = BANKS.getDrumBanks();
    if (mBanks[0] && mBanks[0].chords) {
      const arpPat = mBanks[0].chords.find(c => c.id === 'sw_cyber_arp16');
      const bassPat = mBanks[0].chords.find(c => c.id === 'sw_driving_bass');
      const padPat = mBanks[0].chords.find(c => c.id === 'sw_kabuki_cm');
      if (arpPat) BANKS.insertChordPatternAtPlayhead(appState.track.synthLanes[1], arpPat, 0, 'overwrite', 64);
      if (bassPat) BANKS.insertChordPatternAtPlayhead(appState.track.synthLanes[2], bassPat, 0, 'overwrite', 64);
      if (padPat) BANKS.insertChordPatternAtPlayhead(appState.track.synthLanes[3], padPat, 0, 'overwrite', 64);
      appState.track.synthLanes[2].visibleOctave = 2;
    }
    if (dBanks[0] && dBanks[0].patterns && dBanks[0].patterns[0]) {
      const drv = dBanks[0].patterns[0];
      for (let bar = 0; bar < 4; bar++) {
        BANKS.insertDrumPatternAtPlayhead(appState.track.drumBus, drv, bar * 16, 'overwrite', 64);
      }
    }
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
    await BANKS.scanAllBanks();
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
