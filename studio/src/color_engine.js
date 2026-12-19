// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — COLOR & PALETTE ENGINE
// Unifies all 4 color style dropdowns (Core, 20 Warez Demos, 20 Patorjk/TAAG,
// 20 Cyberpunk 2077 Gradients), overlay opacity & blend compositing, 16-color
// quantization/swatch UI, and color lookup for both Image and Text layers.
// Depends on: data/palettes_core.js, data/styles_warez.js,
//             data/styles_patorjk.js, data/styles_gradients.js, src/state.js
// ============================================================================
window.NCS_COLOR = (() => {
  const P = window.NCS_PALETTES;
  const WAREZ = window.NCS_STYLES_WAREZ;
  const PATORJK = window.NCS_STYLES_PATORJK;
  const GRADS = window.NCS_STYLES_GRADIENTS;
  const { $, state, showToast } = window.NCS_STATE;

  /**
   * Category-to-DOM-select mapping for the 4 independent color dropdowns.
   */
  const CATEGORY_MAP = [
    { key: 'core',    selectId: 'colorCoreSelect',    list: P.CORE_STYLES },
    { key: 'warez',   selectId: 'colorWarezSelect',   list: WAREZ.STYLES },
    { key: 'patorjk', selectId: 'colorPatorjkSelect', list: PATORJK.STYLES },
    { key: 'grad',    selectId: 'colorGradSelect',    list: GRADS.STYLES }
  ];

  /**
   * Look up metadata `{ id, name, abbr, category }` for any style id across all
   * 4 catalogs. Defaults to the currently active `state.colorStyle`.
   */
  function getStyleMeta(styleId) {
    const id = styleId || state.colorStyle || 'original';

    const core = P.CORE_STYLES.find(s => s.id === id);
    if (core) return { ...core, category: 'core' };

    const wz = WAREZ.getById(id);
    if (wz) return { ...wz, category: 'warez' };

    const pat = PATORJK.getById(id);
    if (pat) return { ...pat, category: 'patorjk' };

    const gr = GRADS.getById(id);
    if (gr) return { ...gr, category: 'grad' };

    return { id: 'original', name: 'Original Image Colors', abbr: 'cOrg', category: 'core' };
  }

  /**
   * Populate all 4 color category dropdowns from their respective data modules.
   */
  function populateDropdowns() {
    for (const cat of CATEGORY_MAP) {
      const sel = $(cat.selectId);
      if (!sel) continue;
      sel.innerHTML = '';
      for (const item of cat.list) {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = item.name;
        sel.appendChild(opt);
      }
    }
    syncDropdownHighlight();
  }

  /**
   * Visually highlight whichever of the 4 color dropdowns is currently active
   * and ensure its selected value mirrors `state.colorStyle`.
   */
  function syncDropdownHighlight() {
    const meta = getStyleMeta(state.colorStyle);
    state.colorCategory = meta.category;

    for (const cat of CATEGORY_MAP) {
      const sel = $(cat.selectId);
      if (!sel) continue;
      const isActive = cat.key === state.colorCategory;
      sel.classList.toggle('active-cat', isActive);
      if (isActive && sel.value !== meta.id) {
        sel.value = meta.id;
      }
    }
  }

  /**
   * Activate a style from one of the 4 dropdowns and refresh visual highlight.
   */
  function setActiveStyle(category, styleId) {
    const meta = getStyleMeta(styleId);
    state.colorCategory = category || meta.category;
    state.colorStyle = meta.id;
    syncDropdownHighlight();
  }

  /**
   * Resolve the raw style RGB `[r, g, b]` for a given pixel or text cell before
   * overlay opacity/blend compositing.
   */
  function resolveStyleRgb(styleId, r, g, b, col, row, totalW, totalH, shadeTag) {
    const id = styleId || state.colorStyle || 'original';

    if (id === 'original') {
      return [r, g, b];
    }
    if (id === 'solid') {
      const base = P.hexToRgb(state.solidColor || '#00F0FF');
      if (shadeTag === 2) return P.lerpRgb(base, [255, 255, 255], 0.28);
      if (shadeTag === 3) return P.lerpRgb(base, [9, 10, 15], 0.48);
      return base;
    }
    if (id === 'reduced16') {
      return P.nearestColorRgb(r, g, b, state.palette16);
    }
    if (id.startsWith('warez_')) {
      return WAREZ.resolve(id, r, g, b, col, row, totalW, totalH, shadeTag);
    }
    if (id.startsWith('pat_')) {
      return PATORJK.resolve(id, r, g, b, col, row, totalW, totalH, shadeTag);
    }
    if (id.startsWith('grad_')) {
      return GRADS.resolve(id, col, row, totalW, totalH, state.gradAngle, shadeTag);
    }

    return [r, g, b];
  }

  /**
   * Resolve the final color `[r, g, b]` for an Image layer pixel:
   *  1. Evaluates the active color style (Core / Warez / Patorjk / Gradient).
   *  2. Composites over the base image RGB using `colorBlendMode` & `colorOpacity`.
   *  3. Quantizes to `state.palette16` if `reduce16` is checked.
   */
  function resolveImageRgb(r, g, b, col, row, totalW, totalH) {
    const base = [r, g, b];
    let out = base;

    if (state.colorStyle && state.colorStyle !== 'original') {
      const styleRgb = resolveStyleRgb(state.colorStyle, r, g, b, col, row, totalW, totalH, 1);
      out = P.compositeRgb(base, styleRgb, state.colorBlendMode, state.colorOpacity);
    }

    if (state.reduce16) {
      out = P.nearestColorRgb(out[0], out[1], out[2], state.palette16);
    }

    return [
      Math.max(0, Math.min(255, Math.round(out[0]))),
      Math.max(0, Math.min(255, Math.round(out[1]))),
      Math.max(0, Math.min(255, Math.round(out[2])))
    ];
  }

  /**
   * Resolve the color `[r, g, b]` for a Text Module pixel/cell driven directly
   * by the Color, Gradients & 16-Color Palette module.
   * When Core style is `original` (no image-pixel source for standalone text),
   * falls back cleanly to `state.solidColor` (with bevel highlight/shadow tags).
   */
  function resolveTextRgb(localX, localY, boxW, boxH, shadeTag) {
    const baseSolid = P.hexToRgb(state.solidColor || '#00F0FF');
    const activeId = state.colorStyle === 'original' ? 'solid' : state.colorStyle;

    // Provide a slight vertical luminance sweep as base input for luminance-driven
    // styles (like Norton Blue, P31 Green, Thermal, or Reduced 16) on text.
    const v = localY / Math.max(1, boxH - 1);
    const shadeMul = shadeTag === 2 ? 1.18 : (shadeTag === 3 ? 0.55 : (1.05 - v * 0.35));
    const seedR = Math.max(0, Math.min(255, baseSolid[0] * shadeMul));
    const seedG = Math.max(0, Math.min(255, baseSolid[1] * shadeMul));
    const seedB = Math.max(0, Math.min(255, baseSolid[2] * shadeMul));

    let styleRgb = resolveStyleRgb(activeId, seedR, seedG, seedB, localX, localY, boxW, boxH, shadeTag);

    // Respect Color Overlay Opacity & Blend Mode over the solid base when < 100% or blended
    if (activeId !== 'solid' && (state.colorOpacity < 100 || state.colorBlendMode !== 'normal')) {
      styleRgb = P.compositeRgb([seedR, seedG, seedB], styleRgb, state.colorBlendMode, state.colorOpacity);
    }

    if (state.reduce16) {
      styleRgb = P.nearestColorRgb(styleRgb[0], styleRgb[1], styleRgb[2], state.palette16);
    }

    return [
      Math.max(0, Math.min(255, Math.round(styleRgb[0]))),
      Math.max(0, Math.min(255, Math.round(styleRgb[1]))),
      Math.max(0, Math.min(255, Math.round(styleRgb[2])))
    ];
  }

  /**
   * Extract a 16-color median-cut palette from the currently cropped source image.
   */
  function extractPalette(silent = false) {
    state.palette16 = P.extract16FromCanvas(state.sourceCanvas, state.crop, state.palette16);
    renderPaletteSwatches();
    if (!silent) showToast('Extracted 16-color palette');
  }

  /**
   * Load the curated Night City 16 palette into `state.palette16`.
   */
  function loadNightCityPalette(silent = false) {
    state.palette16 = [...P.NIGHT_CITY_16];
    renderPaletteSwatches();
    if (!silent) showToast('Loaded Night City 16 palette');
  }

  /**
   * Render the 16 interactive swatches inside `#paletteSwatches`.
   * - Click: sets Paint FG color (Shift+Click sets Solid Color)
   * - Right-Click: sets Paint BG color and enables opaque Paint BG
   */
  function renderPaletteSwatches(onSolidChange) {
    const box = $('paletteSwatches');
    if (!box) return;
    box.innerHTML = '';

    const list = (state.palette16 && state.palette16.length)
      ? state.palette16
      : P.NIGHT_CITY_16;

    list.forEach(hex => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'w-full aspect-square rounded border border-[#252C40] hover:scale-110 hover:border-[#FCEE0A] transition';
      btn.style.backgroundColor = hex;
      btn.title = `${hex} (Click: Paint FG · Shift+Click: Solid · Right-Click: Paint BG)`;

      btn.addEventListener('click', e => {
        if (e.shiftKey) {
          state.solidColor = hex;
          if ($('solidColorPicker')) $('solidColorPicker').value = hex;
          showToast(`Solid Color: ${hex}`);
          if (typeof onSolidChange === 'function') onSolidChange(hex);
          return;
        }
        state.paintFg = hex;
        if ($('paintFgPicker')) $('paintFgPicker').value = hex;
        showToast(`Paint FG: ${hex}`);
      });

      btn.addEventListener('contextmenu', e => {
        e.preventDefault();
        state.paintBg = hex;
        state.paintBgTrans = false;
        if ($('paintBgPicker')) $('paintBgPicker').value = hex;
        if ($('paintBgTransChk')) $('paintBgTransChk').checked = false;
        showToast(`Paint BG: ${hex}`);
      });

      box.appendChild(btn);
    });
  }

  return {
    CATEGORY_MAP,
    getStyleMeta,
    populateDropdowns,
    syncDropdownHighlight,
    setActiveStyle,
    resolveStyleRgb,
    resolveImageRgb,
    resolveTextRgb,
    extractPalette,
    loadNightCityPalette,
    renderPaletteSwatches
  };
})();