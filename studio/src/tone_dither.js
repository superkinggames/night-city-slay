// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — TONE, DITHER & WEATHERING
// Processes Brightness, Contrast, Gamma, Hue, Saturation, Threshold, Invert,
// Chroma-Key BG removal, classic RGBA dithering (works in Half-Blocks!), and
// seeded procedural weathering (Grunge, Wear, Rust, Digital/Urban Camo,
// Glitch Tear, Static Grain). Supports both Image and Text layers.
// Depends on: data/palettes_core.js, src/state.js
// ============================================================================
window.NCS_TONE = (() => {
  const P = window.NCS_PALETTES;
  const { state, clamp } = window.NCS_STATE;

  // Ordered Bayer threshold matrices (normalized to 0..1 on lookup)
  const BAYER_2 = [
    [0, 2],
    [3, 1]
  ];

  const BAYER_4 = [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
  ];

  const BAYER_8 = [
    [ 0, 32,  8, 40,  2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44,  4, 36, 14, 46,  6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [ 3, 35, 11, 43,  1, 33,  9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47,  7, 39, 13, 45,  5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21]
  ];

  // Curated tactical & corrosion swatch tables for weathering passes
  const RUST_SWATCHES = [
    [139, 58, 26],   // oxidized iron
    [184, 78, 20],   // fresh rust orange
    [94, 32, 14],    // deep corrosion pit
    [168, 110, 48]   // dusty ochre
  ];

  const DIGICAMO_SWATCHES = [
    [42, 52, 38],    // militech dark olive
    [74, 86, 62],    // tactical moss
    [116, 112, 86],  // desert khaki
    [28, 34, 38]     // gunmetal black
  ];

  const URBANCAMO_SWATCHES = [
    [24, 29, 40],    // night slate
    [58, 68, 84],    // concrete mid
    [108, 118, 132], // ash grey
    [164, 174, 186]  // pale urban highlight
  ];

  /**
   * Fast deterministic 2D integer hash returning a float in [0..1].
   */
  function hash2D(x, y, seed) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((seed | 0) + 17, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967295;
  }

  /**
   * Smooth bilinear 2D value noise in [0..1] for organic rust, grunge, and camo patches.
   */
  function valueNoise2D(x, y, scale, seed) {
    const sx = x / Math.max(0.5, scale);
    const sy = y / Math.max(0.5, scale);
    const ix = Math.floor(sx);
    const iy = Math.floor(sy);
    const fx = sx - ix;
    const fy = sy - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);

    const a = hash2D(ix,     iy,     seed);
    const b = hash2D(ix + 1, iy,     seed);
    const c = hash2D(ix,     iy + 1, seed);
    const d = hash2D(ix + 1, iy + 1, seed);

    return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
  }

  /**
   * 2-octave Fractal Brownian Motion noise in [0..1].
   */
  function fbm2D(x, y, scale, seed) {
    const n1 = valueNoise2D(x, y, scale, seed);
    const n2 = valueNoise2D(x, y, scale * 0.45, seed + 131);
    return n1 * 0.65 + n2 * 0.35;
  }

  /**
   * Remove pixels matching `state.chromaColor` within `state.chromaTol` Euclidean RGB distance.
   */
  function applyChromaKey(imgData) {
    if (!state.chromaEnable || !imgData) return;
    const d = imgData.data;
    const [kr, kg, kb] = P.hexToRgb(state.chromaColor || '#000000');
    const tol = clamp(state.chromaTol, 0, 255);
    const tolSq = tol * tol * 3; // scaled for 3-channel RGB distance

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      const dr = d[i] - kr;
      const dg = d[i + 1] - kg;
      const db = d[i + 2] - kb;
      if ((dr * dr + dg * dg + db * db) <= tolSq) {
        d[i + 3] = 0;
      }
    }
  }

  /**
   * Compute Tone parameters once per render pass for fast inner-loop execution.
   */
  function buildToneConfig(opts) {
    const src = opts || state;
    const contrast = clamp(src.contrast, -100, 100);
    return {
      bright: clamp(src.brightness, -100, 100) * 2.55,
      contrastF: (259 * (contrast + 255)) / (255 * (259 - contrast)),
      invGamma: 1 / Math.max(0.1, Number(src.gamma) || 1.0),
      hueShift: (Number(src.hue) || 0) / 360,
      satMul: clamp(src.saturation, 0, 200) / 100,
      doHsl: (Number(src.hue) || 0) !== 0 || clamp(src.saturation, 0, 200) !== 100,
      invert: !!src.invert,
      thresholdEnable: !!src.thresholdEnable,
      threshold: clamp(src.threshold, 0, 255)
    };
  }

  /**
   * Apply Brightness, Contrast, Gamma, Hue, Saturation, Invert, and Threshold
   * to a single [r, g, b] pixel. Used by both Image buffer pass and Text layer pass.
   */
  function applyToneToRgb(r, g, b, cfg) {
    const c = cfg || buildToneConfig(state);
    const adj = v => {
      let out = c.contrastF * (v + c.bright - 128) + 128;
      out = out < 0 ? 0 : (out > 255 ? 255 : out);
      return 255 * Math.pow(out / 255, c.invGamma);
    };

    let nr = adj(r);
    let ng = adj(g);
    let nb = adj(b);

    if (c.doHsl) {
      let [h, s, l] = P.rgbToHsl(nr, ng, nb);
      h = (h + c.hueShift + 2) % 1;
      s = s * c.satMul;
      if (s < 0) s = 0;
      if (s > 1) s = 1;
      [nr, ng, nb] = P.hslToRgb(h, s, l);
    }

    if (c.invert) {
      nr = 255 - nr;
      ng = 255 - ng;
      nb = 255 - nb;
    }

    if (c.thresholdEnable) {
      const lum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
      const bw = lum >= c.threshold ? 255 : 0;
      nr = bw; ng = bw; nb = bw;
    }

    return [
      nr < 0 ? 0 : (nr > 255 ? 255 : nr),
      ng < 0 ? 0 : (ng > 255 ? 255 : ng),
      nb < 0 ? 0 : (nb > 255 ? 255 : nb)
    ];
  }

  /**
   * Apply tone adjustments in-place to an entire ImageData buffer.
   */
  function applyToneToImageData(imgData, opts) {
    if (!imgData) return;
    const d = imgData.data;
    const cfg = buildToneConfig(opts || state);

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 15) continue;
      const [nr, ng, nb] = applyToneToRgb(d[i], d[i + 1], d[i + 2], cfg);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    }
  }

  /**
   * Quantize a single RGB value either against `state.palette16` (if Quantize 16 is ON)
   * or into stepped channel levels controlled by `intensity` (0..1).
   */
  function quantizePixel(r, g, b, intensity, usePalette16) {
    if (usePalette16 && state.palette16 && state.palette16.length) {
      return P.nearestColorRgb(r, g, b, state.palette16);
    }
    // At strength 100% -> 2 levels (crisp 1-bit per channel), at 50% -> 5 levels, at 15% -> 8 levels
    const levels = Math.max(2, Math.round(9 - intensity * 7));
    const step = 255 / (levels - 1);
    return [
      Math.round(clamp(r, 0, 255) / step) * step,
      Math.round(clamp(g, 0, 255) / step) * step,
      Math.round(clamp(b, 0, 255) / step) * step
    ];
  }

  /**
   * Full RGBA Error-Diffusion Dithering (Floyd–Steinberg or Atkinson).
   * Operates directly on the RGBA pixel buffer so Half Blocks show crisp dithering!
   */
  function applyErrorDiffusion(imgData, mode, intensity, usePalette16) {
    const w = imgData.width;
    const h = imgData.height;
    const d = imgData.data;
    const buf = new Float32Array(w * h * 3);

    for (let i = 0, p = 0; i < d.length; i += 4, p += 3) {
      buf[p]     = d[i];
      buf[p + 1] = d[i + 1];
      buf[p + 2] = d[i + 2];
    }

    const diffuse = (nx, ny, er, eg, eb, weight) => {
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
      const ai = (ny * w + nx) * 4;
      if (d[ai + 3] < 15) return;
      const pi = (ny * w + nx) * 3;
      buf[pi]     += er * weight;
      buf[pi + 1] += eg * weight;
      buf[pi + 2] += eb * weight;
    };

    const strength = clamp(intensity, 0.05, 1);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ai = (y * w + x) * 4;
        if (d[ai + 3] < 15) continue;

        const pi = (y * w + x) * 3;
        const oldR = clamp(buf[pi], 0, 255);
        const oldG = clamp(buf[pi + 1], 0, 255);
        const oldB = clamp(buf[pi + 2], 0, 255);

        const [qR, qG, qB] = quantizePixel(oldR, oldG, oldB, strength, usePalette16);

        // Blend quantized result with original by intensity for smooth dialing
        const outR = oldR + (qR - oldR) * Math.min(1, strength * 1.15);
        const outG = oldG + (qG - oldG) * Math.min(1, strength * 1.15);
        const outB = oldB + (qB - oldB) * Math.min(1, strength * 1.15);

        d[ai]     = clamp(Math.round(outR), 0, 255);
        d[ai + 1] = clamp(Math.round(outG), 0, 255);
        d[ai + 2] = clamp(Math.round(outB), 0, 255);

        const er = oldR - qR;
        const eg = oldG - qG;
        const eb = oldB - qB;

        if (mode === 'floyd') {
          diffuse(x + 1, y,     er, eg, eb, 7 / 16);
          diffuse(x - 1, y + 1, er, eg, eb, 3 / 16);
          diffuse(x,     y + 1, er, eg, eb, 5 / 16);
          diffuse(x + 1, y + 1, er, eg, eb, 1 / 16);
        } else {
          // Atkinson distributes 6/8 of the error for punchy high-contrast retro shading
          const w8 = 1 / 8;
          diffuse(x + 1, y,     er, eg, eb, w8);
          diffuse(x + 2, y,     er, eg, eb, w8);
          diffuse(x - 1, y + 1, er, eg, eb, w8);
          diffuse(x,     y + 1, er, eg, eb, w8);
          diffuse(x + 1, y + 1, er, eg, eb, w8);
          diffuse(x,     y + 2, er, eg, eb, w8);
        }
      }
    }
  }

  /**
   * Apply a per-pixel dithering or procedural weathering effect (ordered Bayer,
   * halftone, scanline, grunge, wear, rust, digital camo, urban camo, static).
   * Exposed for both full-buffer passes and per-cell Text Layer pass-through.
   */
  function applyProceduralPixel(r, g, b, x, y, w, h, mode, intensity, seed, usePalette16) {
    const str = clamp(intensity, 0, 1);
    if (str <= 0 || mode === 'none') return [r, g, b];

    // --- Ordered Bayer 2x2 / 4x4 / 8x8 ---
    if (mode === 'bayer2' || mode === 'bayer4' || mode === 'bayer8') {
      const mat = mode === 'bayer2' ? BAYER_2 : (mode === 'bayer4' ? BAYER_4 : BAYER_8);
      const size = mat.length;
      const threshold = (mat[y % size][x % size] / (size * size)) - 0.5;
      const spread = 128 * str;
      const nr = clamp(r + threshold * spread, 0, 255);
      const ng = clamp(g + threshold * spread, 0, 255);
      const nb = clamp(b + threshold * spread, 0, 255);
      return quantizePixel(nr, ng, nb, str, usePalette16);
    }

    // --- Halftone Dot Screen ---
    if (mode === 'halftone') {
      const cell = 4;
      const cx = (x % cell) - 1.5;
      const cy = (y % cell) - 1.5;
      const dist = Math.hypot(cx, cy) / 2.2;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const inDot = dist < (lum * 1.15);
      const mul = inDot ? (1 + 0.25 * str) : (1 - 0.72 * str);
      return [
        clamp(r * mul, 0, 255),
        clamp(g * mul, 0, 255),
        clamp(b * mul, 0, 255)
      ];
    }

    // --- CRT Scanline Stipple ---
    if (mode === 'scanline') {
      const darkLine = (y & 1) === 1;
      const subPixel = x % 3;
      let nr = r, ng = g, nb = b;
      if (darkLine) {
        const dim = 1 - 0.52 * str;
        nr *= dim; ng *= dim; nb *= dim;
      } else {
        const tint = 0.22 * str;
        if (subPixel === 0) nr = Math.min(255, nr * (1 + tint));
        if (subPixel === 1) ng = Math.min(255, ng * (1 + tint));
        if (subPixel === 2) nb = Math.min(255, nb * (1 + tint));
      }
      return [nr, ng, nb];
    }

    // --- Grunge Noise (gritty dirt patches + pitted darkness + micro-grain) ---
    if (mode === 'grunge') {
      const patch = fbm2D(x, y, 5.5, seed);
      const grit = hash2D(x, y, seed + 51);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Desaturate slightly and apply pitted dark grime where patch is low
      const desat = 0.35 * str;
      let nr = r * (1 - desat) + lum * desat;
      let ng = g * (1 - desat) + lum * desat;
      let nb = b * (1 - desat) + lum * desat;

      if (patch < 0.42) {
        const pit = (0.42 - patch) / 0.42;
        const dark = 1 - pit * 0.82 * str;
        nr = nr * dark + 26 * pit * str * 0.35;
        ng = ng * dark + 22 * pit * str * 0.35;
        nb = nb * dark + 16 * pit * str * 0.35;
      }
      const grain = (grit - 0.5) * 90 * str;
      return [clamp(nr + grain, 0, 255), clamp(ng + grain, 0, 255), clamp(nb + grain, 0, 255)];
    }

    // --- Scratched Wear (diagonal battle scratches, chipped edges & bright metal scrapes) ---
    if (mode === 'wear') {
      // Diagonal scratch streaks
      const diag1 = valueNoise2D(x * 0.28 + y * 0.85, y * 0.18 - x * 0.35, 1.4, seed + 9);
      const diag2 = valueNoise2D(x * 0.7 - y * 0.35, y * 0.55, 2.2, seed + 77);
      const speck = hash2D(x, y, seed + 203);

      let nr = r, ng = g, nb = b;
      // Bright metallic scrape lines
      if (diag1 > 0.82 - 0.16 * str && speck > 0.32) {
        const mix = 0.65 * str;
        nr = nr + (228 - nr) * mix;
        ng = ng + (235 - ng) * mix;
        nb = nb + (242 - nb) * mix;
      } else if (diag2 < 0.22 + 0.12 * str) {
        // Dark chipped paint / gouge
        const gouge = 1 - 0.68 * str;
        nr *= gouge; ng *= gouge; nb *= gouge;
      }
      return [clamp(nr, 0, 255), clamp(ng, 0, 255), clamp(nb, 0, 255)];
    }

    // --- Rust & Corrosion (oxidized orange/sienna/ochre clusters) ---
    if (mode === 'rust') {
      const blotch = fbm2D(x, y, 4.2, seed + 19);
      const pit = hash2D(x, y, seed + 88);
      const threshold = 0.72 - str * 0.42;

      if (blotch > threshold) {
        const amt = clamp(((blotch - threshold) / Math.max(0.08, 1 - threshold)) * (0.65 + str * 0.45), 0, 1);
        const swIdx = Math.min(RUST_SWATCHES.length - 1, Math.floor(pit * RUST_SWATCHES.length));
        const rustRgb = RUST_SWATCHES[swIdx];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const shade = 0.45 + lum * 0.85;
        return [
          clamp(r * (1 - amt) + rustRgb[0] * shade * amt, 0, 255),
          clamp(g * (1 - amt) + rustRgb[1] * shade * amt, 0, 255),
          clamp(b * (1 - amt) + rustRgb[2] * shade * amt, 0, 255)
        ];
      }
      // Slight dusty darkening outside rust patches
      const dust = (pit - 0.5) * 28 * str;
      return [clamp(r + dust, 0, 255), clamp(g + dust * 0.8, 0, 255), clamp(b + dust * 0.6, 0, 255)];
    }

    // --- Digital Camo (multi-scale blocky tactical Militech pattern) ---
    if (mode === 'digicamo') {
      const bx1 = Math.floor(x / 4);
      const by1 = Math.floor(y / 3);
      const bx2 = Math.floor(x / 2);
      const by2 = Math.floor(y / 2);
      const h1 = hash2D(bx1, by1, seed + 3);
      const h2 = hash2D(bx2, by2, seed + 61);
      const pick = h2 > 0.76 ? h2 : h1;
      const idx = Math.min(DIGICAMO_SWATCHES.length - 1, Math.floor(pick * DIGICAMO_SWATCHES.length));
      const camo = DIGICAMO_SWATCHES[idx];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const shade = 0.45 + lum * 0.95;
      const mix = str * 0.82;
      return [
        clamp(r * (1 - mix) + camo[0] * shade * mix, 0, 255),
        clamp(g * (1 - mix) + camo[1] * shade * mix, 0, 255),
        clamp(b * (1 - mix) + camo[2] * shade * mix, 0, 255)
      ];
    }

    // --- Urban Camo (organic Night City concrete & shadow splinters) ---
    if (mode === 'urbancamo') {
      // Skewed coordinate space creates angular urban splinter shapes
      const n = fbm2D(x + y * 0.45, y - x * 0.25, 5.2, seed + 41);
      const idx = Math.min(URBANCAMO_SWATCHES.length - 1, Math.floor(n * URBANCAMO_SWATCHES.length));
      const camo = URBANCAMO_SWATCHES[idx];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const shade = 0.4 + lum * 1.0;
      const mix = str * 0.78;
      return [
        clamp(r * (1 - mix) + camo[0] * shade * mix, 0, 255),
        clamp(g * (1 - mix) + camo[1] * shade * mix, 0, 255),
        clamp(b * (1 - mix) + camo[2] * shade * mix, 0, 255)
      ];
    }

    // --- Static Grain (high-frequency retro TV snow) ---
    if (mode === 'static') {
      const n = hash2D(x, y, seed + 109);
      const spike = n > (0.94 - 0.14 * str) ? 255 : (n < (0.06 + 0.10 * str) ? 0 : null);
      if (spike !== null) {
        const m = 0.5 + 0.5 * str;
        return [
          clamp(r * (1 - m) + spike * m, 0, 255),
          clamp(g * (1 - m) + spike * m, 0, 255),
          clamp(b * (1 - m) + spike * m, 0, 255)
        ];
      }
      const delta = (n - 0.5) * 140 * str;
      return [clamp(r + delta, 0, 255), clamp(g + delta, 0, 255), clamp(b + delta, 0, 255)];
    }

    return [r, g, b];
  }

  /**
   * Cyberpunk Glitch Tear pass: horizontal row slice shifts + RGB chromatic split
   * + occasional neon corruption bars. Operates on a snapshot of the RGBA buffer.
   */
  function applyGlitchTear(imgData, intensity, seed) {
    const w = imgData.width;
    const h = imgData.height;
    const d = imgData.data;
    const copy = new Uint8ClampedArray(d);
    const str = clamp(intensity, 0, 1);
    const maxShift = Math.max(1, Math.round(w * 0.14 * str));

    for (let y = 0; y < h; y++) {
      const band = Math.floor(y / 2);
      const rVal = hash2D(band, 13, seed + 307);
      const isTear = rVal > (0.86 - 0.34 * str);
      const shift = isTear
        ? Math.round((hash2D(band, 29, seed + 409) * 2 - 1) * maxShift)
        : 0;
      const chromaOff = isTear ? Math.max(1, Math.round(2 * str)) : 0;
      const corruptLine = rVal > (0.96 - 0.08 * str);

      if (!isTear && !corruptLine) continue;

      for (let x = 0; x < w; x++) {
        const dst = (y * w + x) * 4;
        const sx = clamp(x + shift, 0, w - 1);
        const sR = clamp(sx - chromaOff, 0, w - 1);
        const sB = clamp(sx + chromaOff, 0, w - 1);

        const idxBase = (y * w + sx) * 4;
        const idxR = (y * w + sR) * 4;
        const idxB = (y * w + sB) * 4;

        const alpha = Math.max(copy[idxBase + 3], copy[idxR + 3], copy[idxB + 3]);
        if (alpha < 15) {
          d[dst + 3] = 0;
          continue;
        }

        d[dst]     = copy[idxR + 3] > 15 ? copy[idxR] : copy[idxBase];
        d[dst + 1] = copy[idxBase + 1];
        d[dst + 2] = copy[idxB + 3] > 15 ? copy[idxB + 2] : copy[idxBase + 2];
        d[dst + 3] = alpha;

        if (corruptLine && hash2D(x, y, seed + 521) > 0.65) {
          // Neon cyan/magenta Relic corruption spark
          const neon = ((x + y) & 1) === 0 ? [0, 240, 255] : [255, 0, 85];
          d[dst]     = Math.round(d[dst] * 0.35 + neon[0] * 0.65);
          d[dst + 1] = Math.round(d[dst + 1] * 0.35 + neon[1] * 0.65);
          d[dst + 2] = Math.round(d[dst + 2] * 0.35 + neon[2] * 0.65);
        }
      }
    }
  }

  /**
   * Apply the selected Dithering or Weathering effect to an RGBA ImageData buffer.
   */
  function applyDitherToImageData(imgData, opts) {
    if (!imgData) return;
    const src = opts || state;
    const mode = src.dither || 'none';
    const intensity = clamp(src.ditherIntensity, 0, 100) / 100;
    const seed = Math.max(1, Math.round(Number(src.ditherSeed) || 42));
    const usePal16 = !!src.reduce16 || src.colorStyle === 'reduced16';

    if (mode === 'none' || intensity <= 0) return;

    try {
      if (mode === 'floyd' || mode === 'atkinson') {
        applyErrorDiffusion(imgData, mode, intensity, usePal16);
        return;
      }

      if (mode === 'glitch') {
        applyGlitchTear(imgData, intensity, seed);
        return;
      }

      const w = imgData.width;
      const h = imgData.height;
      const d = imgData.data;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (d[i + 3] < 15) continue;
          const [nr, ng, nb] = applyProceduralPixel(
            d[i], d[i + 1], d[i + 2],
            x, y, w, h,
            mode, intensity, seed, usePal16
          );
          d[i] = Math.round(nr);
          d[i + 1] = Math.round(ng);
          d[i + 2] = Math.round(nb);
        }
      }
    } catch (err) {
      console.error('applyDitherToImageData error:', err);
    }
  }

  /**
   * Convenience pipeline for ImageData buffers: Chroma-Key -> Tone -> Dither/Weathering.
   */
  function processImageBuffer(imgData, opts) {
    if (!imgData) return;
    applyChromaKey(imgData);
    applyToneToImageData(imgData, opts);
    applyDitherToImageData(imgData, opts);
  }

  /**
   * Per-pixel Tone + Dither/Weathering pass used by the Text Module when
   * "Affect Text Layer Too" (`state.toneAffectText`) is enabled.
   */
  function processTextPixel(r, g, b, x, y, w, h) {
    if (!state.toneAffectText) return [r, g, b];
    let [nr, ng, nb] = applyToneToRgb(r, g, b);
    const mode = state.dither || 'none';
    const intensity = clamp(state.ditherIntensity, 0, 100) / 100;
    const seed = Math.max(1, Math.round(Number(state.ditherSeed) || 42));
    const usePal16 = !!state.reduce16 || state.colorStyle === 'reduced16';

    if (mode !== 'none' && intensity > 0) {
      if (mode === 'floyd' || mode === 'atkinson') {
        // Approximate crisp error-diffusion feel per pixel via Bayer 4x4 on standalone text cells
        [nr, ng, nb] = applyProceduralPixel(nr, ng, nb, x, y, w, h, 'bayer4', intensity, seed, usePal16);
      } else if (mode === 'glitch') {
        // Inline RGB glitch flicker on text rows
        const rVal = hash2D(Math.floor(y / 2), 13, seed + 307);
        if (rVal > 0.84 - 0.3 * intensity) {
          const neon = ((x + y) & 1) === 0 ? [0, 240, 255] : [255, 0, 85];
          nr = nr * (1 - 0.55 * intensity) + neon[0] * 0.55 * intensity;
          ng = ng * (1 - 0.55 * intensity) + neon[1] * 0.55 * intensity;
          nb = nb * (1 - 0.55 * intensity) + neon[2] * 0.55 * intensity;
        }
      } else {
        [nr, ng, nb] = applyProceduralPixel(nr, ng, nb, x, y, w, h, mode, intensity, seed, usePal16);
      }
    }
    return [clamp(Math.round(nr), 0, 255), clamp(Math.round(ng), 0, 255), clamp(Math.round(nb), 0, 255)];
  }

  return {
    hash2D,
    valueNoise2D,
    fbm2D,
    applyChromaKey,
    buildToneConfig,
    applyToneToRgb,
    applyToneToImageData,
    applyDitherToImageData,
    processImageBuffer,
    processTextPixel
  };
})();