// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — TEXT OVERLAY ENGINE
// Drives both font dropdowns (20 Warez + 20 TAAG), applies Outline & Shadow
// modifiers, supports 7 text render modes (Font Native, Half Blocks, Blocks,
// Braille, Standard ASCII, Detailed 70, Line Art), pulls colors from
// NCS_COLOR, optionally passes through NCS_TONE (Tone/Dither/Weathering),
// and composites onto the main character grid using standard blend modes.
// Depends on: data/presets.js, data/palettes_core.js, data/fonts_warez.js,
//             data/fonts_taag.js, src/state.js, src/tone_dither.js,
//             src/color_engine.js
// ============================================================================
window.NCS_TEXT = (() => {
  const PRESETS = window.NCS_PRESETS;
  const P = window.NCS_PALETTES;
  const WAREZ_FONTS = window.NCS_FONTS_WAREZ;
  const TAAG_FONTS = window.NCS_FONTS_TAAG;
  const { $, state } = window.NCS_STATE;
  const TONE = window.NCS_TONE;
  const COLOR = window.NCS_COLOR;

  const DEFAULT_BG_RGB = P.hexToRgb('#090A0F');

  /**
   * Look up the active (or specified) font definition across both Warez and TAAG catalogs.
   * Always returns `{ id, name, abbr, group, ... }`.
   */
  function getActiveFontDef(fontId) {
    const id = fontId || state.textFont || 'aardvark';
    const wf = WAREZ_FONTS.getById(id);
    if (wf) return { ...wf, group: 'warez' };
    const tf = TAAG_FONTS.getById(id);
    if (tf) return { ...tf, group: 'taag' };
    return { ...WAREZ_FONTS.FONTS[0], group: 'warez' };
  }

  /**
   * Populate the two independent font dropdowns (20 Warez + 20 TAAG).
   */
  function populateFontDropdowns() {
    const wSel = $('textFontWarezSelect');
    if (wSel) {
      wSel.innerHTML = '';
      for (const f of WAREZ_FONTS.FONTS) {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = f.name;
        wSel.appendChild(opt);
      }
    }

    const tSel = $('textFontTaagSelect');
    if (tSel) {
      tSel.innerHTML = '';
      for (const f of TAAG_FONTS.FONTS) {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = f.name;
        tSel.appendChild(opt);
      }
    }

    syncFontDropdownHighlight();
  }

  /**
   * Highlight whichever font dropdown (Warez or TAAG) owns `state.textFont`.
   */
  function syncFontDropdownHighlight() {
    const def = getActiveFontDef(state.textFont);
    state.textFontGroup = def.group;

    const wSel = $('textFontWarezSelect');
    const tSel = $('textFontTaagSelect');
    if (wSel) {
      const isW = def.group === 'warez';
      wSel.classList.toggle('active-font', isW);
      if (isW && wSel.value !== def.id) wSel.value = def.id;
    }
    if (tSel) {
      const isT = def.group === 'taag';
      tSel.classList.toggle('active-font', isT);
      if (isT && tSel.value !== def.id) tSel.value = def.id;
    }
  }

  /**
   * Activate a font from either dropdown.
   */
  function setActiveFont(group, fontId) {
    const def = getActiveFontDef(fontId);
    state.textFontGroup = group || def.group;
    state.textFont = def.id;
    syncFontDropdownHighlight();
  }

  // --------------------------------------------------------------------------
  // SURFACE POST-PROCESSORS (OUTLINE, DROP SHADOW & PIXEL RASTERIZATION)
  // --------------------------------------------------------------------------

  /**
   * Add a 1-unit Outline (tag 4) and/or Drop-Shadow (tag 3) onto a pixel surface.
   */
  function decoratePixelSurface(surf, addOutline, addShadow) {
    if (!addOutline && !addShadow) return surf;
    const padL = addOutline ? 1 : 0;
    const padT = addOutline ? 1 : 0;
    const padR = (addOutline ? 1 : 0) + (addShadow ? 1 : 0);
    const padB = (addOutline ? 1 : 0) + (addShadow ? 1 : 0);

    const w = surf.w + padL + padR;
    const h = surf.h + padT + padB;
    const pixels = Array.from({ length: h }, () => new Uint8Array(w));

    // Copy original body pixels
    for (let y = 0; y < surf.h; y++) {
      for (let x = 0; x < surf.w; x++) {
        pixels[y + padT][x + padL] = surf.pixels[y][x];
      }
    }

    // Apply 4-neighbor outline rim around lit body pixels
    if (addOutline) {
      const baseSnap = pixels.map(row => new Uint8Array(row));
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (baseSnap[y][x] !== 0) continue;
          for (let di = 0; di < dirs.length; di++) {
            const nx = x + dirs[di][0];
            const ny = y + dirs[di][1];
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && (baseSnap[ny][nx] === 1 || baseSnap[ny][nx] === 2)) {
              pixels[y][x] = 4;
              break;
            }
          }
        }
      }
    }

    // Apply bottom-right drop shadow where empty
    if (addShadow) {
      const snap = pixels.map(row => new Uint8Array(row));
      for (let y = 0; y < h - 1; y++) {
        for (let x = 0; x < w - 1; x++) {
          if (snap[y][x] > 0 && snap[y][x] !== 3 && pixels[y + 1][x + 1] === 0) {
            pixels[y + 1][x + 1] = 3;
          }
        }
      }
    }

    return { kind: 'pixel', w, h, pixels };
  }

  /**
   * Add Outline (`·` / `░`, tag 4) and/or Drop-Shadow (`░`, tag 3) onto a char surface.
   */
  function decorateCharSurface(surf, addOutline, addShadow) {
    if (!addOutline && !addShadow) return surf;
    const padL = addOutline ? 1 : 0;
    const padT = addOutline ? 1 : 0;
    const padR = (addOutline ? 1 : 0) + (addShadow ? 1 : 0);
    const padB = (addOutline ? 1 : 0) + (addShadow ? 1 : 0);

    const w = surf.w + padL + padR;
    const h = surf.h + padT + padB;
    const chars = Array.from({ length: h }, () => new Array(w).fill(' '));
    const tags = Array.from({ length: h }, () => new Array(w).fill(0));

    for (let y = 0; y < surf.h; y++) {
      for (let x = 0; x < surf.w; x++) {
        chars[y + padT][x + padL] = surf.chars[y][x];
        tags[y + padT][x + padL] = surf.tags[y][x];
      }
    }

    if (addOutline) {
      const snapTags = tags.map(r => [...r]);
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (snapTags[y][x] !== 0) continue;
          for (let di = 0; di < dirs.length; di++) {
            const nx = x + dirs[di][0];
            const ny = y + dirs[di][1];
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && (snapTags[ny][nx] === 1 || snapTags[ny][nx] === 2)) {
              chars[y][x] = '░';
              tags[y][x] = 4;
              break;
            }
          }
        }
      }
    }

    if (addShadow) {
      const snapTags = tags.map(r => [...r]);
      for (let y = 0; y < h - 1; y++) {
        for (let x = 0; x < w - 1; x++) {
          if (snapTags[y][x] > 0 && snapTags[y][x] !== 3 && tags[y + 1][x + 1] === 0) {
            chars[y + 1][x + 1] = '░';
            tags[y + 1][x + 1] = 3;
          }
        }
      }
    }

    return { kind: 'char', w, h, chars, tags };
  }

  /**
   * Convert a character-based surface into a 2x-vertical pixel surface so char fonts
   * (like Small, ANSI Shadow, LastDimensio) can be rendered cleanly in Half Blocks,
   * Braille, Blocks, Standard ASCII, Detailed 70, or Line Art mode.
   */
  function charSurfaceToPixelSurface(surf) {
    if (surf.kind === 'pixel') return surf;
    const w = surf.w * 2;
    const h = surf.h * 2;
    const pixels = Array.from({ length: h }, () => new Uint8Array(w));

    for (let y = 0; y < surf.h; y++) {
      for (let x = 0; x < surf.w; x++) {
        const ch = surf.chars[y][x];
        const tag = surf.tags[y][x];
        if (!tag || ch === ' ') continue;

        const px = x * 2;
        const py = y * 2;

        // Preserve directional half-block & stroke shapes at 2x2 sub-cell resolution
        if (ch === '▀' || ch === '¯' || ch === '^') {
          pixels[py][px] = tag; pixels[py][px + 1] = tag;
        } else if (ch === '▄' || ch === '_') {
          pixels[py + 1][px] = tag; pixels[py + 1][px + 1] = tag;
        } else if (ch === '▌' || ch === '|' || ch === '│' || ch === '║') {
          pixels[py][px] = tag; pixels[py + 1][px] = tag;
        } else if (ch === '▐') {
          pixels[py][px + 1] = tag; pixels[py + 1][px + 1] = tag;
        } else if (ch === '/') {
          pixels[py][px + 1] = tag; pixels[py + 1][px] = tag;
        } else if (ch === '\\') {
          pixels[py][px] = tag; pixels[py + 1][px + 1] = tag;
        } else if (ch === '-' || ch === '─' || ch === '═') {
          pixels[py][px] = tag; pixels[py][px + 1] = tag;
        } else {
          pixels[py][px] = tag;
          pixels[py][px + 1] = tag;
          pixels[py + 1][px] = tag;
          pixels[py + 1][px + 1] = tag;
        }
      }
    }
    return { kind: 'pixel', w, h, pixels };
  }

  /**
   * Build the raw styled surface for the active font and decorate with Outline/Shadow.
   */
  function buildSurface() {
    const def = getActiveFontDef(state.textFont);
    const spacing = Math.max(0, Math.round(Number(state.textSpacing) || 1));
    const lineGap = Math.max(0, Math.round(Number(state.textLineHeight) || 2));
    const align = state.textAlign || 'center';

    let surf = def.group === 'taag'
      ? TAAG_FONTS.buildSurface(def.id, state.textContent, spacing, lineGap, align)
      : WAREZ_FONTS.buildSurface(def.id, state.textContent, spacing, lineGap, align);

    if (surf.kind === 'pixel') {
      surf = decoratePixelSurface(surf, state.textOutline, state.textShadow);
    } else {
      surf = decorateCharSurface(surf, state.textOutline, state.textShadow);
    }
    return surf;
  }

  /**
   * Compute anchor coordinates (startX, startY) for a drawn text box inside (targetW, targetH)
   * honoring Horizontal Align, Vertical Align, and Offset X / Offset Y percentages.
   */
  function computeBoxOrigin(drawW, drawH, targetW, targetH) {
    let baseX = Math.floor((targetW - drawW) / 2);
    if (state.textAlign === 'left') baseX = 1;
    else if (state.textAlign === 'right') baseX = Math.max(0, targetW - drawW - 1);

    let baseY = Math.floor((targetH - drawH) / 2);
    if (state.textVAlign === 'top') baseY = 0;
    else if (state.textVAlign === 'bottom') baseY = Math.max(0, targetH - drawH);

    const offX = Math.round(((Number(state.textOffsetX) || 0) / 100) * targetW * 0.5);
    const offY = Math.round(((Number(state.textOffsetY) || 0) / 100) * targetH * 0.5);

    return { startX: baseX + offX, startY: baseY + offY };
  }

  /**
   * Resolve final text RGB for a pixel/cell:
   *  1. Pulls color from `NCS_COLOR.resolveTextRgb(...)`
   *  2. Applies bright/contrasted accent for Outline tag (4)
   *  3. Passes through `NCS_TONE.processTextPixel(...)` if "Affect Text Layer Too" is checked
   */
  function computeTextPixelRgb(lx, ly, drawW, drawH, tag, gx, gy, gridW, gridH) {
    const colorTag = tag === 4 ? 2 : tag;
    let rgb = COLOR.resolveTextRgb(lx, ly, drawW, drawH, colorTag);

    // Give Outline rim (tag 4) a distinct crisp contrast boost
    if (tag === 4) {
      rgb = P.lerpRgb(rgb, [255, 255, 255], 0.45);
    }

    if (state.toneAffectText) {
      rgb = TONE.processTextPixel(rgb[0], rgb[1], rgb[2], gx, gy, gridW, gridH);
    }
    return rgb;
  }

  /**
   * Map a shade tag (1=body, 2=highlight, 3=shadow, 4=outline) to a glyph from
   * a character ramp (dark -> light order) for Blocks, Standard ASCII, or Detailed 70.
   */
  function pickGlyphFromRamp(tag, ramp) {
    const str = (ramp && ramp.length >= 2) ? ramp : PRESETS.RAMPS.blocks;
    const maxIdx = str.length - 2; // avoid trailing space for lit text pixels
    if (maxIdx <= 0) return str[0];

    if (tag === 2) return str[0]; // brightest / heaviest block
    if (tag === 1) return str[Math.min(maxIdx, Math.round(maxIdx * 0.2))];
    if (tag === 4) return str[Math.min(maxIdx, Math.round(maxIdx * 0.45))];
    return str[Math.min(maxIdx, Math.round(maxIdx * 0.7))]; // tag 3 shadow
  }

  // --------------------------------------------------------------------------
  // MAIN GRID COMPOSITOR
  // --------------------------------------------------------------------------

  /**
   * Composite the active Text Module layer directly onto the rendered `grid`.
   * Expects each cell in `grid[r][c]` to contain `{ ch, fg, bg, _tRgb, _bRgb }`.
   */
  function compositeOntoGrid(grid, cols, rows) {
    if (!state.textEnable || !state.textContent || !state.textContent.trim().length) return;
    if ((Number(state.textOpacity) || 0) <= 0) return;

    try {
      const rawSurf = buildSurface();
      const renderMode = state.textRenderMode || 'native';

      // Decide effective pipeline:
      // 1. Native char font -> draw exact font glyphs
      if (renderMode === 'native' && rawSurf.kind === 'char') {
        compositeCharSurface(rawSurf, grid, cols, rows);
        return;
      }

      // 2. All other modes operate on a crisp pixel surface
      const pixSurf = rawSurf.kind === 'pixel' ? rawSurf : charSurfaceToPixelSurface(rawSurf);

      // Native pixel font uses Half-Blocks if main canvas is Half-Block, else Blocks
      const effectiveMode = renderMode === 'native'
        ? (state.mode === 'halfblock' ? 'halfblock' : 'blocks')
        : renderMode;

      if (effectiveMode === 'halfblock') {
        compositePixelHalfBlock(pixSurf, grid, cols, rows);
      } else if (effectiveMode === 'braille') {
        compositePixelBraille(pixSurf, grid, cols, rows);
      } else if (effectiveMode === 'edges') {
        compositePixelEdges(pixSurf, grid, cols, rows);
      } else {
        // 'blocks' | 'ascii' | 'detailed'
        const custom = state.customRamp && state.customRamp.length >= 2 ? state.customRamp : '';
        const ramp = custom || PRESETS.RAMPS[effectiveMode] || PRESETS.RAMPS.blocks;
        compositePixelRamp(pixSurf, grid, cols, rows, ramp);
      }
    } catch (err) {
      console.error('NCS_TEXT.compositeOntoGrid error:', err);
    }
  }

  /**
   * Render a character-native TAAG / Warez surface (e.g. Small, ANSI Shadow, LastDimensio).
   */
  function compositeCharSurface(surf, grid, cols, rows) {
    const scale = state.textFit
      ? Math.min((cols * 0.96) / Math.max(1, surf.w), (rows * 0.94) / Math.max(1, surf.h))
      : (Math.max(20, Number(state.textScale) || 100) / 100);

    const drawW = Math.max(1, Math.round(surf.w * scale));
    const drawH = Math.max(1, Math.round(surf.h * scale));
    const { startX, startY } = computeBoxOrigin(drawW, drawH, cols, rows);

    for (let r = 0; r < rows; r++) {
      const ly = r - startY;
      if (ly < 0 || ly >= drawH) continue;
      const sy = Math.min(surf.h - 1, Math.floor((ly / drawH) * surf.h));

      for (let c = 0; c < cols; c++) {
        const lx = c - startX;
        if (lx < 0 || lx >= drawW) continue;
        const sx = Math.min(surf.w - 1, Math.floor((lx / drawW) * surf.w));

        const ch = surf.chars[sy][sx];
        const tag = surf.tags[sy][sx];
        if (!tag || ch === ' ') continue;

        const cell = grid[r][c];
        const baseRgb = cell._tRgb || cell._bRgb || DEFAULT_BG_RGB;
        const txtRgb = computeTextPixelRgb(lx, ly, drawW, drawH, tag, c, r, cols, rows);
        const blended = P.compositeRgb(baseRgb, txtRgb, state.textBlendMode, state.textOpacity);

        cell.ch = ch;
        cell.fg = P.rgbToHex(blended[0], blended[1], blended[2]);
        cell._tRgb = blended;
      }
    }
  }

  /**
   * Render a pixel surface in crisp Half-Block (▀ / ▄) double-vertical resolution.
   */
  function compositePixelHalfBlock(surf, grid, cols, rows) {
    const subH = rows * 2;
    const scale = state.textFit
      ? Math.min((cols * 0.96) / Math.max(1, surf.w), (subH * 0.92) / Math.max(1, surf.h))
      : (Math.max(20, Number(state.textScale) || 100) / 100);

    const drawW = Math.max(1, Math.round(surf.w * scale));
    const drawH = Math.max(1, Math.round(surf.h * scale));
    const { startX, startY } = computeBoxOrigin(drawW, drawH, cols, subH);

    const sampleSub = (cx, sy) => {
      const lx = cx - startX;
      const ly = sy - startY;
      if (lx < 0 || ly < 0 || lx >= drawW || ly >= drawH) return null;
      const sx = Math.min(surf.w - 1, Math.floor((lx / drawW) * surf.w));
      const sry = Math.min(surf.h - 1, Math.floor((ly / drawH) * surf.h));
      const tag = surf.pixels[sry][sx];
      if (!tag) return null;
      return {
        tag,
        rgb: computeTextPixelRgb(lx, ly, drawW, drawH, tag, cx, sy, cols, subH)
      };
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tHit = sampleSub(c, r * 2);
        const bHit = sampleSub(c, r * 2 + 1);
        if (!tHit && !bHit) continue;

        const cell = grid[r][c];
        const newT = tHit
          ? P.compositeRgb(cell._tRgb || DEFAULT_BG_RGB, tHit.rgb, state.textBlendMode, state.textOpacity)
          : cell._tRgb;
        const newB = bHit
          ? P.compositeRgb(cell._bRgb || DEFAULT_BG_RGB, bHit.rgb, state.textBlendMode, state.textOpacity)
          : cell._bRgb;

        if (newT && !newB) {
          cell.ch = '▀';
          cell.fg = P.rgbToHex(newT[0], newT[1], newT[2]);
          cell.bg = null;
        } else if (!newT && newB) {
          cell.ch = '▄';
          cell.fg = P.rgbToHex(newB[0], newB[1], newB[2]);
          cell.bg = null;
        } else if (newT && newB) {
          cell.ch = '▀';
          cell.fg = P.rgbToHex(newT[0], newT[1], newT[2]);
          cell.bg = P.rgbToHex(newB[0], newB[1], newB[2]);
        }
        cell._tRgb = newT;
        cell._bRgb = newB;
      }
    }
  }

  /**
   * Render a pixel surface in high-detail 2x4 Unicode Braille (⠀..⣿).
   */
  function compositePixelBraille(surf, grid, cols, rows) {
    const subW = cols * 2;
    const subH = rows * 4;
    const scale = state.textFit
      ? Math.min((subW * 0.96) / Math.max(1, surf.w), (subH * 0.92) / Math.max(1, surf.h))
      : (Math.max(20, Number(state.textScale) || 100) / 100) * 2;

    const drawW = Math.max(1, Math.round(surf.w * scale));
    const drawH = Math.max(1, Math.round(surf.h * scale));
    const { startX, startY } = computeBoxOrigin(drawW, drawH, subW, subH);

    const dots = [
      [0, 0, 1], [0, 1, 2], [0, 2, 4], [1, 0, 8],
      [1, 1, 16], [1, 2, 32], [0, 3, 64], [1, 3, 128]
    ];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let code = 0;
        let topTag = 0;
        let hitLx = 0, hitLy = 0;

        for (let di = 0; di < dots.length; di++) {
          const [ox, oy, bit] = dots[di];
          const lx = c * 2 + ox - startX;
          const ly = r * 4 + oy - startY;
          if (lx < 0 || ly < 0 || lx >= drawW || ly >= drawH) continue;
          const sx = Math.min(surf.w - 1, Math.floor((lx / drawW) * surf.w));
          const sy = Math.min(surf.h - 1, Math.floor((ly / drawH) * surf.h));
          const tag = surf.pixels[sy][sx];
          if (tag > 0) {
            code |= bit;
            if (!topTag || tag === 2) {
              topTag = tag;
              hitLx = lx;
              hitLy = ly;
            }
          }
        }

        if (!code) continue;
        const cell = grid[r][c];
        const baseRgb = cell._tRgb || cell._bRgb || DEFAULT_BG_RGB;
        const txtRgb = computeTextPixelRgb(hitLx, hitLy, drawW, drawH, topTag, c, r, cols, rows);
        const blended = P.compositeRgb(baseRgb, txtRgb, state.textBlendMode, state.textOpacity);

        cell.ch = String.fromCharCode(0x2800 + code);
        cell.fg = P.rgbToHex(blended[0], blended[1], blended[2]);
        cell._tRgb = blended;
      }
    }
  }

  /**
   * Render a pixel surface using Blocks (█▓▒░), Standard ASCII, or Detailed 70 ramps.
   */
  function compositePixelRamp(surf, grid, cols, rows, ramp) {
    const aspectAdj = Math.max(0.25, Number(state.charAspect) || 0.5);
    const effNatH = surf.h * aspectAdj;
    const scale = state.textFit
      ? Math.min((cols * 0.96) / Math.max(1, surf.w), (rows * 0.92) / Math.max(1, effNatH))
      : (Math.max(20, Number(state.textScale) || 100) / 100);

    const drawW = Math.max(1, Math.round(surf.w * scale));
    const drawH = Math.max(1, Math.round(effNatH * scale));
    const { startX, startY } = computeBoxOrigin(drawW, drawH, cols, rows);

    for (let r = 0; r < rows; r++) {
      const ly = r - startY;
      if (ly < 0 || ly >= drawH) continue;
      const sy = Math.min(surf.h - 1, Math.floor((ly / drawH) * surf.h));

      for (let c = 0; c < cols; c++) {
        const lx = c - startX;
        if (lx < 0 || lx >= drawW) continue;
        const sx = Math.min(surf.w - 1, Math.floor((lx / drawW) * surf.w));
        const tag = surf.pixels[sy][sx];
        if (!tag) continue;

        const cell = grid[r][c];
        const baseRgb = cell._tRgb || cell._bRgb || DEFAULT_BG_RGB;
        const txtRgb = computeTextPixelRgb(lx, ly, drawW, drawH, tag, c, r, cols, rows);
        const blended = P.compositeRgb(baseRgb, txtRgb, state.textBlendMode, state.textOpacity);

        cell.ch = pickGlyphFromRamp(tag, ramp);
        cell.fg = P.rgbToHex(blended[0], blended[1], blended[2]);
        cell._tRgb = blended;
      }
    }
  }

  /**
   * Render a pixel surface as crisp Line Art / Edge Outline (`─`, `│`, `┌`, `┐`, `└`, `┘`).
   */
  function compositePixelEdges(surf, grid, cols, rows) {
    const aspectAdj = Math.max(0.25, Number(state.charAspect) || 0.5);
    const effNatH = surf.h * aspectAdj;
    const scale = state.textFit
      ? Math.min((cols * 0.96) / Math.max(1, surf.w), (rows * 0.92) / Math.max(1, effNatH))
      : (Math.max(20, Number(state.textScale) || 100) / 100);

    const drawW = Math.max(1, Math.round(surf.w * scale));
    const drawH = Math.max(1, Math.round(effNatH * scale));
    const { startX, startY } = computeBoxOrigin(drawW, drawH, cols, rows);

    const sampleMask = (lx, ly) => {
      if (lx < 0 || ly < 0 || lx >= drawW || ly >= drawH) return 0;
      const sx = Math.min(surf.w - 1, Math.floor((lx / drawW) * surf.w));
      const sy = Math.min(surf.h - 1, Math.floor((ly / drawH) * surf.h));
      return surf.pixels[sy][sx] > 0 ? 1 : 0;
    };

    for (let r = 0; r < rows; r++) {
      const ly = r - startY;
      if (ly < 0 || ly >= drawH) continue;

      for (let c = 0; c < cols; c++) {
        const lx = c - startX;
        if (lx < 0 || lx >= drawW) continue;
        if (!sampleMask(lx, ly)) continue;

        const u = sampleMask(lx, ly - 1);
        const d = sampleMask(lx, ly + 1);
        const l = sampleMask(lx - 1, ly);
        const rt = sampleMask(lx + 1, ly);

        // Skip strictly interior pixels so only clean vector-like contours remain
        if (u && d && l && rt) continue;

        let ch = '┼';
        if (!u && !l) ch = '┌';
        else if (!u && !rt) ch = '┐';
        else if (!d && !l) ch = '└';
        else if (!d && !rt) ch = '┘';
        else if (!u || !d) ch = '─';
        else if (!l || !rt) ch = '│';

        const cell = grid[r][c];
        const baseRgb = cell._tRgb || cell._bRgb || DEFAULT_BG_RGB;
        const txtRgb = computeTextPixelRgb(lx, ly, drawW, drawH, 2, c, r, cols, rows);
        const blended = P.compositeRgb(baseRgb, txtRgb, state.textBlendMode, state.textOpacity);

        cell.ch = ch;
        cell.fg = P.rgbToHex(blended[0], blended[1], blended[2]);
        cell._tRgb = blended;
      }
    }
  }

  return {
    getActiveFontDef,
    populateFontDropdowns,
    syncFontDropdownHighlight,
    setActiveFont,
    buildSurface,
    compositeOntoGrid
  };
})();