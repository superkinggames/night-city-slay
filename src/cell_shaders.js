// ============================================================================
// NIGHT CITY SLAY // SHARED CELL-GRID WEATHERING & GLITCH SHADERS (src/cell_shaders.js)
// Shared by BOTH the Game (index.html) and ASCII Studio (studio/index.html).
// Exact cell-grid port of tone_dither.js math & swatches:
//   - Glitch Tear, Grunge, Scratched Wear, Rust & Corrosion, Digital Camo, Urban Camo
//   - ANM-057 Non-Dark Luminance Masking: cumulative HP damage dithers only
//     affect illuminated / non-dark sprite colors (skipping #090A0F & dark
//     background cells so silhouettes stay razor-sharp).
// ============================================================================

window.CellShaders = (function () {
  const RUST_SWATCHES = [
    [139, 58, 26],   // oxidized iron #8B3A1A
    [184, 78, 20],   // fresh rust orange #B84E14
    [94, 32, 14],    // deep corrosion pit #5E200E
    [168, 110, 48]   // dusty ochre #A86E30
  ];

  const DIGICAMO_SWATCHES = [
    [42, 52, 38],    // militech dark olive #2A3426
    [74, 86, 62],    // tactical moss #4A563E
    [116, 112, 86],  // desert khaki #747056
    [28, 34, 38]     // gunmetal black #1C2226
  ];

  const URBANCAMO_SWATCHES = [
    [24, 29, 40],    // night slate #181D28
    [58, 68, 84],    // concrete mid #3A4454
    [108, 118, 132], // ash grey #6C7684
    [164, 174, 186]  // pale urban highlight #A4AEBA
  ];

  const DEFAULT_MIN_LUMA = 30; // Protects #090A0F (luma ~10.2) & dark canvas backdrops
  const LUMA_FEATHER_SPAN = 28;
  const colorCache = {};

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function luminance(r, g, b) {
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  function parseColor(css) {
    if (!css || css === "transparent" || css === "rgba(0, 0, 0, 0)") return null;
    if (colorCache[css]) return colorCache[css];
    let rgb = null;
    if (css[0] === "#") {
      let c = css.slice(1).trim();
      if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
      const n = parseInt(c, 16);
      if (!isNaN(n)) rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    } else if (css.indexOf("rgb") === 0) {
      const m = css.match(/\d+/g);
      if (m && m.length >= 3) rgb = [parseInt(m[0], 10), parseInt(m[1], 10), parseInt(m[2], 10)];
    }
    if (rgb) colorCache[css] = rgb;
    return rgb;
  }

  function rgbToHex(r, g, b) {
    const rr = clamp(Math.round(r), 0, 255).toString(16).padStart(2, "0");
    const gg = clamp(Math.round(g), 0, 255).toString(16).padStart(2, "0");
    const bb = clamp(Math.round(b), 0, 255).toString(16).padStart(2, "0");
    return "#" + rr + gg + bb;
  }

  function hash2D(x, y, seed) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((seed | 0) + 17, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967295;
  }

  function valueNoise2D(x, y, scale, seed) {
    const sc = Math.max(0.5, scale);
    const sx = x / sc;
    const sy = y / sc;
    const ix = Math.floor(sx);
    const iy = Math.floor(sy);
    const fx = sx - ix;
    const fy = sy - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2D(ix, iy, seed);
    const b = hash2D(ix + 1, iy, seed);
    const c = hash2D(ix, iy + 1, seed);
    const d = hash2D(ix + 1, iy + 1, seed);
    return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
  }

  function fbm2D(x, y, scale, seed) {
    return valueNoise2D(x, y, scale, seed) * 0.65 + valueNoise2D(x, y, scale * 0.45, seed + 131) * 0.35;
  }

  function shadePixel(r, g, b, x, y, mode, intensity, seed, maskDark, minLuma) {
    let str = clamp(intensity, 0, 1);
    if (str <= 0 || !mode || mode === "none") return [r, g, b];

    const lum = luminance(r, g, b);
    if (maskDark !== false) {
      const floor = typeof minLuma === "number" ? minLuma : DEFAULT_MIN_LUMA;
      if (lum < floor) return [r, g, b];
      // Smoothly feather dither strength above dark floor so edges stay crisp
      const lumaFade = clamp((lum - floor) / LUMA_FEATHER_SPAN, 0.15, 1.0);
      str *= lumaFade;
    }

    if (mode === "grunge") {
      const patch = fbm2D(x, y, 5.5, seed);
      const grit = hash2D(x, y, seed + 51);
      const desat = 0.38 * str;
      let nr = r * (1 - desat) + lum * desat;
      let ng = g * (1 - desat) + lum * desat;
      let nb = b * (1 - desat) + lum * desat;
      if (patch < 0.44 + 0.14 * str) {
        const pit = (0.44 + 0.14 * str - patch) / Math.max(0.1, 0.44 + 0.14 * str);
        const dark = 1 - pit * 0.78 * str;
        nr = nr * dark + 18 * pit * str * 0.30;
        ng = ng * dark + 15 * pit * str * 0.30;
        nb = nb * dark + 12 * pit * str * 0.30;
      }
      const grain = (grit - 0.5) * 76 * str;
      return [clamp(nr + grain, 0, 255), clamp(ng + grain, 0, 255), clamp(nb + grain, 0, 255)];
    }

    if (mode === "wear") {
      const diag1 = valueNoise2D(x * 0.28 + y * 0.85, y * 0.18 - x * 0.35, 1.4, seed + 9);
      const diag2 = valueNoise2D(x * 0.7 - y * 0.35, y * 0.55, 2.2, seed + 77);
      const speck = hash2D(x, y, seed + 203);
      let nr = r, ng = g, nb = b;
      if (diag1 > 0.82 - 0.16 * str && speck > 0.32) {
        // Metallic bare-chrome scratch highlight on lit armor
        const mix = 0.62 * str;
        nr = nr + (228 - nr) * mix;
        ng = ng + (235 - ng) * mix;
        nb = nb + (242 - nb) * mix;
      } else if (diag2 < 0.24 + 0.14 * str) {
        // Deep dark gouge/chip into lit sprite surface
        const gouge = 1 - 0.72 * str;
        nr *= gouge; ng *= gouge; nb *= gouge;
      }
      return [clamp(nr, 0, 255), clamp(ng, 0, 255), clamp(nb, 0, 255)];
    }

    if (mode === "rust") {
      const blotch = fbm2D(x, y, 4.2, seed + 19);
      const pit = hash2D(x, y, seed + 88);
      const threshold = 0.72 - str * 0.42;
      if (blotch > threshold) {
        const amt = clamp(((blotch - threshold) / Math.max(0.08, 1 - threshold)) * (0.65 + str * 0.45), 0, 1);
        const rustRgb = RUST_SWATCHES[Math.min(RUST_SWATCHES.length - 1, Math.floor(pit * RUST_SWATCHES.length))];
        const lumNorm = lum / 255;
        const shade = 0.45 + lumNorm * 0.85;
        return [
          clamp(r * (1 - amt) + rustRgb[0] * shade * amt, 0, 255),
          clamp(g * (1 - amt) + rustRgb[1] * shade * amt, 0, 255),
          clamp(b * (1 - amt) + rustRgb[2] * shade * amt, 0, 255)
        ];
      }
      const dust = (pit - 0.5) * 26 * str;
      return [clamp(r + dust, 0, 255), clamp(g + dust * 0.8, 0, 255), clamp(b + dust * 0.6, 0, 255)];
    }

    if (mode === "digicamo") {
      const h1 = hash2D(Math.floor(x / 4), Math.floor(y / 3), seed + 3);
      const h2 = hash2D(Math.floor(x / 2), Math.floor(y / 2), seed + 61);
      const pick = h2 > 0.76 ? h2 : h1;
      const camo = DIGICAMO_SWATCHES[Math.min(DIGICAMO_SWATCHES.length - 1, Math.floor(pick * DIGICAMO_SWATCHES.length))];
      const shade = 0.45 + (lum / 255) * 0.95;
      const mix = str * 0.82;
      return [
        clamp(r * (1 - mix) + camo[0] * shade * mix, 0, 255),
        clamp(g * (1 - mix) + camo[1] * shade * mix, 0, 255),
        clamp(b * (1 - mix) + camo[2] * shade * mix, 0, 255)
      ];
    }

    if (mode === "urbancamo") {
      const n = fbm2D(x + y * 0.45, y - x * 0.25, 5.2, seed + 41);
      const camo = URBANCAMO_SWATCHES[Math.min(URBANCAMO_SWATCHES.length - 1, Math.floor(n * URBANCAMO_SWATCHES.length))];
      const shade = 0.4 + (lum / 255) * 1.0;
      const mix = str * 0.78;
      return [
        clamp(r * (1 - mix) + camo[0] * shade * mix, 0, 255),
        clamp(g * (1 - mix) + camo[1] * shade * mix, 0, 255),
        clamp(b * (1 - mix) + camo[2] * shade * mix, 0, 255)
      ];
    }

    return [r, g, b];
  }

  function applyWeathering(buf, rows, cols, mode, intensity, seed, animDrift, opts) {
    if (!mode || mode === "none" || intensity <= 0) return;
    const dx = animDrift ? animDrift.x || 0 : 0;
    const dy = animDrift ? animDrift.y || 0 : 0;
    const s = (seed || 42) + (animDrift ? animDrift.seedOffset || 0 : 0);
    const o = opts || {};
    const maskDark = o.maskDark !== false;
    const minLuma = typeof o.minLuma === "number" ? o.minLuma : DEFAULT_MIN_LUMA;

    for (let r = 0; r < rows; r++) {
      const row = buf[r];
      for (let c = 0; c < cols; c++) {
        const cell = row[c];
        const hasFg = cell.ch !== " ";
        const hasBg = !!cell.bg && cell.bg !== "transparent" && cell.bg !== "rgba(0, 0, 0, 0)";
        if (!hasFg && !hasBg) continue;

        if (hasFg) {
          const fgRgb = parseColor(cell.fg);
          if (fgRgb) {
            const out = shadePixel(fgRgb[0], fgRgb[1], fgRgb[2], c + dx, r * 2 + dy, mode, intensity, s, maskDark, minLuma);
            cell.fg = rgbToHex(out[0], out[1], out[2]);
          }
        }
        if (hasBg) {
          const bgRgb = parseColor(cell.bg);
          if (bgRgb) {
            const out = shadePixel(bgRgb[0], bgRgb[1], bgRgb[2], c + dx, r * 2 + 1 + dy, mode, intensity, s, maskDark, minLuma);
            cell.bg = rgbToHex(out[0], out[1], out[2]);
          }
        }
      }
    }
  }

  function applyGlitchTear(buf, rows, cols, intensity, seed) {
    const str = clamp(intensity == null ? 0.72 : intensity, 0, 1);
    if (str <= 0) return;
    const s = seed || 42;
    const maxShift = Math.max(1, Math.round(cols * 0.14 * str));

    const snap = buf.map(row => row.map(cell => ({
      ch: cell.ch,
      baseCh: cell.baseCh,
      fg: cell.fg,
      bg: cell.bg
    })));

    for (let r = 0; r < rows; r++) {
      const band = Math.floor(r / 2);
      const rVal = hash2D(band, 13, s + 307);
      const isTear = rVal > (0.86 - 0.34 * str);
      const corruptLine = rVal > (0.96 - 0.08 * str);
      if (!isTear && !corruptLine) continue;

      const shift = isTear
        ? Math.round((hash2D(band, 29, s + 409) * 2 - 1) * maxShift)
        : 0;
      const chromaOff = isTear ? Math.max(1, Math.round(2 * str)) : 0;

      for (let c = 0; c < cols; c++) {
        const sc = clamp(c + shift, 0, cols - 1);
        const sR = clamp(sc - chromaOff, 0, cols - 1);
        const sB = clamp(sc + chromaOff, 0, cols - 1);

        const baseCell = snap[r][sc];
        const rCell = snap[r][sR];
        const bCell = snap[r][sB];

        const active = baseCell.ch !== " " || rCell.ch !== " " || bCell.ch !== " " || !!baseCell.bg;
        if (!active && !corruptLine) {
          buf[r][c].ch = " ";
          buf[r][c].bg = null;
          continue;
        }

        const outCh = baseCell.ch !== " " ? baseCell.ch : (rCell.ch !== " " ? rCell.ch : bCell.ch);
        const baseRgb = parseColor(baseCell.fg) || [230, 244, 255];
        const rRgb = (rCell.ch !== " " ? parseColor(rCell.fg) : null) || baseRgb;
        const bRgb = (bCell.ch !== " " ? parseColor(bCell.fg) : null) || baseRgb;

        let rr = rRgb[0], gg = baseRgb[1], bb = bRgb[2];

        if (corruptLine && hash2D(c, r, s + 521) > 0.62) {
          const isCyan = ((c + r) & 1) === 0;
          const nR = isCyan ? 0 : 255;
          const nG = isCyan ? 240 : 0;
          const nB = isCyan ? 255 : 85;
          rr = rr * 0.35 + nR * 0.65;
          gg = gg * 0.35 + nG * 0.65;
          bb = bb * 0.35 + nB * 0.65;
          if (outCh === " ") buf[r][c].ch = isCyan ? "░" : "▓";
          else buf[r][c].ch = outCh;
        } else {
          buf[r][c].ch = outCh;
        }

        buf[r][c].fg = rgbToHex(rr, gg, bb);

        if (baseCell.bg || rCell.bg || bCell.bg) {
          const bBase = parseColor(baseCell.bg) || [9, 10, 15];
          const bLeft = parseColor(rCell.bg) || bBase;
          const bRight = parseColor(bCell.bg) || bBase;
          buf[r][c].bg = rgbToHex(bLeft[0], bBase[1], bRight[2]);
        } else {
          buf[r][c].bg = null;
        }
      }
    }
  }

  const BAYER_4 = [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
  ];

  // Ordered Bayer 4x4 boot dissolve reveal (progress 0 -> 1)
  function applyBayerDissolve(buf, rows, cols, progress) {
    const p = clamp(progress, 0, 1);
    if (p >= 1) return;
    for (let r = 0; r < rows; r++) {
      const row = buf[r];
      const bRow = BAYER_4[r & 3];
      for (let c = 0; c < cols; c++) {
        const thresh = (bRow[c & 3] + 0.5) / 16;
        if (p < thresh) {
          row[c].ch = " ";
          row[c].bg = null;
        } else if (p < thresh + 0.09 && row[c].ch !== " ") {
          row[c].ch = "░";
          row[c].fg = "#00f0ff";
        }
      }
    }
  }

  function stringSeed(str) {
    let h = 2166136261;
    const s = String(str || "ncs");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 997 + 1;
  }

  return {
    luminance: luminance,
    hash2D: hash2D,
    valueNoise2D: valueNoise2D,
    fbm2D: fbm2D,
    applyWeathering: applyWeathering,
    applyGlitchTear: applyGlitchTear,
    applyBayerDissolve: applyBayerDissolve,
    stringSeed: stringSeed
  };
})();
