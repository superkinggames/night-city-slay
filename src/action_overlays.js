// Night City Slay - Action Sprite Overlay Engine (src/action_overlays.js)
// Implements ANM-064 (22x16 rotatable/mirrorable Action Overlays) & ANM-065 (80x22 Comic Impacts):
// - Triggers immediately on card press or enemy hit for 0.5s (500ms)
// - Supports 90° increment rotation (0°/90°/180°/270°) + Horizontal/Vertical mirroring
// - Half-block subpixel rotation preserves true visual aspect ratio on 90°/270° turns
// - Random placement inside target sprite (Enemy 80x22 or V Avatar 22x16)
// - Random static weathering (grunge / rust / scratched wear) applied per trigger for variety

window.ActionOverlays = (function () {
  const gridRegistry = {};
  const categoryMap = {};
  const activeOverlays = {};
  const WEATHER_POOL = ["none", "grunge", "wear", "rust"];

  function setCategories(actionsManifest) {
    if (!actionsManifest || typeof actionsManifest !== "object") return;
    Object.keys(actionsManifest).forEach(cat => {
      const list = actionsManifest[cat];
      categoryMap[cat] = Array.isArray(list) ? list.slice() : [list];
    });
  }

  function registerGrid(filename, grid) {
    if (filename && grid && Array.isArray(grid.cells)) {
      gridRegistry[filename] = grid;
    }
  }

  function hasGrid(filename) {
    return !!gridRegistry[filename];
  }

  function isHalfBlockGrid(grid) {
    let hbCount = 0;
    let otherCount = 0;
    for (let r = 0; r < grid.rows; r++) {
      const row = grid.cells[r];
      for (let c = 0; c < grid.cols; c++) {
        const ch = row[c].ch;
        if (ch === " ") continue;
        if (ch === "▀" || ch === "▄" || ch === "█") hbCount++;
        else otherCount++;
      }
    }
    return hbCount >= otherCount;
  }

  function unpackToPixels(grid) {
    const W = grid.cols;
    const H = grid.rows * 2;
    const px = new Array(H);
    for (let y = 0; y < H; y++) px[y] = new Array(W).fill(null);

    for (let r = 0; r < grid.rows; r++) {
      const row = grid.cells[r];
      for (let c = 0; c < grid.cols; c++) {
        const cell = row[c];
        const ch = cell.ch;
        const bg = (cell.bg && cell.bg !== "transparent" && cell.bg !== "rgba(0, 0, 0, 0)") ? cell.bg : null;
        let top = bg;
        let bot = bg;
        if (ch === "▀") {
          top = cell.fg || "#e6f4ff";
        } else if (ch === "▄") {
          bot = cell.fg || "#e6f4ff";
        } else if (ch === "█") {
          top = cell.fg || "#e6f4ff";
          bot = cell.fg || "#e6f4ff";
        } else if (ch !== " ") {
          top = cell.fg || "#e6f4ff";
          bot = cell.fg || "#e6f4ff";
        }
        px[r * 2][c] = top;
        px[r * 2 + 1][c] = bot;
      }
    }
    return { W: W, H: H, px: px };
  }

  function packFromPixels(px, W, H) {
    const rows = Math.ceil(H / 2);
    const cells = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      const topRow = px[r * 2];
      const botRow = (r * 2 + 1 < H) ? px[r * 2 + 1] : null;
      for (let c = 0; c < W; c++) {
        const t = topRow[c];
        const b = botRow ? botRow[c] : null;
        if (!t && !b) {
          row.push({ ch: " ", fg: "#e6f4ff", bg: null });
        } else if (t && !b) {
          row.push({ ch: "▀", fg: t, bg: null });
        } else if (!t && b) {
          row.push({ ch: "▄", fg: b, bg: null });
        } else if (t === b) {
          row.push({ ch: "█", fg: t, bg: null });
        } else {
          row.push({ ch: "▀", fg: t, bg: b });
        }
      }
      cells.push(row);
    }
    return { cols: W, rows: rows, cells: cells };
  }

  function transformGrid(grid, rot90, flipH, flipV) {
    const r90 = ((rot90 || 0) % 4 + 4) % 4;
    if (r90 === 0 && !flipH && !flipV) {
      return {
        cols: grid.cols,
        rows: grid.rows,
        cells: grid.cells.map(row => row.map(cell => ({ ch: cell.ch, fg: cell.fg, bg: cell.bg })))
      };
    }

    if (isHalfBlockGrid(grid)) {
      const src = unpackToPixels(grid);
      const W = src.W;
      const H = src.H;
      const outW = (r90 === 1 || r90 === 3) ? H : W;
      const outH = (r90 === 1 || r90 === 3) ? W : H;
      const outPx = new Array(outH);
      for (let y = 0; y < outH; y++) outPx[y] = new Array(outW).fill(null);

      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const val = src.px[y][x];
          if (!val) continue;
          const sx = flipH ? (W - 1 - x) : x;
          const sy = flipV ? (H - 1 - y) : y;
          let dx, dy;
          if (r90 === 0)      { dx = sx;         dy = sy; }
          else if (r90 === 1) { dx = H - 1 - sy; dy = sx; }
          else if (r90 === 2) { dx = W - 1 - sx; dy = H - 1 - sy; }
          else                { dx = sy;         dy = W - 1 - sx; }
          outPx[dy][dx] = val;
        }
      }
      return packFromPixels(outPx, outW, outH);
    }

    const R = grid.rows;
    const C = grid.cols;
    const outR = (r90 === 1 || r90 === 3) ? C : R;
    const outC = (r90 === 1 || r90 === 3) ? R : C;
    const cells = [];
    for (let r = 0; r < outR; r++) {
      const row = [];
      for (let c = 0; c < outC; c++) row.push({ ch: " ", fg: "#e6f4ff", bg: null });
      cells.push(row);
    }
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const src = grid.cells[r][c];
        const sr = flipV ? (R - 1 - r) : r;
        const sc = flipH ? (C - 1 - c) : c;
        let dr, dc;
        if (r90 === 0)      { dr = sr;         dc = sc; }
        else if (r90 === 1) { dr = sc;         dc = R - 1 - sr; }
        else if (r90 === 2) { dr = R - 1 - sr; dc = C - 1 - sc; }
        else                { dr = C - 1 - sc; dc = sr; }
        cells[dr][dc] = { ch: src.ch, fg: src.fg, bg: src.bg };
      }
    }
    return { cols: outC, rows: outR, cells: cells };
  }

  function pushSingleOverlay(unitId, category, list, o, delayMs, overrideDur) {
    const chosenFile = (typeof o.variantIndex === "number" && list[o.variantIndex])
      ? list[o.variantIndex]
      : list[Math.floor(Math.random() * list.length)];
    const baseGrid = gridRegistry[chosenFile];
    if (!baseGrid) return false;

    const isFullWidth = (category === "special") || baseGrid.cols >= 60;
    const rot90 = isFullWidth ? 0 : (typeof o.rot90 === "number" ? o.rot90 : Math.floor(Math.random() * 4));
    const flipH = (typeof o.flipH === "boolean") ? o.flipH : (Math.random() < 0.5);
    const flipV = (typeof o.flipV === "boolean") ? o.flipV : (Math.random() < 0.5);

    const xformed = transformGrid(baseGrid, rot90, flipH, flipV);

    const weather = o.weather || WEATHER_POOL[Math.floor(Math.random() * WEATHER_POOL.length)];
    const weatherSeed = Math.floor(Math.random() * 990) + 1;
    const weatherIntensity = 0.35 + Math.random() * 0.35;

    if (weather !== "none" && window.CellShaders) {
      window.CellShaders.applyWeathering(
        xformed.cells, xformed.rows, xformed.cols,
        weather, weatherIntensity, weatherSeed, null
      );
    }

    if (!activeOverlays[unitId]) activeOverlays[unitId] = [];
    activeOverlays[unitId].push({
      grid: xformed,
      isFullWidth: isFullWidth,
      seedR: Math.random(),
      seedC: Math.random(),
      startedAt: performance.now() + (delayMs || 0),
      duration: overrideDur || o.duration || 500
    });
    return true;
  }

  function trigger(unitId, category, opts) {
    if (!unitId) return false;
    const o = opts || {};
    const list = categoryMap[category];
    if (!list || !list.length) return false;

    // Shock 01/02: 3-6 sequential random-spot flashes one after another!
    if (category === "shock" && !o.single) {
      const count = 3 + Math.floor(Math.random() * 4); // 3 to 6 sequential flashes
      const stepMs = 125;
      const flashDur = 210;
      let any = false;
      for (let i = 0; i < count; i++) {
        if (pushSingleOverlay(unitId, category, list, o, i * stepMs, flashDur)) any = true;
      }
      return any;
    }

    return pushSingleOverlay(unitId, category, list, o, o.delayMs || 0, o.duration || 500);
  }

  function clearUnit(unitId) {
    delete activeOverlays[unitId];
  }

  function compositeOntoBuffer(buf, rows, cols, unitId, now) {
    const list = activeOverlays[unitId];
    if (!list || !list.length) return;
    const ts = now || performance.now();

    const alive = list.filter(item => ts <= (item.startedAt + item.duration));
    activeOverlays[unitId] = alive;
    if (!alive.length) return;

    for (let k = 0; k < alive.length; k++) {
      const ov = alive[k];
      if (ts < ov.startedAt) continue;
      const g = ov.grid;
      let startR = 0;
      let startC = 0;

      if (ov.isFullWidth) {
        startR = Math.floor((rows - g.rows) / 2);
        startC = Math.floor((cols - g.cols) / 2);
      } else if (cols <= 28 && rows <= 20) {
        const jitterR = Math.round((ov.seedR - 0.5) * 4);
        const jitterC = Math.round((ov.seedC - 0.5) * 6);
        startR = Math.floor((rows - g.rows) / 2) + jitterR;
        startC = Math.floor((cols - g.cols) / 2) + jitterC;
      } else {
        const maxR = Math.max(0, rows - g.rows);
        const maxC = Math.max(0, cols - g.cols);
        startR = maxR > 0 ? Math.floor(ov.seedR * (maxR + 1)) : Math.floor((rows - g.rows) / 2);
        startC = maxC > 0 ? Math.floor(ov.seedC * (maxC + 1)) : Math.floor((cols - g.cols) / 2);
      }

      for (let r = 0; r < g.rows; r++) {
        const dr = startR + r;
        if (dr < 0 || dr >= rows) continue;
        const srcRow = g.cells[r];
        const dstRow = buf[dr];
        for (let c = 0; c < g.cols; c++) {
          const dc = startC + c;
          if (dc < 0 || dc >= cols) continue;
          const cell = srcRow[c];
          const hasBg = !!(cell.bg && cell.bg !== "transparent" && cell.bg !== "rgba(0, 0, 0, 0)");
          if (cell.ch === " " && !hasBg) continue;
          dstRow[dc].ch = cell.ch;
          dstRow[dc].fg = cell.fg || dstRow[dc].fg;
          if (hasBg) dstRow[dc].bg = cell.bg;
        }
      }
    }
  }

  return {
    setCategories: setCategories,
    registerGrid: registerGrid,
    hasGrid: hasGrid,
    transformGrid: transformGrid,
    trigger: trigger,
    clearUnit: clearUnit,
    compositeOntoBuffer: compositeOntoBuffer
  };
})();
