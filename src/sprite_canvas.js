  function isExactPureBlack(col) {
    if (!col || typeof col !== "string") return false;
    const s = col.trim().toLowerCase().replace(/\s+/g, "");
    return s === "#000000" || s === "#000" || s === "rgb(0,0,0)" || s === "rgba(0,0,0,1)" || s === "black";
  }

  function isTransparentVal(col) {
    if (!col) return true;
    const s = String(col).trim().toLowerCase().replace(/\s+/g, "");
    return s === "transparent" || s === "rgba(0,0,0,0)";
  }

  function draw(canvasId, grid, opts) {
    const canvas = typeof canvasId === "string" ? document.getElementById(canvasId) : canvasId;
    if (!canvas || !grid) return;
    const o = opts || {};
    const isDead = !!o.isDead;
    const transparentBg = !!o.transparentBg;
    const hasBlackAlpha = typeof o.pureBlackAlpha === "number" && o.pureBlackAlpha < 1;
    const pureBlackAlpha = hasBlackAlpha ? Math.max(0, Math.min(1, o.pureBlackAlpha)) : 1;

    const parent = canvas.parentElement;
    const availW = o.forceWidth || Math.max(40, (parent ? parent.clientWidth : 420) - 2);
    const cellW = o.cellW || Math.max(2, Math.floor(availW / grid.cols));
    const cellH = o.cellH || Math.max(4, Math.floor(cellW * 1.95));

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
  }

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

  function draw(canvasId, grid, opts) {
    const canvas = typeof canvasId === "string" ? document.getElementById(canvasId) : canvasId;
    if (!canvas || !grid) return;
    const o = opts || {};
    const isDead = !!o.isDead;

    const parent = canvas.parentElement;
    const availW = o.forceWidth || Math.max(40, (parent ? parent.clientWidth : 420) - 2);
    const cellW = o.cellW || Math.max(2, Math.floor(availW / grid.cols));
    const cellH = o.cellH || Math.max(4, Math.floor(cellW * 1.95));

    const targetW = grid.cols * cellW;
    const targetH = grid.rows * cellH;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#090A0F";
    ctx.fillRect(0, 0, targetW, targetH);

    const composed = window.SpriteAnim
      ? window.SpriteAnim.composeFrame(grid, o)
      : { buf: grid.cells, frame: 0 };
    const buf = composed.buf;
    const frame = composed.frame;

    ctx.font = "bold " + Math.max(6, cellH) + 'px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    for (let r = 0; r < grid.rows; r++) {
      const row = buf[r];
      const rowShift = isDead && ((r + frame) % 5 === 0) ? ((frame % 2 === 0 ? 1 : -1) * cellW) : 0;
      for (let c = 0; c < grid.cols; c++) {
        const cell = row[c];
        const x = c * cellW + rowShift;
        const y = r * cellH;

        if (cell.bg && cell.bg !== "transparent" && cell.bg !== "rgba(0, 0, 0, 0)") {
          ctx.fillStyle = cell.bg;
          ctx.fillRect(x, y, cellW, cellH);
        }

        const ch = cell.ch;
        const fg = cell.fg || "#e6f4ff";
        if (ch === "▀") {
          ctx.fillStyle = fg;
          ctx.fillRect(x, y, cellW, Math.ceil(cellH / 2));
        } else if (ch === "▄") {
          ctx.fillStyle = fg;
          ctx.fillRect(x, y + Math.floor(cellH / 2), cellW, Math.ceil(cellH / 2));
        } else if (ch === "█") {
          ctx.fillStyle = fg;
          ctx.fillRect(x, y, cellW, cellH);
        } else if (ch !== " ") {
          ctx.fillStyle = fg;
          ctx.fillText(ch, x, y);
        }
      }
    }
  }

  return {
    normalizeGridObject: normalizeGridObject,
    parseHtmlToGrid: parseHtmlToGrid,
    getGrid: getGrid,
    invalidateKey: invalidateKey,
    draw: draw
  };
})();
