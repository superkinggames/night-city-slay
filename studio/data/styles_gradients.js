// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — CYBERPUNK 2077 GRADIENTS (20)
// Multi-stop neon, faction, and district gradients with full 0-360° angle
// projection for Dropdown 4 of 4.
// Depends on: data/palettes_core.js (window.NCS_PALETTES)
// ============================================================================
window.NCS_STYLES_GRADIENTS = (() => {
  const P = window.NCS_PALETTES;

  /**
   * 20 Cyberpunk 2077–themed multi-stop gradients.
   * Each entry provides a unique `id`, display `name`, filename `abbr`,
   * and an ordered array of hex color `stops`.
   */
  const STYLES = [
    {
      id: 'grad_nc',
      name: 'Night City Classic (Yellow → Cyan → Magenta)',
      abbr: 'gNC',
      stops: ['#FCEE0A', '#00F0FF', '#FF0055']
    },
    {
      id: 'grad_yc',
      name: 'Cyber Yellow → Neon Cyan',
      abbr: 'gYC',
      stops: ['#FCEE0A', '#00F0FF']
    },
    {
      id: 'grad_samurai',
      name: 'Samurai Burn (Red → Orange → Yellow)',
      abbr: 'gSam',
      stops: ['#FF003C', '#FF6A00', '#FCEE0A']
    },
    {
      id: 'grad_netrunner',
      name: 'Netrunner Breach (Ice Cyan → Deep Blue)',
      abbr: 'gNet',
      stops: ['#A8FFFF', '#00F0FF', '#0044CC']
    },
    {
      id: 'grad_tyger',
      name: 'Tyger Claws Neon (Magenta → Amber)',
      abbr: 'gTyg',
      stops: ['#FF0066', '#FF3399', '#FFB000']
    },
    {
      id: 'grad_maelstrom',
      name: 'Maelstrom Chrome-Red (Steel → Crimson)',
      abbr: 'gMae',
      stops: ['#CBD5E1', '#FF003C', '#2B0A14']
    },
    {
      id: 'grad_arasaka',
      name: 'Arasaka Corpo Crimson (Scarlet → Obsidian)',
      abbr: 'gAra',
      stops: ['#FF1E42', '#9B001C', '#1A1F2E']
    },
    {
      id: 'grad_militech',
      name: 'Militech Tactical (Olive → Gunmetal → Amber)',
      abbr: 'gMil',
      stops: ['#6B8E23', '#334155', '#FFAA00']
    },
    {
      id: 'grad_scav',
      name: 'Scavenger Rust (Ochre → Rust → Blood)',
      abbr: 'gScv',
      stops: ['#D9A05B', '#A8421B', '#5C0B16']
    },
    {
      id: 'grad_mox',
      name: 'Mox Neon (Hot Pink → Electric Cyan)',
      abbr: 'gMox',
      stops: ['#FF2A9D', '#B829FF', '#00F0FF']
    },
    {
      id: 'grad_voodoo',
      name: 'Voodoo Boys (Violet → Indigo → Ice)',
      abbr: 'gVdb',
      stops: ['#9D00FF', '#3A0CA3', '#72EFDD']
    },
    {
      id: 'grad_valentinos',
      name: 'Valentinos (Gold → Emerald → Jade)',
      abbr: 'gVal',
      stops: ['#FFD700', '#00C853', '#004D40']
    },
    {
      id: 'grad_6th',
      name: '6th Street (Crimson → Steel → Amber)',
      abbr: 'g6th',
      stops: ['#E63946', '#94A3B8', '#FFB703']
    },
    {
      id: 'grad_badlands',
      name: 'Badlands Sunset (Amber → Magenta → Night)',
      abbr: 'gBad',
      stops: ['#FF9E00', '#FF006E', '#240046']
    },
    {
      id: 'grad_relic',
      name: 'Relic Malfunction (Glitch Cyan → White → Pink)',
      abbr: 'gRel',
      stops: ['#00F0FF', '#F8FAFC', '#FF0055']
    },
    {
      id: 'grad_blackwall',
      name: 'Blackwall Breach (Blood Red → Embers → Void)',
      abbr: 'gBwl',
      stops: ['#FF0022', '#8A0018', '#090A0F']
    },
    {
      id: 'grad_braindance',
      name: 'Braindance Pulse (White → Cyan → Cobalt)',
      abbr: 'gBD',
      stops: ['#FFFFFF', '#00E5FF', '#1D4ED8']
    },
    {
      id: 'grad_watson',
      name: 'Watson Midnight Rain (Teal → Indigo → Slate)',
      abbr: 'gWat',
      stops: ['#00FF9D', '#00B4D8', '#1E1B4B']
    },
    {
      id: 'grad_afterlife',
      name: 'Afterlife Neon (Lime → Cyan → Purple)',
      abbr: 'gAft',
      stops: ['#B7FF00', '#00F0FF', '#9B00FF']
    },
    {
      id: 'grad_flatline',
      name: 'Flatline Warning (Bright Red → Dark Maroon)',
      abbr: 'gFlt',
      stops: ['#FF1744', '#B71C1C', '#31000A']
    }
  ];

  // Fast lookup map by gradient id
  const _byId = new Map(STYLES.map(s => [s.id, s]));

  /**
   * Look up metadata for a gradient style id.
   */
  function getById(id) {
    return _byId.get(id) || null;
  }

  /**
   * Project normalized coordinates (u, v) in [0..1] along an arbitrary angle
   * (0° = Left->Right, 45° = Top-Left->Bottom-Right, 90° = Top->Bottom).
   * Always returns a tightly normalized value in [0..1] across all angles.
   */
  function projectAlongAngle(u, v, angleDeg) {
    const rad = ((Number.isFinite(angleDeg) ? angleDeg : 45) * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const span = Math.abs(dx) + Math.abs(dy);
    if (span < 1e-6) return 0.5;
    const cx = u - 0.5;
    const cy = v - 0.5;
    const t = ((cx * dx + cy * dy) / span) + 0.5;
    return Math.max(0, Math.min(1, t));
  }

  /**
   * Sample a multi-stop hex gradient at normalized position `t` (0..1).
   * Returns [r, g, b].
   */
  function sampleStops(stops, t) {
    if (!stops || !stops.length) return [0, 240, 255];
    if (stops.length === 1) return P.hexToRgb(stops[0]);
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * (stops.length - 1);
    const idx = Math.floor(scaled);
    const frac = scaled - idx;
    const c1 = P.hexToRgb(stops[idx]);
    const c2 = P.hexToRgb(stops[Math.min(stops.length - 1, idx + 1)]);
    return P.lerpRgb(c1, c2, frac);
  }

  /**
   * Resolve a Cyberpunk 2077 gradient color to [r, g, b].
   * @param {string} id            - Gradient id from STYLES
   * @param {number} col, row      - Grid cell coordinates
   * @param {number} totalW,totalH - Canvas or text-box dimensions
   * @param {number} angleDeg      - Gradient angle in degrees (0..360)
   * @param {number} shadeTag      - Optional text tag (1=body, 2=highlight, 3=shadow)
   */
  function resolve(id, col, row, totalW, totalH, angleDeg, shadeTag) {
    const style = _byId.get(id) || STYLES[0];
    const u = col / Math.max(1, totalW - 1);
    const v = row / Math.max(1, totalH - 1);
    const t = projectAlongAngle(u, v, angleDeg);
    let rgb = sampleStops(style.stops, t);

    // Subtle bevel / shadow accents when rendering stylized ASCII text
    if (shadeTag === 2) {
      rgb = P.lerpRgb(rgb, [255, 255, 255], 0.24);
    } else if (shadeTag === 3) {
      rgb = P.lerpRgb(rgb, [9, 10, 15], 0.48);
    }
    return rgb;
  }

  return {
    STYLES,
    getById,
    projectAlongAngle,
    sampleStops,
    resolve
  };
})();