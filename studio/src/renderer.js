// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — MAIN RENDERER, GUIDES & PAINT
// Composites the placed & tone/dither-processed image buffer into Half Blocks,
// Blocks, Braille, Standard ASCII, Detailed 70, or Line Art; composites the
// Text Module layer; validates strict rectangular grid dimensions (RECT OK);
// manages the visible canvas boundary box, column ruler, center crosshair,
// in-game FX simulator, and interactive Paint / Touch-Up cell editing.
// Depends on: data/presets.js, data/palettes_core.js, src/state.js,
//             src/tone_dither.js, src/color_engine.js, src/text_engine.js,
//             src/placement_module.js, src/exporters.js
// ============================================================================
window.NCS_RENDERER = (() => {
  const PRESETS = window.NCS_PRESETS;
  const P = window.NCS_PALETTES;
  const { $, state, showToast, pushUndo } = window.NCS_STATE;
  const TONE = window.NCS_TONE;
  const COLOR = window.NCS_COLOR;
  const TEXT = window.NCS_TEXT;
  const PLACEMENT = window.NCS_PLACEMENT;
  const EXPORTER = window.NCS_EXPORT;

  // --------------------------------------------------------------------------
  // COLUMN RULER, BOUNDARY BOX & CENTER CROSSHAIR GUIDES
  // --------------------------------------------------------------------------

  /**
   * Build a 1-line monospace ruler string matching exact `cols` width
   * with numeric tick marks every 10 columns and `+` at every 5th column.
   */
  function buildRulerString(cols) {
    const arr = new Array(cols).fill('·');
    for (let c = 0; c < cols; c++) {
      const colNum = c + 1;
      if (colNum === 1) {
        arr[c] = '1';
      } else if (colNum % 10 === 0) {
        const label = String(colNum);
        const start = c - label.length + 1;
        if (start >= 0) {
          for (let k = 0; k < label.length; k++) arr[start + k] = label[k];
        }
      } else if (colNum % 5 === 0) {
        arr[c] = '+';
      }
    }
    return arr.join('');
  }

  /**
   * Sync visible canvas boundary box, center crosshair, and column ruler UI.
   */
  function updateGuidesUI() {
    const box = $('canvasBoundaryBox');
    const cross = $('centerCrosshair');
    const ruler = $('colRuler');
    const pre = $('asciiOutput');

    const cols = Math.max(8, Math.min(200, Math.round(Number(state.cols) || 80)));
    const rows = Math.max(4, Math.min(120, Math.round(Number(state.rows) || 22)));
    const zoom = Math.max(4, Math.min(24, Number(state.zoom) || 10));

    let cellW = zoom * 0.6;
    let cellH = zoom;

    if (pre) {
      pre.style.fontSize = `${zoom}px`;
      pre.style.lineHeight = `${zoom}px`;
      pre.style.width = '';
      pre.style.height = '';
      const firstCell = pre.querySelector('.cell');
      if (firstCell) {
        const rect = firstCell.getBoundingClientRect();
        if (rect.width > 0) cellW = rect.width;
        if (rect.height > 0) cellH = rect.height;
      }
    }

    const gridW = Math.round(cols * cellW);
    const gridH = Math.round(rows * cellH);

    if (box) {
      box.classList.toggle('show-bounds', !!state.showBounds);
      box.style.setProperty('--grid-cols', cols);
      box.style.setProperty('--grid-rows', rows);
      box.style.setProperty('--cell-w', `${cellW.toFixed(2)}px`);
      box.style.setProperty('--cell-h', `${cellH.toFixed(2)}px`);
      box.style.width = `${gridW}px`;
      box.style.height = `${gridH}px`;
      box.style.minWidth = `${gridW}px`;
      box.style.minHeight = `${gridH}px`;
    }

    if (cross) cross.classList.toggle('hidden', !state.showCrosshair);

    if (ruler) {
      ruler.classList.toggle('hidden', !state.showRuler);
      ruler.style.fontSize = `${zoom}px`;
      ruler.style.width = `${gridW}px`;
      ruler.textContent = buildRulerString(cols);
    }
  }

  // --------------------------------------------------------------------------
  // STRICT RECTANGULAR GRID VALIDATOR (ANTI-SHIFT GUARANTEE)
  // --------------------------------------------------------------------------

  /**
   * Guarantee every row has exact length `state.cols` and total rows === `state.rows`.
   * Updates the `#rectOkBadge` indicator in the left sidebar.
   */
  function enforceRectangularGrid(grid, cols, rows) {
    let valid = Array.isArray(grid) && grid.length === rows;
    const clean = [];

    for (let r = 0; r < rows; r++) {
      const srcRow = (grid && grid[r]) ? grid[r] : [];
      if (srcRow.length !== cols) valid = false;
      const outRow = new Array(cols);
      for (let c = 0; c < cols; c++) {
        const cell = srcRow[c];
        if (cell) {
          outRow[c] = { ch: cell.ch || ' ', fg: cell.fg || '#E2E8F0', bg: cell.bg || null };
        } else {
          outRow[c] = { ch: ' ', fg: '#E2E8F0', bg: null };
        }
      }
      clean.push(outRow);
    }

    const badge = $('rectOkBadge');
    if (badge) {
      badge.textContent = valid ? 'RECT OK' : 'PADDED';
      badge.title = `Strict rectangular grid verified: ${cols} cols × ${rows} rows`;
    }
    return clean;
  }

  // --------------------------------------------------------------------------
  // MAIN IMAGE + TEXT GRID RENDER PIPELINE
  // --------------------------------------------------------------------------

  /**
   * Execute a full render pass from source image + placement + tone/dither +
   * color engine + text overlay onto `state.grid`, then paint the DOM.
   */
  function render() {
    try {
      EXPORTER.updateExportPreviewUI();
      updateGuidesUI();

      const cols = Math.max(8, Math.min(200, Math.round(Number(state.cols) || 80)));
      const rows = Math.max(4, Math.min(120, Math.round(Number(state.rows) || 22)));
      const mode = state.mode || 'halfblock';

      const sampleW = mode === 'braille' ? cols * 2 : cols;
      const sampleH = mode === 'braille' ? rows * 4 : (mode === 'halfblock' ? rows * 2 : rows);

      const off = document.createElement('canvas');
      off.width = sampleW;
      off.height = sampleH;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.clearRect(0, 0, sampleW, sampleH);

      // Draw placed & transformed source image unless Text-Only mode is active
      if (!state.textOnly && state.hasImage) {
        PLACEMENT.drawPlacedImageToContext(octx, sampleW, sampleH);
      }

      const imgData = octx.getImageData(0, 0, sampleW, sampleH);

      // Process Chroma-Key, Tone (Brightness/Contrast/Gamma/Hue/Sat/Invert/Threshold),
      // and RGBA-level Dithering / Weathering (works in Half-Blocks!)
      if (!state.textOnly && state.hasImage) {
        TONE.processImageBuffer(imgData);
      }

      const d = imgData.data;

      const getLum = (x, y) => {
        if (x < 0 || y < 0 || x >= sampleW || y >= sampleH) return -1;
        const i = (y * sampleW + x) * 4;
        if (d[i + 3] < 20) return -1;
        return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      };

      const customRamp = (state.customRamp && state.customRamp.length >= 2) ? state.customRamp : '';
      const ramp = customRamp || PRESETS.RAMPS[mode] || PRESETS.RAMPS.ascii;
      const grid = [];

      for (let r = 0; r < rows; r++) {
        const rowArr = [];

        for (let c = 0; c < cols; c++) {
          if (mode === 'halfblock') {
            const ti = ((r * 2) * sampleW + c) * 4;
            const bi = ((r * 2 + 1) * sampleW + c) * 4;
            const tAlpha = d[ti + 3] > 20;
            const bAlpha = d[bi + 3] > 20;

            const tRgb = tAlpha ? COLOR.resolveImageRgb(d[ti], d[ti + 1], d[ti + 2], c, r * 2, cols, sampleH) : null;
            const bRgb = bAlpha ? COLOR.resolveImageRgb(d[bi], d[bi + 1], d[bi + 2], c, r * 2 + 1, cols, sampleH) : null;

            if (!tRgb && !bRgb) {
              rowArr.push({ ch: ' ', fg: '#E2E8F0', bg: null, _tRgb: null, _bRgb: null });
            } else if (tRgb && !bRgb) {
              rowArr.push({ ch: '▀', fg: P.rgbToHex(tRgb[0], tRgb[1], tRgb[2]), bg: null, _tRgb: tRgb, _bRgb: null });
            } else if (!tRgb && bRgb) {
              rowArr.push({ ch: '▄', fg: P.rgbToHex(bRgb[0], bRgb[1], bRgb[2]), bg: null, _tRgb: null, _bRgb: bRgb });
            } else {
              rowArr.push({
                ch: '▀',
                fg: P.rgbToHex(tRgb[0], tRgb[1], tRgb[2]),
                bg: P.rgbToHex(bRgb[0], bRgb[1], bRgb[2]),
                _tRgb: tRgb,
                _bRgb: bRgb
              });
            }
          } else if (mode === 'braille') {
            const dots = [
              [0, 0, 1], [0, 1, 2], [0, 2, 4], [1, 0, 8],
              [1, 1, 16], [1, 2, 32], [0, 3, 64], [1, 3, 128]
            ];
            let code = 0, rr = 0, gg = 0, bb = 0, cnt = 0;
            for (let di = 0; di < dots.length; di++) {
              const [ox, oy, bit] = dots[di];
              const px = c * 2 + ox;
              const py = r * 4 + oy;
              const l = getLum(px, py);
              const i = (py * sampleW + px) * 4;
              if (l >= 92) code |= bit;
              if (d[i + 3] > 20) {
                rr += d[i]; gg += d[i + 1]; bb += d[i + 2];
                cnt++;
              }
            }
            const ch = code === 0 ? ' ' : String.fromCharCode(0x2800 + code);
            const rgb = cnt ? COLOR.resolveImageRgb(rr / cnt, gg / cnt, bb / cnt, c, r, cols, rows) : null;
            rowArr.push({
              ch,
              fg: rgb ? P.rgbToHex(rgb[0], rgb[1], rgb[2]) : '#E2E8F0',
              bg: null,
              _tRgb: rgb,
              _bRgb: rgb
            });
          } else {
            const l = getLum(c, r);
            const i = (r * sampleW + c) * 4;

            if (l < 0) {
              rowArr.push({ ch: ' ', fg: '#E2E8F0', bg: null, _tRgb: null, _bRgb: null });
            } else if (mode === 'edges') {
              const gx = Math.max(0, getLum(c + 1, r)) - Math.max(0, getLum(c - 1, r));
              const gy = Math.max(0, getLum(c, r + 1)) - Math.max(0, getLum(c, r - 1));
              const mag = Math.hypot(gx, gy);
              let ch = ' ';
              if (mag > 40) {
                if (Math.abs(gx) > Math.abs(gy) * 1.35) ch = '|';
                else if (Math.abs(gy) > Math.abs(gx) * 1.35) ch = '─';
                else ch = (gx * gy > 0) ? '\\' : '/';
              }
              const rgb = COLOR.resolveImageRgb(d[i], d[i + 1], d[i + 2], c, r, cols, rows);
              rowArr.push({
                ch,
                fg: P.rgbToHex(rgb[0], rgb[1], rgb[2]),
                bg: null,
                _tRgb: rgb,
                _bRgb: rgb
              });
            } else {
              // Blocks, Standard ASCII, Detailed 70, or Custom Ramp
              const norm = Math.max(0, Math.min(1, l / 255));
              const idx = Math.min(ramp.length - 1, Math.floor((1 - norm) * (ramp.length - 1)));
              const rgb = COLOR.resolveImageRgb(d[i], d[i + 1], d[i + 2], c, r, cols, rows);
              rowArr.push({
                ch: ramp[idx],
                fg: P.rgbToHex(rgb[0], rgb[1], rgb[2]),
                bg: null,
                _tRgb: rgb,
                _bRgb: rgb
              });
            }
          }
        }
        grid.push(rowArr);
      }

      // Composite TAAG / Warez Text Overlay Layer on top of the image grid
      TEXT.compositeOntoGrid(grid, cols, rows);

      // Finalize strictly rectangular grid & paint to DOM
      state.grid = enforceRectangularGrid(grid, cols, rows);
      renderGridToDom();
    } catch (err) {
      console.error('NCS_RENDERER.render error:', err);
      showToast('Render error — check console');
    }
  }

  /**
   * Render `state.grid` directly into `#asciiOutput` using a single DocumentFragment.
   */
  function renderGridToDom() {
    const pre = $('asciiOutput');
    if (!pre) return;

    pre.style.fontSize = `${state.zoom}px`;
    pre.classList.toggle('paint-active', !!state.paintMode);

    const frag = document.createDocumentFragment();
    const rowCount = state.grid.length;

    for (let r = 0; r < rowCount; r++) {
      const row = state.grid[r];
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        const span = document.createElement('span');
        span.className = 'cell';
        span.dataset.r = r;
        span.dataset.c = c;
        span.textContent = cell.ch || ' ';
        span.style.color = cell.fg || '#E2E8F0';
        if (cell.bg) span.style.backgroundColor = cell.bg;
        frag.appendChild(span);
      }
      if (r < rowCount - 1) {
        frag.appendChild(document.createTextNode('\n'));
      }
    }

    pre.innerHTML = '';
    pre.appendChild(frag);
    updateGuidesUI();
    drawStudioFxFrame();
  }

  // --------------------------------------------------------------------------
  // LIVE GAME-PARITY FX PREVIEW (Shares SpriteCanvas + SpriteAnim + CellShaders)
  // --------------------------------------------------------------------------
  let fxTimer = null;

  function drawStudioFxFrame() {
    const fxCanvas = $('studioFxCanvas');
    const pre = $('asciiOutput');
    if (!fxCanvas || !pre) return;

    const useLiveCanvas = !!(state.fxMode && state.fxMode !== 'none' && !state.paintMode && window.SpriteCanvas);
    fxCanvas.classList.toggle('hidden', !useLiveCanvas);
    pre.classList.toggle('hidden', useLiveCanvas);
    if (!useLiveCanvas || !state.grid || !state.grid.length) return;

    const gridObj = {
      cols: state.cols,
      rows: state.rows,
      cells: state.grid
    };
    const cellW = Math.max(3, Math.round(state.zoom * 0.6));
    const cellH = Math.max(6, Math.round(state.zoom));
    const opts = {
      now: performance.now(),
      unitId: 'studio-preview',
      cellW: cellW,
      cellH: cellH,
      fastPreview: true,
      status: {},
      shaders: []
    };

    if (state.fxMode === 'glitch_tear') {
      opts.headerGlitchTear = true;
    } else if (state.fxMode === 'victory_sparkle') {
      opts.victorySparkle = true;
    } else if (state.fxMode === 'flatline') {
      opts.flatlineTint = true;
      opts.headerGlitchTear = true;
    } else if (state.fxMode === 'dead') {
      opts.isDead = true;
    } else if (state.fxMode.indexOf('sh_') === 0) {
      opts.shaders.push({ mode: state.fxMode.slice(3), intensity: 0.7, animated: true });
    } else if (window.STATUS_EFFECTS && window.STATUS_EFFECTS[state.fxMode]) {
      opts.status[state.fxMode] = 2;
    }

    window.SpriteCanvas.draw(fxCanvas, gridObj, opts);
  }

  function ensureFxLoop() {
    if (fxTimer) clearInterval(fxTimer);
    if (state.fxMode && state.fxMode !== 'none' && !state.paintMode && window.SpriteCanvas) {
      drawStudioFxFrame();
      fxTimer = setInterval(drawStudioFxFrame, 110);
    } else {
      fxTimer = null;
      drawStudioFxFrame();
    }
  }

  function applyFxMode(mode) {
    state.fxMode = mode || 'none';
    if (window.SpriteAnim) {
      window.SpriteAnim.clearUnit('studio-preview');
      if (state.fxMode === 'glitch_tear') {
        window.SpriteAnim.triggerHeaderTear('studio-preview', 500);
      } else if (window.STATUS_EFFECTS && window.STATUS_EFFECTS[state.fxMode]) {
        window.SpriteAnim.triggerCast('studio-preview', window.STATUS_EFFECTS[state.fxMode].pattern, { duration: 1050 });
      }
    }
    ensureFxLoop();
  }

  function triggerHitFx() {
    const box = $('canvasBoundaryBox');
    if (box) {
      box.classList.remove('fx-shake');
      void box.offsetWidth;
      box.classList.add('fx-shake');
    }
    if (window.SpriteAnim) {
      if (state.fxMode === 'glitch_tear' || state.fxMode === 'none') {
        if (state.fxMode === 'none') {
          state.fxMode = 'glitch_tear';
          if ($('fxPreviewSelect')) $('fxPreviewSelect').value = 'glitch_tear';
        }
        window.SpriteAnim.triggerHeaderTear('studio-preview', 500);
      } else if (window.STATUS_EFFECTS && window.STATUS_EFFECTS[state.fxMode]) {
        window.SpriteAnim.triggerCast('studio-preview', window.STATUS_EFFECTS[state.fxMode].pattern, { duration: 1050 });
      } else if (state.fxMode === 'victory_sparkle') {
        window.SpriteAnim.triggerCast('studio-preview', 'victory_sparkle', { duration: 1100, cryptic: false });
      }
      ensureFxLoop();
    }
  }

  // --------------------------------------------------------------------------
  // INTERACTIVE PAINT / TOUCH-UP LAYER (INCLUDING SIMPLE MARQUEE CLONE)
  // --------------------------------------------------------------------------

  let cloneStamp = null; // { rows: [[{ ch, fg, bg }]] }
  let cloneAnchor = null; // { r, c }

  function captureCloneStamp(r1, c1, r2, c2) {
    const top = Math.max(0, Math.min(r1, r2));
    const bot = Math.min(state.grid.length - 1, Math.max(r1, r2));
    const left = Math.max(0, Math.min(c1, c2));
    const right = Math.min((state.grid[0] ? state.grid[0].length : 1) - 1, Math.max(c1, c2));
    const rows = [];
    for (let r = top; r <= bot; r++) {
      const row = [];
      for (let c = left; c <= right; c++) {
        const cell = state.grid[r][c] || { ch: ' ', fg: '#E2E8F0', bg: null };
        row.push({ ch: cell.ch, fg: cell.fg, bg: cell.bg });
      }
      rows.push(row);
    }
    cloneStamp = { rows, h: rows.length, w: rows[0] ? rows[0].length : 0 };
    showToast(`Captured ${cloneStamp.w}×${cloneStamp.h} clone chunk`);
  }

  function stampCloneAt(r, c) {
    if (!cloneStamp || !cloneStamp.rows.length) {
      showToast('Drag a marquee box first to grab a chunk');
      return;
    }
    for (let dr = 0; dr < cloneStamp.h; dr++) {
      const tr = r + dr;
      if (!state.grid[tr]) continue;
      for (let dc = 0; dc < cloneStamp.w; dc++) {
        const tc = c + dc;
        if (!state.grid[tr][tc]) continue;
        const src = cloneStamp.rows[dr][dc];
        state.grid[tr][tc] = { ch: src.ch, fg: src.fg, bg: src.bg };
      }
    }
    renderGridToDom();
  }

  function clearCloneStamp() {
    cloneStamp = null;
    cloneAnchor = null;
    showToast('Cleared clone chunk');
  }

  /**
   * Apply the active paint tool (brush, erase, pick, fill, clone) at cell `(r, c)`.
   */
  function applyPaintAt(r, c) {
    if (!state.grid[r] || !state.grid[r][c]) return;
    const cell = state.grid[r][c];

    if (state.paintTool === 'clone') {
      stampCloneAt(r, c);
      return;
    }

    if (state.paintTool === 'brush') {
      cell.ch = state.paintGlyph || ' ';
      cell.fg = state.paintFg || '#FCEE0A';
      cell.bg = state.paintBgTrans ? null : (state.paintBg || '#090A0F');
      renderGridToDom();
      return;
    }

    if (state.paintTool === 'erase') {
      cell.ch = ' ';
      cell.bg = null;
      renderGridToDom();
      return;
    }

    if (state.paintTool === 'pick') {
      state.paintGlyph = cell.ch || ' ';
      state.paintFg = cell.fg || '#FCEE0A';
      if ($('paintGlyphInput')) $('paintGlyphInput').value = state.paintGlyph;
      if ($('paintFgPicker')) $('paintFgPicker').value = state.paintFg;
      if (cell.bg) {
        state.paintBg = cell.bg;
        state.paintBgTrans = false;
        if ($('paintBgPicker')) $('paintBgPicker').value = cell.bg;
        if ($('paintBgTransChk')) $('paintBgTransChk').checked = false;
      } else {
        state.paintBgTrans = true;
        if ($('paintBgTransChk')) $('paintBgTransChk').checked = true;
      }
      showToast(`Picked '${state.paintGlyph}' ${state.paintFg}`);
      return;
    }

    if (state.paintTool === 'fill') {
      const targetCh = cell.ch;
      const targetFg = cell.fg;
      const targetBg = cell.bg;
      const newCh = state.paintGlyph || ' ';
      const newFg = state.paintFg || '#FCEE0A';
      const newBg = state.paintBgTrans ? null : (state.paintBg || '#090A0F');

      if (targetCh === newCh && targetFg === newFg && targetBg === newBg) return;

      const stack = [[r, c]];
      const visited = new Set();
      while (stack.length) {
        const [cr, cc] = stack.pop();
        const key = `${cr},${cc}`;
        if (visited.has(key) || !state.grid[cr] || !state.grid[cr][cc]) continue;
        const cur = state.grid[cr][cc];
        if (cur.ch !== targetCh || cur.fg !== targetFg || cur.bg !== targetBg) continue;
        visited.add(key);
        cur.ch = newCh;
        cur.fg = newFg;
        cur.bg = newBg;
        stack.push([cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]);
      }
      renderGridToDom();
    }
  }

  /**
   * Bind mouse/touch paint strokes, marquee clone capture, and C/R hover coords.
   */
  function initPaintCanvasEvents() {
    const pre = $('asciiOutput');
    if (!pre) return;

    let painting = false;
    let capturingClone = false;

    pre.addEventListener('mousedown', e => {
      if (!state.paintMode || !e.target.classList.contains('cell')) return;
      const r = parseInt(e.target.dataset.r, 10);
      const c = parseInt(e.target.dataset.c, 10);

      if (state.paintTool === 'clone_select' || (state.paintTool === 'clone' && e.shiftKey)) {
        capturingClone = true;
        cloneAnchor = { r, c };
        return;
      }

      painting = true;
      if (state.paintTool !== 'pick') pushUndo();
      applyPaintAt(r, c);
    });

    pre.addEventListener('mousemove', e => {
      if (!e.target.classList.contains('cell')) return;
      const r = parseInt(e.target.dataset.r, 10);
      const c = parseInt(e.target.dataset.c, 10);
      if ($('hoverCoordBadge')) $('hoverCoordBadge').textContent = `C:${c + 1} R:${r + 1}`;
      if (painting && state.paintMode && (state.paintTool === 'brush' || state.paintTool === 'erase' || state.paintTool === 'clone')) {
        applyPaintAt(r, c);
      }
    });

    window.addEventListener('mouseup', e => {
      if (capturingClone && cloneAnchor) {
        const target = e.target && e.target.classList && e.target.classList.contains('cell') ? e.target : null;
        const r2 = target ? parseInt(target.dataset.r, 10) : cloneAnchor.r;
        const c2 = target ? parseInt(target.dataset.c, 10) : cloneAnchor.c;
        captureCloneStamp(cloneAnchor.r, cloneAnchor.c, r2, c2);
        state.paintTool = 'clone';
        document.querySelectorAll('.ptool-btn').forEach(b => {
          const active = b.dataset.ptool === 'clone';
          b.className = active
            ? 'ptool-btn px-1.5 py-0.5 text-[10px] rounded bg-[#00F0FF] text-[#090A0F] font-bold'
            : 'ptool-btn px-1.5 py-0.5 text-[10px] rounded bg-[#141926] border border-[#252C40] text-[#8492AE]';
        });
      }
      capturingClone = false;
      cloneAnchor = null;
      painting = false;
    });
  }

  return {
    render,
    renderGridToDom,
    updateGuidesUI,
    applyFxMode,
    triggerHitFx,
    applyPaintAt,
    clearCloneStamp,
    initPaintCanvasEvents
  };
})();
