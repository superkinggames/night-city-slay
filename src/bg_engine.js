// ============================================================================
// NIGHT CITY SLAY // DYNAMIC ASCII BACKGROUND ENGINE (src/bg_engine.js)
// Implements CP - MDS Core Mechanics, ASCII Styles, ANM-078 & ANM-079:
//   - Pools from data/manifest.json ("backgrounds": standard/hacker/glitch/headers)
//   - Screen Routing:
//       SPLASH / TITLE  -> Random ANY pool (rerolled on each load/reboot)
//       BOARD / HUB     -> Random STANDARD only (no glitch, no hacker)
//       BATTLE          -> Random HACKER scrolling bottom-to-top (croppable);
//                          Quick Hack triggers +3..5 lines/tick surge (ANM-078);
//                          V taking damage triggers random GLITCH flash (ANM-079)
//       VICTORY_SCREEN  -> Random HACKER scrolling bottom-to-top
//       FLATLINE        -> Random GLITCH freeform distortion
//       V CharModal     -> Random GLITCH freeform distortion behind modal
//   - Header Textures: Serves 80x14 uploaded header backgrounds to BannerRenderer
// ============================================================================
window.BgEngine = (function () {
  const state = {
    lastPhase: null,
    activePath: null,
    activeKind: "standard", // "standard" | "hacker" | "glitch"
    splashPath: null,
    splashKind: "standard",
    headerTopPath: null,
    headerSubPath: null,
    charGlitchPath: null,
    damageGlitchPath: null,
    damageGlitchUntil: 0,
    hackSurgeUntil: 0,
    hackSurgeExtraLines: 4,
    scrollOffset: 0,
    mikoshiX: 0,
    mikoshiY: 0,
    mikoshiDx: 0.22,
    mikoshiDy: 0.14,
    mikoshiForPath: null,
    charScrollOffset: 0,
    glitchSeed: 1,
    tickCount: 0
  };

  function getPools() {
    const m = window.RenderAssets && window.RenderAssets.getManifest ? window.RenderAssets.getManifest() : (window.NCS_MANIFEST || {});
    const b = (m && m.backgrounds) || {};
    return {
      standard: Array.isArray(b.standard) ? b.standard : [],
      hacker: Array.isArray(b.hacker) ? b.hacker : [],
      glitch: Array.isArray(b.glitch) ? b.glitch : [],
      headers: Array.isArray(b.headers) ? b.headers : []
    };
  }

  function pickRandom(arr, avoid) {
    if (!Array.isArray(arr) || !arr.length) return null;
    if (arr.length === 1) return arr[0];
    const filtered = avoid ? arr.filter(x => x !== avoid) : arr;
    const pool = filtered.length ? filtered : arr;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function classifyPath(relPath) {
    const low = String(relPath || "").toLowerCase();
    if (low.indexOf("glitch") !== -1) return "glitch";
    if (low.indexOf("hack") !== -1) return "hacker";
    return "standard";
  }

  function unwrapRows(gridObj) {
    if (!gridObj) return null;
    if (Array.isArray(gridObj)) return gridObj;
    if (Array.isArray(gridObj.cells)) return gridObj.cells;
    if (Array.isArray(gridObj.grid)) return gridObj.grid;
    return null;
  }

  function requestAsset(relPath) {
    if (!relPath || !window.RenderAssets) return null;
    const g = window.RenderAssets.getCachedGrid(relPath);
    const rows = unwrapRows(g);
    if (rows && rows.length) return rows;
    window.RenderAssets.fetchAsset(relPath);
    return null;
  }

  function rollHeaderTextures() {
    const pools = getPools();
    if (!pools.headers.length) return;
    state.headerTopPath = pickRandom(pools.headers, state.headerTopPath);
    state.headerSubPath = pickRandom(pools.headers, state.headerTopPath);
    requestAsset(state.headerTopPath);
    requestAsset(state.headerSubPath);
  }

  function rerollForReboot() {
    const pools = getPools();
    const all = pools.standard.concat(pools.hacker, pools.glitch);
    state.splashPath = pickRandom(all, state.splashPath);
    state.splashKind = classifyPath(state.splashPath);
    state.lastPhase = null;
    state.mikoshiForPath = null;
    state.damageGlitchUntil = 0;
    state.hackSurgeUntil = 0;
    requestAsset(state.splashPath);
    rollHeaderTextures();
  }

  function syncPhase(gameState) {
    if (!gameState) return;
    const phase = gameState.phase || "SPLASH";
    if (phase === state.lastPhase && state.activePath) return;

    const pools = getPools();
    if (!state.headerTopPath || phase === "BOARD" || phase === "BATTLE" || phase === "HUB") {
      rollHeaderTextures();
    }

    if (phase === "SPLASH" || phase === "TITLE") {
      // Random from ANY pool rolled once per load/reboot (kept coherent across SPLASH -> TITLE, rerolled on reboot)
      if (!state.splashPath) {
        const all = pools.standard.concat(pools.hacker, pools.glitch);
        state.splashPath = pickRandom(all, null);
        state.splashKind = classifyPath(state.splashPath);
      }
      state.activePath = state.splashPath;
      state.activeKind = state.splashKind;
    } else if (phase === "BOARD" || phase === "HUB") {
      // Strict: Standard / Ambient ONLY (never glitch or hacker)
      state.activePath = pickRandom(pools.standard, state.activePath);
      state.activeKind = "standard";
    } else if (phase === "BATTLE" || phase === "VICTORY_SCREEN") {
      // Random Hacker background scrolling bottom-to-top
      state.activePath = pickRandom(pools.hacker, state.activePath);
      state.activeKind = "hacker";
    } else if (phase === "FLATLINE") {
      // Random Glitch background
      state.activePath = pickRandom(pools.glitch, state.activePath);
      state.activeKind = "glitch";
    } else {
      state.activePath = pickRandom(pools.standard, state.activePath);
      state.activeKind = "standard";
    }

    state.lastPhase = phase;
    requestAsset(state.activePath);
    // Warm up 1 glitch asset in the background during Battle so damage flashes are instant
    if (phase === "BATTLE" && pools.glitch.length) {
      requestAsset(pickRandom(pools.glitch, null));
    }
  }

  function onCharModalOpen() {
    const pools = getPools();
    state.charGlitchPath = pickRandom(pools.glitch, state.charGlitchPath);
    state.glitchSeed = (state.glitchSeed + 13) % 997;
    requestAsset(state.charGlitchPath);
  }

  // ANM-078: Quick Hack scroll speed burst (+3 to +5 lines faster)
  function triggerHackSurge(durationMs) {
    state.hackSurgeExtraLines = 3 + Math.floor(Math.random() * 3); // 3, 4, or 5 extra lines per tick
    state.hackSurgeUntil = performance.now() + (durationMs || 1450);
  }

  // ANM-079: V takes damage -> flash random Glitch background with reactive distortion
  function triggerDamageGlitch(durationMs) {
    const pools = getPools();
    state.damageGlitchPath = pickRandom(pools.glitch, state.damageGlitchPath);
    state.damageGlitchUntil = performance.now() + (durationMs || 1150);
    state.glitchSeed = (state.glitchSeed + 37) % 997;
    requestAsset(state.damageGlitchPath);
  }

  function getHeaderGrid(slot) {
    const path = slot === "sub" ? state.headerSubPath : state.headerTopPath;
    if (!path) return null;
    return requestAsset(path);
  }

  function getSplashBgGrid() {
    if (!state.splashPath) return null;
    return requestAsset(state.splashPath);
  }

  // Draw a single cell of a half-block ASCII grid at pixel coordinates (dx, dy, cw, ch)
  function paintHalfBlockRow(ctx, rowArr, dstY, dstH, srcColStart, srcColCount, dstW, xShiftPx, dimAlpha) {
    if (!Array.isArray(rowArr) || !rowArr.length || dstH <= 0) return;
    const totalCols = rowArr.length;
    const cols = Math.max(1, srcColCount);
    const cellW = dstW / cols;
    const halfH = dstH * 0.5;

    for (let i = 0; i < cols; i++) {
      const cIdx = ((srcColStart + i) % totalCols + totalCols) % totalCols;
      const cell = rowArr[cIdx];
      if (!cell) continue;
      const ch = cell.ch || " ";
      const fg = cell.fg || null;
      const bg = cell.bg || null;
      let top = bg;
      let bot = bg;
      if (ch === "▀") { top = fg; bot = bg; }
      else if (ch === "▄") { top = bg; bot = fg; }
      else if (ch === "█") { top = fg; bot = fg; }
      else if (ch !== " " && fg) { top = fg; bot = bg || fg; }

      const x = Math.floor(i * cellW + xShiftPx);
      const w = Math.ceil(cellW) + 1;
      if (top && top !== "#000000" && top !== "transparent") {
        ctx.fillStyle = top;
        ctx.fillRect(x, dstY, w, Math.ceil(halfH));
      }
      if (bot && bot !== "#000000" && bot !== "transparent") {
        ctx.fillStyle = bot;
        ctx.fillRect(x, dstY + halfH, w, Math.ceil(halfH));
      }
    }

    if (dimAlpha > 0) {
      ctx.fillStyle = "rgba(4, 6, 11, " + dimAlpha.toFixed(2) + ")";
      ctx.fillRect(0, dstY, dstW, dstH);
    }
  }

  function isMikoshiPath(relPath) {
    return String(relPath || "").toLowerCase().indexOf("mikoshi") !== -1;
  }

  function rollMikoshiDirection(relPath) {
    // 8 smooth drift directions (N, S, E, W, NE, NW, SE, SW) at gentle pace
    const dirs = [
      [ 0.24,  0.00], [-0.24,  0.00], [ 0.00,  0.22], [ 0.00, -0.22],
      [ 0.20,  0.14], [-0.20,  0.14], [ 0.20, -0.14], [-0.20, -0.14]
    ];
    const d = dirs[Math.floor(Math.random() * dirs.length)];
    state.mikoshiDx = d[0];
    state.mikoshiDy = d[1];
    state.mikoshiForPath = relPath;
  }

  // Mikoshi slow multi-direction wrap-around drift renderer
  function renderMikoshiScroll(ctx, grid, W, H, offX, offY, scrimAlpha) {
    const rows = grid.length;
    const cols = Array.isArray(grid[0]) ? grid[0].length : 80;
    const rowH = H / rows;
    const colW = W / cols;

    const rInt = Math.floor(offY);
    const rFrac = offY - rInt;
    const cInt = Math.floor(offX);
    const cFrac = offX - cInt;

    const rowShiftPx = -rFrac * rowH;
    const colShiftPx = -cFrac * colW;

    ctx.fillStyle = "#05060b";
    ctx.fillRect(0, 0, W, H);

    // Draw rows + 1 extra row/col margin so fractional wrap is seamless
    for (let vr = 0; vr <= rows; vr++) {
      const sr = ((vr + rInt) % rows + rows) % rows;
      const dstY = vr * rowH + rowShiftPx;
      paintHalfBlockRow(ctx, grid[sr], dstY, Math.ceil(rowH) + 1, cInt, cols + 1, W + colW, colShiftPx, 0);
    }

    ctx.fillStyle = "rgba(5, 7, 13, " + scrimAlpha.toFixed(2) + ")";
    ctx.fillRect(0, 0, W, H);
  }

  // Standard / Ambient renderer (clean full-fit with subtle scanline shimmer)
  function renderStandard(ctx, grid, W, H, now, scrimAlpha) {
    const rows = grid.length;
    const cols = Array.isArray(grid[0]) ? grid[0].length : 80;
    const rowH = H / rows;
    ctx.fillStyle = "#05060b";
    ctx.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) {
      paintHalfBlockRow(ctx, grid[r], r * rowH, Math.ceil(rowH), 0, cols, W, 0, 0);
    }
    ctx.fillStyle = "rgba(5, 7, 13, " + scrimAlpha.toFixed(2) + ")";
    ctx.fillRect(0, 0, W, H);
  }

  // ANM-078: Hacker bottom-to-top scrolling renderer (croppable to any aspect/size)
  function renderHackerScroll(ctx, grid, W, H, scrollRows, isSurging, scrimAlpha) {
    const rows = grid.length;
    const cols = Array.isArray(grid[0]) ? grid[0].length : 80;
    // Crop naturally to viewport aspect ratio without stretching
    const targetRowH = Math.max(4, Math.min(12, Math.round((W / cols) * 2)));
    const visRows = Math.max(12, Math.ceil(H / targetRowH));
    const offset = ((Math.floor(scrollRows) % rows) + rows) % rows;

    ctx.fillStyle = "#04080b";
    ctx.fillRect(0, 0, W, H);

    for (let vr = 0; vr < visRows; vr++) {
      // Bottom-to-top scroll: advancing offset pulls lower rows upward!
      const srcRow = (vr + offset) % rows;
      paintHalfBlockRow(ctx, grid[srcRow], vr * targetRowH, targetRowH, 0, cols, W, 0, 0);
    }

    // Subtle green/cyan surge tint during Quick Hack acceleration
    if (isSurging) {
      ctx.fillStyle = "rgba(0, 240, 255, 0.14)";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = "rgba(4, 7, 12, " + Math.max(0.35, scrimAlpha - (isSurging ? 0.14 : 0)).toFixed(2) + ")";
    ctx.fillRect(0, 0, W, H);
  }

  // ANM-079: Glitch freeform renderer (line chunks, scrolling, cropping, squishing, expanding)
  function renderGlitchFreeform(ctx, grid, W, H, tick, seed, intensity, scrimAlpha) {
    const rows = grid.length;
    const cols = Array.isArray(grid[0]) ? grid[0].length : 80;
    ctx.fillStyle = "#07030a";
    ctx.fillRect(0, 0, W, H);

    let y = 0;
    let bandIdx = 0;
    const baseRowH = Math.max(4, Math.round((W / cols) * 1.9));

    while (y < H && bandIdx < 48) {
      const h = ((bandIdx * 73856093) ^ (tick * 19349663) ^ (seed * 83492791)) >>> 0;
      const chunkLines = 2 + (h % 7); // random chunks of 2..8 source lines
      const srcStart = (Math.floor(tick * (1 + (h % 3))) + (h % rows)) % rows;

      // Freeform squishing & expanding (0.55x squish up to 2.1x expand)
      const scaleRoll = (h >> 4) % 10;
      let yScale = 1.0;
      if (scaleRoll <= 1) yScale = 0.55;
      else if (scaleRoll >= 8) yScale = 1.85;
      else if (scaleRoll === 7) yScale = 1.35;

      // Freeform horizontal cropping & tear shift
      const cropRoll = (h >> 8) % 5;
      const cropCols = cropRoll === 0 ? Math.max(24, Math.floor(cols * 0.65)) : cols;
      const srcColStart = cropRoll === 0 ? ((h >> 12) % Math.max(1, cols - cropCols)) : 0;
      const tearDir = ((h >> 15) % 2 === 0) ? 1 : -1;
      const maxShift = Math.round(W * 0.16 * intensity);
      const xShift = ((h >> 16) % 3 === 0) ? (tearDir * ((h >> 18) % Math.max(2, maxShift))) : 0;

      const rowH = Math.max(2, baseRowH * yScale);
      for (let i = 0; i < chunkLines && y < H; i++) {
        const sr = (srcStart + i) % rows;
        paintHalfBlockRow(ctx, grid[sr], y, Math.ceil(rowH), srcColStart, cropCols, W, xShift, 0);
        y += rowH;
      }

      // Occasional neon glitch bar slice
      if ((h % 13) === 0 && y < H) {
        ctx.fillStyle = (h % 2 === 0) ? "rgba(255, 0, 85, 0.36)" : "rgba(0, 240, 255, 0.30)";
        ctx.fillRect(0, Math.max(0, y - 3), W, 3);
      }
      bandIdx++;
    }

    ctx.fillStyle = "rgba(8, 3, 12, " + scrimAlpha.toFixed(2) + ")";
    ctx.fillRect(0, 0, W, H);
  }

  function resizeBgCanvas(canvas, container) {
    if (!canvas || !container) return null;
    const w = Math.max(200, Math.min(480, container.clientWidth || 440));
    const h = Math.max(240, Math.min(960, container.clientHeight || 820));
    // Render at crisp half-res internal buffer so 80-col ASCII stays fast on mobile
    const cw = Math.round(w * 0.75);
    const ch = Math.round(h * 0.75);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    return { cw, ch };
  }

  function tick(gameState, now) {
    const ts = now || performance.now();
    state.tickCount++;
    syncPhase(gameState);

    // 1. Main Shell Background (#canvas-shell-bg)
    const shell = document.getElementById("shell") || document.getElementById("app-shell");
    const shellCv = document.getElementById("canvas-shell-bg");
    if (shell && shellCv) {
      const dims = resizeBgCanvas(shellCv, shell);
      const ctx = dims && shellCv.getContext("2d");
      if (ctx) {
        const isDamageFlash = !!(gameState && gameState.phase === "BATTLE" && ts < state.damageGlitchUntil);
        const isSurging = !!(gameState && gameState.phase === "BATTLE" && ts < state.hackSurgeUntil);

        if (isDamageFlash) {
          const gGrid = requestAsset(state.damageGlitchPath);
          if (gGrid) {
            renderGlitchFreeform(ctx, gGrid, dims.cw, dims.ch, state.tickCount, state.glitchSeed, 1.35, 0.42);
            ctx.fillStyle = "rgba(255, 0, 85, 0.14)";
            ctx.fillRect(0, 0, dims.cw, dims.ch);
          }
        } else {
          const grid = requestAsset(state.activePath);
          const isSplash = gameState && gameState.phase === "SPLASH";
          const scrim = isSplash ? 0.32 : 0.62;
          if (grid) {
            if (state.activeKind === "hacker") {
              const step = isSurging ? (1 + state.hackSurgeExtraLines) : 0.55;
              state.scrollOffset += step;
              renderHackerScroll(ctx, grid, dims.cw, dims.ch, state.scrollOffset, isSurging, scrim);
            } else if (state.activeKind === "glitch") {
              renderGlitchFreeform(ctx, grid, dims.cw, dims.ch, state.tickCount, state.glitchSeed, 1.0, scrim);
            } else if (isMikoshiPath(state.activePath)) {
              if (state.mikoshiForPath !== state.activePath) rollMikoshiDirection(state.activePath);
              state.mikoshiX += state.mikoshiDx;
              state.mikoshiY += state.mikoshiDy;
              renderMikoshiScroll(ctx, grid, dims.cw, dims.ch, state.mikoshiX, state.mikoshiY, scrim);
            } else {
              renderStandard(ctx, grid, dims.cw, dims.ch, ts, scrim);
            }
          }
        }
      }
    }

    // 2. V Inspection Window Glitch Background (#canvas-char-bg inside open #drawer-char)
    const charDrawer = document.getElementById("drawer-char");
    const charCv = document.getElementById("canvas-char-bg");
    if (charDrawer && charDrawer.classList.contains("open") && charCv) {
      const box = charCv.parentElement;
      const dims = resizeBgCanvas(charCv, box);
      const ctx = dims && charCv.getContext("2d");
      if (ctx) {
        if (!state.charGlitchPath) onCharModalOpen();
        const cg = requestAsset(state.charGlitchPath);
        if (cg) {
          // Run glitch refresh every 2nd tick so the modal stays stylish & readable
          const slowTick = Math.floor(state.tickCount / 2);
          renderGlitchFreeform(ctx, cg, dims.cw, dims.ch, slowTick, state.glitchSeed + 5, 0.85, 0.72);
        }
      }
    }
  }

  return {
    syncPhase,
    rerollForReboot,
    onCharModalOpen,
    triggerHackSurge,
    triggerDamageGlitch,
    getHeaderGrid,
    getSplashBgGrid,
    tick
  };
})();
