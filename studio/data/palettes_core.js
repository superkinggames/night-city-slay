// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — CORE PALETTES & COLOR MATH
// Provides Night City 16, retro hardware palettes, Core dropdown catalog,
// RGB/HSL/Hex conversions, Photoshop-style blend compositing, and median-cut
// 16-color quantization helpers used across the entire studio.
// ============================================================================
window.NCS_PALETTES = (() => {
  /**
   * Core Color Style dropdown items (Dropdown 1 of 4).
   * `abbr` is appended to exported filenames when the Color Style tag is checked.
   */
  const CORE_STYLES = [
    { id: 'original',  name: 'Original Image Colors',    abbr: 'cOrg' },
    { id: 'reduced16', name: 'Reduced 16-Color Palette', abbr: 'c16'  },
    { id: 'solid',     name: 'Solid Monochrome',         abbr: 'cSol' }
  ];

  /**
   * Curated Night City Slay 16-color palette (#FCEE0A, #00F0FF, #FF0055, #090A0F).
   */
  const NIGHT_CITY_16 = [
    '#090A0F', '#141926', '#252C40', '#4A5568',
    '#FCEE0A', '#FFF263', '#D4B800', '#00F0FF',
    '#00B8D4', '#005F73', '#FF0055', '#FF2A6D',
    '#9B0036', '#7209B7', '#05D9E8', '#E2E8F0'
  ];

  /**
   * Classic IBM EGA / DOS ANSI 16-color hardware palette.
   */
  const IBM_EGA_16 = [
    '#000000', '#0000AA', '#00AA00', '#00AAAA',
    '#AA0000', '#AA00AA', '#AA5500', '#AAAAAA',
    '#555555', '#5555FF', '#55FF55', '#55FFFF',
    '#FF5555', '#FF55FF', '#FFFF55', '#FFFFFF'
  ];

  /**
   * Commodore 64 (Pepto) 16-color palette.
   */
  const C64_PEPTO_16 = [
    '#000000', '#FFFFFF', '#68372B', '#70A4B2',
    '#6F3D86', '#588D43', '#352879', '#B8C76F',
    '#6F4F25', '#433900', '#9A6759', '#444444',
    '#6C6C6C', '#9AD284', '#6C5EB5', '#959595'
  ];

  /**
   * Classic 4-color retro hardware palettes.
   */
  const CGA_CYAN_MAGENTA = ['#000000', '#55FFFF', '#FF55FF', '#FFFFFF'];
  const CGA_WARM_GOLD    = ['#000000', '#55FF55', '#FF5555', '#FFFF55'];
  const GAMEBOY_DMG_4    = ['#0F380F', '#306230', '#8BAC0F', '#9BBC0F'];
  const VIRTUAL_BOY_4    = ['#000000', '#550000', '#AA0000', '#FF0022'];

  // Internal cache for fast repeated hex -> [r, g, b] conversions
  const _hexCache = new Map();

  /**
   * Convert #RGB or #RRGGBB hex string to an [r, g, b] array (0-255).
   */
  function hexToRgb(hex) {
    if (typeof hex !== 'string') return [226, 232, 240];
    const cached = _hexCache.get(hex);
    if (cached) return [cached[0], cached[1], cached[2]];
    let clean = hex.trim().replace(/^#/, '');
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    const n = parseInt(clean, 16);
    if (Number.isNaN(n)) return [226, 232, 240];
    const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    _hexCache.set(hex, rgb);
    return [rgb[0], rgb[1], rgb[2]];
  }

  /**
   * Convert RGB channel values (0-255) to an uppercase #RRGGBB hex string.
   */
  function rgbToHex(r, g, b) {
    const clamp = v => Math.max(0, Math.min(255, Math.round(v || 0)));
    return '#' + [clamp(r), clamp(g), clamp(b)]
      .map(v => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }

  /**
   * Convert RGB (0-255) to HSL ([0..1, 0..1, 0..1]).
   */
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  /**
   * Convert HSL ([0..1, 0..1, 0..1]) back to RGB ([0..255, 0..255, 0..255]).
   */
  function hslToRgb(h, s, l) {
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p, q, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return [r * 255, g * 255, b * 255];
  }

  /**
   * Linearly interpolate between two [r, g, b] arrays.
   */
  function lerpRgb(c1, c2, t) {
    const f = Math.max(0, Math.min(1, t));
    return [
      c1[0] + (c2[0] - c1[0]) * f,
      c1[1] + (c2[1] - c1[1]) * f,
      c1[2] + (c2[2] - c1[2]) * f
    ];
  }

  /**
   * Find the nearest hex color in `palette` using Euclidean RGB distance.
   */
  function nearestColorHex(r, g, b, palette) {
    const list = (palette && palette.length) ? palette : NIGHT_CITY_16;
    let best = list[0];
    let bestDist = Infinity;
    for (let i = 0; i < list.length; i++) {
      const [pr, pg, pb] = hexToRgb(list[i]);
      const dist = (r - pr) * (r - pr) + (g - pg) * (g - pg) + (b - pb) * (b - pb);
      if (dist < bestDist) {
        bestDist = dist;
        best = list[i];
      }
    }
    return best;
  }

  /**
   * Find the nearest [r, g, b] color in `palette`.
   */
  function nearestColorRgb(r, g, b, palette) {
    return hexToRgb(nearestColorHex(r, g, b, palette));
  }

  /**
   * Standard Photoshop / CSS blend math per normalized channel (0..1).
   */
  function blendChannel(b, t, mode) {
    switch (mode) {
      case 'multiply':    return b * t;
      case 'screen':      return 1 - (1 - b) * (1 - t);
      case 'overlay':     return b < 0.5 ? 2 * b * t : 1 - 2 * (1 - b) * (1 - t);
      case 'difference':  return Math.abs(b - t);
      case 'exclusion':   return b + t - 2 * b * t;
      case 'darken':      return Math.min(b, t);
      case 'lighten':     return Math.max(b, t);
      case 'hard-light':  return t < 0.5 ? 2 * b * t : 1 - 2 * (1 - b) * (1 - t);
      case 'color-dodge': return t >= 0.999 ? 1 : Math.min(1, b / (1 - t));
      case 'subtract':    return Math.max(0, b - t);
      case 'normal':
      default:            return t;
    }
  }

  /**
   * Composite `topRgb` over `baseRgb` with a given blend `mode` and `opacityPct` (0-100).
   */
  function compositeRgb(baseRgb, topRgb, mode, opacityPct) {
    const a = Math.max(0, Math.min(1, (opacityPct ?? 100) / 100));
    if (a <= 0) return [baseRgb[0], baseRgb[1], baseRgb[2]];
    const out = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const b = baseRgb[i] / 255;
      const t = topRgb[i] / 255;
      const blended = blendChannel(b, t, mode);
      out[i] = Math.round(Math.max(0, Math.min(1, b * (1 - a) + blended * a)) * 255);
    }
    return out;
  }

  /**
   * Median-cut 16-color palette extractor from a cropped region of `sourceCanvas`.
   * Safely falls back to `NIGHT_CITY_16` if the source has no opaque pixels.
   */
  function extract16FromCanvas(sourceCanvas, crop, fallbackPalette) {
    const fallback = (fallbackPalette && fallbackPalette.length === 16)
      ? [...fallbackPalette]
      : [...NIGHT_CITY_16];

    if (!sourceCanvas || sourceCanvas.width <= 0 || sourceCanvas.height <= 0) {
      return fallback;
    }

    try {
      const sw = Math.max(1, crop ? crop.w : sourceCanvas.width);
      const sh = Math.max(1, crop ? crop.h : sourceCanvas.height);
      const sx = crop ? crop.x : 0;
      const sy = crop ? crop.y : 0;

      const sample = document.createElement('canvas');
      sample.width = 48;
      sample.height = 48;
      const ctx = sample.getContext('2d');
      ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, 48, 48);
      const d = ctx.getImageData(0, 0, 48, 48).data;

      const pixels = [];
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 32) pixels.push([d[i], d[i + 1], d[i + 2]]);
      }
      if (!pixels.length) return fallback;

      function medianCut(list, depth) {
        if (depth === 4 || list.length <= 1) {
          let r = 0, g = 0, b = 0;
          for (let i = 0; i < list.length; i++) {
            r += list[i][0];
            g += list[i][1];
            b += list[i][2];
          }
          const n = Math.max(1, list.length);
          return [rgbToHex(r / n, g / n, b / n)];
        }

        let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          if (p[0] < minR) minR = p[0]; if (p[0] > maxR) maxR = p[0];
          if (p[1] < minG) minG = p[1]; if (p[1] > maxG) maxG = p[1];
          if (p[2] < minB) minB = p[2]; if (p[2] > maxB) maxB = p[2];
        }
        const rRange = maxR - minR;
        const gRange = maxG - minG;
        const bRange = maxB - minB;
        const ch = (rRange >= gRange && rRange >= bRange) ? 0 : (gRange >= bRange ? 1 : 2);

        list.sort((a, b) => a[ch] - b[ch]);
        const mid = Math.floor(list.length / 2);
        return [
          ...medianCut(list.slice(0, mid), depth + 1),
          ...medianCut(list.slice(mid), depth + 1)
        ];
      }

      const extracted = medianCut(pixels, 0);
      while (extracted.length < 16) {
        extracted.push(NIGHT_CITY_16[extracted.length % NIGHT_CITY_16.length]);
      }
      return extracted.slice(0, 16);
    } catch (err) {
      console.warn('extract16FromCanvas fallback:', err);
      return fallback;
    }
  }

  return {
    CORE_STYLES,
    NIGHT_CITY_16,
    IBM_EGA_16,
    C64_PEPTO_16,
    CGA_CYAN_MAGENTA,
    CGA_WARM_GOLD,
    GAMEBOY_DMG_4,
    VIRTUAL_BOY_4,
    hexToRgb,
    rgbToHex,
    rgbToHsl,
    hslToRgb,
    lerpRgb,
    nearestColorHex,
    nearestColorRgb,
    blendChannel,
    compositeRgb,
    extract16FromCanvas
  };
})();