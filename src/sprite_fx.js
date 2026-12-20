// Night City Slay - HUD Text FX Module (src/sprite_fx.js)
// Dead Unit HUD Name: cryptic glitching text randomly scrolls/sweeps over
// the real unit name so the original name stays intermittently readable.

window.SpriteFX = (function () {
  const CRYPTIC = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
  const sweepState = {};

  function scrollingGlitchName(name, now, key) {
    const str = String(name || "");
    if (!str.length) return str;
    const ts = now || performance.now();
    const id = key || str;
    let st = sweepState[id];
    if (!st) {
      st = {
        nextStart: ts + 600 + Math.floor(Math.random() * 1400),
        duration: 900,
        dir: 1,
        width: Math.min(4, Math.max(2, Math.floor(str.length / 3))),
        seed: Math.floor(Math.random() * 999)
      };
      sweepState[id] = st;
    }

    if (ts > st.nextStart + st.duration) {
      const pause = 1600 + Math.floor(Math.random() * 2000);
      st.nextStart = ts + pause;
      st.duration = 750 + Math.floor(Math.random() * 550);
      st.dir = Math.random() < 0.7 ? 1 : -1;
      st.width = Math.min(5, Math.max(2, Math.floor(str.length * 0.35)));
      st.seed = (st.seed + 73) % 999;
    }

    if (ts < st.nextStart) {
      return str;
    }

    const p = (ts - st.nextStart) / Math.max(1, st.duration);
    const span = str.length + st.width * 2;
    const head = st.dir === 1
      ? Math.floor(p * span) - st.width
      : Math.floor((1 - p) * span) - st.width;
    const frame = Math.floor(ts / 95);

    const out = [];
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === " ") {
        out.push(" ");
      } else if (i >= head && i < head + st.width) {
        out.push(CRYPTIC[(i + frame + st.seed) % CRYPTIC.length]);
      } else {
        out.push(ch);
      }
    }
    return out.join("");
  }

  function crypticName(name, tick, key) {
    return scrollingGlitchName(name, performance.now(), key || name);
  }

  function buildVictoryAscii(ed, xp, frameTick) {
    const sweep = [">>>", "═>>", "─>>", "✦✦✦"][frameTick % 4];
    return [
      "╔══════════════════════════════════════╗",
      "║  " + sweep + " HOSTILES FLATLINED " + sweep + "  ║",
      "║  PAYOUT: +E$" + String(ed).padEnd(4, " ") + "  //  XP: +" + String(xp).padEnd(4, " ") + "     ║",
      "╚══════════════════════════════════════╝"
    ].join("\n");
  }

  return {
    scrollingGlitchName: scrollingGlitchName,
    crypticName: crypticName,
    buildVictoryAscii: buildVictoryAscii
  };
})();
