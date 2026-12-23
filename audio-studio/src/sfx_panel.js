// ============================================================================
// NIGHT CITY SLAY // 8-BIT AUDIO & MUSIC STUDIO — LEFT SFX LAB PANEL
// File 12: audio-studio/src/sfx_panel.js
// Renders & controls the entire Left Pane (Sound FX Lab):
// - All 7 SFX Lab modules collapsible with persisted open/closed state
//   (localStorage) so edits & re-renders never pop closed sections back open
// - Top Waveform Viewer (<canvas>) showing both live oscilloscope & offline
//   static waveform preview with WAV trim start/end overlays
// - Drag-and-drop / File Select .WAV -> 8-bit/16-bit Game Format converter
//   (bitDepth 8|16, targetRate 11025|22050|44100, trimStartMs/EndMs, normalize)
// - Night City Slay SFX Presets + Bank Cue Manager + Random & Mut8
// - Sliders + numeric textboxes for all Synth Transient & Envelope params
// - Mut8 Round-Robin Variation config + Shock 35% Chain Arc pitch-step preview
// - Shared FX Chain checkboxes + mix sliders/boxes + integer count boxes
// - Composable Export Bar (Preset Slug OR Cyberpunk fallback + token flags,
//   Game .JSON, Bank .JSON, .WAV, & Send to Live Game bridge)
// Depends on: audio_schema.js, fx_chain.js, audio_engine.js,
//             exporters_audio.js, presets_sfx.js, preset_io.js
// ============================================================================
window.NCS_SFX_PANEL = (() => {
  const S = window.NCS_AUDIO_SCHEMA;
  const FX = window.NCS_FX_CHAIN;
  const ENG = window.NCS_AUDIO_ENGINE;
  const EXP = window.NCS_AUDIO_EXPORT;
  const SFX_P = window.NCS_SFX_PRESETS;
  const PRESET_IO = window.NCS_PRESET_IO;

  const CARDS_STORAGE_KEY = 'ncs_audio_studio_sfx_cards_v1';

  function loadCardStates() {
    const defaults = {
      waveform: true,
      wavConvert: true,
      presetBank: true,
      synth: true,
      mut8Shock: false,
      fx: true,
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

  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const ui = {
    container: null,
    getBank: null,
    getCue: null,
    setCue: null,
    onBeforeEdit: null,
    rawUploadedAudioBuffer: null, // Keeps full-res AudioBuffer for non-destructive re-trim / bitcrush
    rawUploadedFilename: '',
    staticPreviewSamples: null,
    staticDurationMs: 0,
    liveScopeUntil: 0,
    rafId: null,
    openCards: loadCardStates()
  };

  // --------------------------------------------------------------------------
  // TOP WAVEFORM VIEWER (STATIC PREVIEW + LIVE OSCILLOSCOPE + TRIM MARKERS)
  // --------------------------------------------------------------------------
  async function refreshStaticWaveform() {
    const cue = ui.getCue ? ui.getCue() : null;
    if (!cue) return;
    try {
      const buf = await ENG.renderSfxToBuffer(cue, {
        sampleRate: 22050,
        previewShockChain: !!(cue.reactiveHooks && cue.reactiveHooks.shockChain && cue.reactiveHooks.shockChain.enabled)
      });
      ui.staticPreviewSamples = buf.getChannelData(0);
      ui.staticDurationMs = Math.round(buf.duration * 1000);
      drawWaveformCanvas();
    } catch (err) {
      console.warn('refreshStaticWaveform skipped:', err);
    }
  }

  function drawWaveformCanvas() {
    if (!ui.container) return;
    const canvas = ui.container.querySelector('#sfxWaveformCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const midY = H / 2;

    // Background & grid
    ctx.fillStyle = '#05060B';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(W, midY);
    for (let x = 1; x < 4; x++) {
      ctx.moveTo((W * x) / 4, 0);
      ctx.lineTo((W * x) / 4, H);
    }
    ctx.stroke();

    const now = performance.now();
    const cue = ui.getCue ? ui.getCue() : null;

    // 1. Static waveform render (underlay)
    const samples = ui.staticPreviewSamples;
    if (samples && samples.length > 0) {
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const step = Math.max(1, Math.floor(samples.length / W));
      for (let x = 0; x < W; x++) {
        const start = x * step;
        let min = 1, max = -1;
        for (let i = 0; i < step && (start + i) < samples.length; i++) {
          const v = samples[start + i];
          if (v < min) min = v;
          if (v > max) max = v;
        }
        const y1 = midY - max * (midY - 6);
        const y2 = midY - min * (midY - 6);
        ctx.moveTo(x, y1);
        ctx.lineTo(x, Math.max(y1 + 1, y2));
      }
      ctx.stroke();
    }

    // 2. Live oscilloscope overlay when playing
    if (now < ui.liveScopeUntil) {
      const an = ENG.getAnalyser();
      if (an) {
        const td = new Uint8Array(an.fftSize);
        an.getByteTimeDomainData(td);
        ctx.strokeStyle = '#FCEE0A';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const sliceW = W / td.length;
        for (let i = 0; i < td.length; i++) {
          const v = (td[i] - 128) / 128;
          const y = midY + v * (midY - 5);
          if (i === 0) ctx.moveTo(0, y);
          else ctx.lineTo(i * sliceW, y);
        }
        ctx.stroke();
      }
    }

    // 3. WAV trim markers when raw WAV is loaded
    if (ui.rawUploadedAudioBuffer && cue && cue.waveformImport && cue.sourceMode !== 'synth') {
      const totalMs = (ui.rawUploadedAudioBuffer.length / ui.rawUploadedAudioBuffer.sampleRate) * 1000;
      if (totalMs > 0) {
        const sx = S.clamp((cue.waveformImport.trimStartMs || 0) / totalMs, 0, 1) * W;
        const ex = S.clamp((cue.waveformImport.trimEndMs || totalMs) / totalMs, 0, 1) * W;
        ctx.fillStyle = 'rgba(255, 0, 85, 0.22)';
        ctx.fillRect(0, 0, sx, H);
        ctx.fillRect(ex, 0, W - ex, H);
        ctx.strokeStyle = '#FF0055';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, 0); ctx.lineTo(sx, H);
        ctx.moveTo(ex, 0); ctx.lineTo(ex, H);
        ctx.stroke();
      }
    }

    // Duration & mode telemetry overlay
    const badge = ui.container.querySelector('#sfxWaveMeta');
    if (badge && cue) {
      const srcTag = cue.sourceMode === 'wav_import'
        ? `WAV ${cue.waveformImport ? cue.waveformImport.bitDepth + 'b/' + Math.round(cue.waveformImport.targetRate / 1000) + 'k' : ''}`
        : `${(cue.synthEnvelope.wave || 'square').toUpperCase()} · ${ui.staticDurationMs}ms`;
      badge.textContent = srcTag;
    }
  }

  function startScopeAnimation(durationMs) {
    ui.liveScopeUntil = performance.now() + Math.max(400, durationMs || 900);
    if (ui.rafId) return;
    function frame() {
      drawWaveformCanvas();
      if (performance.now() < ui.liveScopeUntil) {
        ui.rafId = requestAnimationFrame(frame);
      } else {
        ui.rafId = null;
        drawWaveformCanvas();
      }
    }
    ui.rafId = requestAnimationFrame(frame);
  }

  // --------------------------------------------------------------------------
  // WAV DROP / UPLOAD -> RETRO 8-BIT/16-BIT GAME PCM CONVERTER
  // --------------------------------------------------------------------------
  function reprocessUploadedWav() {
    const cue = ui.getCue ? ui.getCue() : null;
    if (!ui.rawUploadedAudioBuffer || !cue) return;
    const wf = cue.waveformImport || {
      origFilename: ui.rawUploadedFilename || 'sample.wav',
      bitDepth: 8,
      targetRate: 22050,
      trimStartMs: 0,
      trimEndMs: Math.round((ui.rawUploadedAudioBuffer.length / ui.rawUploadedAudioBuffer.sampleRate) * 1000),
      normalize: true
    };
    const converted = FX.convertBufferToRetroPcm(ui.rawUploadedAudioBuffer, wf);
    cue.waveformImport = {
      origFilename: ui.rawUploadedFilename || wf.origFilename || 'sample.wav',
      trimStartMs: converted.trimStartMs,
      trimEndMs: converted.trimEndMs,
      bitDepth: converted.bitDepth,
      targetRate: converted.targetRate,
      normalize: converted.normalize,
      durationMs: converted.durationMs,
      pcmBase64: converted.pcmBase64
    };
    refreshStaticWaveform();
    updateExportPreview();
  }

  async function handleWavFile(file) {
    if (!file) return;
    const cue = ui.getCue ? ui.getCue() : null;
    if (!cue) return;
    try {
      const ctx = ENG.ensureContext();
      const arr = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      if (ui.onBeforeEdit) ui.onBeforeEdit();

      ui.rawUploadedAudioBuffer = decoded;
      ui.rawUploadedFilename = file.name;

      const totalMs = Math.round((decoded.length / decoded.sampleRate) * 1000);
      cue.sourceMode = 'wav_import';
      cue.waveformImport = {
        origFilename: file.name,
        trimStartMs: 0,
        trimEndMs: Math.min(totalMs, 4000),
        bitDepth: 8,
        targetRate: 22050,
        normalize: true,
        pcmBase64: ''
      };
      const cleanSlug = S.sanitizeSlug(file.name.replace(/\.[^.]+$/, ''));
      if (cleanSlug) {
        cue.exportMeta.presetSlug = cleanSlug;
        cue.cueId = cleanSlug;
      }

      ui.openCards.wavConvert = true;
      persistCardStates(ui.openCards);

      reprocessUploadedWav();
      render();
      ENG.playSfxCue(cue);
      startScopeAnimation(Math.min(2000, totalMs + 300));
      S.showToast(`Converted WAV -> 8-bit Game PCM (${file.name})`);
    } catch (err) {
      console.error('WAV decode failed:', err);
      S.showToast('Failed to decode WAV audio file');
    }
  }

  // --------------------------------------------------------------------------
  // RENDER HELPERS
  // --------------------------------------------------------------------------
  function sliderRowHtml(id, label, min, max, step, val, unit) {
    return (
      `<div class="ctrl-row">` +
        `<span class="ctrl-lbl">${label}</span>` +
        `<input type="range" class="ctrl-range" data-sfx-bind="${id}" min="${min}" max="${max}" step="${step}" value="${val}" />` +
        `<input type="number" class="ctrl-num" data-sfx-bind="${id}" min="${min}" max="${max}" step="${step}" value="${val}" />` +
        (unit ? `<span class="ctrl-unit">${unit}</span>` : '') +
      `</div>`
    );
  }

  function updateExportPreview() {
    if (!ui.container) return;
    const bank = ui.getBank ? ui.getBank() : null;
    const cue = ui.getCue ? ui.getCue() : null;
    if (!cue) return;
    const maxV = bank && bank.engineConfig && bank.engineConfig.polyphonyCap ? bank.engineConfig.polyphonyCap.maxVoices : 12;
    const baseName = EXP.getSfxExportBaseName(cue, maxV);
    const el = ui.container.querySelector('#sfxExportPreview');
    if (el) el.textContent = baseName;
  }

  function render() {
    if (!ui.container || !ui.getCue) return;
    const bank = ui.getBank ? ui.getBank() : S.createDefaultSfxBank();
    const cue = ui.getCue();
    if (!cue) return;

    const env = cue.synthEnvelope;
    const mut = cue.mut8Variants;
    const shock = cue.reactiveHooks.shockChain;
    const wf = cue.waveformImport;
    const oc = ui.openCards;
    const maxWavMs = ui.rawUploadedAudioBuffer
      ? Math.round((ui.rawUploadedAudioBuffer.length / ui.rawUploadedAudioBuffer.sampleRate) * 1000)
      : (wf && wf.trimEndMs ? wf.trimEndMs : 1000);

    // Preset selector grouped by category
    const presetGroups = SFX_P.listCategories().map(cat => {
      const opts = SFX_P.PRESETS.filter(p => p.category === cat)
        .map(p => `<option value="${escapeAttr(p.id)}" ${cue.cueId === p.id ? 'selected' : ''}>${escapeAttr(p.name)}</option>`)
        .join('');
      return `<optgroup label="${escapeAttr(cat.toUpperCase())}">${opts}</optgroup>`;
    }).join('');

    // FX chain rows (checkbox + mix slider/box + integer count box)
    const fxRowsHtml = S.FX_CATALOG.map(meta => {
      const slot = (cue.fxChain && cue.fxChain[meta.id]) || { on: false, amt: meta.defaultAmt / 100, count: meta.defaultCount };
      const pct = Math.round((slot.amt || 0) * 100);
      return (
        `<div class="fx-slot-row ${slot.on ? 'is-on' : ''}">` +
          `<label class="fx-chk-lbl" title="${escapeAttr(meta.desc)}"><input type="checkbox" data-sfx-fx-on="${meta.id}" ${slot.on ? 'checked' : ''} /> ${meta.label}</label>` +
          `<input type="range" class="ctrl-range" data-sfx-fx-amt="${meta.id}" min="0" max="100" step="1" value="${pct}" />` +
          `<input type="number" class="ctrl-num" data-sfx-fx-amt="${meta.id}" min="0" max="100" step="1" value="${pct}" />` +
          `<span class="ctrl-unit">%</span>` +
          `<input type="number" class="ctrl-num tiny" data-sfx-fx-cnt="${meta.id}" min="${meta.minCount}" max="${meta.maxCount}" step="1" value="${slot.count || meta.defaultCount}" title="Amount / Stages / Taps (${meta.minCount}..${meta.maxCount})" />` +
        `</div>`
      );
    }).join('');

    const tokenFlags = (cue.exportMeta && cue.exportMeta.tokenFlags) || ['wave', 'fx'];
    const tokenList = [
      { id: 'wave', label: 'Wave' },
      { id: 'bit',  label: 'Bit/Hz' },
      { id: 'fx',   label: 'FX' },
      { id: 'mut8', label: 'Mut8' },
      { id: 'cap',  label: 'Cap' }
    ];
    const tokenChecksHtml = tokenList.map(t =>
      `<label class="tok-chk"><input type="checkbox" data-sfx-tok="${t.id}" ${tokenFlags.includes(t.id) ? 'checked' : ''} /> ${t.label}</label>`
    ).join('');

    const bankCueIds = Object.keys(bank.cues || {});
    const savedSfxList = PRESET_IO.listSetups('sfx_cue');

    ui.container.innerHTML =
      // 1. COLLAPSIBLE: TOP WAVEFORM VIEWER + PLAYBACK BAR
      `<details class="studio-card" data-sfx-card="waveform" ${oc.waveform ? 'open' : ''}>` +
        `<summary class="card-title-row">` +
          `<span class="title-cyan">WAVEFORM VIEWER</span>` +
          `<span class="btn-row">` +
            `<span id="sfxWaveMeta" class="mini-badge">READY</span>` +
            `<span class="card-caret">▾</span>` +
          `</span>` +
        `</summary>` +
        `<canvas id="sfxWaveformCanvas" class="waveform-canvas" width="320" height="84"></canvas>` +
        `<div class="btn-row mt-1">` +
          `<button type="button" id="sfxPlayBtn" class="btn-neon-yellow flex-1">▶ PLAY SFX</button>` +
          (shock.enabled ? `<button type="button" id="sfxPlayChainBtn" class="btn-neon-cyan" title="Preview 35% Shock Chain Arc pitch stepping">⚡ ARC</button>` : '') +
          `<button type="button" id="sfxRandomBtn" class="btn-dark" title="Randomize SFX parameters">RND</button>` +
          `<button type="button" id="sfxMut8Btn" class="btn-neon-pink" title="Mut8 subtle cyberpunk variation">MUT8</button>` +
        `</div>` +
      `</details>` +

      // 2. COLLAPSIBLE: WAV DROPZONE & 8-BIT GAME FORMAT CONVERTER
      `<details class="studio-card" data-sfx-card="wavConvert" ${oc.wavConvert ? 'open' : ''}>` +
        `<summary class="card-title-row">` +
          `<span class="title-yellow">WAV → 8-BIT CONVERTER</span>` +
          `<span class="card-caret">▾</span>` +
        `</summary>` +
        `<div class="stack-xs mt-1">` +
          `<div class="btn-row">` +
            `<span class="ctrl-lbl">Source:</span>` +
            `<select id="sfxSourceModeSel" class="mini-select flex-1">` +
              `<option value="synth" ${cue.sourceMode === 'synth' ? 'selected' : ''}>Synth Only</option>` +
              `<option value="wav_import" ${cue.sourceMode === 'wav_import' ? 'selected' : ''}>WAV Only</option>` +
              `<option value="hybrid" ${cue.sourceMode === 'hybrid' ? 'selected' : ''}>Hybrid (WAV+Synth)</option>` +
            `</select>` +
          `</div>` +
          `<div id="sfxWavDropzone" class="dropzone">` +
            `<span>${wf ? `WAV: ${escapeAttr(wf.origFilename)} (${wf.durationMs || 0}ms)` : 'Drop .WAV here or click to convert for game'}</span>` +
            `<input id="sfxWavFileInput" type="file" accept=".wav,audio/*" class="hidden" />` +
          `</div>` +
          (wf ? (
            `<div class="grid-2 mt-1">` +
              `<label class="mini-field">Bits<select id="sfxWavBits" class="mini-select"><option value="8" ${wf.bitDepth === 8 ? 'selected' : ''}>8-Bit</option><option value="16" ${wf.bitDepth === 16 ? 'selected' : ''}>16-Bit</option></select></label>` +
              `<label class="mini-field">Rate<select id="sfxWavRate" class="mini-select"><option value="11025" ${wf.targetRate === 11025 ? 'selected' : ''}>11 kHz</option><option value="22050" ${wf.targetRate === 22050 ? 'selected' : ''}>22 kHz</option><option value="44100" ${wf.targetRate === 44100 ? 'selected' : ''}>44 kHz</option></select></label>` +
            `</div>` +
            sliderRowHtml('wfTrimStart', 'Trim In', 0, Math.max(50, maxWavMs - 20), 5, wf.trimStartMs || 0, 'ms') +
            sliderRowHtml('wfTrimEnd', 'Trim Out', 20, Math.max(50, maxWavMs), 5, wf.trimEndMs || maxWavMs, 'ms') +
            `<div class="btn-row mt-1">` +
              `<label class="tok-chk"><input type="checkbox" id="sfxWavNormChk" ${wf.normalize !== false ? 'checked' : ''} /> Normalize</label>` +
              `<button type="button" id="sfxClearWavBtn" class="btn-dark tiny">Clear WAV</button>` +
            `</div>`
          ) : '') +
        `</div>` +
      `</details>` +

      // 3. COLLAPSIBLE: SFX PRESETS & BANK CUES
      `<details class="studio-card" data-sfx-card="presetBank" ${oc.presetBank ? 'open' : ''}>` +
        `<summary class="card-title-row"><span class="title-cyan">PRESET &amp; CUE BANK (${bankCueIds.length})</span><span class="card-caret">▾</span></summary>` +
        `<div class="stack-sm mt-1">` +
          `<select id="sfxPresetSelect" class="full-select"><option value="">-- Load Night City SFX Preset --</option>${presetGroups}</select>` +
          `<div class="grid-2">` +
            `<label class="mini-field">Cue ID<input id="sfxCueIdInput" type="text" class="mini-input" value="${escapeAttr(cue.cueId || '')}" /></label>` +
            `<label class="mini-field">Category<select id="sfxCatSelect" class="mini-select">` +
              SFX_P.listCategories().map(c => `<option value="${escapeAttr(c)}" ${cue.category === c ? 'selected' : ''}>${escapeAttr(c.toUpperCase())}</option>`).join('') +
            `</select></label>` +
          `</div>` +
          `<div class="btn-row">` +
            `<button type="button" id="sfxAddToBankBtn" class="btn-neon-green flex-1">+ Save Cue to Bank</button>` +
            `<select id="sfxBankCueSelect" class="mini-select flex-1"><option value="">Bank Cues (${bankCueIds.length})</option>` +
              bankCueIds.map(id => `<option value="${escapeAttr(id)}" ${id === cue.cueId ? 'selected' : ''}>${escapeAttr(id)}</option>`).join('') +
            `</select>` +
          `</div>` +
        `</div>` +
      `</details>` +

      // 4. COLLAPSIBLE: SYNTH TRANSIENT & ENVELOPE CONTROLS (Sliders + Textboxes)
      `<details class="studio-card" data-sfx-card="synth" ${oc.synth ? 'open' : ''}>` +
        `<summary class="card-title-row"><span class="title-yellow">8-BIT TRANSIENT SYNTH</span><span class="card-caret">▾</span></summary>` +
        `<div class="stack-xs mt-1">` +
          `<div class="grid-2">` +
            `<label class="mini-field">Wave<select id="sfxWaveSel" class="mini-select">` +
              S.SYNTH_WAVES.map(w => `<option value="${w}" ${env.wave === w ? 'selected' : ''}>${w.toUpperCase()}</option>`).join('') +
            `</select></label>` +
            `<label class="mini-field">Sub Layer<select id="sfxSubWaveSel" class="mini-select">` +
              ['none', 'triangle', 'noise', 'square', 'saw'].map(w => `<option value="${w}" ${env.subLayerWave === w ? 'selected' : ''}>${w.toUpperCase()}</option>`).join('') +
            `</select></label>` +
          `</div>` +
          sliderRowHtml('gain', 'Gain', 0.05, 1.2, 0.01, cue.gain, '') +
          sliderRowHtml('duty', 'Duty', 0.125, 0.75, 0.125, env.duty || 0.5, '') +
          sliderRowHtml('pitchStartHz', 'Pitch A', 30, 5000, 10, env.pitchStartHz, 'Hz') +
          sliderRowHtml('pitchEndHz', 'Pitch B', 24, 4000, 10, env.pitchEndHz, 'Hz') +
          sliderRowHtml('attackMs', 'Attack', 1, 250, 1, env.attackMs, 'ms') +
          sliderRowHtml('decayMs', 'Decay', 15, 900, 5, env.decayMs, 'ms') +
          sliderRowHtml('sustain', 'Sustain', 0.02, 1.0, 0.01, env.sustain, '') +
          sliderRowHtml('releaseMs', 'Release', 15, 800, 5, env.releaseMs, 'ms') +
          sliderRowHtml('fmDepth', 'FM Grit', 0, 2200, 10, env.fmDepth || 0, '') +
          sliderRowHtml('fmFreqHz', 'FM Freq', 0, 1200, 5, env.fmFreqHz || 0, 'Hz') +
          sliderRowHtml('subLayerMix', 'Sub Mix', 0, 1, 0.05, env.subLayerMix != null ? env.subLayerMix : 0.35, '') +
        `</div>` +
      `</details>` +

      // 5. COLLAPSIBLE: MUT8 VARIATIONS & SHOCK 35% CHAIN ARC HOOK
      `<details class="studio-card" data-sfx-card="mut8Shock" ${oc.mut8Shock ? 'open' : ''}>` +
        `<summary class="card-title-row"><span class="title-pink">MUT8 POOLS &amp; SHOCK ARC HOOK</span><span class="card-caret">▾</span></summary>` +
        `<div class="stack-xs mt-1">` +
          `<div class="btn-row">` +
            `<label class="tok-chk"><input type="checkbox" id="sfxMut8EnableChk" ${mut.enabled ? 'checked' : ''} /> Enable Mut8 Variations</label>` +
            `<select id="sfxMut8ModeSel" class="mini-select"><option value="round_robin" ${mut.mode === 'round_robin' ? 'selected' : ''}>Round-Robin</option><option value="random" ${mut.mode === 'random' ? 'selected' : ''}>Random</option></select>` +
          `</div>` +
          sliderRowHtml('mut8Count', 'Takes', 2, 8, 1, mut.count || 4, '') +
          sliderRowHtml('mut8Pitch', 'Pitch±', 0, 180, 5, mut.pitchJitterCents || 35, 'ct') +
          sliderRowHtml('mut8Filter', 'Filter±', 0, 1200, 20, mut.filterJitterHz || 250, 'Hz') +
          `<div class="divider"></div>` +
          `<label class="tok-chk"><input type="checkbox" id="sfxShockEnableChk" ${shock.enabled ? 'checked' : ''} /> Shock 35% Chain Arc Pitch Step</label>` +
          sliderRowHtml('shockSemi', 'Step', -12, 12, 1, shock.pitchStepSemitones != null ? shock.pitchStepSemitones : 2, 'st') +
          sliderRowHtml('shockMax', 'Hops', 1, 6, 1, shock.maxChains || 5, '') +
        `</div>` +
      `</details>` +

      // 6. COLLAPSIBLE: SFX EFFECTS MODULE (Checkboxes + Mix + Integer Count)
      `<details class="studio-card" data-sfx-card="fx" ${oc.fx ? 'open' : ''}>` +
        `<summary class="card-title-row"><span class="title-cyan">SFX EFFECTS (MIX % &amp; COUNT)</span><span class="card-caret">▾</span></summary>` +
        `<div class="stack-xs mt-1">${fxRowsHtml}</div>` +
      `</details>` +

      // 7. COLLAPSIBLE: LOCAL SFX SETUPS & EXPORT BAR (Game JSON + WAV + Send to Game)
      `<details class="studio-card" data-sfx-card="exportSave" ${oc.exportSave ? 'open' : ''}>` +
        `<summary class="card-title-row">` +
          `<span class="title-yellow">SFX EXPORT (GAME + .WAV)</span>` +
          `<span class="btn-row">` +
            `<button type="button" id="sfxRollNameBtn" class="btn-dark tiny" title="Roll random Cyberpunk Library name">Roll Name</button>` +
            `<span class="card-caret">▾</span>` +
          `</span>` +
        `</summary>` +
        `<div class="stack-xs mt-1">` +
          `<input id="sfxExportSlugInput" type="text" class="full-input" placeholder="Preset slug (blank = Cyberpunk Name Library)" value="${escapeAttr((cue.exportMeta && cue.exportMeta.presetSlug) || '')}" />` +
          `<div class="tok-wrap">${tokenChecksHtml}</div>` +
          `<div class="export-preview-line">File: <strong id="sfxExportPreview"></strong></div>` +
          `<div class="grid-2">` +
            `<button type="button" id="sfxExportJsonBtn" class="btn-neon-yellow">Game Cue (.JSON)</button>` +
            `<button type="button" id="sfxExportWavBtn" class="btn-neon-pink">Export (.WAV)</button>` +
          `</div>` +
          `<div class="grid-2">` +
            `<button type="button" id="sfxExportBankBtn" class="btn-dark">Full Bank (.JSON)</button>` +
            `<button type="button" id="sfxSendGameBtn" class="btn-neon-cyan">Test in Game</button>` +
          `</div>` +
          `<div class="divider"></div>` +
          `<div class="btn-row">` +
            `<select id="sfxSavedSetupSel" class="mini-select flex-1"><option value="">-- Saved SFX Setups (${savedSfxList.length}) --</option>` +
              savedSfxList.map(n => `<option value="${escapeAttr(n)}">${escapeAttr(n)}</option>`).join('') +
            `</select>` +
            `<button type="button" id="sfxSaveLocalBtn" class="btn-neon-green tiny">Save</button>` +
            `<button type="button" id="sfxLoadLocalBtn" class="btn-dark tiny">Load</button>` +
            `<button type="button" id="sfxDelLocalBtn" class="btn-dark tiny danger">✕</button>` +
          `</div>` +
        `</div>` +
      `</details>`;

    bindEvents();
    updateExportPreview();
    drawWaveformCanvas();
    refreshStaticWaveform();
  }

  function applyParamBinding(key, rawVal) {
    const cue = ui.getCue ? ui.getCue() : null;
    if (!cue) return;
    const v = parseFloat(rawVal);
    if (Number.isNaN(v)) return;

    if (key === 'gain') cue.gain = S.clamp(v, 0.05, 1.2);
    else if (key === 'wfTrimStart' && cue.waveformImport) { cue.waveformImport.trimStartMs = Math.round(v); reprocessUploadedWav(); return; }
    else if (key === 'wfTrimEnd' && cue.waveformImport) { cue.waveformImport.trimEndMs = Math.round(v); reprocessUploadedWav(); return; }
    else if (key === 'mut8Count') cue.mut8Variants.count = S.clamp(Math.round(v), 2, 8);
    else if (key === 'mut8Pitch') cue.mut8Variants.pitchJitterCents = S.clamp(Math.round(v), 0, 180);
    else if (key === 'mut8Filter') cue.mut8Variants.filterJitterHz = S.clamp(Math.round(v), 0, 1200);
    else if (key === 'shockSemi') cue.reactiveHooks.shockChain.pitchStepSemitones = S.clamp(Math.round(v), -12, 12);
    else if (key === 'shockMax') cue.reactiveHooks.shockChain.maxChains = S.clamp(Math.round(v), 1, 6);
    else if (Object.prototype.hasOwnProperty.call(cue.synthEnvelope, key)) {
      cue.synthEnvelope[key] = v;
    }

    updateExportPreview();
    refreshStaticWaveform();
  }

  function bindEvents() {
    const root = ui.container;
    if (!root) return;
    const bank = ui.getBank();
    const cue = ui.getCue();

    // Persist collapsible module open/closed state across all re-renders
    root.querySelectorAll('details[data-sfx-card]').forEach(det => {
      det.addEventListener('toggle', () => {
        const key = det.dataset.sfxCard;
        ui.openCards[key] = det.open;
        persistCardStates(ui.openCards);
        if (key === 'waveform' && det.open) {
          drawWaveformCanvas();
        }
      });
    });

    // Play / Arc / Random / Mut8
    root.querySelector('#sfxPlayBtn')?.addEventListener('click', () => {
      ENG.playSfxCue(cue);
      startScopeAnimation(Math.max(550, ui.staticDurationMs + 250));
    });
    root.querySelector('#sfxPlayChainBtn')?.addEventListener('click', () => {
      ENG.playSfxCue(cue, { previewShockChain: true, chainHops: 4 });
      startScopeAnimation(1200);
    });
    root.querySelector('#sfxRandomBtn')?.addEventListener('click', () => {
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      SFX_P.randomizeCue(cue);
      render();
      ENG.playSfxCue(cue);
      startScopeAnimation(700);
    });
    root.querySelector('#sfxMut8Btn')?.addEventListener('click', () => {
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      SFX_P.mutateCue(cue, 0.35);
      render();
      ENG.playSfxCue(cue);
      startScopeAnimation(700);
    });

    // WAV Dropzone & File Input
    const dz = root.querySelector('#sfxWavDropzone');
    const wavInput = root.querySelector('#sfxWavFileInput');
    dz?.addEventListener('click', () => wavInput && wavInput.click());
    dz?.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drag-over'); });
    dz?.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
    dz?.addEventListener('drop', e => {
      e.preventDefault();
      dz.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleWavFile(e.dataTransfer.files[0]);
      }
    });
    wavInput?.addEventListener('change', e => {
      if (e.target.files && e.target.files[0]) handleWavFile(e.target.files[0]);
      e.target.value = '';
    });

    root.querySelector('#sfxSourceModeSel')?.addEventListener('change', e => {
      cue.sourceMode = e.target.value;
      render();
    });
    root.querySelector('#sfxWavBits')?.addEventListener('change', e => {
      if (cue.waveformImport) { cue.waveformImport.bitDepth = parseInt(e.target.value, 10); reprocessUploadedWav(); }
    });
    root.querySelector('#sfxWavRate')?.addEventListener('change', e => {
      if (cue.waveformImport) { cue.waveformImport.targetRate = parseInt(e.target.value, 10); reprocessUploadedWav(); }
    });
    root.querySelector('#sfxWavNormChk')?.addEventListener('change', e => {
      if (cue.waveformImport) { cue.waveformImport.normalize = e.target.checked; reprocessUploadedWav(); }
    });
    root.querySelector('#sfxClearWavBtn')?.addEventListener('click', () => {
      ui.rawUploadedAudioBuffer = null;
      ui.rawUploadedFilename = '';
      cue.waveformImport = null;
      cue.sourceMode = 'synth';
      render();
    });

    // Presets & Bank Cues
    root.querySelector('#sfxPresetSelect')?.addEventListener('change', e => {
      if (!e.target.value) return;
      if (ui.onBeforeEdit) ui.onBeforeEdit();
      SFX_P.applyPresetToCue(cue, e.target.value);
      render();
      ENG.playSfxCue(cue);
      startScopeAnimation(800);
    });
    root.querySelector('#sfxCueIdInput')?.addEventListener('input', e => {
      cue.cueId = S.sanitizeSlug(e.target.value).replace(/-/g, '_') || 'sfx_cue';
    });
    root.querySelector('#sfxCatSelect')?.addEventListener('change', e => {
      cue.category = e.target.value;
    });
    root.querySelector('#sfxAddToBankBtn')?.addEventListener('click', () => {
      const id = cue.cueId || S.rollCyberpunkName().replace(/-/g, '_');
      bank.cues[id] = JSON.parse(JSON.stringify(cue));
      S.showToast(`Saved cue "${id}" into SFX Bank`);
      render();
    });
    root.querySelector('#sfxBankCueSelect')?.addEventListener('change', e => {
      const id = e.target.value;
      if (id && bank.cues[id] && ui.setCue) {
        ui.setCue(JSON.parse(JSON.stringify(bank.cues[id])));
        render();
        ENG.playSfxCue(ui.getCue());
        startScopeAnimation(700);
      }
    });

    // Wave / Sub selects
    root.querySelector('#sfxWaveSel')?.addEventListener('change', e => {
      cue.synthEnvelope.wave = e.target.value;
      updateExportPreview();
      refreshStaticWaveform();
    });
    root.querySelector('#sfxSubWaveSel')?.addEventListener('change', e => {
      cue.synthEnvelope.subLayerWave = e.target.value;
      refreshStaticWaveform();
    });

    // Bidirectional Sliders + Numeric Textboxes
    root.querySelectorAll('[data-sfx-bind]').forEach(el => {
      el.addEventListener('input', e => {
        const key = el.dataset.sfxBind;
        const val = e.target.value;
        root.querySelectorAll(`[data-sfx-bind="${key}"]`).forEach(peer => {
          if (peer !== e.target) peer.value = val;
        });
        applyParamBinding(key, val);
      });
    });

    // Mut8 & Shock checkboxes
    root.querySelector('#sfxMut8EnableChk')?.addEventListener('change', e => {
      cue.mut8Variants.enabled = e.target.checked;
      updateExportPreview();
    });
    root.querySelector('#sfxMut8ModeSel')?.addEventListener('change', e => {
      cue.mut8Variants.mode = e.target.value;
    });
    root.querySelector('#sfxShockEnableChk')?.addEventListener('change', e => {
      cue.reactiveHooks.shockChain.enabled = e.target.checked;
      render();
    });

    // FX Checkboxes, Mix Slider+Textbox, & Integer Count
    root.querySelectorAll('[data-sfx-fx-on]').forEach(chk => {
      chk.addEventListener('change', e => {
        const id = chk.dataset.sfxFxOn;
        if (!cue.fxChain[id]) cue.fxChain[id] = { on: false, amt: 0.3, count: 1 };
        cue.fxChain[id].on = e.target.checked;
        chk.closest('.fx-slot-row')?.classList.toggle('is-on', e.target.checked);
        updateExportPreview();
        refreshStaticWaveform();
      });
    });
    root.querySelectorAll('[data-sfx-fx-amt]').forEach(el => {
      el.addEventListener('input', e => {
        const id = el.dataset.sfxFxAmt;
        const pct = S.clamp(parseInt(e.target.value, 10) || 0, 0, 100);
        root.querySelectorAll(`[data-sfx-fx-amt="${id}"]`).forEach(p => { if (p !== e.target) p.value = pct; });
        if (!cue.fxChain[id]) cue.fxChain[id] = { on: true, amt: pct / 100, count: 1 };
        cue.fxChain[id].amt = pct / 100;
        updateExportPreview();
        refreshStaticWaveform();
      });
    });
    root.querySelectorAll('[data-sfx-fx-cnt]').forEach(el => {
      el.addEventListener('input', e => {
        const id = el.dataset.sfxFxCnt;
        const cnt = S.clamp(parseInt(e.target.value, 10) || 1, 1, 8);
        if (cue.fxChain[id]) cue.fxChain[id].count = cnt;
        updateExportPreview();
        refreshStaticWaveform();
      });
    });

    // Export Slug, Token Flags, Cyberpunk Roll, Exports & Local Setups
    root.querySelector('#sfxExportSlugInput')?.addEventListener('input', e => {
      cue.exportMeta.presetSlug = e.target.value;
      updateExportPreview();
    });
    root.querySelector('#sfxRollNameBtn')?.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      cue.exportMeta.presetSlug = '';
      cue.exportMeta.lockedFallbackName = S.rollCyberpunkName();
      const inp = root.querySelector('#sfxExportSlugInput');
      if (inp) inp.value = '';
      updateExportPreview();
      S.showToast(`Rolled name: ${cue.exportMeta.lockedFallbackName}`);
    });
    root.querySelectorAll('[data-sfx-tok]').forEach(chk => {
      chk.addEventListener('change', () => {
        const flags = [];
        root.querySelectorAll('[data-sfx-tok]:checked').forEach(c => flags.push(c.dataset.sfxTok));
        cue.exportMeta.tokenFlags = flags;
        updateExportPreview();
      });
    });

    root.querySelector('#sfxExportJsonBtn')?.addEventListener('click', () => EXP.exportSfxJson(bank, cue, true));
    root.querySelector('#sfxExportBankBtn')?.addEventListener('click', () => EXP.exportSfxJson(bank, cue, false));
    root.querySelector('#sfxExportWavBtn')?.addEventListener('click', () => EXP.exportSfxWav(bank, cue, {
      previewShockChain: !!(cue.reactiveHooks && cue.reactiveHooks.shockChain && cue.reactiveHooks.shockChain.enabled)
    }));
    root.querySelector('#sfxSendGameBtn')?.addEventListener('click', () => {
      const id = cue.cueId || 'live_sfx';
      bank.cues[id] = JSON.parse(JSON.stringify(cue));
      EXP.sendToLiveGame('sfx', bank, id);
    });

    root.querySelector('#sfxSaveLocalBtn')?.addEventListener('click', () => {
      const name = cue.exportMeta.presetSlug || cue.cueId || S.rollCyberpunkName();
      if (PRESET_IO.saveSetup('sfx_cue', name, cue)) render();
    });
    root.querySelector('#sfxLoadLocalBtn')?.addEventListener('click', () => {
      const sel = root.querySelector('#sfxSavedSetupSel');
      const name = sel && sel.value;
      if (!name) return;
      const loaded = PRESET_IO.loadSetup('sfx_cue', name);
      if (loaded && ui.setCue) {
        if (ui.onBeforeEdit) ui.onBeforeEdit();
        ui.setCue(loaded);
        render();
        ENG.playSfxCue(ui.getCue());
        startScopeAnimation(700);
      }
    });
    root.querySelector('#sfxDelLocalBtn')?.addEventListener('click', () => {
      const sel = root.querySelector('#sfxSavedSetupSel');
      const name = sel && sel.value;
      if (name && PRESET_IO.deleteSetup('sfx_cue', name)) render();
    });
  }

  function init(config) {
    ui.container = config.container;
    ui.getBank = config.getBank;
    ui.getCue = config.getCue;
    ui.setCue = config.setCue;
    ui.onBeforeEdit = config.onBeforeEdit;
    render();
  }

  return {
    init,
    render,
    handleWavFile,
    refreshStaticWaveform
  };
})();
