// Night City Slay - Start Screen Interactive Lifepath Dossier & BIOS Boot (src/title_screen.js)
// Builds dynamic 80x14 half-block Lifepath banners with Cyberpunk 2077 gradients,
// pairs each class with its signature CellShaders weathering finish & Action flash,
// runs the Bayer 4x4 boot dissolve, and streams the 30ms/char Cyberdeck BIOS sequence.

window.TitleScreen = (function () {
  // Crisp 5x7 pixel bitmap font for dynamic half-block ASCII banners (A-Z, 0-9, /, -, space)
  const FONT = {
    A: ["01110","10001","10001","11111","10001","10001","10001"],
    B: ["11110","10001","10001","11110","10001","10001","11110"],
    C: ["01111","10000","10000","10000","10000","10000","01111"],
    D: ["11110","10001","10001","10001","10001","10001","11110"],
    E: ["11111","10000","10000","11110","10000","10000","11111"],
    F: ["11111","10000","10000","11110","10000","10000","10000"],
    G: ["01111","10000","10000","10111","10001","10001","01110"],
    H: ["10001","10001","10001","11111","10001","10001","10001"],
    I: ["11111","00100","00100","00100","00100","00100","11111"],
    J: ["00111","00010","00010","00010","10010","10010","01100"],
    K: ["10001","10010","10100","11000","10100","10010","10001"],
    L: ["10000","10000","10000","10000","10000","10000","11111"],
    M: ["10001","11011","10101","10101","10001","10001","10001"],
    N: ["10001","11001","10101","10011","10001","10001","10001"],
    O: ["01110","10001","10001","10001","10001","10001","01110"],
    P: ["11110","10001","10001","11110","10000","10000","10000"],
    Q: ["01110","10001","10001","10001","10101","10010","01101"],
    R: ["11110","10001","10001","11110","10100","10010","10001"],
    S: ["01111","10000","10000","01110","00001","00001","11110"],
    T: ["11111","00100","00100","00100","00100","00100","00100"],
    U: ["10001","10001","10001","10001","10001","10001","01110"],
    V: ["10001","10001","10001","10001","01010","01010","00100"],
    W: ["10001","10001","10001","10101","10101","11011","10001"],
    X: ["10001","10001","01010","00100","01010","10001","10001"],
    Y: ["10001","10001","01010","00100","00100","00100","00100"],
    Z: ["11111","00001","00010","00100","01000","10000","11111"],
    "0": ["01110","10011","10101","10101","11001","10001","01110"],
    "1": ["00100","01100","00100","00100","00100","00100","01110"],
    "2": ["01110","10001","00001","00110","01000","10000","11111"],
    "7": ["11111","00001","00010","00100","01000","01000","01000"],
    "/": ["00001","00010","00100","00100","01000","10000","00000"],
    "-": ["00000","00000","00000","11111","00000","00000","00000"],
    " ": ["000","000","000","000","000","000","000"]
  };

  const DOSSIERS = {
    Corpo: {
      title: "CORPO",
      subtitle: "ARASAKA COUNTER-INTEL // FIREARMS",
      tabCls: "lp-corpo",
      gradTop: [0, 240, 255],
      gradMid: [226, 244, 255],
      gradBot: [14, 116, 144],
      accentHex: "#00f0ff",
      bgTint: [10, 20, 32],
      shaders: [{ mode: "urbancamo", intensity: 0.48, animated: false, seed: 101 }],
      vShaders: [{ mode: "urbancamo", intensity: 0.42, animated: false, seed: 101 }],
      actionFx: "bullet",
      passive: "PASSIVE: +1 ARMOR PEN ON FIREARMS • PRECISION TARGETING",
      hpLabel: "75 HP • 3 RAM • PRECISION"
    },
    "Street Kid": {
      title: "STREET KID",
      subtitle: "HEYWOOD MERC // EDGED & BLEED",
      tabCls: "lp-street",
      gradTop: [252, 238, 10],
      gradMid: [255, 42, 109],
      gradBot: [155, 0, 54],
      accentHex: "#ff0055",
      bgTint: [26, 10, 18],
      shaders: [{ mode: "grunge", intensity: 0.52, animated: false, seed: 207 }],
      vShaders: [{ mode: "grunge", intensity: 0.45, animated: false, seed: 207 }],
      actionFx: "blood",
      passive: "PASSIVE: BLADE STRIKES INFLICT HEAVY BLEED • HIGH TEMPO",
      hpLabel: "75 HP • 3 RAM • AGGRESSIVE"
    },
    Nomad: {
      title: "NOMAD",
      subtitle: "BADLANDS ALDECALDO // BLUNT & SHOCK",
      tabCls: "lp-nomad",
      gradTop: [252, 238, 10],
      gradMid: [255, 136, 0],
      gradBot: [139, 58, 26],
      accentHex: "#ffaa00",
      bgTint: [24, 16, 10],
      shaders: [
        { mode: "wear", intensity: 0.52, animated: false, seed: 309 },
        { mode: "rust", intensity: 0.36, animated: false, seed: 311 }
      ],
      vShaders: [{ mode: "wear", intensity: 0.48, animated: false, seed: 309 }],
      actionFx: "shock",
      passive: "PASSIVE: +10 MAX HP • SHOCKING BLUNT FORCE IMPACT",
      hpLabel: "85 HP • 3 RAM • BRUISER"
    }
  };

  const BIOS_LINES = [
    "> NCS.OS v2.077 // PIXEL 11 PRO XL [448x997 @ 3x]",
    "> KIROSHI OPTICS MK.3 ... CALIBRATED",
    "> RELIC BIOCHIP ... DETECTED [UNSTABLE]",
    "> AWAITING LIFEPATH SELECTION..."
  ];

  const bannerCache = {};
  let bootStartAt = performance.now();
  let biosTimers = [];
  let jackingIn = false;

  function rgbHex(r, g, b) {
    const cl = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
    return "#" + cl(r) + cl(g) + cl(b);
  }

  function lerp3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function buildDossierBannerGrid(lpKey) {
    if (bannerCache[lpKey]) return bannerCache[lpKey];
    const cfg = DOSSIERS[lpKey] || DOSSIERS.Corpo;
    const cols = 80;
    const rows = 14;
    const H = rows * 2; // 28 half-block subpixels tall
    const px = [];
    for (let y = 0; y < H; y++) px.push(new Array(cols).fill(null));

    // Subtle cyberpunk diagonal frame accent on background
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < cols; x++) {
        const isBorder = y === 0 || y === H - 1 || x === 0 || x === cols - 1;
        const isStripe = ((x + y) % 14 === 0) && (y > 2 && y < H - 3);
        if (isBorder) {
          px[y][x] = cfg.accentHex;
        } else if (isStripe) {
          px[y][x] = rgbHex(cfg.bgTint[0] + 10, cfg.bgTint[1] + 10, cfg.bgTint[2] + 12);
        }
      }
    }

    // Measure text width at scale (sx=2, sy=2 for crisp blocky warez proportions)
    const text = cfg.title.toUpperCase();
    const sx = text.length > 8 ? 1 : 2;
    const sy = 2;
    const gap = text.length > 8 ? 1 : 2;
    let totalW = 0;
    for (let i = 0; i < text.length; i++) {
      const g = FONT[text[i]] || FONT[" "];
      totalW += g[0].length * sx + (i < text.length - 1 ? gap : 0);
    }

    const glyphH = 7 * sy; // 14 subpixels
    const startX = Math.max(2, Math.floor((cols - totalW) / 2));
    const startY = Math.max(2, Math.floor((H - glyphH) / 2) - 1);

    let cursorX = startX;
    for (let i = 0; i < text.length; i++) {
      const g = FONT[text[i]] || FONT[" "];
      const gw = g[0].length;
      for (let gy = 0; gy < 7; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          if (g[gy][gx] !== "1") continue;
          const t = gy / 6;
          const colRgb = t < 0.5
            ? lerp3(cfg.gradTop, cfg.gradMid, t * 2)
            : lerp3(cfg.gradMid, cfg.gradBot, (t - 0.5) * 2);
          const hex = rgbHex(colRgb[0], colRgb[1], colRgb[2]);

          for (let dy = 0; dy < sy; dy++) {
            for (let dx = 0; dx < sx; dx++) {
              const pxX = cursorX + gx * sx + dx;
              const pxY = startY + gy * sy + dy;
              if (pxY >= 1 && pxY < H - 1 && pxX >= 1 && pxX < cols - 1) {
                px[pxY][pxX] = hex;
              }
              // Crisp dark-neon drop shadow (+1,+1)
              const shX = pxX + 1;
              const shY = pxY + 1;
              if (shY >= 1 && shY < H - 1 && shX >= 1 && shX < cols - 1 && !px[shY][shX]) {
                px[shY][shX] = "#121826";
              }
            }
          }
        }
      }
      cursorX += gw * sx + gap;
    }

    // Bottom neon underline bar
    const barY = Math.min(H - 3, startY + glyphH + 3);
    for (let x = 6; x < cols - 6; x++) {
      if (x % 4 !== 0) px[barY][x] = cfg.accentHex;
    }

    // Pack into half-block cells
    const cells = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const t = px[r * 2][c];
        const b = px[r * 2 + 1][c];
        if (!t && !b) row.push({ ch: " ", fg: "#e6f4ff", bg: null });
        else if (t && !b) row.push({ ch: "▀", fg: t, bg: null });
        else if (!t && b) row.push({ ch: "▄", fg: b, bg: null });
        else if (t === b) row.push({ ch: "█", fg: t, bg: null });
        else row.push({ ch: "▀", fg: t, bg: b });
      }
      cells.push(row);
    }

    // Stamp subtitle directly onto bottom-most ASCII row if clear
    const sub = cfg.subtitle;
    const subStart = Math.max(2, Math.floor((cols - sub.length) / 2));
    for (let i = 0; i < sub.length && (subStart + i) < cols - 2; i++) {
      cells[rows - 1][subStart + i] = { ch: sub[i], fg: cfg.accentHex, bg: "#05070d" };
    }

    const built = { cols: cols, rows: rows, cells: cells };
    bannerCache[lpKey] = built;
    return built;
  }

  function resetBootDissolve() {
    bootStartAt = performance.now();
  }

  function getBootProgress(now) {
    const elapsed = (now || performance.now()) - bootStartAt;
    return Math.max(0, Math.min(1, elapsed / 780));
  }

  function startBiosBootStream() {
    biosTimers.forEach(t => clearTimeout(t));
    biosTimers = [];
    if (window.state) window.state.logs = [];
    let delay = 80;
    BIOS_LINES.forEach((line, idx) => {
      const id = setTimeout(() => {
        if (!window.state || window.state.phase !== "TITLE") return;
        if (window.startDaemonTyping) {
          window.startDaemonTyping(line);
        }
        const commitId = setTimeout(() => {
          if (window.state && window.state.phase === "TITLE") {
            logMsg(line);
            if (window.renderLogOnly) window.renderLogOnly();
          }
        }, line.length * 30 + 60);
        biosTimers.push(commitId);
      }, delay);
      biosTimers.push(id);
      delay += line.length * 30 + 180;
    });
  }

  function getDossier(lpKey) {
    return DOSSIERS[lpKey] || DOSSIERS.Corpo;
  }

  function selectLifepathPreview(lpKey) {
    if (!window.state || jackingIn) return;
    window.state.selectedLifepath = lpKey;
    const cfg = getDossier(lpKey);
    if (window.ActionOverlays) {
      window.ActionOverlays.trigger("title-dossier", cfg.actionFx, { duration: 500 });
      window.ActionOverlays.trigger("title-v", cfg.actionFx, { duration: 500 });
    }
    if (window.SpriteAnim) {
      window.SpriteAnim.triggerHeaderTear("district", 350);
    }
    if (window.renderApp) window.renderApp();
  }

  function jackIn() {
    if (!window.state || jackingIn) return;
    jackingIn = true;
    const chosen = window.state.selectedLifepath || "Corpo";
    if (window.ActionOverlays) {
      window.ActionOverlays.trigger("title-dossier", "special", { variantIndex: 0, duration: 420 });
    }
    if (window.SpriteAnim) {
      window.SpriteAnim.triggerHeaderTear("header", 420);
      window.SpriteAnim.triggerHeaderTear("district", 420);
    }
    if (window.startDaemonTyping) {
      window.startDaemonTyping("[>..] JACKING IN // LIFEPATH: " + chosen.toUpperCase() + "...");
    }
    setTimeout(() => {
      jackingIn = false;
      startRun(chosen);
    }, 430);
  }

  return {
    getDossier: getDossier,
    buildDossierBannerGrid: buildDossierBannerGrid,
    resetBootDissolve: resetBootDissolve,
    getBootProgress: getBootProgress,
    startBiosBootStream: startBiosBootStream,
    selectLifepathPreview: selectLifepathPreview,
    jackIn: jackIn
  };
})();
