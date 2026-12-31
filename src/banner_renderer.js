// ============================================================================
// NIGHT CITY SLAY // DYNAMIC ASCII BANNERS & OPENING SPLASH (src/banner_renderer.js)
// Implements CP - MDS Core Mechanics, ASCII Styles & ANM-077:
//   1. Retires the static NIGHT CITY SLAY top header in favor of:
//        - Top Banner: Colored ASCII text for the active District
//        - Sub Banner: Colored ASCII text for the active Mission Location
//      Both rendered over subtly animated thematic ASCII background textures.
//   2. Renders the Opening Splash Screen (80x68 Half-Block ASCII placeholder
//      that automatically upgrades to assets/ui/splash_screen_80x68.json once
//      custom art is uploaded).
// ============================================================================
window.BannerRenderer = (function () {
  // Compact 5x5 crisp cyber-block bitmap font for sharp ASCII banners
  const FONT = {
    "A": ["01110","10001","11111","10001","10001"],
    "B": ["11110","10001","11110","10001","11110"],
    "C": ["01111","10000","10000","10000","01111"],
    "D": ["11110","10001","10001","10001","11110"],
    "E": ["11111","10000","11110","10000","11111"],
    "F": ["11111","10000","11110","10000","10000"],
    "G": ["01111","10000","10111","10001","01111"],
    "H": ["10001","10001","11111","10001","10001"],
    "I": ["11111","00100","00100","00100","11111"],
    "J": ["00111","00010","00010","10010","01100"],
    "K": ["10001","10010","11100","10010","10001"],
    "L": ["10000","10000","10000","10000","11111"],
    "M": ["10001","11011","10101","10001","10001"],
    "N": ["10001","11001","10101","10011","10001"],
    "O": ["01110","10001","10001","10001","01110"],
    "P": ["11110","10001","11110","10000","10000"],
    "Q": ["01110","10001","10101","10010","01101"],
    "R": ["11110","10001","11110","10010","10001"],
    "S": ["01111","10000","01110","00001","11110"],
    "T": ["11111","00100","00100","00100","00100"],
    "U": ["10001","10001","10001","10001","01110"],
    "V": ["10001","10001","10001","01010","00100"],
    "W": ["10001","10001","10101","11011","10001"],
    "X": ["10001","01010","00100","01010","10001"],
    "Y": ["10001","01010","00100","00100","00100"],
    "Z": ["11111","00010","00100","01000","11111"],
    "0": ["01110","10011","10101","11001","01110"],
    "1": ["00100","01100","00100","00100","01110"],
    "2": ["01110","10001","00110","01000","11111"],
    "3": ["11110","00001","01110","00001","11110"],
    "4": ["10010","10010","11111","00010","00010"],
    "5": ["11111","10000","11110","00001","11110"],
    "6": ["01110","10000","11110","10001","01110"],
    "7": ["11111","00001","00010","00100","00100"],
    "8": ["01110","10001","01110","10001","01110"],
    "9": ["01110","10001","01111","00001","01110"],
    "-": ["00000","00000","11111","00000","00000"],
    ":": ["00000","00100","00000","00100","00000"],
    ".": ["00000","00000","00000","00000","00100"],
    "'": ["00100","00100","00000","00000","00000"],
    "/": ["00001","00010","00100","01000","10000"],
    "&": ["01100","10010","01101","10010","01101"],
    "!": ["00100","00100","00100","00000","00100"],
    " ": ["000","000","000","000","000"]
  };

  // Thematic palettes & animated ASCII texture styles per District
  const THEMES = {
    watson: {
      bg: "#050912",
      texChars: ["|", ":", ".", "░", "·"],
      texColors: ["#0b2236", "#10324f", "#174469"],
      grad: ["#00f0ff", "#38bdf8", "#fcee0a"],
      shadow: "#081c2e",
      accent: "#00f0ff",
      mode: "rain"
    },
    westbrook: {
      bg: "#0c0512",
      texChars: ["░", "▒", "·", "°", "+"],
      texColors: ["#2d0c3a", "#451256", "#5e185c"],
      grad: ["#ff2a85", "#ff66b2", "#fcee0a"],
      shadow: "#2b0624",
      accent: "#ff2a85",
      mode: "drift"
    },
    japantown: {
      bg: "#0c0512",
      texChars: ["░", "▒", "·", "°", "┼"],
      texColors: ["#330c2e", "#4d1244", "#661858"],
      grad: ["#ff0055", "#ff77aa", "#00f0ff"],
      shadow: "#2b0620",
      accent: "#ff0055",
      mode: "drift"
    },
    badlands: {
      bg: "#100904",
      texChars: ["~", ".", ":", "░", "-"],
      texColors: ["#331d0b", "#4c2b10", "#663a15"],
      grad: ["#ffaa00", "#fcee0a", "#ff5e00"],
      shadow: "#2a1405",
      accent: "#ffaa00",
      mode: "sand"
    },
    "santo domingo": {
      bg: "#0d0806",
      texChars: ["+", "·", ":", "░", "="],
      texColors: ["#2d1b10", "#422716", "#59341d"],
      grad: ["#ff7b00", "#fcee0a", "#00ff9d"],
      shadow: "#261208",
      accent: "#ff7b00",
      mode: "sparks"
    },
    heywood: {
      bg: "#0f0708",
      texChars: ["/", "·", "░", ":", "\\"],
      texColors: ["#361515", "#4f2018", "#662c18"],
      grad: ["#fcee0a", "#ffaa00", "#ff3355"],
      shadow: "#290e0e",
      accent: "#fcee0a",
      mode: "bars"
    },
    pacifica: {
      bg: "#060910",
      texChars: ["░", "▒", "~", "▓", "·"],
      texColors: ["#171b38", "#232a52", "#163a47"],
      grad: ["#b829ff", "#00f0ff", "#00ff9d"],
      shadow: "#140b2b",
      accent: "#b829ff",
      mode: "static"
    },
    "city center": {
      bg: "#0c0408",
      texChars: ["┼", "─", "│", "·", "░"],
      texColors: ["#360814", "#4f0c1d", "#6b1026"],
      grad: ["#ff0055", "#ff4d79", "#fcee0a"],
      shadow: "#2b040d",
      accent: "#ff0055",
      mode: "grid"
    },
    garage: {
      bg: "#060b0f",
      texChars: ["=", "-", "·", "░", ">"],
      texColors: ["#102938", "#1a3c4f", "#245066"],
      grad: ["#00ff9d", "#00f0ff", "#fcee0a"],
      shadow: "#081c24",
      accent: "#00ff9d",
      mode: "bars"
    },
    dogtown: {
      bg: "#110706",
      texChars: ["/", "▓", "░", "!", "+"],
      texColors: ["#3d1410", "#592212", "#263d14"],
      grad: ["#ff5500", "#fcee0a", "#ff0055"],
      shadow: "#2b0906",
      accent: "#ffaa00",
      mode: "sparks"
    },
    afterlife: {
      bg: "#080614",
      texChars: ["|", "░", "▒", "·", "═"],
      texColors: ["#122e40", "#2f144a", "#19455c"],
      grad: ["#00f0ff", "#b829ff", "#fcee0a"],
      shadow: "#140826",
      accent: "#00f0ff",
      mode: "bars"
    },
    embers: {
      bg: "#10080c",
      texChars: ["·", "°", "░", ":", "─"],
      texColors: ["#3b2410", "#4d1a2e", "#664016"],
      grad: ["#fcee0a", "#ffaa00", "#ff66b2"],
      shadow: "#261210",
      accent: "#fcee0a",
      mode: "drift"
    }
  };

  function pickTheme(district, subText) {
    const d = String(district || "Watson").trim().toLowerCase();
    const s = String(subText || "").trim().toLowerCase();
    if (s.indexOf("afterlife") !== -1) return THEMES.afterlife;
    if (s.indexOf("embers") !== -1) return THEMES.embers;
    if (s.indexOf("garage") !== -1) return THEMES.garage;
    if (d.indexOf("dogtown") !== -1 || s.indexOf("dogtown") !== -1 || s.indexOf("black market") !== -1 || s.indexOf("sapphire") !== -1 || s.indexOf("cynosure") !== -1) return THEMES.dogtown;
    if (THEMES[d]) return THEMES[d];
    if (d.indexOf("japan") !== -1) return THEMES.japantown;
    if (d.indexOf("west") !== -1) return THEMES.westbrook;
    if (d.indexOf("bad") !== -1) return THEMES.badlands;
    if (d.indexOf("santo") !== -1) return THEMES["santo domingo"];
    if (d.indexOf("hey") !== -1) return THEMES.heywood;
    if (d.indexOf("pacif") !== -1) return THEMES.pacifica;
    if (d.indexOf("city") !== -1 || d.indexOf("corpo") !== -1 || d.indexOf("arasaka") !== -1) return THEMES["city center"];
    return THEMES.watson;
  }

  function hash2(x, y, s) {
    let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) % 1000;
  }

  function hexToRgb(hex) {
    const h = String(hex || "#00f0ff").replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16) || 0,
      parseInt(h.slice(2, 4), 16) || 0,
      parseInt(h.slice(4, 6), 16) || 0
    ];
  }

  function lerpColor(stops, t) {
    const c = Math.max(0, Math.min(1, t));
    if (!stops || !stops.length) return "#00f0ff";
    if (stops.length === 1) return stops[0];
    const scaled = c * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(scaled));
    const f = scaled - idx;
    const a = hexToRgb(stops[idx]);
    const b = hexToRgb(stops[idx + 1]);
    return "rgb(" +
      Math.round(a[0] + (b[0] - a[0]) * f) + "," +
      Math.round(a[1] + (b[1] - a[1]) * f) + "," +
      Math.round(a[2] + (b[2] - a[2]) * f) + ")";
  }

  function drawAnimatedTexture(ctx, cols, rows, cellW, cellH, theme, now) {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, cols * cellW, rows * cellH);

    const t = Math.floor((now || performance.now()) / 240); // slow subtle ~4 FPS shift
    ctx.font = "bold " + Math.max(7, Math.floor(cellH * 0.88)) + 'px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let show = false;
        let ci = 0;
        let gi = 0;

        if (theme.mode === "rain") {
          const dropY = (hash2(c, 7, 1) + t) % (rows + 5);
          const d = dropY - r;
          if (d >= 0 && d <= 2 && hash2(c, 13, 3) < 420) {
            show = true;
            ci = d === 0 ? 2 : (d === 1 ? 1 : 0);
            gi = d === 0 ? 0 : 1;
          } else if (hash2(c, r, 5) < 60) {
            show = true; ci = 0; gi = 4;
          }
        } else if (theme.mode === "sand") {
          const driftX = (c - t + 1000) % cols;
          const wave = Math.sin(driftX * 0.25 + r * 0.9);
          if (wave > 0.45 && hash2(driftX, r, 9) < 380) {
            show = true;
            ci = wave > 0.78 ? 2 : 1;
            gi = (driftX + r) % theme.texChars.length;
          }
        } else if (theme.mode === "grid") {
          const pulseCol = (t * 2) % cols;
          if (r % 3 === 0 || c % 6 === 0) {
            show = true;
            const near = Math.abs(c - pulseCol) <= 2;
            ci = near ? 2 : 0;
            gi = (r % 3 === 0 && c % 6 === 0) ? 0 : (r % 3 === 0 ? 1 : 2);
          }
        } else if (theme.mode === "bars") {
          const diag = (c + r * 2 - t + 1000) % 10;
          if (diag <= 1) {
            show = true;
            ci = diag === 0 ? 2 : 0;
            gi = diag === 0 ? 0 : 1;
          }
        } else if (theme.mode === "sparks") {
          const riseY = (r + t) % rows;
          if (hash2(c, riseY, 19) < 120) {
            show = true;
            ci = hash2(c, riseY, 23) % 3;
            gi = (c + riseY) % theme.texChars.length;
          }
        } else {
          // drift / static
          const h = hash2(c, r, Math.floor(t / 2));
          if (h < 180) {
            show = true;
            ci = h % theme.texColors.length;
            gi = (c + r + t) % theme.texChars.length;
          }
        }

        if (show) {
          ctx.fillStyle = theme.texColors[ci % theme.texColors.length];
          ctx.fillText(theme.texChars[gi % theme.texChars.length], c * cellW, r * cellH);
        }
      }
    }
  }

  // Draw crisp 5-row ASCII block text centered on the canvas (falls back cleanly to bold stylized text if too long)
  function drawBanner(canvasId, text, opts) {
    const canvas = (typeof canvasId === "string") ? document.getElementById(canvasId) : canvasId;
    if (!canvas) return;
    const o = opts || {};
    const now = o.now || performance.now();
    const theme = pickTheme(o.district || text, o.subText || text);
    const label = String(text || "NIGHT CITY").trim().toUpperCase();
    const isSub = !!o.isSub;

    const parent = canvas.parentElement;
    const availW = Math.max(240, (parent ? parent.clientWidth : 420) - 2);
    const cols = 64;
    const rows = isSub ? 7 : 9;
    const cellW = Math.max(4, Math.floor(availW / cols));
    const cellH = Math.max(6, Math.floor(cellW * (isSub ? 1.15 : 1.32)));
    const targetW = cols * cellW;
    const targetH = rows * cellH;

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. Subtle animated thematic ASCII background texture (ANM-077)
    //    Blends uploaded 80x14 header texture from assets/backgrounds/headers/ when loaded
    drawAnimatedTexture(ctx, cols, rows, cellW, cellH, theme, now);
    const hdrGrid = window.BgEngine ? window.BgEngine.getHeaderGrid(isSub ? "sub" : "top") : null;
    if (hdrGrid && hdrGrid.length) {
      const hRows = hdrGrid.length;
      const hCols = Array.isArray(hdrGrid[0]) ? hdrGrid[0].length : 80;
      const driftCols = Math.floor((now || performance.now()) / 550) % Math.max(1, hCols);
      const rH = targetH / hRows;
      const cW = targetW / hCols;
      ctx.save();
      ctx.globalAlpha = 0.28;
      for (let r = 0; r < hRows; r++) {
        const rowArr = hdrGrid[r];
        if (!Array.isArray(rowArr)) continue;
        for (let c = 0; c < hCols; c++) {
          const cell = rowArr[(c + driftCols) % hCols];
          if (!cell) continue;
          const colVal = (cell.ch === "▀" || cell.ch === "█") ? cell.fg : (cell.bg || cell.fg);
          if (colVal && colVal !== "#000000" && colVal !== "transparent") {
            ctx.fillStyle = colVal;
            ctx.fillRect(Math.floor(c * cW), Math.floor(r * rH), Math.ceil(cW), Math.ceil(rH));
          }
        }
      }
      ctx.restore();
    }

    // Subtle top/bottom border accent ticks
    ctx.fillStyle = theme.texColors[2];
    ctx.fillRect(0, 0, targetW, 1);
    ctx.fillRect(0, targetH - 1, targetW, 1);

    // 2. Measure 5-row bitmap text width in columns
    const clean = label.replace(/[^A-Z0-9 \-:.'\/&!]/g, "");
    const glyphs = clean.split("").map(ch => FONT[ch] || FONT[" "]);
    let totalW = 0;
    glyphs.forEach((g, idx) => {
      totalW += g[0].length + (idx < glyphs.length - 1 ? 1 : 0);
    });

    const maxColsForBitmap = cols - 4;
    const shimmer = (Math.sin(now * 0.0018) * 0.14);

    if (!isSub && totalW > 0 && totalW <= maxColsForBitmap) {
      // Render bold multi-row colored block ASCII text (█ / ▓)
      const startCol = Math.floor((cols - totalW) / 2);
      const startRow = Math.floor((rows - 5) / 2);
      let cursor = startCol;

      glyphs.forEach(g => {
        const gw = g[0].length;
        for (let gr = 0; gr < 5; gr++) {
          for (let gc = 0; gc < gw; gc++) {
            if (g[gr][gc] !== "1") continue;
            const c = cursor + gc;
            const r = startRow + gr;
            const x = c * cellW;
            const y = r * cellH;
            const tGrad = Math.max(0, Math.min(1, ((c - startCol) / Math.max(1, totalW)) + shimmer * 0.4));

            // Crisp offset shadow
            ctx.fillStyle = theme.shadow;
            ctx.fillRect(x + 1, y + 1, cellW, cellH);

            // Colored ASCII block pixel (top-bright, bottom slightly shaded)
            ctx.fillStyle = lerpColor(theme.grad, tGrad);
            ctx.fillRect(x, y, cellW, Math.max(2, cellH - 1));
            if (gr === 4) {
              ctx.fillStyle = "rgba(0,0,0,0.22)";
              ctx.fillRect(x, y + Math.floor(cellH * 0.55), cellW, Math.ceil(cellH * 0.45));
            }
          }
        }
        cursor += gw + 1;
      });
    } else {
      // Sub-banner or long location name: crisp stylized ASCII-framed neon text
      const bracketed = (o.prefix ? (o.prefix + " ") : "» ") + label + " «";
      const fontSize = Math.max(11, Math.min(isSub ? 15 : 18, Math.floor(targetW / Math.max(12, bracketed.length * 0.64))));
      ctx.font = "900 " + fontSize + 'px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const grad = ctx.createLinearGradient(targetW * 0.15, 0, targetW * 0.85, 0);
      grad.addColorStop(0, theme.grad[0]);
      grad.addColorStop(0.5, theme.grad[1] || theme.grad[0]);
      grad.addColorStop(1, theme.grad[2] || theme.grad[0]);

      ctx.fillStyle = "#04060b";
      ctx.fillText(bracketed, targetW / 2 + 2, targetH / 2 + 2);
      ctx.fillStyle = grad;
      ctx.fillText(bracketed, targetW / 2, targetH / 2);
    }

    // Optional small corner tag (e.g. ACT 1 / DISTRICT)
    if (o.cornerTag) {
      ctx.font = '900 8px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillStyle = theme.accent;
      ctx.fillText(o.cornerTag, targetW - 5, 3);
    }
  }

  // ==========================================================================
  // OPENING SPLASH SCREEN (80x68 Half-Block Placeholder -> auto-upgrades to
  // assets/ui/splash_screen_80x68.json as soon as custom art is uploaded)
  // ==========================================================================
  // Escalating Act Splash Glitch Pass:
  //   Level 1 (Act 1): Light Watson neural static — rare micro slice tears & cyan scan ticks
  //   Level 2 (Act 2): Medium Relic instability — frequent slice shifts, cyan/pink chromatic splits & corruption blocks
  //   Level 3 (Act 3): Heavy Blackwall / Relic surge — rapid multi-band tears, crimson RGB splits, dark-red interference & glyph snow
  function applyActSplashGlitch(canvas, now, level) {
    const lvl = Math.max(0, Math.min(3, level | 0));
    if (lvl <= 0 || !canvas || !canvas.width || !canvas.height) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const tMs = now || performance.now();
    const frame = Math.floor(tMs / (lvl === 3 ? 65 : (lvl === 2 ? 95 : 130)));

    const cycle = (tMs * (lvl === 3 ? 0.0052 : (lvl === 2 ? 0.0029 : 0.0017))) % 1;
    const duty = lvl === 3 ? 0.78 : (lvl === 2 ? 0.44 : 0.16);
    const inBurst = cycle < duty;
    const isPeak = (lvl === 3 && cycle < 0.28) || (lvl === 2 && cycle < 0.12);

    ctx.save();

    if (inBurst) {
      const tearCount = lvl === 3 ? (isPeak ? 10 : 6) : (lvl === 2 ? (isPeak ? 5 : 3) : 2);
      const maxShift = lvl === 3 ? (isPeak ? 26 : 15) : (lvl === 2 ? 12 : 5);
      for (let i = 0; i < tearCount; i++) {
        const h1 = hash2(i + 11, frame, lvl * 31);
        const h2 = hash2(i + 29, frame, lvl * 53);
        const sy = Math.floor((h1 / 1000) * Math.max(1, H - 18));
        const sh = Math.max(4, Math.min(lvl === 3 ? 30 : 18, 5 + (h2 % (lvl * 7 + 4))));
        const dx = Math.round(((h2 / 1000) * 2 - 1) * maxShift);
        if (dx !== 0) {
          try {
            ctx.drawImage(canvas, 0, sy, W, sh, dx, sy, W, sh);
          } catch (_) {}
        }
        if (lvl >= 2) {
          ctx.fillStyle = (lvl === 3)
            ? ((i % 2 === 0) ? "rgba(255, 0, 68, 0.22)" : "rgba(0, 240, 255, 0.16)")
            : ((i % 2 === 0) ? "rgba(0, 240, 255, 0.14)" : "rgba(255, 0, 85, 0.14)");
          ctx.fillRect(0, sy, W, Math.max(2, Math.floor(sh * 0.45)));
        }
      }
    }

    const barY = Math.floor(((tMs * (lvl === 3 ? 0.22 : (lvl === 2 ? 0.12 : 0.06))) % (H + 40)) - 20);
    ctx.fillStyle = lvl === 3
      ? "rgba(255, 0, 64, 0.20)"
      : (lvl === 2 ? "rgba(252, 238, 10, 0.11)" : "rgba(0, 240, 255, 0.07)");
    ctx.fillRect(0, barY, W, lvl === 3 ? 16 : (lvl === 2 ? 10 : 5));

    const glyphCount = inBurst
      ? (lvl === 3 ? (isPeak ? 34 : 20) : (lvl === 2 ? 11 : 4))
      : (lvl === 3 ? 8 : (lvl === 2 ? 3 : 0));
    if (glyphCount > 0) {
      const glyphs = ["░", "▒", "▓", "█", "§", "Ø", "╳", "╬", "!"];
      ctx.font = '900 ' + (lvl === 3 ? 13 : 11) + 'px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      for (let g = 0; g < glyphCount; g++) {
        const gx = Math.floor((hash2(g, frame, 71 + lvl) / 1000) * Math.max(1, W - 14));
        const gy = Math.floor((hash2(g, frame, 137 + lvl) / 1000) * Math.max(1, H - 14));
        const ch = glyphs[(g + frame) % glyphs.length];
        if (lvl === 3) {
          ctx.fillStyle = (g % 3 === 0) ? "rgba(255, 0, 68, 0.85)" : ((g % 3 === 1) ? "rgba(252, 238, 10, 0.72)" : "rgba(0, 240, 255, 0.68)");
        } else if (lvl === 2) {
          ctx.fillStyle = (g % 2 === 0) ? "rgba(0, 240, 255, 0.68)" : "rgba(255, 0, 85, 0.65)";
        } else {
          ctx.fillStyle = "rgba(0, 240, 255, 0.48)";
        }
        ctx.fillText(ch, gx, gy);
      }
    }

    if (lvl === 3) {
      const pulse = 0.08 + 0.12 * Math.abs(Math.sin(tMs * 0.006));
      ctx.fillStyle = "rgba(255, 0, 55, " + (isPeak ? (pulse + 0.08) : pulse).toFixed(3) + ")";
      ctx.fillRect(0, 0, W, 10);
      ctx.fillRect(0, H - 10, W, 10);
      if (isPeak && frame % 3 === 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
        ctx.fillRect(0, 0, W, H);
      }
    }

    ctx.restore();
  }

  function drawSplash(canvasId, now, customGrid, opts) {
    const canvas = (typeof canvasId === "string") ? document.getElementById(canvasId) : canvasId;
    if (!canvas) return;
    const o = opts || {};
    const actGlitchLevel = o.actGlitchLevel || 0;
    const unitTag = o.actNum ? ("act-splash-" + o.actNum) : "splash-art";

    if (customGrid && window.SpriteCanvas) {
      const norm = Array.isArray(customGrid)
        ? { cols: (customGrid[0] && customGrid[0].length) || 80, rows: customGrid.length, cells: customGrid }
        : customGrid;
      if (norm && Array.isArray(norm.cells) && norm.cells.length) {
        window.SpriteCanvas.draw(canvas, norm, { unitId: unitTag, now: now || performance.now(), transparentBg: true });
        if (actGlitchLevel > 0) applyActSplashGlitch(canvas, now, actGlitchLevel);
        return;
      }
    }

    const t = (now || performance.now()) * 0.001;
    const cols = 80;
    const rows = 68;
    const subW = 5;
    const subH = 5; // 80x136 half-block subpixels -> 400x680 crisp portrait
    const W = cols * subW;
    const H = rows * subH * 2;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 0. If a random uploaded 80x86 Splash background is ready, composite it behind the Splash emblem
    const randSplashBg = window.BgEngine ? window.BgEngine.getSplashBgGrid() : null;
    if (randSplashBg && randSplashBg.length) {
      const sRows = randSplashBg.length;
      const sCols = Array.isArray(randSplashBg[0]) ? randSplashBg[0].length : 80;
      const rH = H / sRows;
      const cW = W / sCols;
      ctx.fillStyle = "#05060d";
      ctx.fillRect(0, 0, W, H);
      for (let r = 0; r < sRows; r++) {
        const rowArr = randSplashBg[r];
        if (!Array.isArray(rowArr)) continue;
        for (let c = 0; c < sCols; c++) {
          const cell = rowArr[c];
          if (!cell) continue;
          const ch = cell.ch || " ";
          const top = (ch === "▀" || ch === "█") ? cell.fg : cell.bg;
          const bot = (ch === "▄" || ch === "█") ? cell.fg : cell.bg;
          if (top && top !== "#000000") { ctx.fillStyle = top; ctx.fillRect(c * cW, r * rH, Math.ceil(cW), Math.ceil(rH * 0.5)); }
          if (bot && bot !== "#000000") { ctx.fillStyle = bot; ctx.fillRect(c * cW, r * rH + rH * 0.5, Math.ceil(cW), Math.ceil(rH * 0.5)); }
        }
      }
      ctx.fillStyle = "rgba(5, 6, 13, 0.36)";
      ctx.fillRect(0, 0, W, H);
    } else {
    // 1. Cyber sunset-to-void half-block sky gradient
    const skyBands = [
      "#05060d", "#080917", "#100a24", "#1b0d33", "#2b0f3e",
      "#451142", "#661242", "#8a1542", "#a81d45", "#c92b4c"
    ];
    const horizonY = Math.floor(rows * 2 * 0.62);
    for (let py = 0; py < rows * 2; py++) {
      if (py < horizonY) {
        const idx = Math.min(skyBands.length - 1, Math.floor((py / horizonY) * skyBands.length));
        ctx.fillStyle = skyBands[idx];
      } else {
        ctx.fillStyle = ((py - horizonY) % 4 === 0) ? "#16071c" : "#07040b";
      }
      ctx.fillRect(0, py * subH, W, subH);
    }

    // 2. Retro striped cyber-sun behind skyline
    const sunCx = cols * 0.5;
    const sunCy = horizonY - 12;
    const sunR = 18;
    for (let py = Math.floor(sunCy - sunR); py <= Math.ceil(sunCy + sunR); py++) {
      if (py >= horizonY) continue;
      if (py > sunCy + 2 && (py % 3 === 0)) continue; // classic synthwave horizontal cuts
      for (let px = Math.floor(sunCx - sunR); px <= Math.ceil(sunCx + sunR); px++) {
        const d = Math.hypot(px - sunCx, py - sunCy);
        if (d <= sunR) {
          const frac = (py - (sunCy - sunR)) / (sunR * 2);
          ctx.fillStyle = frac < 0.45 ? "#fcee0a" : (frac < 0.78 ? "#ff7b00" : "#ff0055");
          ctx.fillRect(px * subW, py * subH, subW, subH);
        }
      }
    }

    // 3. Night City silhouette megabuildings + lit neon windows
    const bldHeights = [
      22, 34, 28, 46, 38, 18, 52, 42, 30, 58,
      44, 26, 62, 48, 36, 54, 32, 40, 26, 30
    ];
    for (let b = 0; b < bldHeights.length; b++) {
      const bx0 = b * 4;
      const bw = 4;
      const bh = bldHeights[b];
      const by0 = horizonY - bh;
      ctx.fillStyle = (b % 2 === 0) ? "#060812" : "#0a0d1c";
      ctx.fillRect(bx0 * subW, by0 * subH, bw * subW, (horizonY - by0 + 6) * subH);

      // Subtle glowing rooftop edge
      ctx.fillStyle = (b % 3 === 0) ? "#00f0ff" : ((b % 3 === 1) ? "#ff0055" : "#fcee0a");
      ctx.fillRect(bx0 * subW, by0 * subH, bw * subW, subH);

      // Blinking neon windows
      for (let wy = by0 + 3; wy < horizonY - 2; wy += 3) {
        for (let wx = bx0 + 1; wx < bx0 + bw - 1; wx++) {
          const h = hash2(wx, wy, 77);
          if (h < 280) {
            const flick = ((h + Math.floor(t * 2)) % 17 === 0);
            ctx.fillStyle = flick ? "#ffffff" : ((h % 3 === 0) ? "#00f0ff" : ((h % 3 === 1) ? "#fcee0a" : "#ff0055"));
            ctx.fillRect(wx * subW, wy * subH, subW, subH);
          }
        }
      }
    }

    // 4. Scrolling neon perspective grid below horizon
    ctx.fillStyle = "#ff0055";
    ctx.fillRect(0, horizonY * subH, W, subH);
    const gridScroll = (t * 8) % 8;
    for (let g = 1; g < 12; g++) {
      const gy = horizonY + Math.floor(Math.pow(g + (gridScroll / 8), 1.45) * 1.4);
      if (gy < rows * 2) {
        ctx.fillStyle = "rgba(0, 240, 255, 0.35)";
        ctx.fillRect(0, gy * subH, W, 2);
      }
    }
    for (let lx = -6; lx <= 6; lx++) {
      ctx.strokeStyle = "rgba(255, 0, 85, 0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + lx * 14, horizonY * subH);
      ctx.lineTo(W * 0.5 + lx * 85, H);
      ctx.stroke();
    }

    }

    // 5. Bold NIGHT CITY SLAY title emblem overlay
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const glowPulse = 0.75 + 0.25 * Math.sin(t * 3.2);
    ctx.font = '900 32px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#ff0055";
    ctx.fillText("NIGHT CITY", W / 2 - 2, H * 0.24 + 2);
    ctx.fillStyle = "#fcee0a";
    ctx.fillText("NIGHT CITY", W / 2, H * 0.24);

    ctx.font = '900 42px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#00f0ff";
    ctx.fillText("SLAY", W / 2 + 2, H * 0.33 + 2);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("SLAY", W / 2, H * 0.33);

    ctx.font = '900 11px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "rgba(0, 240, 255, " + glowPulse.toFixed(2) + ")";
    ctx.fillText("2077 // ASCII ROGUELIKE DECKBUILDER", W / 2, H * 0.41);

    ctx.font = '800 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "rgba(180, 210, 240, 0.72)";
    ctx.fillText(o.actNum ? ("LOADING ACT " + o.actNum + " SPLASH...") : "[ PLACEHOLDER 80x68 — UPLOAD assets/ui/splash_screen_80x68.json ]", W / 2, H * 0.93);
    if (actGlitchLevel > 0) applyActSplashGlitch(canvas, now, actGlitchLevel);
  }

  return {
    drawBanner,
    drawSplash,
    pickTheme
  };
})();
