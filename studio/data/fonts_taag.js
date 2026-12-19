// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — TAAG FONTS (20)
// Bundles a compact 3x5 micro glyph table plus 20 TAAG / patorjk.com fonts
// (3 compact/tech styles from the reference sheet + 17 small & classic TAAG
// styles) completely offline for Dropdown 2 of the Text Module.
// Depends on: data/fonts_warez.js (window.NCS_FONTS_WAREZ)
// ============================================================================
window.NCS_FONTS_TAAG = (() => {
  const W = window.NCS_FONTS_WAREZ;

  /**
   * 3x5 Ultra-Compact Pixel Glyph Table for Mini, 3x5, Cybersmall, Short,
   * Digital, LCD, Contessa, Eftifont, and Micro TAAG styles.
   */
  const GLYPHS_3X5 = {
    'A': ['010', '101', '111', '101', '101'],
    'B': ['110', '101', '110', '101', '110'],
    'C': ['011', '100', '100', '100', '011'],
    'D': ['110', '101', '101', '101', '110'],
    'E': ['111', '100', '110', '100', '111'],
    'F': ['111', '100', '110', '100', '100'],
    'G': ['011', '100', '101', '101', '011'],
    'H': ['101', '101', '111', '101', '101'],
    'I': ['111', '010', '010', '010', '111'],
    'J': ['011', '001', '001', '101', '010'],
    'K': ['101', '101', '110', '101', '101'],
    'L': ['100', '100', '100', '100', '111'],
    'M': ['101', '111', '111', '101', '101'],
    'N': ['110', '101', '101', '101', '101'],
    'O': ['010', '101', '101', '101', '010'],
    'P': ['110', '101', '110', '100', '100'],
    'Q': ['010', '101', '101', '111', '011'],
    'R': ['110', '101', '110', '101', '101'],
    'S': ['011', '100', '010', '001', '110'],
    'T': ['111', '010', '010', '010', '010'],
    'U': ['101', '101', '101', '101', '111'],
    'V': ['101', '101', '101', '101', '010'],
    'W': ['101', '101', '111', '111', '101'],
    'X': ['101', '101', '010', '101', '101'],
    'Y': ['101', '101', '010', '010', '010'],
    'Z': ['111', '001', '010', '100', '111'],
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['110', '001', '010', '100', '111'],
    '3': ['110', '001', '010', '001', '110'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '110', '001', '110'],
    '6': ['011', '100', '111', '101', '111'],
    '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '110'],
    ' ': ['00',  '00',  '00',  '00',  '00' ],
    '!': ['1',   '1',   '1',   '0',   '1'  ],
    '?': ['110', '001', '010', '000', '010'],
    '-': ['000', '000', '111', '000', '000'],
    '_': ['000', '000', '000', '000', '111'],
    '.': ['0',   '0',   '0',   '0',   '1'  ],
    ',': ['00',  '00',  '00',  '01',  '10' ],
    ':': ['0',   '1',   '0',   '1',   '0'  ],
    ';': ['00',  '01',  '00',  '01',  '10' ],
    '/': ['001', '001', '010', '100', '100'],
    '\\':['100', '100', '010', '001', '001'],
    '+': ['000', '010', '111', '010', '000'],
    '*': ['101', '010', '101', '000', '000'],
    '#': ['101', '111', '101', '111', '101'],
    '$': ['011', '110', '010', '011', '110'],
    '%': ['101', '001', '010', '100', '101'],
    '&': ['010', '101', '010', '101', '011'],
    '(': ['01',  '10',  '10',  '10',  '01' ],
    ')': ['10',  '01',  '01',  '01',  '10' ],
    '[': ['11',  '10',  '10',  '10',  '11' ],
    ']': ['11',  '01',  '01',  '01',  '11' ],
    '=': ['000', '111', '000', '111', '000'],
    '@': ['111', '101', '111', '100', '111'],
    '<': ['01',  '10',  '10',  '01',  '00' ],
    '>': ['10',  '01',  '01',  '10',  '00' ]
  };

  /**
   * 20 TAAG Fonts (Dropdown 2 of 2) — Reference-sheet compact/wireframe styles
   * plus compact/small TAAG favorites tailored for 40-80 col Pixel 7 slots.
   */
  const FONTS = [
    // --- 3 Compact/Tech Reference Sheet Styles ---
    { id: 'areacond',          name: 'AreaCond (Condensed Pixel)',     abbr: 'AreaCond',     kind: 'pixel', base: '5x7', sx: 1, sy: 1, variant: 'areacond' },
    { id: 'imgmnuset',         name: 'ImgMnuSet (Wide Tech Cut)',      abbr: 'ImgMnuSet',    kind: 'pixel', base: '5x7', sx: 3, sy: 2, variant: 'imgmnuset' },
    { id: 'lastdimensio',      name: 'LastDimensio (Thin Wireframe)',  abbr: 'LastDimensio', kind: 'char',  base: '5x7', variant: 'lastdimensio' },

    // --- 17 Compact & Classic TAAG Styles (patorjk.com/software/taag) ---
    { id: 'taag_small',        name: 'Small (Compact 4-Row ASCII)',    abbr: 'Small',        kind: 'char',  base: '3x5', variant: 'small' },
    { id: 'taag_small_slant',  name: 'Small Slant (Compact Italic)',   abbr: 'SmallSlant',   kind: 'char',  base: '3x5', variant: 'small_slant' },
    { id: 'taag_small_shadow', name: 'Small Shadow (Compact 3D)',      abbr: 'SmallShadow',  kind: 'char',  base: '3x5', variant: 'small_shadow' },
    { id: 'taag_mini',         name: 'Mini (3×5 Line ASCII)',          abbr: 'Mini',         kind: 'char',  base: '3x5', variant: 'mini' },
    { id: 'taag_3x5',          name: '3x5 (Crisp Micro Block)',        abbr: '3x5',          kind: 'pixel', base: '3x5', sx: 1, sy: 1, variant: 'micro_px' },
    { id: 'taag_cybersmall',   name: 'Cybersmall (Compact Tech)',      abbr: 'Cybersmall',   kind: 'char',  base: '3x5', variant: 'cybersmall' },
    { id: 'taag_cybermedium',  name: 'Cybermedium (5-Row Tactical)',   abbr: 'Cybermedium',  kind: 'char',  base: '5x7', variant: 'cybermedium' },
    { id: 'taag_short',        name: 'Short (Squat 4-Row Banner)',     abbr: 'Short',        kind: 'pixel', base: '3x5', sx: 2, sy: 1, variant: 'short' },
    { id: 'taag_digital',      name: 'Digital (Boxed Grid Cell)',      abbr: 'Digital',      kind: 'char',  base: '3x5', variant: 'digital' },
    { id: 'taag_lcd',          name: 'LCD (7-Segment Matrix)',         abbr: 'LCD',          kind: 'char',  base: '3x5', variant: 'lcd' },
    { id: 'taag_contessa',     name: 'Contessa (Slender Micro Line)',  abbr: 'Contessa',     kind: 'char',  base: '3x5', variant: 'contessa' },
    { id: 'taag_eftifont',     name: 'Eftifont (Tiny Pixel ASCII)',    abbr: 'Eftifont',     kind: 'char',  base: '3x5', variant: 'eftifont' },
    { id: 'taag_micro',        name: 'Micro (Ultra-Dense Braille)',    abbr: 'Micro',        kind: 'char',  base: '3x5', variant: 'micro_braille' },
    { id: 'taag_boxfight',     name: 'Boxfight (Shaded Cyber Block)',  abbr: 'Boxfight',     kind: 'char',  base: '5x7', variant: 'boxfight' },
    { id: 'taag_ansi_shadow',  name: 'ANSI Shadow (3D Box Shadow)',    abbr: 'ANSIShadow',   kind: 'char',  base: '5x7', variant: 'ansi_shadow' },
    { id: 'taag_the_edge',     name: 'The Edge (Chiseled Slash)',      abbr: 'TheEdge',      kind: 'char',  base: '5x7', variant: 'the_edge' },
    { id: 'taag_terrace',      name: 'Terrace (Stepped Cyber Ledge)',  abbr: 'Terrace',      kind: 'char',  base: '3x5', variant: 'terrace' }
  ];

  const _byId = new Map(FONTS.map(f => [f.id, f]));

  /**
   * Look up a TAAG font definition by id.
   */
  function getById(id) {
    return _byId.get(id) || null;
  }

  /**
   * Single-line box-drawing lookup table keyed by 4-neighbor bitmask
   * (1=up, 2=down, 4=left, 8=right).
   */
  const SINGLE_BOX = {
    0: '·', 1: '│', 2: '│', 3: '│',
    4: '─', 5: '┘', 6: '┐', 7: '┤',
    8: '─', 9: '└', 10: '┌', 11: '├',
    12: '─', 13: '┴', 14: '┬', 15: '┼'
  };

  /**
   * Build a styled TAAG surface from text.
   * Returns either:
   *   { kind: 'pixel', w, h, pixels: Uint8Array[] }
   *   { kind: 'char',  w, h, chars: string[][], tags: number[][] }
   */
  function buildSurface(fontId, text, spacing, lineGap, align) {
    const def = _byId.get(fontId) || FONTS[0];
    const is3x5 = def.base === '3x5';
    const raw = W.buildRawBitmap(
      text,
      spacing,
      lineGap,
      align,
      is3x5 ? GLYPHS_3X5 : W.GLYPHS_5X7,
      is3x5 ? 5 : 7
    );
    const getR = (x, y) => (y >= 0 && y < raw.h && x >= 0 && x < raw.w) ? raw.data[y][x] : 0;

    // --- Pixel-native TAAG fonts (AreaCond, ImgMnuSet, 3x5, Short) ---
    if (def.kind === 'pixel') {
      const sx = def.sx || 1;
      const sy = def.sy || 1;
      const w = raw.w * sx;
      const h = raw.h * sy;
      const pixels = Array.from({ length: h }, () => new Uint8Array(w));

      for (let y = 0; y < raw.h; y++) {
        for (let x = 0; x < raw.w; x++) {
          if (!getR(x, y)) continue;
          const isTop = !getR(x, y - 1);
          const isBot = !getR(x, y + 1);
          const isLeft = !getR(x - 1, y);
          const isRight = !getR(x + 1, y);

          for (let dy = 0; dy < sy; dy++) {
            for (let dx = 0; dx < sx; dx++) {
              const px = x * sx + dx;
              const py = y * sy + dy;
              let val = 1;

              if (def.variant === 'imgmnuset') {
                // Sleek chamfered wide tech look from reference sheet
                if (isTop && isLeft && dx === 0 && dy === 0) val = 0;
                else if (isBot && isRight && dx === sx - 1 && dy === sy - 1) val = 0;
                else if (isTop && dy === 0) val = 2;
              } else if (def.variant === 'areacond') {
                if (isTop) val = 2;
                else if (isBot) val = 3;
              } else if (def.variant === 'short') {
                if (isTop) val = 2;
                else if (isBot) val = 3;
              } else {
                // 3x5 crisp micro pixel
                if (isTop) val = 2;
              }
              pixels[py][px] = val;
            }
          }
        }
      }
      return { kind: 'pixel', w, h, pixels };
    }

    // --- Character-native TAAG fonts ---
    switch (def.variant) {
      case 'lastdimensio': {
        // Thin single-line wireframe skeleton matching reference sheet
        const chars = [], tags = [];
        for (let y = 0; y < raw.h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < raw.w; x++) {
            if (!getR(x, y)) { cr.push(' '); tr.push(0); continue; }
            const mask = (getR(x, y - 1) ? 1 : 0)
              | (getR(x, y + 1) ? 2 : 0)
              | (getR(x - 1, y) ? 4 : 0)
              | (getR(x + 1, y) ? 8 : 0);
            cr.push(SINGLE_BOX[mask] || '┼');
            tr.push(mask === 10 || mask === 6 ? 2 : 1);
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w: raw.w, h: raw.h, chars, tags };
      }

      case 'ansi_shadow': {
        // Classic TAAG ANSI Shadow (solid █ body with double-line ╗║╝═╚ drop shadow)
        const w = raw.w + 1, h = raw.h + 1;
        const chars = [], tags = [];
        for (let y = 0; y < h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < w; x++) {
            if (getR(x, y)) { cr.push('█'); tr.push(!getR(x, y - 1) ? 2 : 1); continue; }
            const l = getR(x - 1, y), t = getR(x, y - 1), tl = getR(x - 1, y - 1);
            if (l && t) { cr.push('╝'); tr.push(3); }
            else if (l) { cr.push(getR(x - 1, y + 1) ? '║' : '╗'); tr.push(3); }
            else if (t) { cr.push(getR(x + 1, y - 1) ? '═' : '╚'); tr.push(3); }
            else if (tl) { cr.push('╝'); tr.push(3); }
            else { cr.push(' '); tr.push(0); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }

      case 'boxfight': {
        // Wide shaded cyber block style (▄ / █ / ▓ / ▒ / ▀)
        const w = raw.w * 2, h = raw.h;
        const chars = [], tags = [];
        for (let y = 0; y < h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < w; x++) {
            const sx = Math.floor(x / 2);
            if (!getR(sx, y)) { cr.push(' '); tr.push(0); continue; }
            const topEdge = !getR(sx, y - 1), botEdge = !getR(sx, y + 1);
            if (topEdge) { cr.push('▄'); tr.push(2); }
            else if (botEdge) { cr.push('▀'); tr.push(3); }
            else { cr.push(y % 3 === 0 ? '▓' : (y % 3 === 1 ? '█' : '▒')); tr.push(1); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }

      case 'small': {
        // Compact classic FIGlet "Small" feel using clean ASCII pipes & underscores
        const w = raw.w * 2, h = raw.h;
        const chars = [], tags = [];
        for (let y = 0; y < h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < w; x++) {
            const sx = Math.floor(x / 2);
            const rightHalf = (x & 1) === 1;
            if (!getR(sx, y)) { cr.push(' '); tr.push(0); continue; }
            const up = getR(sx, y - 1), dn = getR(sx, y + 1);
            const lf = getR(sx - 1, y), rt = getR(sx + 1, y);
            let ch = '|', tag = 1;
            if (!up && !dn) { ch = '_'; tag = 2; }
            else if (!up && (lf || rt)) { ch = rightHalf ? '_' : '_'; tag = 2; }
            else if (!dn && (lf || rt)) { ch = '_'; tag = 3; }
            else if (!lf && !rightHalf) { ch = '|'; tag = 2; }
            else if (!rt && rightHalf) { ch = '|'; tag = 3; }
            else { ch = rightHalf ? ' ' : '|'; tag = 1; }
            cr.push(ch); tr.push(tag);
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }

      case 'small_slant': {
        // Compact forward-italic TAAG Small Slant
        const shear = 2;
        const w = raw.w + shear, h = raw.h;
        const chars = [], tags = [];
        for (let y = 0; y < h; y++) {
          const cr = [], tr = [];
          const off = Math.round(((h - 1 - y) / Math.max(1, h - 1)) * shear);
          for (let x = 0; x < w; x++) {
            const sx = x - off;
            if (!getR(sx, y)) { cr.push(' '); tr.push(0); continue; }
            const hasL = getR(sx - 1, y), hasR = getR(sx + 1, y);
            const hasU = getR(sx, y - 1), hasD = getR(sx, y + 1);
            if (!hasU && (hasL || hasR)) { cr.push('_'); tr.push(2); }
            else if (!hasD && (hasL || hasR)) { cr.push('_'); tr.push(3); }
            else if (!hasL && hasR) { cr.push('/'); tr.push(2); }
            else if (hasL && !hasR) { cr.push('/'); tr.push(3); }
            else { cr.push('/'); tr.push(1); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }

      case 'small_shadow': {
        // Compact 3x5 block with subtle 1-cell shaded shadow
        const w = raw.w + 1, h = raw.h + 1;
        const chars = [], tags = [];
        for (let y = 0; y < h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < w; x++) {
            if (getR(x, y)) { cr.push('█'); tr.push(!getR(x, y - 1) ? 2 : 1); }
            else if (getR(x - 1, y - 1) || getR(x - 1, y)) { cr.push('░'); tr.push(3); }
            else { cr.push(' '); tr.push(0); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }

      case 'mini': {
        // Ultra-compact TAAG Mini using sharp ASCII strokes
        const chars = [], tags = [];
        for (let y = 0; y < raw.h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < raw.w; x++) {
            if (!getR(x, y)) { cr.push(' '); tr.push(0); continue; }
            const up = getR(x, y - 1), dn = getR(x, y + 1);
            const lf = getR(x - 1, y), rt = getR(x + 1, y);
            let ch = '|';
            if (!up && !dn) ch = '-';
            else if (lf && rt && !up) ch = '_';
            else if (lf && rt && !dn) ch = '_';
            else if (!lf && rt && !up) ch = '/';
            else if (lf && !rt && !up) ch = '\\';
            cr.push(ch);
            tr.push(!up ? 2 : 1);
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w: raw.w, h: raw.h, chars, tags };
      }

      case 'cybersmall': {
        // Sleek compact cyberpunk bevel glyphs (▄ ▀ █ ▌ ▐)
        const chars = [], tags = [];
        for (let y = 0; y < raw.h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < raw.w; x++) {
            if (!getR(x, y)) { cr.push(' '); tr.push(0); continue; }
            const up = getR(x, y - 1), dn = getR(x, y + 1);
            const lf = getR(x - 1, y), rt = getR(x + 1, y);
            if (!up && dn) { cr.push('▄'); tr.push(2); }
            else if (up && !dn) { cr.push('▀'); tr.push(3); }
            else if (!lf && rt) { cr.push('▐'); tr.push(2); }
            else if (lf && !rt) { cr.push('▌'); tr.push(3); }
            else { cr.push('█'); tr.push(1); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w: raw.w, h: raw.h, chars, tags };
      }

      case 'cybermedium': {
        // 5-row tactical angular block ASCII (skips rows 2 & 4 of 5x7 for tight medium height)
        const keepRows = [];
        for (let y = 0; y < raw.h; y++) {
          const mod = y % 9;
          if (mod === 2 || mod === 5) continue;
          keepRows.push(raw.data[y]);
        }
        const h = Math.max(1, keepRows.length);
        const w = raw.w;
        const chars = [], tags = [];
        for (let y = 0; y < h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < w; x++) {
            if (!keepRows[y][x]) { cr.push(' '); tr.push(0); continue; }
            const up = y > 0 ? keepRows[y - 1][x] : 0;
            const dn = y + 1 < h ? keepRows[y + 1][x] : 0;
            if (!up) { cr.push('▀'); tr.push(2); }
            else if (!dn) { cr.push('▄'); tr.push(3); }
            else { cr.push('█'); tr.push(1); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }

      case 'digital': {
        // TAAG Digital: every active character rendered inside a framed grid
        const cleanLines = String(text || '').toUpperCase().split('\n');
        const maxLen = Math.max(1, ...cleanLines.map(l => l.length));
        const w = maxLen * 2 + 1;
        const chars = [], tags = [];

        cleanLines.forEach((line, li) => {
          const padded = line.padEnd(maxLen, ' ');
          const topR = [], midR = [], botR = [];
          const topT = [], midT = [], botT = [];
          topR.push('┌'); topT.push(2);
          midR.push('│'); midT.push(2);
          botR.push('└'); botT.push(3);

          for (let i = 0; i < padded.length; i++) {
            const isLast = i === padded.length - 1;
            topR.push('─', isLast ? '┐' : '┬'); topT.push(2, 2);
            midR.push(padded[i], '│'); midT.push(padded[i] === ' ' ? 0 : 1, 2);
            botR.push('─', isLast ? '┘' : '┴'); botT.push(3, 3);
          }
          chars.push(topR, midR, botR);
          tags.push(topT, midT, botT);
          if (li < cleanLines.length - 1) {
            chars.push(new Array(w).fill(' '));
            tags.push(new Array(w).fill(0));
          }
        });
        return { kind: 'char', w, h: chars.length, chars, tags };
      }

      case 'lcd': {
        // 7-segment LCD digital display look using box segments
        const chars = [], tags = [];
        for (let y = 0; y < raw.h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < raw.w; x++) {
            if (!getR(x, y)) { cr.push(' '); tr.push(0); continue; }
            const lf = getR(x - 1, y), rt = getR(x + 1, y);
            const up = getR(x, y - 1), dn = getR(x, y + 1);
            if ((lf || rt) && !up && !dn) { cr.push('═'); tr.push(2); }
            else if ((up || dn) && !lf && !rt) { cr.push('║'); tr.push(1); }
            else if (!up && !lf) { cr.push('╔'); tr.push(2); }
            else if (!up && !rt) { cr.push('╗'); tr.push(2); }
            else if (!dn && !lf) { cr.push('╚'); tr.push(3); }
            else if (!dn && !rt) { cr.push('╝'); tr.push(3); }
            else { cr.push('╬'); tr.push(1); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w: raw.w, h: raw.h, chars, tags };
      }

      case 'contessa': {
        // Slender minimal Contessa style using light strokes & dots
        const chars = [], tags = [];
        for (let y = 0; y < raw.h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < raw.w; x++) {
            if (!getR(x, y)) { cr.push(' '); tr.push(0); continue; }
            const up = getR(x, y - 1), dn = getR(x, y + 1);
            const lf = getR(x - 1, y), rt = getR(x + 1, y);
            if (!up && (lf || rt)) { cr.push('¯'); tr.push(2); }
            else if (!dn && (lf || rt)) { cr.push('_'); tr.push(3); }
            else if (up || dn) { cr.push('|'); tr.push(1); }
            else { cr.push('·'); tr.push(2); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w: raw.w, h: raw.h, chars, tags };
      }

      case 'eftifont': {
        // Classic compact Eftifont pixel-ASCII hybrid
        const chars = [], tags = [];
        for (let y = 0; y < raw.h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < raw.w; x++) {
            if (!getR(x, y)) { cr.push(' '); tr.push(0); continue; }
            const up = getR(x, y - 1), dn = getR(x, y + 1);
            if (!up && !dn) { cr.push('='); tr.push(2); }
            else if (!up) { cr.push('^'); tr.push(2); }
            else if (!dn) { cr.push('_'); tr.push(3); }
            else { cr.push('#'); tr.push(1); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w: raw.w, h: raw.h, chars, tags };
      }

      case 'micro_braille': {
        // Ultra-dense Braille compression (2x4 bitmap pixels -> 1 Braille cell!)
        const w = Math.max(1, Math.ceil(raw.w / 2));
        const h = Math.max(1, Math.ceil(raw.h / 4));
        const dots = [
          [0, 0, 1], [0, 1, 2], [0, 2, 4], [1, 0, 8],
          [1, 1, 16], [1, 2, 32], [0, 3, 64], [1, 3, 128]
        ];
        const chars = [], tags = [];
        for (let r = 0; r < h; r++) {
          const cr = [], tr = [];
          for (let c = 0; c < w; c++) {
            let code = 0;
            for (let di = 0; di < dots.length; di++) {
              const [ox, oy, bit] = dots[di];
              if (getR(c * 2 + ox, r * 4 + oy)) code |= bit;
            }
            cr.push(code === 0 ? ' ' : String.fromCharCode(0x2800 + code));
            tr.push(code === 0 ? 0 : (r === 0 ? 2 : 1));
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }

      case 'the_edge': {
        // Sharp chiseled diagonal slash & block style
        const w = raw.w * 2, h = raw.h;
        const chars = [], tags = [];
        for (let y = 0; y < h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < w; x++) {
            const sx = Math.floor(x / 2);
            const rightHalf = (x & 1) === 1;
            if (!getR(sx, y)) { cr.push(' '); tr.push(0); continue; }
            const lf = getR(sx - 1, y), rt = getR(sx + 1, y);
            const up = getR(sx, y - 1);
            if (!lf && !rightHalf) { cr.push('/'); tr.push(2); }
            else if (!rt && rightHalf) { cr.push('\\'); tr.push(3); }
            else if (!up) { cr.push('▀'); tr.push(2); }
            else { cr.push('█'); tr.push(1); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }

      case 'terrace':
      default: {
        // Stepped 3D cyber ledge with terraced shading (█ -> ▓ -> ▒)
        const w = raw.w + 2, h = raw.h + 1;
        const chars = [], tags = [];
        for (let y = 0; y < h; y++) {
          const cr = [], tr = [];
          for (let x = 0; x < w; x++) {
            if (getR(x, y)) { cr.push('█'); tr.push(!getR(x, y - 1) ? 2 : 1); }
            else if (getR(x - 1, y)) { cr.push('▓'); tr.push(2); }
            else if (getR(x - 2, y - 1) || getR(x - 1, y - 1)) { cr.push('▒'); tr.push(3); }
            else { cr.push(' '); tr.push(0); }
          }
          chars.push(cr); tags.push(tr);
        }
        return { kind: 'char', w, h, chars, tags };
      }
    }
  }

  return {
    GLYPHS_3X5,
    FONTS,
    getById,
    buildSurface
  };
})();