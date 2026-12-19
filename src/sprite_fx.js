// Night City Slay - ASCII Glyph-Swap & Overlay Module (src/sprite_fx.js)
// Keeps sprite glyph animation isolated from core combat state and DOM layout.

window.SpriteFX = (function () {
  const CRYPTIC = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];

  function crypticName(name, tick) {
    return name.split("").map((ch, idx) =>
      ch === " " ? " " : CRYPTIC[(idx + tick) % CRYPTIC.length]
    ).join("");
  }

  function buildStatusGlyphOverlay(statusObj, isDead, tick) {
    const keys = Object.keys(statusObj || {});
    if (!keys.length && !isDead) return "";
    const activeKey = isDead ? "GLITCH" : keys[0];
    const reg = (window.STATUS_EFFECTS && window.STATUS_EFFECTS[activeKey]) || {};
    const glyphs = reg.glyphs || ["░", "▒", "▓", "╳"];
    const color = isDead ? "#ff0055" : (reg.color || "#00f0ff");
    const rows = 5;
    const cols = 38;
    const lines = [];
    for (let r = 0; r < rows; r++) {
      let line = "";
      for (let c = 0; c < cols; c++) {
        const wave = (r * 7 + c * 3 + tick * 5) % 19;
        if (isDead) {
          line += wave < 8 ? CRYPTIC[(r + c + tick) % CRYPTIC.length] : " ";
        } else {
          line += wave < 5 ? glyphs[(r + c + tick) % glyphs.length] : " ";
        }
      }
      lines.push(line);
    }
    const shiftCls = (isDead || tick % 2 === 0) ? "glitch-shift" : "";
    return '<div class="glyph-overlay ' + shiftCls + '" style="color:' + color + ';text-shadow:0 0 6px #000;">' + lines.join("\n") + "</div>";
  }

  function buildVictoryAscii(ed, xp, frameTick) {
    const sweep = [">>>", "═>>", "─>>", "░▒▓"][frameTick % 4];
    return [
      "╔══════════════════════════════════════╗",
      "║  " + sweep + " HOSTILES FLATLINED " + sweep + "  ║",
      "║  PAYOUT: +E$" + String(ed).padEnd(4, " ") + "  //  XP: +" + String(xp).padEnd(4, " ") + "     ║",
      "╚══════════════════════════════════════╝"
    ].join("\n");
  }

  return { crypticName, buildStatusGlyphOverlay, buildVictoryAscii };
})();
