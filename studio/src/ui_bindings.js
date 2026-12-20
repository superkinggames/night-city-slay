// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — UI BINDINGS & BOOT CONTROLLER
// Wires every control, bidirectional slider+textbox pair, dropdown, profile
// action, manifest helper, clipboard paste, drag-and-drop, keyboard shortcut,
// and startup initialization for night-city-slay/studio/.
// Depends on: data/presets.js, data/palettes_core.js, src/state.js,
//             src/color_engine.js, src/text_engine.js, src/crop_module.js,
//             src/placement_module.js, src/exporters.js, src/renderer.js
// ============================================================================
window.NCS_UI = (() => {
  const PRESETS = window.NCS_PRESETS;
  const { $, state, clamp, sanitizeName, showToast, resetToneState, undo, redo, saveProfile, loadProfile, deleteProfile, listProfiles, exportProfileJson, importProfileJson } = window.NCS_STATE;
  const COLOR = window.NCS_COLOR;
  const TEXT = window.NCS_TEXT;
  const CROP = window.NCS_CROP;
  const PLACEMENT = window.NCS_PLACEMENT;
  const EXPORTER = window.NCS_EXPORT;
  const RENDERER = window.NCS_RENDERER;

  /**
   * Populate the Canvas Size Preset dropdown from `PRESETS.CANVAS_PRESETS`.
   */
  function populateCanvasPresets() {
    const sel = $('canvasPresetSelect');
    if (!sel) return;
    sel.innerHTML = '';

    for (const p of PRESETS.CANVAS_PRESETS) {
      const opt = document.createElement('option');
      opt.value = p.value;
      opt.textContent = p.label;
      if (p.value === state.canvasPreset) opt.selected = true;
      sel.appendChild(opt);
    }
  }

  /**
   * Refresh the Studio Style Profiles `<select>` list from localStorage.
   */
  function refreshProfileSelect(selectedName) {
    const sel = $('studioPresetSelect');
    if (!sel) return;
    const names = listProfiles();
    sel.innerHTML = '<option value="">-- Saved Profiles --</option>';
    for (const name of names) {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      if (selectedName && name === selectedName) opt.selected = true;
      sel.appendChild(opt);
    }
  }

  /**
   * Bind a range slider to a numeric text box with clamping and formatting.
   */
  function bindRangePair(sliderId, numId, onChange, parseFn = parseInt, formatFn = v => v) {
    const s = $(sliderId);
    const n = $(numId);
    if (!s || !n) return;

    const min = parseFloat(s.min);
    const max = parseFloat(s.max);

    const apply = raw => {
      let v = parseFn(raw);
      if (Number.isNaN(v)) return;
      v = clamp(v, min, max);
      s.value = v;
      n.value = formatFn(v);
      onChange(v);
    };

    s.addEventListener('input', e => apply(e.target.value));
    n.addEventListener('input', e => apply(e.target.value));
    n.addEventListener('change', e => apply(e.target.value));
  }

  /**
   * Sync every DOM control to reflect `state` (used on boot and after loading a profile).
   */
  function syncAllControlsFromState() {
    if ($('assetNameInput')) $('assetNameInput').value = state.assetName;
    if ($('canvasPresetSelect')) $('canvasPresetSelect').value = state.canvasPreset;
    if ($('tagToneChk')) $('tagToneChk').checked = !!state.tagTone;
    if ($('tagColorChk')) $('tagColorChk').checked = !!state.tagColor;
    if ($('tagTextChk')) $('tagTextChk').checked = !!state.tagText;

    if ($('colsSlider')) $('colsSlider').value = state.cols;
    if ($('colsNum')) $('colsNum').value = state.cols;
    if ($('rowsSlider')) $('rowsSlider').value = state.rows;
    if ($('rowsNum')) $('rowsNum').value = state.rows;
    if ($('lockAspectChk')) $('lockAspectChk').checked = !!state.lockAspect;
    if ($('charAspectSlider')) $('charAspectSlider').value = state.charAspect;
    if ($('charAspectNum')) $('charAspectNum').value = Number(state.charAspect).toFixed(2);
    if ($('customRampInput')) $('customRampInput').value = state.customRamp || '';

    document.querySelectorAll('.mode-btn').forEach(b => {
      const active = b.dataset.mode === state.mode;
      b.className = active
        ? 'mode-btn py-1 rounded bg-[#00F0FF22] border border-[#00F0FF] text-[#00F0FF] font-bold'
        : 'mode-btn py-1 rounded bg-[#090A0F] border border-[#252C40] text-[#8492AE]';
    });

    // Chroma & Crop
    if ($('chromaEnableChk')) $('chromaEnableChk').checked = !!state.chromaEnable;
    if ($('chromaColorPicker')) $('chromaColorPicker').value = state.chromaColor;
    if ($('chromaTolSlider')) $('chromaTolSlider').value = state.chromaTol;
    if ($('chromaTolNum')) $('chromaTolNum').value = state.chromaTol;

    // Tone
    if ($('toneAffectTextChk')) $('toneAffectTextChk').checked = !!state.toneAffectText;
    if ($('brightnessSlider')) $('brightnessSlider').value = state.brightness;
    if ($('brightnessNum')) $('brightnessNum').value = state.brightness;
    if ($('contrastSlider')) $('contrastSlider').value = state.contrast;
    if ($('contrastNum')) $('contrastNum').value = state.contrast;
    if ($('gammaSlider')) $('gammaSlider').value = state.gamma;
    if ($('gammaNum')) $('gammaNum').value = Number(state.gamma).toFixed(1);
    if ($('hueSlider')) $('hueSlider').value = state.hue;
    if ($('hueNum')) $('hueNum').value = state.hue;
    if ($('saturationSlider')) $('saturationSlider').value = state.saturation;
    if ($('saturationNum')) $('saturationNum').value = state.saturation;
    if ($('thresholdEnableChk')) $('thresholdEnableChk').checked = !!state.thresholdEnable;
    if ($('thresholdSlider')) $('thresholdSlider').value = state.threshold;
    if ($('thresholdNum')) $('thresholdNum').value = state.threshold;
    if ($('ditherSelect')) $('ditherSelect').value = state.dither;
    if ($('ditherIntensitySlider')) $('ditherIntensitySlider').value = state.ditherIntensity;
    if ($('ditherIntensityNum')) $('ditherIntensityNum').value = state.ditherIntensity;
    if ($('ditherSeedSlider')) $('ditherSeedSlider').value = state.ditherSeed;
    if ($('ditherSeedNum')) $('ditherSeedNum').value = state.ditherSeed;
    if ($('invertChk')) $('invertChk').checked = !!state.invert;
    if ($('mirrorChk')) $('mirrorChk').checked = !!state.mirror;

    // Color & Palette
    COLOR.syncDropdownHighlight();
    if ($('gradAngleSlider')) $('gradAngleSlider').value = state.gradAngle;
    if ($('gradAngleNum')) $('gradAngleNum').value = state.gradAngle;
    if ($('colorOpacitySlider')) $('colorOpacitySlider').value = state.colorOpacity;
    if ($('colorOpacityNum')) $('colorOpacityNum').value = state.colorOpacity;
    if ($('colorBlendSelect')) $('colorBlendSelect').value = state.colorBlendMode;
    if ($('solidColorPicker')) $('solidColorPicker').value = state.solidColor;
    if ($('reduce16Chk')) $('reduce16Chk').checked = !!state.reduce16;
    COLOR.renderPaletteSwatches(() => RENDERER.render());

    // Text Module
    TEXT.syncFontDropdownHighlight();
    if ($('textEnableChk')) $('textEnableChk').checked = !!state.textEnable;
    if ($('textOnlyChk')) $('textOnlyChk').checked = !!state.textOnly;
    if ($('textContentInput')) $('textContentInput').value = state.textContent;
    if ($('textRenderModeSelect')) $('textRenderModeSelect').value = state.textRenderMode;
    if ($('textFitChk')) $('textFitChk').checked = !!state.textFit;
    if ($('textOutlineChk')) $('textOutlineChk').checked = !!state.textOutline;
    if ($('textShadowChk')) $('textShadowChk').checked = !!state.textShadow;
    if ($('textAlignSelect')) $('textAlignSelect').value = state.textAlign;
    if ($('textVAlignSelect')) $('textVAlignSelect').value = state.textVAlign;
    if ($('textBlendSelect')) $('textBlendSelect').value = state.textBlendMode;
    if ($('textOpacitySlider')) $('textOpacitySlider').value = state.textOpacity;
    if ($('textOpacityNum')) $('textOpacityNum').value = state.textOpacity;
    if ($('textScaleSlider')) $('textScaleSlider').value = state.textScale;
    if ($('textScaleNum')) $('textScaleNum').value = state.textScale;
    if ($('textSpacingSlider')) $('textSpacingSlider').value = state.textSpacing;
    if ($('textSpacingNum')) $('textSpacingNum').value = state.textSpacing;
    if ($('textLineHeightSlider')) $('textLineHeightSlider').value = state.textLineHeight;
    if ($('textLineHeightNum')) $('textLineHeightNum').value = state.textLineHeight;
    if ($('textOffsetXSlider')) $('textOffsetXSlider').value = state.textOffsetX;
    if ($('textOffsetXNum')) $('textOffsetXNum').value = state.textOffsetX;
    if ($('textOffsetYSlider')) $('textOffsetYSlider').value = state.textOffsetY;
    if ($('textOffsetYNum')) $('textOffsetYNum').value = state.textOffsetY;

    // Guides & Viewport
    if ($('toggleBoundsChk')) $('toggleBoundsChk').checked = !!state.showBounds;
    if ($('toggleCrosshairChk')) $('toggleCrosshairChk').checked = !!state.showCrosshair;
    if ($('toggleRulerChk')) $('toggleRulerChk').checked = !!state.showRuler;
    if ($('zoomSlider')) $('zoomSlider').value = state.zoom;
    if ($('zoomNum')) $('zoomNum').value = state.zoom;

    syncPixel11FrameUI();
    CROP.updateUI();
    PLACEMENT.updateUI(true);
    RENDERER.applyFxMode(state.fxMode);
  }

  /**
   * Toggle Pixel 7 frame, Battle Mockup bars, and CRT scanlines cleanly.
   */
  function syncPixel11FrameUI() {
    const frame = $('previewFrame');
    const btn = $('togglePixel11Btn');
    const combatBtn = $('toggleP11CombatBtn');
    const crtBtn = $('toggleP11CrtBtn');
    const topBar = $('p7CombatTop');
    const botBar = $('p7CombatBottom');

    if (frame) {
      frame.classList.toggle('pixel11-frame', !!state.pixel11Frame);
      frame.classList.toggle('crt-on', !!(state.pixel11Frame && state.p11Crt));
    }
    if (btn) {
      btn.textContent = `Pixel 11 XL: ${state.pixel11Frame ? 'ON' : 'OFF'}`;
    }
    if (combatBtn) {
      combatBtn.classList.toggle('hidden', !state.pixel11Frame);
      combatBtn.textContent = `Battle Mockup: ${state.p11CombatMockup ? 'ON' : 'OFF'}`;
    }
    if (crtBtn) {
      crtBtn.classList.toggle('hidden', !state.pixel11Frame);
      crtBtn.textContent = `CRT: ${state.p11Crt ? 'ON' : 'OFF'}`;
    }
    if (topBar) topBar.classList.toggle('hidden', !(state.pixel11Frame && state.p11CombatMockup));
    if (botBar) botBar.classList.toggle('hidden', !(state.pixel11Frame && state.p11CombatMockup));
  }

  /**
   * Load an image File/Blob into `state.sourceCanvas`, reset crop, center-fit
   * inside the current slot, extract 16 colors, and render.
   */
  function loadImageFromFile(file) {
    if (!file || !file.type || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        state.sourceCanvas.width = img.width;
        state.sourceCanvas.height = img.height;
        const ctx = state.sourceCanvas.getContext('2d');
        ctx.clearRect(0, 0, img.width, img.height);
        ctx.drawImage(img, 0, 0);
        state.hasImage = true;

        const cleanTitle = sanitizeName((file.name || 'asset').replace(/\.[^.]+$/, ''));
        state.assetName = cleanTitle;
        if ($('assetNameInput')) $('assetNameInput').value = cleanTitle;

        CROP.resetToFull(true);
        if (state.canvasPreset === 'custom' && state.lockAspect) {
          const imgAspect = state.crop.h / Math.max(1, state.crop.w);
          state.rows = Math.round(clamp(state.cols * imgAspect * state.charAspect, 4, 120));
          if ($('rowsSlider')) $('rowsSlider').value = state.rows;
          if ($('rowsNum')) $('rowsNum').value = state.rows;
        }

        PLACEMENT.centerFit(true);
        PLACEMENT.refreshPreviewThumb(true);
        COLOR.extractPalette(true);
        RENDERER.render();
        showToast(`Loaded ${file.name} (${img.width}×${img.height})`);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  /**
   * Paste an image from the system clipboard (with Ctrl+V fallback hint).
   */
  async function pasteImageFromClipboard() {
    if (!navigator.clipboard || !navigator.clipboard.read) {
      showToast('Press Ctrl+V to paste an image');
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find(t => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          const ext = imgType.split('/')[1] || 'png';
          loadImageFromFile(new File([blob], `pasted_image.${ext}`, { type: imgType }));
          return;
        }
      }
      showToast('No image found in clipboard');
    } catch {
      showToast('Clipboard blocked — press Ctrl+V instead');
    }
  }

  /**
   * Apply a Canvas Size Preset from the dropdown.
   */
  function applyCanvasPreset(val) {
    state.canvasPreset = val;
    const preset = PRESETS.getPresetByValue(val);
    if (!preset || !preset.cols || !preset.rows) {
      EXPORTER.updateExportPreviewUI();
      return;
    }

    state.cols = preset.cols;
    state.rows = preset.rows;
    state.lockAspect = false;
    if ($('lockAspectChk')) $('lockAspectChk').checked = false;
    if ($('colsSlider')) $('colsSlider').value = preset.cols;
    if ($('colsNum')) $('colsNum').value = preset.cols;
    if ($('rowsSlider')) $('rowsSlider').value = preset.rows;
    if ($('rowsNum')) $('rowsNum').value = preset.rows;

    document.querySelectorAll('.preset-col-btn').forEach(b => {
      const active = parseInt(b.dataset.cols, 10) === preset.cols;
      b.className = active
        ? 'preset-col-btn flex-1 text-[10px] py-0.5 rounded bg-[#00F0FF22] border border-[#00F0FF] text-[#00F0FF]'
        : 'preset-col-btn flex-1 text-[10px] py-0.5 rounded bg-[#090A0F] border border-[#252C40] hover:border-[#00F0FF] hover:text-[#00F0FF]';
    });

    PLACEMENT.centerFit(true);
    RENDERER.render();
    showToast(`Preset: ${preset.cols} × ${preset.rows}`);
  }

  /**
   * Bind all DOM event listeners once on boot.
   */
  function bindAllEvents() {
    // Header image actions
    $('fileInput')?.addEventListener('change', e => {
      if (e.target.files && e.target.files[0]) loadImageFromFile(e.target.files[0]);
      e.target.value = '';
    });
    $('pasteImgBtn')?.addEventListener('click', pasteImageFromClipboard);

    // Global Ctrl+V clipboard paste
    window.addEventListener('paste', e => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) loadImageFromFile(file);
          return;
        }
      }
    });

    // Global drag & drop
    window.addEventListener('dragover', e => e.preventDefault());
    window.addEventListener('drop', e => {
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        loadImageFromFile(e.dataTransfer.files[0]);
      }
    });

    // Pixel 7 Frame, Battle Mockup & CRT toggles
    $('togglePixel11Btn')?.addEventListener('click', () => {
      state.pixel11Frame = !state.pixel11Frame;
      if (!state.pixel11Frame) {
        state.p11CombatMockup = false;
        state.p11Crt = false;
      }
      syncPixel11FrameUI();
      RENDERER.render();
    });
    $('toggleP11CombatBtn')?.addEventListener('click', () => {
      state.p11CombatMockup = !state.p11CombatMockup;
      syncPixel11FrameUI();
    });
    $('toggleP11CrtBtn')?.addEventListener('click', () => {
      state.p11Crt = !state.p11Crt;
      syncPixel11FrameUI();
    });

    // Asset Name, Filename Tag Checkboxes & Canvas Preset
    $('assetNameInput')?.addEventListener('input', e => {
      state.assetName = e.target.value;
      EXPORTER.updateExportPreviewUI();
    });
    $('tagToneChk')?.addEventListener('change', e => { state.tagTone = e.target.checked; EXPORTER.updateExportPreviewUI(); });
    $('tagColorChk')?.addEventListener('change', e => { state.tagColor = e.target.checked; EXPORTER.updateExportPreviewUI(); });
    $('tagTextChk')?.addEventListener('change', e => { state.tagText = e.target.checked; EXPORTER.updateExportPreviewUI(); });
    $('canvasPresetSelect')?.addEventListener('change', e => applyCanvasPreset(e.target.value));

    // Manifest helper
    $('manifestFactionSelect')?.addEventListener('change', () => EXPORTER.updateExportPreviewUI());
    $('manifestTierSelect')?.addEventListener('change', () => EXPORTER.updateExportPreviewUI());
    $('copyManifestBtn')?.addEventListener('click', () => EXPORTER.copyManifestEntry());

    // Studio Style Profiles
    $('saveStudioPresetBtn')?.addEventListener('click', () => {
      const name = ($('studioPresetNameInput')?.value || $('studioPresetSelect')?.value || '').trim();
      if (saveProfile(name)) {
        refreshProfileSelect(name);
        if ($('studioPresetNameInput')) $('studioPresetNameInput').value = '';
      }
    });
    $('loadStudioPresetBtn')?.addEventListener('click', () => {
      const name = $('studioPresetSelect')?.value;
      if (name && loadProfile(name)) {
        syncAllControlsFromState();
        RENDERER.render();
      }
    });
    $('deleteStudioPresetBtn')?.addEventListener('click', () => {
      const name = $('studioPresetSelect')?.value;
      if (name && deleteProfile(name)) refreshProfileSelect('');
    });
    $('exportPresetJsonBtn')?.addEventListener('click', () => {
      const name = $('studioPresetNameInput')?.value || $('studioPresetSelect')?.value || state.assetName;
      exportProfileJson(name);
    });
    $('importPresetJsonInput')?.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      importProfileJson(file, name => {
        refreshProfileSelect(name);
        syncAllControlsFromState();
        RENDERER.render();
      });
      e.target.value = '';
    });

    // Render Mode buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.mode;
        syncAllControlsFromState();
        RENDERER.render();
      });
    });
    $('customRampInput')?.addEventListener('input', e => {
      state.customRamp = e.target.value;
      RENDERER.render();
    });

    // Cols / Rows
    const setCols = v => {
      state.cols = Math.round(clamp(v, 8, 200));
      state.canvasPreset = 'custom';
      if ($('canvasPresetSelect')) $('canvasPresetSelect').value = 'custom';
      if ($('colsSlider')) $('colsSlider').value = state.cols;
      if ($('colsNum')) $('colsNum').value = state.cols;
      if (state.lockAspect && state.hasImage) {
        const imgAspect = state.crop.h / Math.max(1, state.crop.w);
        state.rows = Math.round(clamp(state.cols * imgAspect * state.charAspect, 4, 120));
        if ($('rowsSlider')) $('rowsSlider').value = state.rows;
        if ($('rowsNum')) $('rowsNum').value = state.rows;
      }
      PLACEMENT.centerFit(true);
      RENDERER.render();
    };
    const setRows = v => {
      state.rows = Math.round(clamp(v, 4, 120));
      state.canvasPreset = 'custom';
      if ($('canvasPresetSelect')) $('canvasPresetSelect').value = 'custom';
      if ($('rowsSlider')) $('rowsSlider').value = state.rows;
      if ($('rowsNum')) $('rowsNum').value = state.rows;
      PLACEMENT.centerFit(true);
      RENDERER.render();
    };
    $('colsSlider')?.addEventListener('input', e => setCols(e.target.value));
    $('colsNum')?.addEventListener('change', e => setCols(e.target.value));
    $('rowsSlider')?.addEventListener('input', e => setRows(e.target.value));
    $('rowsNum')?.addEventListener('change', e => setRows(e.target.value));
    document.querySelectorAll('.preset-col-btn').forEach(b => b.addEventListener('click', () => setCols(b.dataset.cols)));
    $('lockAspectChk')?.addEventListener('change', e => { state.lockAspect = e.target.checked; });
    bindRangePair('charAspectSlider', 'charAspectNum', v => {
      state.charAspect = v;
      PLACEMENT.centerFit(true);
      RENDERER.render();
    }, parseFloat, v => v.toFixed(2));

    // Crop & Trim controls
    ['cropX', 'cropY', 'cropW', 'cropH'].forEach(id => {
      $(id)?.addEventListener('change', () => CROP.applyManualInputs());
    });
    bindRangePair('cropZoomSlider', 'cropZoomNum', v => CROP.setZoom(v));
    $('cropZoomOutBtn')?.addEventListener('click', () => CROP.setZoom(state.cropZoom - 25));
    $('cropZoomInBtn')?.addEventListener('click', () => CROP.setZoom(state.cropZoom + 25));
    $('cropZoomFitBtn')?.addEventListener('click', () => CROP.fitZoom());
    $('trimTransparentBtn')?.addEventListener('click', () => CROP.trimTransparent());
    $('trimSolidBtn')?.addEventListener('click', () => CROP.trimSolidEdge());
    $('matchAspectCropBtn')?.addEventListener('click', () => CROP.matchCanvasAspect());
    $('resetCropBtn')?.addEventListener('click', () => CROP.resetToFull(false));
    $('chromaEnableChk')?.addEventListener('change', e => { state.chromaEnable = e.target.checked; RENDERER.render(); });
    $('chromaColorPicker')?.addEventListener('input', e => { state.chromaColor = e.target.value; RENDERER.render(); });
    $('chromaSampleCornerBtn')?.addEventListener('click', () => CROP.sampleCornerChroma());
    bindRangePair('chromaTolSlider', 'chromaTolNum', v => { state.chromaTol = v; RENDERER.render(); });

    // Placement & Transform controls
    $('rotateLeftBtn')?.addEventListener('click', () => PLACEMENT.rotateBy(-90));
    $('rotateRightBtn')?.addEventListener('click', () => PLACEMENT.rotateBy(90));
    $('flipHBtn')?.addEventListener('click', () => PLACEMENT.toggleFlipH());
    $('flipVBtn')?.addEventListener('click', () => PLACEMENT.toggleFlipV());
    bindRangePair('placementAngleSlider', 'placementAngleNum', v => PLACEMENT.setAngle(v));
    $('resetAngleBtn')?.addEventListener('click', () => PLACEMENT.resetAngle());
    $('centerFitPlacementBtn')?.addEventListener('click', () => PLACEMENT.centerFit(false));
    $('fitWidthPlacementBtn')?.addEventListener('click', () => PLACEMENT.fitWidth());
    $('fitHeightPlacementBtn')?.addEventListener('click', () => PLACEMENT.fitHeight());
    $('fillCanvasPlacementBtn')?.addEventListener('click', () => PLACEMENT.fillCanvas());
    $('placementScaleUpBtn')?.addEventListener('click', () => PLACEMENT.scaleUp(10));
    $('placementScaleDownBtn')?.addEventListener('click', () => PLACEMENT.scaleDown(10));

    // Text Module (2 Font Dropdowns + Render Modes)
    $('textEnableChk')?.addEventListener('change', e => { state.textEnable = e.target.checked; RENDERER.render(); });
    $('textOnlyChk')?.addEventListener('change', e => {
      state.textOnly = e.target.checked;
      if (state.textOnly && !state.textEnable) {
        state.textEnable = true;
        if ($('textEnableChk')) $('textEnableChk').checked = true;
      }
      RENDERER.render();
    });
    $('textContentInput')?.addEventListener('input', e => {
      state.textContent = e.target.value;
      if (!state.textEnable && state.textContent.trim()) {
        state.textEnable = true;
        if ($('textEnableChk')) $('textEnableChk').checked = true;
      }
      RENDERER.render();
    });
    $('textFontWarezSelect')?.addEventListener('change', e => {
      TEXT.setActiveFont('warez', e.target.value);
      RENDERER.render();
    });
    $('textFontTaagSelect')?.addEventListener('change', e => {
      TEXT.setActiveFont('taag', e.target.value);
      RENDERER.render();
    });
    $('textRenderModeSelect')?.addEventListener('change', e => { state.textRenderMode = e.target.value; RENDERER.render(); });
    $('textFitChk')?.addEventListener('change', e => { state.textFit = e.target.checked; RENDERER.render(); });
    $('textOutlineChk')?.addEventListener('change', e => { state.textOutline = e.target.checked; RENDERER.render(); });
    $('textShadowChk')?.addEventListener('change', e => { state.textShadow = e.target.checked; RENDERER.render(); });
    $('textAlignSelect')?.addEventListener('change', e => { state.textAlign = e.target.value; RENDERER.render(); });
    $('textVAlignSelect')?.addEventListener('change', e => { state.textVAlign = e.target.value; RENDERER.render(); });
    $('textBlendSelect')?.addEventListener('change', e => { state.textBlendMode = e.target.value; RENDERER.render(); });
    bindRangePair('textOpacitySlider', 'textOpacityNum', v => { state.textOpacity = v; RENDERER.render(); });
    bindRangePair('textScaleSlider', 'textScaleNum', v => {
      state.textScale = v;
      if (state.textFit) {
        state.textFit = false;
        if ($('textFitChk')) $('textFitChk').checked = false;
      }
      RENDERER.render();
    });
    bindRangePair('textSpacingSlider', 'textSpacingNum', v => { state.textSpacing = v; RENDERER.render(); });
    bindRangePair('textLineHeightSlider', 'textLineHeightNum', v => { state.textLineHeight = v; RENDERER.render(); });
    bindRangePair('textOffsetXSlider', 'textOffsetXNum', v => { state.textOffsetX = v; RENDERER.render(); });
    bindRangePair('textOffsetYSlider', 'textOffsetYNum', v => { state.textOffsetY = v; RENDERER.render(); });

    // Color & Palette (4 Dropdowns)
    $('colorCoreSelect')?.addEventListener('change', e => { COLOR.setActiveStyle('core', e.target.value); RENDERER.render(); });
    $('colorWarezSelect')?.addEventListener('change', e => { COLOR.setActiveStyle('warez', e.target.value); RENDERER.render(); });
    $('colorPatorjkSelect')?.addEventListener('change', e => { COLOR.setActiveStyle('patorjk', e.target.value); RENDERER.render(); });
    $('colorGradSelect')?.addEventListener('change', e => { COLOR.setActiveStyle('grad', e.target.value); RENDERER.render(); });
    bindRangePair('gradAngleSlider', 'gradAngleNum', v => { state.gradAngle = v; RENDERER.render(); });
    bindRangePair('colorOpacitySlider', 'colorOpacityNum', v => { state.colorOpacity = v; RENDERER.render(); });
    $('colorBlendSelect')?.addEventListener('change', e => { state.colorBlendMode = e.target.value; RENDERER.render(); });
    $('solidColorPicker')?.addEventListener('input', e => { state.solidColor = e.target.value; RENDERER.render(); });
    $('reduce16Chk')?.addEventListener('change', e => { state.reduce16 = e.target.checked; RENDERER.render(); });
    $('extractPaletteBtn')?.addEventListener('click', () => { COLOR.extractPalette(false); RENDERER.render(); });
    $('useNcPaletteBtn')?.addEventListener('click', () => { COLOR.loadNightCityPalette(false); RENDERER.render(); });

    // Tone & Dithering
    $('toneAffectTextChk')?.addEventListener('change', e => { state.toneAffectText = e.target.checked; RENDERER.render(); });
    bindRangePair('brightnessSlider', 'brightnessNum', v => { state.brightness = v; RENDERER.render(); });
    bindRangePair('contrastSlider', 'contrastNum', v => { state.contrast = v; RENDERER.render(); });
    bindRangePair('gammaSlider', 'gammaNum', v => { state.gamma = v; RENDERER.render(); }, parseFloat, v => v.toFixed(1));
    bindRangePair('hueSlider', 'hueNum', v => { state.hue = v; RENDERER.render(); });
    bindRangePair('saturationSlider', 'saturationNum', v => { state.saturation = v; RENDERER.render(); });
    bindRangePair('thresholdSlider', 'thresholdNum', v => { state.threshold = v; RENDERER.render(); });
    $('thresholdEnableChk')?.addEventListener('change', e => { state.thresholdEnable = e.target.checked; RENDERER.render(); });
    $('ditherSelect')?.addEventListener('change', e => { state.dither = e.target.value; RENDERER.render(); });
    bindRangePair('ditherIntensitySlider', 'ditherIntensityNum', v => { state.ditherIntensity = v; RENDERER.render(); });
    bindRangePair('ditherSeedSlider', 'ditherSeedNum', v => { state.ditherSeed = v; RENDERER.render(); });
    $('invertChk')?.addEventListener('change', e => { state.invert = e.target.checked; RENDERER.render(); });
    $('mirrorChk')?.addEventListener('change', e => { state.mirror = e.target.checked; RENDERER.render(); });
    $('resetToneBtn')?.addEventListener('click', () => {
      resetToneState();
      syncAllControlsFromState();
      RENDERER.render();
      showToast('Tone & Dithering reset to default');
    });

    // Guides, FX Simulator & Zoom
    $('toggleBoundsChk')?.addEventListener('change', e => { state.showBounds = e.target.checked; RENDERER.updateGuidesUI(); });
    $('toggleCrosshairChk')?.addEventListener('change', e => { state.showCrosshair = e.target.checked; RENDERER.updateGuidesUI(); });
    $('toggleRulerChk')?.addEventListener('change', e => { state.showRuler = e.target.checked; RENDERER.updateGuidesUI(); });
    $('fxPreviewSelect')?.addEventListener('change', e => { RENDERER.applyFxMode(e.target.value); });
    $('triggerFxBtn')?.addEventListener('click', () => RENDERER.triggerHitFx());
    bindRangePair('zoomSlider', 'zoomNum', v => {
      state.zoom = v;
      RENDERER.renderGridToDom();
    });

    // Paint / Touch-Up Toolbar
    const qg = $('quickGlyphs');
    if (qg) {
      PRESETS.QUICK_GLYPHS.forEach(g => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'w-5 h-5 text-[11px] rounded bg-[#141926] border border-[#252C40] hover:border-[#00F0FF] text-white flex items-center justify-center';
        b.textContent = g === ' ' ? '␣' : g;
        b.addEventListener('click', () => {
          state.paintGlyph = g;
          if ($('paintGlyphInput')) $('paintGlyphInput').value = g;
        });
        qg.appendChild(b);
      });
    }
    const ns = $('paintNeonSwatches');
    if (ns) {
      PRESETS.NEON_QUICK_SWATCHES.forEach(hex => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'w-4 h-4 rounded border border-[#252C40]';
        b.style.backgroundColor = hex;
        b.addEventListener('click', () => {
          state.paintFg = hex;
          if ($('paintFgPicker')) $('paintFgPicker').value = hex;
        });
        ns.appendChild(b);
      });
    }

    $('togglePaintBtn')?.addEventListener('click', () => {
      state.paintMode = !state.paintMode;
      $('togglePaintBtn').textContent = `Paint: ${state.paintMode ? 'ON' : 'OFF'}`;
      $('togglePaintBtn').className = state.paintMode
        ? 'px-2 py-1 text-[10px] font-bold rounded bg-[#FCEE0A] text-[#090A0F] transition'
        : 'px-2 py-1 text-[10px] font-bold rounded border border-[#FCEE0A] text-[#FCEE0A] hover:bg-[#FCEE0A] hover:text-[#090A0F] transition';
      $('paintToolsBar')?.classList.toggle('hidden', !state.paintMode);
      $('asciiOutput')?.classList.toggle('paint-active', state.paintMode);
      RENDERER.applyFxMode(state.paintMode ? 'none' : state.fxMode);
    });

    document.querySelectorAll('.ptool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.paintTool = btn.dataset.ptool;
        document.querySelectorAll('.ptool-btn').forEach(b => {
          b.className = b === btn
            ? 'ptool-btn px-1.5 py-0.5 text-[10px] rounded bg-[#00F0FF] text-[#090A0F] font-bold'
            : 'ptool-btn px-1.5 py-0.5 text-[10px] rounded bg-[#141926] border border-[#252C40] text-[#8492AE]';
        });
      });
    });

    $('paintGlyphInput')?.addEventListener('input', e => { state.paintGlyph = e.target.value || ' '; });
    $('paintFgPicker')?.addEventListener('input', e => { state.paintFg = e.target.value; });
    $('paintBgPicker')?.addEventListener('input', e => {
      state.paintBg = e.target.value;
      state.paintBgTrans = false;
      if ($('paintBgTransChk')) $('paintBgTransChk').checked = false;
    });
    $('paintBgTransChk')?.addEventListener('change', e => { state.paintBgTrans = e.target.checked; });

    $('undoPaintBtn')?.addEventListener('click', () => { if (undo()) RENDERER.renderGridToDom(); });
    $('clearCloneBtn')?.addEventListener('click', () => RENDERER.clearCloneStamp());
    $('redoPaintBtn')?.addEventListener('click', () => { if (redo()) RENDERER.renderGridToDom(); });

    // Keyboard shortcuts: Arrow-key placement nudge (when not painting) & Undo/Redo in Paint Mode
    window.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (!state.paintMode && state.hasImage && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const step = e.shiftKey ? 4 : 1;
        if (e.key === 'ArrowLeft') { e.preventDefault(); PLACEMENT.nudgeBy(-step, 0, true); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); PLACEMENT.nudgeBy(step, 0, true); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); PLACEMENT.nudgeBy(0, -step, true); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); PLACEMENT.nudgeBy(0, step, true); return; }
      }

      if (!state.paintMode) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (redo()) RENDERER.renderGridToDom();
        } else {
          if (undo()) RENDERER.renderGridToDom();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        if (redo()) RENDERER.renderGridToDom();
      }
    });

    // Streamlined Exports (Game .JSON, Game .HTML, .PNG + Live Studio -> Game Bridge)
    $('sendToGameBtn')?.addEventListener('click', () => EXPORTER.sendToLiveGame());
    $('exportJsonBtn')?.addEventListener('click', () => EXPORTER.exportJson());
    $('exportHtmlBtn')?.addEventListener('click', () => EXPORTER.exportHtml());
    $('exportPngBtn')?.addEventListener('click', () => EXPORTER.exportPng());
  }

  /**
   * Boot sequence: populate catalogs, initialize modules, bind events, render.
   */
  function boot() {
    populateCanvasPresets();
    COLOR.populateDropdowns();
    TEXT.populateFontDropdowns();
    refreshProfileSelect('');

    CROP.init(refit => {
      if (refit) PLACEMENT.centerFit(true);
      else PLACEMENT.updateUI(true);
      RENDERER.render();
    });

    PLACEMENT.init(() => {
      RENDERER.render();
    });

    RENDERER.initPaintCanvasEvents();
    bindAllEvents();
    syncAllControlsFromState();
    RENDERER.render();
    if (EXPORTER.loadLiveManifest) EXPORTER.loadLiveManifest();
  }

  return { boot, syncAllControlsFromState, loadImageFromFile };
})();

window.addEventListener('DOMContentLoaded', () => {
  if (window.NCS_UI && typeof window.NCS_UI.boot === 'function') {
    window.NCS_UI.boot();
  }
});