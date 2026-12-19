// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — WAREZ DEMO COLOR STYLES (20)
// Non-gradient old-school cracktro, BBS ANSI, raster-bar, and retro hardware
// colorizers for Dropdown 2 of 4.
// Depends on: data/palettes_core.js (window.NCS_PALETTES)
// ============================================================================
window.NCS_STYLES_WAREZ = (() => {
  const P = window.NCS_PALETTES;

  /**
   * 20 Non-Gradient Old-School Warez Demo color styles.
   * Each entry carries a unique `id`, display `name`, and filename `abbr`.
   */
  const STYLES = [
    { id: 'warez_ega16',      name: 'IBM EGA 16 ANSI',          abbr: 'wEGA'   },
    { id: 'warez_cga_cm',     name: 'CGA Cyan / Magenta',       abbr: 'wCGACM' },
    { id: 'warez_cga_wg',     name: 'CGA Warm Gold',            abbr: 'wCGAWG' },
    { id: 'warez_c64',        name: 'C64 Pepto 16',             abbr: 'wC64'   },
    { id: 'warez_copper',     name: 'Amiga Copper Scanbars',    abbr: 'wCop'   },
    { id: 'warez_checker',    name: 'BBS ANSI Dither Checker',  abbr: 'wChk'   },
    { id: 'warez_razor',      name: 'Razor 1911 Steel Chrome',  abbr: 'wRzr'   },
    { id: 'warez_fairlight',  name: 'Fairlight Cobalt Band',    abbr: 'wFlt'   },
    { id: 'warez_skidrow',    name: 'Skidrow Acid Grid',        abbr: 'wSkd'   },
    { id: 'warez_deviance',   name: 'Deviance Toxic Matrix',    abbr: 'wDev'   },
    { id: 'warez_norton',     name: 'DOS Norton Blue',          abbr: 'wNrt'   },
    { id: 'warez_p31',        name: 'Phosphor P31 Green',       abbr: 'wP31'   },
    { id: 'warez_mda_amber',  name: 'Amber MDA Terminal',       abbr: 'wAmb'   },
    { id: 'warez_vfd_cyan',   name: 'VFD Vacuum Cyan',          abbr: 'wVFD'   },
    { id: 'warez_plasma',     name: 'Plasma Raster Bars',       abbr: 'wPls'   },
    { id: 'warez_thermal',    name: 'Thermal Predator',         abbr: 'wThm'   },
    { id: 'warez_dmg4',       name: 'GameBoy DMG-4',            abbr: 'wDMG'   },
    { id: 'warez_vboy',       name: 'Virtual Boy Crimson',      abbr: 'wVBy'   },
    { id: 'warez_ice_split',  name: 'ANSI Ice / White Split',   abbr: 'wIce'   },
    { id: 'warez_outrun',     name: 'Outrun Stepped Horizon',   abbr: 'wOut'   }
  ];

  // Discrete stepped band tables (no smooth interpolation)
  const COPPER_BARS = [
    '#FF0055', '#FF6600', '#FCEE0A', '#00FF88',
    '#00F0FF', '#4466FF', '#CC00FF', '#FFFFFF'
  ];

  const PLASMA_BARS = [
    '#FF0066', '#FF3300', '#FFCC00', '#00FFCC',
    '#0088FF', '#6600FF', '#FF00CC', '#00FFFF'
  ];

  const NORTON_STEPS  = ['#000088', '#0000CC', '#00AAAA', '#55FFFF', '#FFFF55', '#FFFFFF'];
  const P31_STEPS     = ['#002200', '#005500', '#009922', '#00DD33', '#66FF66', '#CCFFCC'];
  const AMBER_STEPS   = ['#2B1200', '#662800', '#AA4B00', '#EE8800', '#FFBB22', '#FFEE88'];
  const VFD_STEPS     = ['#00242A', '#005868', '#009AA8', '#00E6E6', '#66FFFF', '#E0FFFF'];
  const THERMAL_STEPS = ['#0B0044', '#3B00AA', '#AA0088', '#FF1133', '#FF8800', '#FFEE00', '#FFFFFF'];

  /**
   * Pick a discrete stepped swatch by normalized luminance (0..1).
   */
  function pickByLum(lum, list) {
    const idx = Math.max(0, Math.min(list.length - 1, Math.floor(lum * list.length)));
    return P.hexToRgb(list[idx]);
  }

  /**
   * Look up metadata for a Warez style id.
   */
  function getById(id) {
    return STYLES.find(s => s.id === id) || null;
  }

  /**
   * Resolve a non-gradient Warez Demo color to [r, g, b].
   * @param {string} id       - Style id from STYLES
   * @param {number} r, g, b  - Base pixel RGB (0-255)
   * @param {number} col, row - Grid cell coordinates
   * @param {number} totalW, totalH - Grid or text box dimensions
   * @param {number} shadeTag - Optional text shading tag (1=body, 2=highlight/edge, 3=shadow)
   */
  function resolve(id, r, g, b, col, row, totalW, totalH, shadeTag) {
    const v = row / Math.max(1, totalH - 1);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const odd = ((col + row) & 1) === 0;

    switch (id) {
      case 'warez_ega16':
        return P.nearestColorRgb(r, g, b, P.IBM_EGA_16);

      case 'warez_cga_cm':
        return P.nearestColorRgb(r, g, b, P.CGA_CYAN_MAGENTA);

      case 'warez_cga_wg':
        return P.nearestColorRgb(r, g, b, P.CGA_WARM_GOLD);

      case 'warez_c64':
        return P.nearestColorRgb(r, g, b, P.C64_PEPTO_16);

      case 'warez_copper':
        // Horizontal Amiga copper scanbars with crisp highlight on edge tag
        if (shadeTag === 2) return P.hexToRgb('#FFFFFF');
        return P.hexToRgb(COPPER_BARS[row % COPPER_BARS.length]);

      case 'warez_checker':
        if (lum > 0.72) return P.hexToRgb(odd ? '#FCEE0A' : '#FFFFFF');
        if (lum > 0.44) return P.hexToRgb(odd ? '#00F0FF' : '#FF0055');
        if (lum > 0.20) return P.hexToRgb(odd ? '#7209B7' : '#0088AA');
        return P.hexToRgb(odd ? '#1F2638' : '#090A0F');

      case 'warez_razor':
        // Razor 1911 classic stepped steel chrome horizon
        if (shadeTag === 3) return P.hexToRgb('#2A3448');
        if (v < 0.18) return P.hexToRgb('#FFFFFF');
        if (v < 0.36) return P.hexToRgb('#B8D8FF');
        if (v < 0.48) return P.hexToRgb('#5588CC');
        if (v < 0.56) return P.hexToRgb('#1A2438'); // dark chrome horizon split
        if (v < 0.74) return P.hexToRgb('#CCAA66');
        if (v < 0.88) return P.hexToRgb('#8899BB');
        return P.hexToRgb('#E2E8F0');

      case 'warez_fairlight':
        // Fairlight stepped cobalt / cyan / white cracktro bands
        if (shadeTag === 3) return P.hexToRgb('#0B1B55');
        if (v < 0.20) return P.hexToRgb('#E8F8FF');
        if (v < 0.42) return P.hexToRgb('#00CCFF');
        if (v < 0.64) return P.hexToRgb('#1155EE');
        if (v < 0.84) return P.hexToRgb('#0A2A99');
        return P.hexToRgb('#55AAFF');

      case 'warez_skidrow':
        // Acid neon grid pattern with alternating scan-blocks
        if (shadeTag === 2 || col % 6 === 0) return P.hexToRgb('#FCEE0A');
        if (row % 3 === 0) return P.hexToRgb('#FF00AA');
        return P.hexToRgb(odd ? '#00FF66' : '#00BB44');

      case 'warez_deviance':
        // Toxic lime / slate matrix stripes
        if (shadeTag === 2) return P.hexToRgb('#CCFF00');
        if (shadeTag === 3) return P.hexToRgb('#113311');
        if ((row % 4) === 0) return P.hexToRgb('#88FF00');
        if ((col % 7) === 0) return P.hexToRgb('#00FF99');
        return P.hexToRgb(lum > 0.5 ? '#33DD22' : '#117722');

      case 'warez_norton':
        return pickByLum(lum, NORTON_STEPS);

      case 'warez_p31':
        if (row % 2 === 1 && lum < 0.85) return pickByLum(Math.max(0, lum - 0.14), P31_STEPS);
        return pickByLum(lum, P31_STEPS);

      case 'warez_mda_amber':
        if (row % 2 === 1 && lum < 0.85) return pickByLum(Math.max(0, lum - 0.14), AMBER_STEPS);
        return pickByLum(lum, AMBER_STEPS);

      case 'warez_vfd_cyan':
        return pickByLum(lum, VFD_STEPS);

      case 'warez_plasma':
        // Diagonal stepped raster bars
        return P.hexToRgb(PLASMA_BARS[Math.abs(row + Math.floor(col / 4)) % PLASMA_BARS.length]);

      case 'warez_thermal':
        return pickByLum(lum, THERMAL_STEPS);

      case 'warez_dmg4':
        return P.nearestColorRgb(r, g, b, P.GAMEBOY_DMG_4);

      case 'warez_vboy':
        return P.nearestColorRgb(r, g, b, P.VIRTUAL_BOY_4);

      case 'warez_ice_split':
        // Hard 2-tone ANSI ice/white cracktro split with dark cyan base
        if (shadeTag === 3) return P.hexToRgb('#005577');
        if (v < 0.44) return P.hexToRgb('#FFFFFF');
        if (v < 0.52) return P.hexToRgb('#99FFFF');
        if (v < 0.82) return P.hexToRgb('#00D8FF');
        return P.hexToRgb('#006699');

      case 'warez_outrun':
        // Classic stepped 80s Outrun synthwave horizon bands
        if (v < 0.18) return P.hexToRgb('#FFF044');
        if (v < 0.34) return P.hexToRgb('#FF9900');
        if (v < 0.50) return P.hexToRgb('#FF0066');
        if (v < 0.58) return P.hexToRgb('#140828'); // crisp horizon line
        if (v < 0.78) return P.hexToRgb('#8800FF');
        return P.hexToRgb('#00F0FF');

      default:
        return [r, g, b];
    }
  }

  return {
    STYLES,
    getById,
    resolve
  };
})();