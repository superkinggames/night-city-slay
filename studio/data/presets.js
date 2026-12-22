// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — PRESETS & CONSTANTS
// Single source of truth for slot sizes, filename abbreviations, ramps,
// paint swatches, FX simulator definitions, and default state.
// ============================================================================
window.NCS_PRESETS = (() => {
  /**
   * Night City Slay canvas slot presets (Pixel 11 Pro XL 448x997 portrait budget)
   * Includes battle slots + Unit Portraits, Action Overlays/Impacts, District,
   * Victory, Flatline, Hub Headers/Sprites, and Tarot/Relic art.
   */
  const CANVAS_PRESETS = [
    { value: 'custom',         label: 'Custom Dimensions',                            cols: null, rows: null, slug: '' },
    { value: '80x12',          label: 'Top Header / Logo (80 × 12)',                  cols: 80,   rows: 12,   slug: 'top_header_logo' },
    { value: '80x12_dist',     label: 'District Header (80 × 12)',                    cols: 80,   rows: 12,   slug: 'district_header' },
    { value: '56x20',          label: 'Enemy Sprite — Side-by-Side (56 × 20)',        cols: 56,   rows: 20,   slug: 'enemy_sprite_side_by_side' },
    { value: '80x22',          label: 'Enemy Sprite — Full-Width Stacked (80 × 22)',  cols: 80,   rows: 22,   slug: 'enemy_sprite_full_width_stacked', default: true },
    { value: '80x22_portrait', label: 'Unit Portrait (80 × 22)',                      cols: 80,   rows: 22,   slug: 'unit_portrait' },
    { value: '22x16_action',   label: 'Action Overlay — Rot/Mirror (22 × 16)',        cols: 22,   rows: 16,   slug: 'action_overlay' },
    { value: '80x22_impact',   label: 'Action Impact — Full-Width (80 × 22)',         cols: 80,   rows: 22,   slug: 'action_impact' },
    { value: '24x8',           label: 'Enemy HUD & Intent — Side-by-Side (24 × 8)',   cols: 24,   rows: 8,    slug: 'enemy_hud_side_by_side' },
    { value: '80x8',           label: 'Enemy HUD & Intent — Stacked (80 × 8)',        cols: 80,   rows: 8,    slug: 'enemy_hud_stacked' },
    { value: '80x4',           label: 'Telemetry / Log Strip (80 × 4)',               cols: 80,   rows: 4,    slug: 'telemetry_log_strip' },
    { value: '22x16',          label: 'Runner V Emblem (22 × 16)',                    cols: 22,   rows: 16,   slug: 'runner_v_emblem' },
    { value: '58x10',          label: 'Runner Status Box (58 × 10)',                  cols: 58,   rows: 10,   slug: 'runner_status_box' },
    { value: '40x7',           label: 'Action / Card Slot — 2×2 Grid (40 × 7)',       cols: 40,   rows: 7,    slug: 'card_slot_2x2' },
    { value: '80x7',           label: 'Action / Card Slot — Stacked (80 × 7)',        cols: 80,   rows: 7,    slug: 'card_slot_stacked' },
    { value: '80x4_end',       label: 'End Turn Trigger (80 × 4)',                    cols: 80,   rows: 4,    slug: 'end_turn_trigger' },
    { value: '44x12',          label: 'Full Mobile Banner (44 × 12)',                 cols: 44,   rows: 12,   slug: 'mobile_banner' },
    { value: '80x12_vic',      label: 'Victory Banner (80 × 12)',                     cols: 80,   rows: 12,   slug: 'victory_banner' },
    { value: '80x12_flat',     label: 'Flatline Banner (80 × 12)',                    cols: 80,   rows: 12,   slug: 'flatline_banner' },
    { value: '80x14_hub',      label: 'Hub Location Header (80 × 14)',                cols: 80,   rows: 14,   slug: 'hub_location_art' },
    { value: '80x22_hub',      label: 'Hub Location Sprite (80 × 22)',                cols: 80,   rows: 22,   slug: 'hub_sprite' },
    { value: '36x18_tarot',    label: 'Tarot / Relic Card Art (36 × 18)',             cols: 36,   rows: 18,   slug: 'tarot_relic_card' }
  ];

  /**
   * Compact, dash/underscore-safe abbreviations appended to exported filenames
   * when the Tone & Dither tag checkbox is enabled.
   */
  const DITHER_ABBR = {
    none:      'Off',
    floyd:     'Floy',
    atkinson:  'Atk',
    bayer2:    'Bay2',
    bayer4:    'Bay4',
    bayer8:    'Bay8',
    halftone:  'Half',
    scanline:  'Scan',
    grunge:    'Grng',
    wear:      'Wear',
    rust:      'Rust',
    digicamo:  'DCam',
    urbancamo: 'UCam',
    glitch:    'Gltc',
    static:    'Stat'
  };

  /**
   * Character density ramps (dark -> light) used by image and text renderers.
   */
  const RAMPS = {
    blocks:   '█▓▒░ ',
    ascii:    '@#S%?*+;:,. ',
    detailed: '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,"^`\'. '
  };

  /**
   * Quick-access glyphs and Night City neon swatches for the Paint / Touch-Up bar.
   */
  const QUICK_GLYPHS = ['▀', '▄', '█', '▓', '▒', '░', '#', '@', '*', '+', '.', ' '];
  const NEON_QUICK_SWATCHES = ['#FCEE0A', '#00F0FF', '#FF0055', '#00FF9D', '#090A0F', '#E2E8F0'];

  /**
   * In-game FX Simulator presets mirroring Night City Slay's combat/status overlays.
   */
  const FX_PRESETS = {
    none: {
      label: 'None',
      color: '#00F0FF',
      text: '',
      cssClass: ''
    },
    flatline: {
      label: 'Flatline',
      color: '#FF0055',
      text: '!! FLATLINE !!\n[░▒▓ SIGNAL LOST ▓▒░]',
      cssClass: 'fx-mode-flatline'
    },
    burn: {
      label: 'Burn',
      color: '#FF5500',
      text: '^~^ OVERHEAT ^~^\nTHERMAL BURN DOT',
      cssClass: 'fx-mode-burn'
    },
    shock: {
      label: 'Shock',
      color: '#00F0FF',
      text: '⚡⚡ SHORT CIRCUIT ⚡⚡\nEMP SURGE ACTIVE',
      cssClass: 'fx-mode-shock'
    },
    dead: {
      label: 'Dead Glitch',
      color: '#FF0055',
      text: 'Ø╳╬ NEUTRALIZED ╬╳Ø\n// UNIT OFFLINE //',
      cssClass: 'fx-mode-dead'
    }
  };

  /**
   * Default Tone & Dithering block (reused by initial state & Reset Tone button).
   */
  const DEFAULT_TONE = {
    toneAffectText: false,
    brightness: 0,
    contrast: 0,
    gamma: 1.0,
    hue: 0,
    saturation: 100,
    thresholdEnable: false,
    threshold: 128,
    dither: 'none',
    ditherIntensity: 55,
    ditherSeed: 42,
    invert: false,
    mirror: false
  };

  /**
   * Master initial studio state template (cloned by src/state.js on boot).
   */
  const DEFAULT_STATE = {
    // Asset & Export Naming
    assetName: 'militech_unit',
    canvasPreset: '80x22',
    tagTone: false,
    tagColor: false,
    tagText: false,

    // Canvas Dimensions & Render Mode
    cols: 80,
    rows: 22,
    lockAspect: false,
    charAspect: 0.5,
    mode: 'halfblock',
    customRamp: '',

    // Crop & Chroma Key
    crop: { x: 0, y: 0, w: 1, h: 1 },
    cropZoom: 100,
    chromaEnable: false,
    chromaColor: '#000000',
    chromaTol: 30,

    // Canvas Placement & Transform
    placement: { x: 0, y: 0, w: 1, h: 1 },
    placementAngle: 0,
    flipH: false,
    flipV: false,

    // Tone & Dithering
    ...DEFAULT_TONE,

    // Color, Gradients & 16-Color Palette
    colorCategory: 'core', // 'core' | 'warez' | 'patorjk' | 'grad'
    colorStyle: 'original',
    gradAngle: 45,
    colorOpacity: 100,
    colorBlendMode: 'normal',
    solidColor: '#00F0FF',
    reduce16: false,

    // Text Module (Warez & TAAG)
    textEnable: false,
    textOnly: false,
    textContent: 'NIGHT CITY',
    textFontGroup: 'warez', // 'warez' | 'taag'
    textFont: 'aardvark',
    textRenderMode: 'native', // 'native' | 'halfblock' | 'blocks' | 'braille' | 'ascii' | 'detailed' | 'edges'
    textFit: true,
    textOutline: false,
    textShadow: false,
    textAlign: 'center',
    textVAlign: 'middle',
    textBlendMode: 'normal',
    textOpacity: 100,
    textScale: 100,
    textSpacing: 1,
    textLineHeight: 2,
    // Viewport, Guides & FX (Aligned with Pixel 11 Pro XL 448x997 live Studio)
    showBounds: true,
    showCrosshair: false,
    showRuler: true,
    pixel11Frame: false,
    p11CombatMockup: false,
    p11Crt: false,
    pixel7Frame: false,
    p7CombatMockup: false,
    p7Crt: false,
    fxMode: 'none',
    zoom: 10,

    // Paint / Touch-Up Mode
    paintMode: false,
    paintTool: 'brush',
    paintGlyph: '█',
    paintFg: '#FCEE0A',
    paintBg: '#090A0F',
    paintBgTrans: true
  };

  /**
   * Look up a canvas preset entry by its select value.
   */
  function getPresetByValue(value) {
    return CANVAS_PRESETS.find(p => p.value === value) || CANVAS_PRESETS[0];
  }

  return {
    CANVAS_PRESETS,
    DITHER_ABBR,
    RAMPS,
    QUICK_GLYPHS,
    NEON_QUICK_SWATCHES,
    FX_PRESETS,
    DEFAULT_TONE,
    DEFAULT_STATE,
    getPresetByValue
  };
})();