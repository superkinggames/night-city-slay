// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — PATORJK / TAAG COLOR STYLES (20)
// Includes all 11 reference-sheet styles (Aardvark, AreaCond, Darknesses,
// Dungeon2, FinalDestiny, Font 7, GroundZero, Head, HellHole, ImgMnuSet,
// LastDimensio) plus 9 classic TheDraw / TAAG ANSI palettes for Dropdown 3 of 4.
// Depends on: data/palettes_core.js (window.NCS_PALETTES)
// ============================================================================
window.NCS_STYLES_PATORJK = (() => {
  const P = window.NCS_PALETTES;

  /**
   * 20 Patorjk / TAAG / TheDraw ANSI Color Styles.
   * Each entry provides a unique `id`, display `name`, and filename `abbr`.
   */
  const STYLES = [
    // --- 11 Must-Include Reference Sheet Styles ---
    { id: 'pat_aardvark',     name: 'Aardvark (Ice Cyan / Cobalt)',     abbr: 'pAard' },
    { id: 'pat_areacond',     name: 'AreaCond (Aqua Pixel)',            abbr: 'pArea' },
    { id: 'pat_darknesses',   name: 'Darknesses (Acid Green / Mag)',    abbr: 'pDark' },
    { id: 'pat_dungeon2',     name: 'Dungeon2 (Steel Cobalt / Bronze)', abbr: 'pDung' },
    { id: 'pat_finaldestiny', name: 'FinalDestiny (Teal / Gold)',       abbr: 'pFinD' },
    { id: 'pat_font7',        name: 'Font 7 (Steel Chrome + Glints)',   abbr: 'pFnt7' },
    { id: 'pat_groundzero',   name: 'GroundZero (Cyan Bevel / Steel)',  abbr: 'pGrdZ' },
    { id: 'pat_head',         name: 'Head (DOS Amber Phosphor)',        abbr: 'pHead' },
    { id: 'pat_hellhole',     name: 'HellHole (Yellow / Cobalt / Fire)',abbr: 'pHell' },
    { id: 'pat_imgmnuset',    name: 'ImgMnuSet (Crisp White Tech)',     abbr: 'pImgM' },
    { id: 'pat_lastdimensio', name: 'LastDimensio (Silver Wireframe)',  abbr: 'pLast' },

    // --- 9 Classic TheDraw / TAAG ANSI Palettes ---
    { id: 'pat_acheron_cyan', name: 'Acheron Cyan (Ice ANSI)',          abbr: 'pAchC' },
    { id: 'pat_acheron_grn',  name: 'Acheron Green (Emerald ANSI)',     abbr: 'pAchG' },
    { id: 'pat_acid_burn',    name: 'Acid Burn (Chartreuse / Flame)',   abbr: 'pAcid' },
    { id: 'pat_bloody',       name: 'Bloody Crimson (Scarlet Drip)',    abbr: 'pBldy' },
    { id: 'pat_electric_blu', name: 'Electric Blue (Arc Cobalt)',       abbr: 'pElec' },
    { id: 'pat_cyber_gold',   name: 'Cyber Gold (Polished Brass)',      abbr: 'pGold' },
    { id: 'pat_toxic_lime',   name: 'Toxic Lime (Radioactive ANSI)',    abbr: 'pLime' },
    { id: 'pat_shadow_chrm',  name: 'Shadow Chrome (Mirror Gunmetal)',  abbr: 'pShCh' },
    { id: 'pat_violet_ice',   name: 'Violet Ice (Lavender / Magenta)',  abbr: 'pVioI' }
  ];

  /**
   * Look up style metadata by id.
   */
  function getById(id) {
    return STYLES.find(s => s.id === id) || null;
  }

  /**
   * Resolve a Patorjk / TAAG color style to [r, g, b].
   * @param {string} id            - Style id from STYLES
   * @param {number} r, g, b       - Base pixel RGB (0-255)
   * @param {number} col, row      - Grid cell coordinates
   * @param {number} totalW,totalH - Canvas or text-box dimensions
   * @param {number} shadeTag      - Optional text bevel tag (1=body, 2=highlight/edge, 3=shadow)
   */
  function resolve(id, r, g, b, col, row, totalW, totalH, shadeTag) {
    const v = row / Math.max(1, totalH - 1);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    switch (id) {
      // 1. Aardvark: bright cyan/white top chrome, deep cobalt blue bottom
      case 'pat_aardvark':
        if (shadeTag === 3) return P.hexToRgb('#0033CC');
        if (v < 0.18) return P.hexToRgb('#00FFFF');
        if (v < 0.38) return P.hexToRgb('#E8FFFF');
        if (v < 0.58) return P.hexToRgb('#00D8FF');
        if (v < 0.78) return P.hexToRgb('#0077FF');
        return P.hexToRgb('#1A38FF');

      // 2. AreaCond: crisp cyan/turquoise condensed pixel font look
      case 'pat_areacond':
        if (shadeTag === 3) return P.hexToRgb('#006677');
        if (v < 0.30) return P.hexToRgb('#66FFFF');
        if (v < 0.65) return P.hexToRgb('#00CCCC');
        return P.hexToRgb('#008899');

      // 3. Darknesses: neon acid-green bars with magenta vertical/border accents
      case 'pat_darknesses':
        if (shadeTag === 2 || col % 5 === 0 || row % 4 === 0) return P.hexToRgb('#DD00FF');
        if (shadeTag === 3) return P.hexToRgb('#7700BB');
        return (row % 2 === 0) ? P.hexToRgb('#00EE22') : P.hexToRgb('#009911');

      // 4. Dungeon2: silver cap -> cobalt steel -> dark bronze -> gold glint -> silver base
      case 'pat_dungeon2':
        if (shadeTag === 3) return P.hexToRgb('#3A3F54');
        if (v < 0.16) return P.hexToRgb('#F2F2F2');
        if (v < 0.36) return P.hexToRgb('#7799EE');
        if (v < 0.52) return P.hexToRgb('#2838A8');
        if (v < 0.64) return P.hexToRgb('#553311');
        if (v < 0.80) return P.hexToRgb('#CC8822');
        if (v < 0.90) return P.hexToRgb('#FFDD33');
        return P.hexToRgb('#D4D4D8');

      // 5. FinalDestiny: teal sky -> ice highlight -> dark horizon -> copper -> bright gold base
      case 'pat_finaldestiny':
        if (v < 0.22) return P.hexToRgb('#00CCBB');
        if (v < 0.44) return P.hexToRgb('#A8FAF2');
        if (v < 0.54) return P.hexToRgb('#2B1D0B');
        if (v < 0.72) return P.hexToRgb('#C87214');
        if (v < 0.88) return P.hexToRgb('#EEB418');
        return P.hexToRgb('#FFF044');

      // 6. Font 7: shaded silver-to-charcoal chrome with subtle neon RGB glints
      case 'pat_font7': {
        const h = (col * 37 + row * 91) & 31;
        if (h === 0) return P.hexToRgb('#FF00AA');
        if (h === 1) return P.hexToRgb('#33FF33');
        if (h === 2) return P.hexToRgb('#FF3322');
        if (shadeTag === 3) return P.hexToRgb('#3B3B3B');
        if (v < 0.28) return P.hexToRgb('#FFFFFF');
        if (v < 0.56) return P.hexToRgb('#C4C4C4');
        if (v < 0.82) return P.hexToRgb('#7D7D7D');
        return P.hexToRgb('#4A4A4A');
      }

      // 7. GroundZero: bright cyan/white cyber outline around dark steel core
      case 'pat_groundzero':
        if (shadeTag === 2 || v < 0.16) return P.hexToRgb('#E6FFFF');
        if (shadeTag === 3) return P.hexToRgb('#243844');
        if (v < 0.46) return P.hexToRgb('#00F0FF');
        if (v < 0.74) return P.hexToRgb('#0099AA');
        if (v < 0.88) return P.hexToRgb('#335566');
        return P.hexToRgb('#00FFCC');

      // 8. Head: warm DOS amber / rust orange compact header palette
      case 'pat_head':
        if (shadeTag === 3) return P.hexToRgb('#662200');
        if (v < 0.28) return P.hexToRgb('#FFAA22');
        if (v < 0.60) return P.hexToRgb('#DD6600');
        if (v < 0.84) return P.hexToRgb('#993800');
        return P.hexToRgb('#FF8800');

      // 9. HellHole: yellow/white top rim, deep cobalt center, fiery orange-gold bottom
      case 'pat_hellhole':
        if (v < 0.20) return P.hexToRgb('#FFEE00');
        if (v < 0.32) return P.hexToRgb('#FFFFFF');
        if (v < 0.66) return P.hexToRgb('#2233EE');
        if (v < 0.84) return P.hexToRgb('#FF9900');
        return P.hexToRgb('#BB3300');

      // 10. ImgMnuSet: stark pure-white monochrome tech styling
      case 'pat_imgmnuset':
        if (shadeTag === 3) return P.hexToRgb('#7A889E');
        if (lum < 0.25) return P.hexToRgb('#B8C4D8');
        return P.hexToRgb('#FFFFFF');

      // 11. LastDimensio: delicate cool silver wireframe look
      case 'pat_lastdimensio':
        if (shadeTag === 2) return P.hexToRgb('#E2E8F0');
        if (shadeTag === 3) return P.hexToRgb('#5A6678');
        return (v < 0.5) ? P.hexToRgb('#A8B4C4') : P.hexToRgb('#7D899B');

      // 12. Acheron Cyan: classic 4-tier icy ANSI block shading
      case 'pat_acheron_cyan':
        if (shadeTag === 3) return P.hexToRgb('#003366');
        if (v < 0.24) return P.hexToRgb('#E0FFFF');
        if (v < 0.52) return P.hexToRgb('#00F0FF');
        if (v < 0.78) return P.hexToRgb('#0088CC');
        return P.hexToRgb('#004488');

      // 13. Acheron Green: classic emerald ANSI block shading
      case 'pat_acheron_grn':
        if (shadeTag === 3) return P.hexToRgb('#003B1D');
        if (v < 0.24) return P.hexToRgb('#CCFFDD');
        if (v < 0.52) return P.hexToRgb('#00FF66');
        if (v < 0.78) return P.hexToRgb('#00AA44');
        return P.hexToRgb('#005522');

      // 14. Acid Burn: chartreuse top into fiery orange-crimson base
      case 'pat_acid_burn':
        if (shadeTag === 3) return P.hexToRgb('#770011');
        if (v < 0.25) return P.hexToRgb('#EEFF00');
        if (v < 0.50) return P.hexToRgb('#66FF00');
        if (v < 0.75) return P.hexToRgb('#FF6600');
        return P.hexToRgb('#DD0022');

      // 15. Bloody Crimson: bright red top dripping into dark dried crimson
      case 'pat_bloody':
        if (shadeTag === 2) return P.hexToRgb('#FF8899');
        if (shadeTag === 3) return P.hexToRgb('#4A000C');
        if (v < 0.24) return P.hexToRgb('#FF3344');
        if (v < 0.56) return P.hexToRgb('#CC0022');
        if (v < 0.82) return P.hexToRgb('#880015');
        return P.hexToRgb('#55000D');

      // 16. Electric Blue: white-hot spark to deep cobalt voltage
      case 'pat_electric_blu':
        if (shadeTag === 3) return P.hexToRgb('#001A66');
        if (v < 0.18) return P.hexToRgb('#FFFFFF');
        if (v < 0.44) return P.hexToRgb('#44CCFF');
        if (v < 0.74) return P.hexToRgb('#1166FF');
        return P.hexToRgb('#0033BB');

      // 17. Cyber Gold: specular metallic yellow-gold chrome bands
      case 'pat_cyber_gold':
        if (shadeTag === 3) return P.hexToRgb('#663300');
        if (v < 0.20) return P.hexToRgb('#FFFFBB');
        if (v < 0.44) return P.hexToRgb('#FCEE0A');
        if (v < 0.62) return P.hexToRgb('#CC8800');
        if (v < 0.80) return P.hexToRgb('#884400');
        return P.hexToRgb('#FFDD44');

      // 18. Toxic Lime: high-voltage lime-green ANSI bands
      case 'pat_toxic_lime':
        if (shadeTag === 3) return P.hexToRgb('#144400');
        if (v < 0.28) return P.hexToRgb('#D8FF22');
        if (v < 0.58) return P.hexToRgb('#88EE00');
        if (v < 0.82) return P.hexToRgb('#33AA00');
        return P.hexToRgb('#1B6600');

      // 19. Shadow Chrome: crisp metallic silver with dark horizon reflection
      case 'pat_shadow_chrm':
        if (shadeTag === 3) return P.hexToRgb('#1E293B');
        if (v < 0.22) return P.hexToRgb('#FFFFFF');
        if (v < 0.46) return P.hexToRgb('#CBD5E1');
        if (v < 0.56) return P.hexToRgb('#334155');
        if (v < 0.80) return P.hexToRgb('#94A3B8');
        return P.hexToRgb('#E2E8F0');

      // 20. Violet Ice: frosty lavender top into electric purple & neon magenta
      case 'pat_violet_ice':
        if (shadeTag === 3) return P.hexToRgb('#330066');
        if (v < 0.22) return P.hexToRgb('#F0E6FF');
        if (v < 0.48) return P.hexToRgb('#CC66FF');
        if (v < 0.74) return P.hexToRgb('#8822EE');
        return P.hexToRgb('#FF0099');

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