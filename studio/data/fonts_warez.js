// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — WAREZ DEMO FONTS (20)
// Bundles the offline 5x7 master glyph bitmap table and 20 old-school Warez /
// Cracktro / BBS / NFO font definitions for Dropdown 1 of the Text Module.
// Zero external dependencies; shared glyph helpers are exposed for fonts_taag.js
// and src/text_engine.js.
// ============================================================================
window.NCS_FONTS_WAREZ = (() => {
  /**
   * 5x7 Master Pixel Glyph Table (A-Z, 0-9, and Cyberpunk UI punctuation).
   * Each character is 7 rows of '1' (lit) / '0' (empty) strings.
   */
  const GLYPHS_5X7 = {
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    'C': ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
    'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
    'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    'I': ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
    ' ': ['000',   '000',   '000',   '000',   '000',   '000',   '000'],
    '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
    '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
    '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
    '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
    ',': ['00000', '00000', '00000', '00000', '00100', '00100', '01000'],
    ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
    ';': ['00000', '00100', '00100', '00000', '00100', '00100', '01000'],
    '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
    '\\':['10000', '01000', '01000', '00100', '00010', '00010', '00001'],
    '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
    '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
    '#': ['01010', '11111', '01010', '01010', '11111', '01010', '00000'],
    '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
    '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
    '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
    '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
    ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
    '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
    ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
    '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
    '@': ['01110', '10001', '10111', '10101', '10111', '10000', '01110'],
    '\'':['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
    '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
    '<': ['00010', '00100', '01000', '10000', '01000', '00100', '00010'],
    '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000']
  };

  /**
   * 20 Old-School Warez Demo / BBS / Cracktro Fonts (Dropdown 1 of 2).
   * Includes the 8 heavy hitters from the reference sheet + 12 classic demo styles.
   */
  const FONTS = [
    // --- 8 Reference Sheet Heavy Hitters ---
    { id: 'aardvark',       name: 'Aardvark (Block Bevel)',       abbr: 'Aardvark',     kind: 'pixel', sx: 2, sy: 2, variant: 'bevel' },
    { id: 'darknesses',     name: 'Darknesses (Scan-Barred)',     abbr: 'Darknesses',   kind: 'pixel', sx: 2, sy: 2, variant: 'scanbars' },
    { id: 'dungeon2',       name: 'Dungeon2 (Tall Gothic Block)', abbr: 'Dungeon2',     kind: 'pixel', sx: 2, sy: 3, variant: 'gothic' },
    { id: 'finaldestiny',   name: 'FinalDestiny (Wide Chrome)',   abbr: 'FinalDestiny', kind: 'pixel', sx: 3, sy: 2, variant: 'chamfer' },
    { id: 'font7',          name: 'Font 7 (Heavy Shaded)',        abbr: 'Font7',        kind: 'pixel', sx: 2, sy: 2, variant: 'shadow_heavy' },
    { id: 'groundzero',     name: 'GroundZero (Cyber Outline)',   abbr: 'GroundZero',   kind: 'pixel', sx: 3, sy: 2, variant: 'hollow' },
    { id: 'head',           name: 'Head (Compact DOS Header)',    abbr: 'Head',         kind: 'pixel', sx: 2, sy: 1, variant: 'compact' },
    { id: 'hellhole',       name: 'HellHole (Heavy Boxed)',       abbr: 'HellHole',     kind: 'pixel', sx: 3, sy: 2, variant: 'boxed' },

    // --- 12 Classic Demo / BBS / NFO Styles ---
    { id: 'cracktro_bold',  name: 'Cracktro Bold (Chunky Amiga)', abbr: 'Cracktro',     kind: 'pixel', sx: 3, sy: 2, variant: 'bold_drop' },
    { id: 'amiga_topaz',    name: 'Amiga Topaz (Tall Retro)',     abbr: 'Topaz',        kind: 'pixel', sx: 1, sy: 2, variant: 'topaz' },
    { id: 'bbs_block',      name: 'BBS Block (ANSI Shaded)',      abbr: 'BBSBlock',     kind: 'char',  sx: 2, sy: 1, variant: 'bbs_block' },
    { id: 'chrome_bevel',   name: 'Chrome Bevel (3D Horizon)',    abbr: 'ChromeBvl',    kind: 'pixel', sx: 2, sy: 3, variant: 'chrome_3d' },
    { id: 'laser_grid',     name: 'Laser Grid (Sliced Neon)',     abbr: 'LaserGrid',    kind: 'pixel', sx: 3, sy: 2, variant: 'laser' },
    { id: 'nfo_double',     name: 'NFO Double (Double-Line Box)', abbr: 'NFODouble',    kind: 'char',  sx: 1, sy: 1, variant: 'nfo_double' },
    { id: 'razor_slant',    name: 'Razor Slant (Italic Blade)',   abbr: 'RazorSlant',   kind: 'pixel', sx: 2, sy: 2, variant: 'slant_px' },
    { id: 'skidrow_wide',   name: 'Skidrow Wide (Ultra Extended)',abbr: 'SkidrowWide',  kind: 'pixel', sx: 4, sy: 2, variant: 'bevel' },
    { id: 'copper_chunk',   name: 'Copper Chunk (Raster Thick)',  abbr: 'CopperChunk',  kind: 'pixel', sx: 2, sy: 3, variant: 'copper_chunk' },
    { id: 'ansi_hollow',    name: 'ANSI Hollow (Framed Outline)', abbr: 'ANSIHollow',   kind: 'char',  sx: 2, sy: 1, variant: 'ansi_hollow' },
    { id: 'scanline_heavy', name: 'Scanline Heavy (CRT Striped)', abbr: 'ScanHeavy',    kind: 'pixel', sx: 2, sy: 3, variant: 'crt_stripe' },
    { id: 'cyber_gothic',   name: 'Cyber Gothic (Spired Narrow)', abbr: 'CyberGothic',  kind: 'pixel', sx: 2, sy: 3, variant: 'spired' }
  ];

  const _byId = new Map(FONTS.map(f => [f.id, f]));

  /**
   * Look up a Warez font definition by id.
   */
  function getById(id) {
    return _byId.get(id) || null;
  }

  /**
   * Assemble a raw multi-line 0/1 bitmap from a glyph table (5x7 or 3x5).
   * Shared by both Warez and TAAG font builders.
   */
  function buildRawBitmap(text, spacing, lineGap, align, glyphTable, glyphHeight) {
    const table = glyphTable || GLYPHS_5X7;
    const gh = glyphHeight || 7;
    const sp = Math.max(0, Math.min(6, Math.round(spacing ?? 1)));
    const lg = Math.max(0, Math.min(8, Math.round(lineGap ?? 2)));
    const lines = String(text || '').toUpperCase().split('\n');

    const blocks = lines.map(line => {
      const chars = line.split('');
      if (!chars.length) {
        return { w: 1, h: gh, data: Array.from({ length: gh }, () => [0]) };
      }
      const rows = Array.from({ length: gh }, () => []);
      for (let ci = 0; ci < chars.length; ci++) {
        const glyph = table[chars[ci]] || table[' '] || Array(gh).fill('000');
        for (let y = 0; y < gh; y++) {
          const rowStr = glyph[y] || '';
          for (let x = 0; x < rowStr.length; x++) {
            rows[y].push(rowStr[x] === '1' ? 1 : 0);
          }
          if (ci < chars.length - 1) {
            for (let s = 0; s < sp; s++) rows[y].push(0);
          }
        }
      }
      return { w: Math.max(1, rows[0].length), h: gh, data: rows };
    });

    const maxW = Math.max(1, ...blocks.map(b => b.w));
    const fullRows = [];
    blocks.forEach((blk, idx) => {
      const padLeft = align === 'center'
        ? Math.floor((maxW - blk.w) / 2)
        : (align === 'right' ? (maxW - blk.w) : 0);

      for (let y = 0; y < blk.h; y++) {
        const row = new Array(maxW).fill(0);
        const srcRow = blk.data[y];
        for (let x = 0; x < srcRow.length; x++) row[padLeft + x] = srcRow[x];
        fullRows.push(row);
      }
      if (idx < blocks.length - 1) {
        for (let g = 0; g < lg; g++) fullRows.push(new Array(maxW).fill(0));
      }
    });

    return { w: maxW, h: Math.max(1, fullRows.length), data: fullRows };
  }

  /**
   * Build a styled Warez surface from text.
   * Returns either:
   *   { kind: 'pixel', w, h, pixels: Uint8Array[] }  (tags: 0=empty, 1=body, 2=highlight, 3=shadow)
   *   { kind: 'char',  w, h, chars: string[][], tags: number[][] }
   */
  function buildSurface(fontId, text, spacing, lineGap, align) {
    const def = _byId.get(fontId) || FONTS[0];
    const raw = buildRawBitmap(text, spacing, lineGap, align, GLYPHS_5X7, 7);
    const getR = (x, y) => (y >= 0 && y < raw.h && x >= 0 && x < raw.w) ? raw.data[y][x] : 0;

    // --- Character-native Warez fonts (BBS Block, NFO Double, ANSI Hollow) ---
    if (def.kind === 'char') {
      if (def.variant === 'nfo_double') {
        // Double-line CP437 box-drawing skeleton for classic .NFO banners
        const boxMap = {
          0:'·', 1:'║', 2:'║', 3:'║', 4:'═', 5:'╝', 6:'╗', 7:'╣',
          8:'═', 9:'╚', 10:'╔', 11:'╠', 12:'═', 13:'╩', 14:'╦', 15:'╬'
        };
        const chars = [], tags = [];
        for (let y = 0; y < raw.h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < raw.w; x++) {
            if (!getR(x, y)) { cr.push(' '); tr.push(0); continue; }
            const mask = (getR(x, y - 1) ? 1 : 0)
              | (getR(x, y + 1) ? 2 : 0)
              | (getR(x - 1, y) ? 4 : 0)
              | (getR(x + 1, y) ? 8 : 0);
            cr.push(boxMap[mask] || '╬');
            tr.push(mask === 10 || mask === 6 ? 2 : 1);
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w: raw.w, h: raw.h, chars, tags };
      }

      if (def.variant === 'bbs_block') {
        // Chunky ANSI shaded blocks with right-side ░ shadow
        const w = raw.w * 2 + 1;
        const h = raw.h;
        const chars = [], tags = [];
        for (let y = 0; y < h; y++) {
          const cr = new Array(w).fill(' ');
          const tr = new Array(w).fill(0);
          for (let x = 0; x < raw.w; x++) {
            if (!getR(x, y)) continue;
            const top = !getR(x, y - 1);
            const bot = !getR(x, y + 1);
            const ch = top ? '█' : (bot ? '▓' : (y % 2 === 0 ? '█' : '▓'));
            const tag = top ? 2 : (bot ? 3 : 1);
            cr[x * 2] = ch; tr[x * 2] = tag;
            cr[x * 2 + 1] = ch; tr[x * 2 + 1] = tag;
            if (!getR(x + 1, y) && x * 2 + 2 < w) {
              cr[x * 2 + 2] = '░'; tr[x * 2 + 2] = 3;
            }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }

      // ansi_hollow: outlined ANSI block shell with empty/dotted core
      const w = raw.w * 2;
      const h = raw.h;
      const chars = [], tags = [];
      for (let y = 0; y < h; y++) {
        const cr = [], tr = [];
        for (let x = 0; x < w; x++) {
          const sx = Math.floor(x / 2);
          if (!getR(sx, y)) { cr.push(' '); tr.push(0); continue; }
          const t = !getR(sx, y - 1), b = !getR(sx, y + 1);
          const l = !getR(sx - 1, y) && (x % 2 === 0);
          const r = !getR(sx + 1, y) && (x % 2 === 1);
          if (t && l) { cr.push('╔'); tr.push(2); }
          else if (t && r) { cr.push('╗'); tr.push(2); }
          else if (b && l) { cr.push('╚'); tr.push(3); }
          else if (b && r) { cr.push('╝'); tr.push(3); }
          else if (t) { cr.push('▀'); tr.push(2); }
          else if (b) { cr.push('▄'); tr.push(3); }
          else if (l || r) { cr.push('║'); tr.push(1); }
          else { cr.push('░'); tr.push(3); }
        }
        chars.push(cr); tags.push(tr);
      }
      return { kind: 'char', w, h, chars, tags };
    }

    // --- Pixel / Sub-Pixel Warez Fonts ---
    const sx = def.sx || 2;
    const sy = def.sy || 2;
    const hasDrop = def.variant === 'shadow_heavy' || def.variant === 'bold_drop' || def.variant === 'chrome_3d';
    const shearMax = def.variant === 'slant_px' ? Math.min(6, Math.max(2, Math.floor(raw.h * 0.6))) : 0;

    const w = raw.w * sx + (hasDrop ? 2 : 0) + shearMax;
    const h = raw.h * sy + (hasDrop ? 2 : 0);
    const pixels = Array.from({ length: h }, () => new Uint8Array(w));

    for (let y = 0; y < raw.h; y++) {
      const rowShear = shearMax
        ? Math.round(((raw.h - 1 - y) / Math.max(1, raw.h - 1)) * shearMax)
        : 0;

      for (let x = 0; x < raw.w; x++) {
        if (!getR(x, y)) continue;
        const isTop = !getR(x, y - 1);
        const isBot = !getR(x, y + 1);
        const isLeft = !getR(x - 1, y);
        const isRight = !getR(x + 1, y);

        for (let dy = 0; dy < sy; dy++) {
          for (let dx = 0; dx < sx; dx++) {
            const px = x * sx + dx + rowShear;
            const py = y * sy + dy;
            if (px < 0 || px >= w || py < 0 || py >= h) continue;
            let val = 1;

            switch (def.variant) {
              case 'bevel':
                if (isTop && dy === 0) val = 2;
                else if (isBot && dy === sy - 1) val = 3;
                break;

              case 'scanbars':
                if (dy === sy - 1 && (y % 2 === 1)) val = 0;
                else if (isLeft || isRight) val = 2;
                break;

              case 'gothic':
                if (isTop && dy === 0) val = 2;
                else if (isBot && dy === sy - 1) val = 3;
                else if (isTop && isLeft && dx === 0 && dy === 0) val = 0;
                break;

              case 'chamfer':
                if (isTop && isLeft && dx === 0 && dy === 0) val = 0;
                else if (isBot && isRight && dx === sx - 1 && dy === sy - 1) val = 0;
                else if (isTop && dy === 0) val = 2;
                break;

              case 'hollow': {
                const onEdge = (isTop && dy === 0) || (isBot && dy === sy - 1) || (isLeft && dx === 0) || (isRight && dx === sx - 1);
                if (!onEdge && dx === 1) val = 0;
                else if (isTop && dy === 0) val = 2;
                break;
              }

              case 'boxed':
                if (isTop && dy === 0) val = 2;
                else if (isBot && dy === sy - 1) val = 3;
                else if (isLeft && dx === 0) val = 2;
                break;

              case 'laser':
                // Horizontal sliced laser scan cutout
                if (dy === 1 && (y === 1 || y === 3 || y === 5)) val = 0;
                else if (isTop && dy === 0) val = 2;
                break;

              case 'crt_stripe':
                if ((py % 3) === 2) val = 0;
                else if (isTop && dy === 0) val = 2;
                break;

              case 'spired':
                // Tall cyber-gothic spires with notched bottom corners
                if (isBot && (isLeft || isRight) && dy === sy - 1) val = 0;
                else if (isTop && dy === 0) val = 2;
                else if (dy === sy - 1) val = 3;
                break;

              case 'chrome_3d':
              case 'copper_chunk':
                if (dy === 0 && isTop) val = 2;
                else if (dy === sy - 1) val = 3;
                break;

              case 'topaz':
              case 'compact':
              case 'slant_px':
              case 'shadow_heavy':
              case 'bold_drop':
              default:
                if (isTop && dy === 0) val = 2;
                break;
            }

            if (val > 0) pixels[py][px] = val;
          }
        }
      }
    }

    // Apply deep drop-shadow pass for heavy demo styles
    if (hasDrop) {
      const offX = def.variant === 'chrome_3d' ? 2 : 1;
      const offY = def.variant === 'chrome_3d' ? 2 : 1;
      for (let py = h - 1; py >= 0; py--) {
        for (let px = w - 1; px >= 0; px--) {
          if (pixels[py][px] > 0 && pixels[py][px] !== 3) {
            const spx = px + offX;
            const spy = py + offY;
            if (spx < w && spy < h && pixels[spy][spx] === 0) {
              pixels[spy][spx] = 3;
            }
          }
        }
      }
    }

    return { kind: 'pixel', w, h, pixels };
  }

  return {
    GLYPHS_5X7,
    FONTS,
    getById,
    buildRawBitmap,
    buildSurface
  };
})();