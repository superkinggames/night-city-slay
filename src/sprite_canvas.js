// Night City Slay - Canvas Grid Cell Renderer (src/sprite_canvas.js)
// Parses .html half-block exports once into a fixed { char, fg, bg } grid,
// draws crisply to <canvas> with exact aspect ratio, and applies live per-cell
// ASCII glyph swaps for status effects and flatlined enemy glitching.

window.SpriteCanvas = (function () {
  const CRYPTIC = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
  const parsedCache = {};

  function parseHtmlToGrid(html, fallbackText) {
    if (!html) {
      const lines = (fallbackText || "NO ART").split("\n");
      const cols = Math.max(...lines.map(l => l.length), 1);
      return { cols, rows: lines.length, cells: lines.map(l => l.padEnd(cols, " ").split("").map(ch => ({ ch, fg: "#00f0ff", bg: null }))) };
    }
    const doc = new DOMParser().parseFromString(html, "text/html");
    const pre = doc.querySelector("pre") || doc.body;
    const rowsData = [[]];

    function walk(node, curFg, curBg) {
      if (node.nodeType === 3) {
        const text = node.nodeValue || "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === "\r") continue;
          if (ch === "\n") {
            rowsData.push([]);
          } else {
            rowsData[rowsData.length - 1].push({ ch, fg: curFg, bg: curBg });
          }
        }
      } else if (node.nodeType === 1) {
        const tag = node.tagName.toLowerCase();
        if (tag === "br") {
          rowsData.push([]);
          return;
        }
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

    const cols = Math.max(...rowsData.map(r => r.length), 1);
    const cells = rowsData.map(r => {
      const padded = r.slice();
      while (padded.length < cols) padded.push({ ch: " ", fg: "#e6f4ff", bg: null });
      return padded;
    });

    return { cols, rows: Math.max(cells.length, 1), cells };
  }

  function getGrid(key, html, fallbackText) {
    if (!parsedCache[key] && html) {
      parsedCache[key] = parseHtmlToGrid(html, fallbackText);
    }
    return parsedCache[key] || parseHtmlToGrid(null, fallbackText);
  }

  function draw(canvasId, grid, opts) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !grid) return;
    const o = opts || {};
    const statusObj = o.status || {};
    const statusKeys = Object.keys(statusObj);
    const isDead = !!o.isDead;
    const tick = o.tick || 0;
    const flatlineTint = !!o.flatlineTint;

    const parent = canvas.parentElement;
    const availW = Math.max(40, (parent ? parent.clientWidth : 360) - 2);
    const cellW = Math.max(2, Math.floor(availW / grid.cols));
    const cellH = Math.max(4, Math.floor(cellW * 1.95));

    const targetW = grid.cols * cellW;
    const targetH = grid.rows * cellH;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#090A0F";
    ctx.fillRect(0, 0, targetW, targetH);

    const activeStatus = isDead ? "GLITCH" : (statusKeys[0] || null);
    const statusMeta = (activeStatus && window.STATUS_EFFECTS && window.STATUS_EFFECTS[activeStatus]) || null;
    const swapGlyphs = statusMeta && statusMeta.glyphs ? statusMeta.glyphs : CRYPTIC;
    const swapColor = isDead ? "#ff0055" : (statusMeta ? statusMeta.color : null);

    ctx.font = "bold " + Math.max(6, cellH) + 'px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    for (let r = 0; r < grid.rows; r++) {
      const row = grid.cells[r];
      const rowShift = isDead && ((r + tick) % 5 === 0) ? ((tick % 2 === 0 ? 1 : -1) * cellW) : 0;
      for (let c = 0; c < grid.cols; c++) {
        const cell = row[c];
        const x = c * cellW + rowShift;
        const y = r * cellH;

        let ch = cell.ch;
        let fg = cell.fg || "#e6f4ff";
        let bg = cell.bg;

        if (flatlineTint && ch !== " ") {
          fg = (r + tick) % 2 === 0 ? "#ff0055" : "#ff4d79";
        }

        // Per-cell ASCII glyph swap animation for dead enemies or active status effects
        const hash = (r * 31 + c * 17 + tick * 13) % 29;
        if (isDead && ch !== " " && hash < 7) {
          ch = CRYPTIC[(r + c + tick) % CRYPTIC.length];
          fg = "#ff0055";
        } else if (activeStatus && swapColor && ch !== " " && hash < 4) {
          ch = swapGlyphs[(r + c + tick) % swapGlyphs.length];
          fg = swapColor;
        }

        if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") {
          ctx.fillStyle = bg;
          ctx.fillRect(x, y, cellW, cellH);
        }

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

  return { getGrid, draw };
})();
