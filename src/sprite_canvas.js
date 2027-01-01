// Night City Slay - Shared Canvas Grid Cell Renderer (src/sprite_canvas.js)
// Shared by BOTH the Game and ASCII Studio.
// Natively loads Studio .json cell grids (zero DOM parsing) AND .html half-block exports,
// draws crisply to <canvas> with integer cell scaling, and delegates animation to SpriteAnim.

window.SpriteCanvas = (function () {
  const parsedCache = {};

  function normalizeGridObject(obj, fallbackText) {
    if (!obj || !Array.isArray(obj.grid) || !obj.grid.length) {
      return parseHtmlToGrid(null, fallbackText);
    }
    const rows = obj.grid.length;
    const cols = Math.max.apply(null, obj.grid.map(r => (Array.isArray(r) ? r.length : 0)).concat([1]));
    const cells = obj.grid.map(r => {
      const out = [];
      for (let c = 0; c < cols; c++) {
        const cell = (r && r[c]) || {};
        out.push({
          ch: cell.ch || " ",
          fg: cell.fg || "#e6f4ff",
          bg: cell.bg || null
        });
      }
      return out;
    });
    return { cols: cols, rows: rows, cells: cells, meta: obj.meta || null };
  }

  function parseHtmlToGrid(html, fallbackText) {
    if (!html) {
      const lines = (fallbackText || "NO ART").split("\n");
      const cols = Math.max.apply(null, lines.map(l => l.length).concat([1]));
      return {
        cols: cols,
        rows: lines.length,
        cells: lines.map(l => l.padEnd(cols, " ").split("").map(ch => ({ ch: ch, fg: "#00f0ff", bg: null })))
      };
    }

    if (typeof html === "object" && Array.isArray(html.grid)) {
      return normalizeGridObject(html, fallbackText);
    }
    if (typeof html === "string" && html.trim().charAt(0) === "{") {
      try {
        const parsed = JSON.parse(html);
        if (parsed && Array.isArray(parsed.grid)) {
          return normalizeGridObject(parsed, fallbackText);
        }
      } catch (_) {}
    }

    const doc = new DOMParser().parseFromString(String(html), "text/html");
    const pre = doc.querySelector("pre") || doc.body;
    const rowsData = [[]];

    function walk(node, curFg, curBg) {
      if (node.nodeType === 3) {
        const text = node.nodeValue || "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === "\r") continue;
          if (ch === "\n") rowsData.push([]);
          else rowsData[rowsData.length - 1].push({ ch: ch, fg: curFg, bg: curBg });
        }
      } else if (node.nodeType === 1) {
        const tag = node.tagName.toLowerCase();
        if (tag === "br") { rowsData.push([]); return; }
        const style = node.style || {};
        const nextFg = style.color || curFg;
        const nextBg = style.backgroundColor || style.background || curBg;
        for (let i = 0; i < node.childNodes.length; i++) {
          walk(node.childNodes[i], nextFg, nextBg);
        }
      }
    }

    walk(pre, "#e6f4ff", null);
    while (rowsData.length && rowsData[rowsData.length - 1].length === 0) rowsData.pop();
    while (rowsData.length && rowsData[0].length === 0) rowsData.shift();

    const cols = Math.max.apply(null, rowsData.map(r => r.length).concat([1]));
    const cells = rowsData.map(r => {
      const padded = r.slice();
      while (padded.length < cols) padded.push({ ch: " ", fg: "#e6f4ff", bg: null });
      return padded;
    });
    return { cols: cols, rows: Math.max(cells.length, 1), cells: cells };
  }

  function getGrid(key, rawAsset, fallbackText) {
    if (!parsedCache[key] && rawAsset) {
      parsedCache[key] = parseHtmlToGrid(rawAsset, fallbackText);
    }
    return parsedCache[key] || parseHtmlToGrid(null, fallbackText);
  }

  function invalidateKey(key) {
    if (key) delete parsedCache[key];
  }

  function parseColorRgb(col) {
    if (!col || typeof col !== "string") return null;
    const s = col.trim().toLowerCase().replace(/\s+/g, "");
    if (s === "black") return [0, 0, 0];
    if (s.charAt(0) === "#") {
      const hex = s.slice(1);
      if (hex.length === 3) {
        return [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16)];
      }
      if (hex.length >= 6) {
        return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
      }
      return null;
    }
    const m = /^rgba?\((\d+),(\d+),(\d+)/.exec(s);
    if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
    return null;
  }

  function isExactPureBlack(col) {
    const rgb = parseColorRgb(col);
    return !!(rgb && rgb[0] === 0 && rgb[1] === 0 && rgb[2] === 0);
  }

  function isTransparentVal(col) {
    if (!col) return true;
    const s = String(col).trim().toLowerCase().replace(/\s+/g, "");
    return s === "transparent" || s === "rgba(0,0,0,0)";
  }

  function computeDarkBgAlpha(col, baseAlpha, maxLuma) {
    const rgb = parseColorRgb(col);
    if (!rgb) return 1;
    const r = rgb[0], g = rgb[1], b = rgb[2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const coreCut = Math.max(12, Math.round(maxLuma * 0.6));
    if (luma <= coreCut && sat <= 16) return baseAlpha;
    if (luma <= maxLuma && sat <= 20) {
      const t = (luma - coreCut) / Math.max(1, maxLuma - coreCut);
      return baseAlpha + (0.85 - baseAlpha) * t;
    }
    return 1;
  }

  function draw(canvasId, grid, opts) {
    const canvas = typeof canvasId === "string" ? document.getElementById(canvasId) : canvasId;
    if (!canvas || !grid) return;
    const o = opts || {};
    const isDead = !!o.isDead;
    const transparentBg = !!o.transparentBg;
    const hasDarkBgAlpha = typeof o.darkBgAlpha === "number" && o.darkBgAlpha < 1;
    const darkBgAlpha = hasDarkBgAlpha ? Math.max(0, Math.min(1, o.darkBgAlpha)) : 1;
    const darkBgMaxLuma = typeof o.darkBgMaxLuma === "number" ? o.darkBgMaxLuma : 28;
    const hasBlackAlpha = hasDarkBgAlpha || (typeof o.pureBlackAlpha === "number" && o.pureBlackAlpha < 1);
    const pureBlackAlpha = hasDarkBgAlpha ? darkBgAlpha : (hasBlackAlpha ? Math.max(0, Math.min(1, o.pureBlackAlpha)) : 1);

    const parent = canvas.parentElement;
    const availW = o.forceWidth || Math.max(40, (parent ? parent.clientWidth : 420) - 2);
    let cellW = o.cellW || Math.max(2, Math.floor(availW / grid.cols));
    let cellH = o.cellH || Math.max(4, Math.floor(cellW * 1.95));
    if (o.maxHeight && o.maxHeight > 24 && !o.cellW && !o.cellH) {
      const maxCellH = Math.max(4, Math.floor(o.maxHeight / Math.max(1, grid.rows)));
      if (cellH > maxCellH) {
        cellH = maxCellH;
        cellW = Math.max(2, Math.round(cellH / 1.95));
      }
    }

    const targetW = grid.cols * cellW;
    const targetH = grid.rows * cellH;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext("2d");
    if (transparentBg || hasBlackAlpha) {
      ctx.clearRect(0, 0, targetW, targetH);
    } else {
      ctx.fillStyle = "#090A0F";
      ctx.fillRect(0, 0, targetW, targetH);
    }

    const composed = window.SpriteAnim
      ? window.SpriteAnim.composeFrame(grid, o)
      : { buf: grid.cells, frame: 0 };
    const buf = composed.buf;
    const frame = composed.frame;

    ctx.font = "bold " + Math.max(6, cellH) + 'px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    const topH = Math.ceil(cellH / 2);
    const botYOff = Math.floor(cellH / 2);
    const botH = cellH - botYOff;

    function fillRectColor(col, rx, ry, rw, rh) {
      if (isTransparentVal(col)) {
        if (hasBlackAlpha && !transparentBg) {
          ctx.globalAlpha = pureBlackAlpha;
          ctx.fillStyle = "#000000";
          ctx.fillRect(rx, ry, rw, rh);
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (hasDarkBgAlpha) {
        const a = computeDarkBgAlpha(col, darkBgAlpha, darkBgMaxLuma);
        ctx.globalAlpha = a;
        ctx.fillStyle = col;
        ctx.fillRect(rx, ry, rw, rh);
        ctx.globalAlpha = 1;
        return;
      }
      if (hasBlackAlpha && isExactPureBlack(col)) {
        ctx.globalAlpha = pureBlackAlpha;
        ctx.fillStyle = "#000000";
        ctx.fillRect(rx, ry, rw, rh);
        ctx.globalAlpha = 1;
        return;
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      ctx.fillRect(rx, ry, rw, rh);
    }

    for (let r = 0; r < grid.rows; r++) {
      const row = buf[r];
      const rowShift = isDead && ((r + frame) % 5 === 0) ? ((frame % 2 === 0 ? 1 : -1) * cellW) : 0;
      for (let c = 0; c < grid.cols; c++) {
        const cell = row[c];
        const x = c * cellW + rowShift;
        const y = r * cellH;
        const ch = cell.ch;
        const fg = cell.fg || "#e6f4ff";
        const bg = cell.bg;

        if (ch === "▀") {
          fillRectColor(fg, x, y, cellW, topH);
          fillRectColor(bg, x, y + botYOff, cellW, botH);
        } else if (ch === "▄") {
          fillRectColor(bg, x, y, cellW, topH);
          fillRectColor(fg, x, y + botYOff, cellW, botH);
        } else if (ch === "█") {
          fillRectColor(fg, x, y, cellW, cellH);
        } else if (ch === " ") {
          fillRectColor(bg, x, y, cellW, cellH);
        } else {
          fillRectColor(bg, x, y, cellW, cellH);
          ctx.globalAlpha = (hasBlackAlpha && isExactPureBlack(fg)) ? pureBlackAlpha : 1;
          ctx.fillStyle = fg;
          ctx.fillText(ch, x, y);
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.globalAlpha = 1;

    // Optional cyberpunk loop-seam glitch mask (used by 30-frame animated 80x22 Hub sprites on f27-f30 + wrap)
    const seamPower = (typeof o.loopSeamGlitch === "number") ? Math.max(0, Math.min(1, o.loopSeamGlitch)) : 0;
    if (seamPower > 0.02) {
      applyLoopSeamGlitch(canvas, ctx, o.now || performance.now(), seamPower);
    }
  }

  function seamHash(x, y, s) {
    let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) % 1000;
  }

  function applyLoopSeamGlitch(canvas, ctx, nowMs, power) {
    const W = canvas.width;
    const H = canvas.height;
    if (W < 8 || H < 8) return;
    const gFrame = Math.floor(nowMs / 45);

    ctx.save();

    // 1. Horizontal slice tears + neon chromatic ribbons
    const tearCount = Math.round(2 + power * 9);
    const maxShift = Math.round(4 + power * 24);
    for (let i = 0; i < tearCount; i++) {
      const h1 = seamHash(i + 13, gFrame, 41);
      const h2 = seamHash(i + 37, gFrame, 83);
      const sy = Math.floor((h1 / 1000) * Math.max(1, H - 10));
      const sh = Math.max(2, Math.min(18, 3 + (h2 % (5 + Math.round(power * 12)))));
      const dx = Math.round(((h2 / 1000) * 2 - 1) * maxShift);
      if (dx !== 0) {
        try { ctx.drawImage(canvas, 0, sy, W, sh, dx, sy, W, sh); } catch (_) {}
      }
      ctx.fillStyle = (i % 3 === 0) ? "#ff0055" : (i % 3 === 1 ? "#00f0ff" : "#fcee0a");
      ctx.globalAlpha = 0.10 + power * 0.24;
      ctx.fillRect(0, sy, W, Math.max(1, Math.floor(sh * 0.40)));
    }

    // 2. Seam corruption blocks when masking f27..f30 loop restart
    if (power >= 0.42) {
      const blkCount = Math.round(3 + power * 10);
      for (let b = 0; b < blkCount; b++) {
        const bx = Math.floor((seamHash(b + 7, gFrame, 127) / 1000) * Math.max(1, W - 24));
        const by = Math.floor((seamHash(b + 23, gFrame, 211) / 1000) * Math.max(1, H - 10));
        const bw = 14 + (seamHash(b, gFrame, 263) % 52);
        const bh = 3 + (seamHash(b, gFrame, 293) % 9);
        ctx.fillStyle = (b % 3 === 0) ? "#05070d" : (b % 3 === 1 ? "#ff0055" : "#00f0ff");
        ctx.globalAlpha = 0.20 + power * 0.30;
        ctx.fillRect(bx, by, bw, bh);
      }
    }

    // 3. Scattered cyberpunk glitch glyphs
    const glyphCount = Math.round(3 + power * 14);
    const glyphs = ["░", "▒", "▓", "█", "§", "Ø", "╳", "╬", "◈"];
    ctx.font = '900 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    for (let g = 0; g < glyphCount; g++) {
      const gx = Math.floor((seamHash(g, gFrame, 97) / 1000) * Math.max(1, W - 10));
      const gy = Math.floor((seamHash(g, gFrame, 151) / 1000) * Math.max(1, H - 10));
      ctx.fillStyle = (g % 2 === 0) ? "#00f0ff" : "#ff0055";
      ctx.globalAlpha = 0.26 + power * 0.46;
      ctx.fillText(glyphs[(g + gFrame) % glyphs.length], gx, gy);
    }

    // 4. Brief static flash at peak seam wrap (f30)
    if (power > 0.72 && gFrame % 2 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = (power - 0.60) * 0.22;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  return {
    normalizeGridObject: normalizeGridObject,
    parseHtmlToGrid: parseHtmlToGrid,
    getGrid: getGrid,
    invalidateKey: invalidateKey,
    draw: draw
  };
})();
