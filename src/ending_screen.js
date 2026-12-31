// ============================================================================
// NIGHT CITY SLAY // LOOP ENDINGS TERMINAL & ANIMATION ENGINE (src/ending_screen.js)
// Splash-sized (80x86 / 520px+) finale experience with:
//   - Terminal Choice Menu (automatically removes previously selected endings
//     on subsequent wins; unlocks XXI : The World after all 5 arcs clear)
//   - 6 unique live procedural ASCII Canvas animations (one per ending)
//   - Diegetic CRT terminal typewriter with skip & mechanical tick audio
//   - [ REBOOT // CYCLE +N ] transition into New Game+ with persisted legacy
// ============================================================================
window.EndingScreen = (function () {
  const ui = {
    selectedEndingId: null,
    previewOnly: false,
    startedAt: 0,
    typedChars: 0,
    totalChars: 0,
    typingDone: false,
    lastTickChar: 0,
    rafId: null,
    lastDomKey: ""
  };

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getLegacy() {
    if (window.SaveSystem && typeof window.SaveSystem.getLoopLegacy === "function") {
      return window.SaveSystem.getLoopLegacy();
    }
    return { cycleCount: 0, activeEndingId: null, completedEndings: [], worldUnlocked: false, worldCleared: false, legacyModifiers: {} };
  }

  function resetSelection() {
    ui.selectedEndingId = null;
    ui.previewOnly = false;
    ui.startedAt = 0;
    ui.typedChars = 0;
    ui.totalChars = 0;
    ui.typingDone = false;
    ui.lastTickChar = 0;
    stopLoop();
  }

  function selectEnding(endingId, opts) {
    const end = window.NCS_ENDINGS && window.NCS_ENDINGS.get(endingId);
    if (!end) return;
    const o = opts || {};
    ui.selectedEndingId = end.id;
    ui.previewOnly = !!o.previewOnly;
    ui.startedAt = performance.now();
    ui.typedChars = 0;
    ui.typingDone = false;
    ui.lastTickChar = 0;
    ui.totalChars = (end.terminalLines || []).reduce((s, l) => s + l.length + 1, 0);

    if (window.GameAudio) {
      window.GameAudio.playEvent(end.id === "flatline_protocol" || end.id === "signal_static" ? "relic_glitch" : "ui_select");
    }
    if (window.renderApp) window.renderApp();
  }

  function skipTyping() {
    if (!ui.selectedEndingId) return;
    ui.typedChars = ui.totalChars;
    ui.typingDone = true;
    renderTerminalText();
    revealPostTypeCta();
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  }

  function backToMenu() {
    ui.selectedEndingId = null;
    ui.typingDone = false;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.renderApp) window.renderApp();
  }

  function triggerReboot(endingId) {
    const id = endingId || ui.selectedEndingId;
    if (!id) return;
    stopLoop();
    ui.selectedEndingId = null;
    ui.previewOnly = false;
    if (typeof window.startLoopReboot === "function") {
      window.startLoopReboot(id);
    } else {
      if (window.SaveSystem && typeof window.SaveSystem.recordEndingAndReboot === "function") {
        window.SaveSystem.recordEndingAndReboot(id);
      }
      if (typeof window.rebootToTitle === "function") window.rebootToTitle();
    }
  }

  function resetArchiveAndRefresh() {
    if (window.SaveSystem && typeof window.SaveSystem.resetLoopArchive === "function") {
      window.SaveSystem.resetLoopArchive(false);
    }
    ui.selectedEndingId = null;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.renderApp) window.renderApp();
  }

  function openPreview(endingId, previewOnly) {
    if (!window.state && typeof window.makeState === "function") {
      window.state = window.makeState("Corpo", { skipSplash: true });
    }
    const st = window.state;
    if (!st) return;
    st.act = 3;
    st.mainIdx = 5;
    st.phase = "ACT_DONE";
    if (endingId) {
      selectEnding(endingId, { previewOnly: previewOnly !== false });
    } else {
      resetSelection();
      if (window.renderApp) window.renderApp();
    }
    if (window.GameMusic) window.GameMusic.syncToState(st);
  }

  // --------------------------------------------------------------------------
  // RENDER HTML: TERMINAL CHOICE MENU OR SPLASH-SIZED CUTSCENE
  // --------------------------------------------------------------------------
  function renderChoiceMenuHtml(st) {
    const leg = getLegacy();
    const completed = Array.isArray(leg.completedEndings) ? leg.completedEndings : [];
    const available = window.NCS_ENDINGS ? window.NCS_ENDINGS.getAvailableChoices(completed) : [];
    const coreCount = completed.filter(id => id !== "the_world").length;
    const nextCycle = (leg.cycleCount || 0) + 1;
    const sc = (st.prog && st.prog.streetCred) ? st.prog.streetCred : 1;

    const clearedBadges = completed.length
      ? completed.map(id => {
          const e = window.NCS_ENDINGS && window.NCS_ENDINGS.get(id);
          return e
            ? '<span class="ending-glyph-stamp" style="border-color:' + e.accent + ';color:' + e.accent + ';">' + escHtml(e.glyph) + "</span>"
            : "";
        }).join("")
      : '<span class="ending-meta-dim">NONE ARCHIVED YET</span>';

    let choiceButtonsHtml = "";
    if (available.length > 0) {
      choiceButtonsHtml = available.map(e => (
        '<button type="button" class="ending-choice-btn' + (e.isSecret ? " is-world" : "") + '" style="--end-accent:' + e.accent + ';--end-accent2:' + e.accent2 + ';" onclick="window.EndingScreen.selectEnding(\'' + e.id + '\')">' +
          '<div class="ending-choice-top">' +
            '<span class="ending-choice-code">&gt; [' + escHtml(e.code) + "] " + escHtml(e.name.toUpperCase()) + "</span>" +
            '<span class="ending-choice-arch">' + escHtml(e.glyph + " " + e.archetype) + "</span>" +
          "</div>" +
          '<div class="ending-choice-twist">' + escHtml(e.twist) + "</div>" +
          '<div class="ending-choice-mod">CYCLE +' + nextCycle + " CARRYOVER: " + escHtml(e.carryoverSummary) + "</div>" +
        "</button>"
      )).join("");
    } else {
      choiceButtonsHtml =
        '<div class="ending-all-cleared">' +
          '<div style="color:var(--green);font-weight:900;margin-bottom:4px;">ALL 5 ENDINGS + XXI : THE WORLD ARCHIVED!</div>' +
          '<div style="color:var(--text);font-size:9px;margin-bottom:8px;">Every branch of Night City Slay has been indexed. Re-index the Loop Archive to unlock all 5 choices again for Cycle +' + nextCycle + ".</div>" +
          '<button type="button" class="primary" onclick="window.EndingScreen.resetArchiveAndRefresh()">[ ↻ RE-INDEX LOOP ARCHIVE // UNLOCK ALL 5 ]</button>' +
        "</div>";
    }

    const headerTitle = (coreCount >= 5 && available.length === 1 && available[0].id === "the_world")
      ? "╔═MIKOSHI TERMINAL // XXI : THE WORLD UNLOCKED═╗"
      : "╔═MIKOSHI TERMINAL // SELECT LOOP PROTOCOL═╗";

    return (
      '<div class="ascii-box cyan splash-box ending-splash-box" data-ending-mode="menu">' +
        '<div class="ascii-box-hdr">' +
          "<span>" + headerTitle + "</span>" +
          '<span class="pill" style="color:var(--yellow);">CYCLE ' + (leg.cycleCount || 0) + " → +" + nextCycle + "</span>" +
        "</div>" +
        '<div class="ending-stage ending-stage-menu">' +
          '<canvas id="canvas-ending" class="ending-canvas ending-canvas-menu" data-anim-id="choice_menu"></canvas>' +
          '<div class="ending-menu-overlay">' +
            '<div class="ending-menu-stats">' +
              "ADAM SMASHER: <strong>FLATLINED</strong> // " +
              escHtml(String(st.lifepath || "Corpo").toUpperCase()) + " LVL <strong>" + (st.level || 1) + "</strong> // SC <strong>" + sc + "</strong> // DECK <strong>" + ((st.deck && st.deck.length) || 0) + "</strong>" +
            "</div>" +
            '<div class="ending-menu-prompt">' +
              "&gt; CHOOSE RE-INDEX VECTOR (PREVIOUSLY SELECTED ENDINGS ARE LOCKED OUT OF THIS CYCLE):" +
            "</div>" +
            '<div class="ending-choice-list">' + choiceButtonsHtml + "</div>" +
            '<div class="ending-archive-bar">' +
              '<span class="ending-archive-lbl">ARCHIVE (' + coreCount + '/5):</span>' +
              '<div class="ending-glyph-row">' + clearedBadges + "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderCutsceneHtml(st, end) {
    const leg = getLegacy();
    const nextCycle = (leg.cycleCount || 0) + 1;
    const rebootLabel = "[ REBOOT // CYCLE +" + nextCycle + " — " + end.name.toUpperCase() + " ]";
    return (
      '<div class="ascii-box splash-box ending-splash-box ending-cutscene-box" data-ending-mode="cutscene" data-ending-id="' + escHtml(end.id) + '" style="--end-accent:' + end.accent + ';--end-accent2:' + end.accent2 + ';--end-accent3:' + end.accent3 + ';border-color:' + end.accent + ';">' +
        '<div class="ascii-box-hdr">' +
          '<span style="color:' + end.accent + ';">╔═' + escHtml(end.glyph + " // " + end.name.toUpperCase()) + "═╗</span>" +
          '<div class="hub-inline-btns">' +
            '<button type="button" id="btnEndingSkip" class="cyan-btn" onclick="window.EndingScreen.skipTyping()">SKIP &gt;&gt;</button>' +
            (ui.previewOnly ? '<button type="button" onclick="window.EndingScreen.backToMenu()">MENU</button>' : "") +
          "</div>" +
        "</div>" +
        '<div class="ending-stage ending-stage-cutscene">' +
          '<div class="ending-canvas-wrap">' +
            '<canvas id="canvas-ending" class="ending-canvas" data-anim-id="' + escHtml(end.animId) + '"></canvas>' +
          "</div>" +
          '<div class="ending-terminal-wrap">' +
            '<div class="ending-terminal-hdr">' +
              '<span style="color:' + end.accent + ';">' + escHtml(end.archetype.toUpperCase()) + "</span>" +
              '<span style="color:var(--muted);">CYCLE +' + nextCycle + " VECTOR</span>" +
            "</div>" +
            '<pre id="ending-terminal-out" class="ending-terminal-out"></pre>' +
          "</div>" +
        "</div>" +
        '<div id="ending-cta-panel" class="ending-cta-panel' + (ui.typingDone ? " is-ready" : "") + '">' +
          '<div class="ending-carryover-box">' +
            '<span class="ending-carryover-tag">CYCLE +' + nextCycle + " CARRYOVER:</span> " +
            "<span>" + escHtml(end.carryoverSummary) + "</span>" +
          "</div>" +
          '<button type="button" class="jack-in-btn splash-cta-btn ending-reboot-btn" onclick="window.EndingScreen.triggerReboot(\'' + escHtml(end.id) + '\')">' +
            escHtml(rebootLabel) +
          "</button>" +
        "</div>" +
      "</div>"
    );
  }

  function renderEndingView(st) {
    if (ui.selectedEndingId && window.NCS_ENDINGS) {
      const end = window.NCS_ENDINGS.get(ui.selectedEndingId);
      if (end) return renderCutsceneHtml(st, end);
    }
    return renderChoiceMenuHtml(st);
  }

  // --------------------------------------------------------------------------
  // TERMINAL TYPEWRITER RENDERING
  // --------------------------------------------------------------------------
  function renderTerminalText() {
    const out = document.getElementById("ending-terminal-out");
    if (!out || !ui.selectedEndingId || !window.NCS_ENDINGS) return;
    const end = window.NCS_ENDINGS.get(ui.selectedEndingId);
    if (!end) return;

    const lines = end.terminalLines || [];
    let rem = ui.typedChars;
    const shown = [];
    for (let i = 0; i < lines.length; i++) {
      if (rem <= 0) break;
      const line = "> " + lines[i];
      if (rem >= lines[i].length + 1) {
        shown.push(line);
        rem -= (lines[i].length + 1);
      } else {
        shown.push("> " + lines[i].slice(0, rem));
        rem = 0;
        break;
      }
    }
    const cursor = ui.typingDone ? "" : "█";
    out.textContent = shown.join("\n") + cursor;
    out.scrollTop = out.scrollHeight;
  }

  function revealPostTypeCta() {
    const cta = document.getElementById("ending-cta-panel");
    if (cta) cta.classList.add("is-ready");
    const skipBtn = document.getElementById("btnEndingSkip");
    if (skipBtn) skipBtn.style.display = "none";
  }

  // --------------------------------------------------------------------------
  // 6 UNIQUE REAL-TIME PROCEDURAL ASCII CANVAS ANIMATIONS
  // --------------------------------------------------------------------------
  function drawEndingCanvas(cv, animId, tSec) {
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(280, Math.round(cv.clientWidth || 380));
    const isMenu = animId === "choice_menu";
    const cssH = isMenu ? 120 : 270;
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (cv.width !== targetW || cv.height !== targetH) {
      cv.width = targetW;
      cv.height = targetH;
    }
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Base clear
    ctx.fillStyle = "#04060c";
    ctx.fillRect(0, 0, cssW, cssH);

    const cellW = 7;
    const cellH = 11;
    const cols = Math.floor(cssW / cellW);
    const rows = Math.floor(cssH / cellH);
    ctx.font = "bold 10px monospace";
    ctx.textBaseline = "top";

    const put = (c, r, ch, col) => {
      if (c < 0 || c >= cols || r < 0 || r >= rows) return;
      ctx.fillStyle = col;
      ctx.fillText(ch, c * cellW + 2, r * cellH + 2);
    };

    const drawCentered = (row, txt, col) => {
      const startC = Math.max(0, Math.floor((cols - txt.length) / 2));
      for (let i = 0; i < txt.length; i++) put(startC + i, row, txt[i], col);
    };

    if (animId === "choice_menu") {
      // Ambient Mikoshi Neural Matrix Header
      const glyphs = "01░▒▓◈☀★⚡☾✦";
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = Math.sin(c * 0.25 + tSec * 2.1) * Math.cos(r * 0.6 - tSec * 1.3);
          if (v > 0.45) {
            const g = glyphs[(c * 3 + r * 7 + Math.floor(tSec * 5)) % glyphs.length];
            put(c, r, g, v > 0.78 ? "#00f0ff" : "rgba(0,240,255,0.28)");
          }
        }
      }
      const scanR = Math.floor((tSec * 6) % Math.max(1, rows));
      ctx.fillStyle = "rgba(252,238,10,0.14)";
      ctx.fillRect(0, scanR * cellH, cssW, cellH);
      drawCentered(Math.floor(rows / 2) - 1, "╔══ MIKOSHI // LOOP RE-INDEX ══╗", "#fcee0a");
      drawCentered(Math.floor(rows / 2) + 1, "SELECT AN ENDING VECTOR BELOW", "#00f0ff");
    } else if (animId === "devil_mikoshi") {
      // 1. FLATLINE PROTOCOL (THE DEVIL): Sterile white Mikoshi bars fracturing into Japantown neon CRT tears
      const flicker = Math.sin(tSec * 2.7) > 0.62;
      ctx.fillStyle = flicker ? "rgba(255,255,255,0.13)" : "rgba(180,210,255,0.05)";
      ctx.fillRect(0, 0, cssW, cssH);

      // Vertical Mikoshi cold-storage partition bars
      for (let c = 0; c < cols; c += 5) {
        const phase = Math.sin(tSec * 2.2 + c * 0.4);
        for (let r = 1; r < rows - 1; r++) {
          const ch = (r % 3 === 0) ? "╫" : "║";
          const col = flicker
            ? ((c + r) % 2 === 0 ? "#ff0055" : "#00f0ff")
            : (phase > 0 ? "rgba(255,255,255,0.34)" : "rgba(255,0,85,0.28)");
          put(c, r, ch, col);
        }
      }
      // Horizontal Arasaka biometric scan beam
      const beamR = Math.floor(((Math.sin(tSec * 1.9) + 1) * 0.5) * (rows - 2)) + 1;
      ctx.fillStyle = flicker ? "rgba(255,0,85,0.26)" : "rgba(255,255,255,0.20)";
      ctx.fillRect(0, beamR * cellH, cssW, cellH * 2);

      // Spinning central Arasaka Enclave / Mikoshi Cube
      const cx = Math.floor(cols / 2);
      const cy = Math.floor(rows / 2);
      const rad = 5 + Math.round(Math.sin(tSec * 3) * 1);
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2 + tSec * 0.9;
        const px = Math.round(cx + Math.cos(ang) * rad * 1.7);
        const py = Math.round(cy + Math.sin(ang) * rad);
        put(px, py, flicker ? "▓" : "◈", flicker ? "#00f0ff" : "#ff0055");
      }
      const tearShift = flicker ? Math.round(Math.sin(tSec * 40) * 3) : 0;
      const box = [
        "╔══════════════════════════════╗",
        "║  ARASAKA // MIKOSHI INDEX    ║",
        "║   [ RECURSIVE RETENTION ]    ║",
        "╚══════════════════════════════╝"
      ];
      box.forEach((ln, idx) => {
        const sc = Math.max(0, Math.floor((cols - ln.length) / 2) + (idx % 2 === 0 ? tearShift : -tearShift));
        for (let i = 0; i < ln.length; i++) put(sc + i, cy - 2 + idx, ln[i], idx === 2 ? "#ff0055" : "#ffffff");
      });
    } else if (animId === "sun_redline") {
      // 2. REDLINE ENCORE (THE SUN): Blazing Afterlife neon gold/crimson horizon, RPM redline bars & BUFFER_OVERFLOW drops
      const overflow = Math.sin(tSec * 3.1) > 0.72;
      const cy = Math.floor(rows * 0.46);
      const cx = Math.floor(cols / 2);

      // Radiating cyberpunk sun rays
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dx = (c - cx) / 1.9;
          const dy = r - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 6.8 && r <= cy + 2) {
            const stripe = (r + Math.floor(tSec * 6)) % 2 === 0;
            put(c, r, stripe ? "█" : "▓", dist < 3.5 ? "#fcee0a" : "#ff6a00");
          } else if (dist < 10.5 && Math.abs(Math.sin(Math.atan2(dy, dx) * 8 + tSec * 2)) > 0.88) {
            put(c, r, "✦", "#ffaa00");
          }
        }
      }
      // Rising golden ember sparks & Redline equalizer bars along bottom
      for (let c = 1; c < cols - 1; c += 2) {
        const h = Math.max(1, Math.min(rows - cy - 2, Math.floor((Math.sin(c * 0.45 + tSec * 7.5) * 0.5 + 0.5) * 7) + 1));
        for (let k = 0; k < h; k++) {
          const r = rows - 2 - k;
          const col = k >= 5 ? "#ff0055" : (k >= 3 ? "#ffaa00" : "#fcee0a");
          put(c, r, "▮", col);
        }
      }
      if (overflow) {
        ctx.fillStyle = "rgba(255,0,85,0.28)";
        ctx.fillRect(0, (cy - 1) * cellH, cssW, cellH * 3);
        drawCentered(cy, "!! ERR: BUFFER_OVERFLOW -> KABUKI DOCK !!", "#ffffff");
      } else {
        drawCentered(2, "☀ AFTERLIFE VIP // LEGEND STATUS ☀", "#fcee0a");
        drawCentered(rows - 1, "HEAT +1★ // REDLINE ENCORE ACTIVE", "#ff0055");
      }
    } else if (animId === "star_horizon") {
      // 3. DUST ON THE WINDSHIELD (THE STAR): Repeating Badlands ridge dissolving into cyan Act 1 Watson rain
      const rainPhase = (Math.sin(tSec * 1.1) + 1) * 0.5; // 0 = amber desert, 1 = Watson cyan rain
      const cx = Math.floor(cols / 2);

      // Pulsing North Star at top center
      const starCol = rainPhase > 0.55 ? "#00f0ff" : "#fcee0a";
      put(cx, 2, "★", starCol);
      put(cx - 2, 2, "─", starCol); put(cx + 2, 2, "─", starCol);
      put(cx, 1, "│", starCol); put(cx, 3, "│", starCol);

      // Repeating Badlands mountain ridge (loops at telemetry wall)
      const scroll = Math.floor(tSec * 10) % 18;
      for (let c = 0; c < cols; c++) {
        const ridgeH = Math.floor((Math.sin((c + scroll) * 0.35) * 0.5 + 0.5) * 5) + 2;
        const baseR = Math.floor(rows * 0.62);
        for (let r = baseR - ridgeH; r <= baseR; r++) {
          const ch = r === baseR - ridgeH ? "▲" : "▓";
          const col = rainPhase > 0.55 ? "rgba(0,240,255,0.45)" : (r === baseR - ridgeH ? "#ffaa00" : "rgba(255,140,0,0.35)");
          put(c, r, ch, col);
        }
        // Highway perspective stripes below ridge
        for (let r = baseR + 1; r < rows - 1; r++) {
          if (Math.abs(c - cx) === Math.floor((r - baseR) * 2.2)) {
            put(c, r, c < cx ? "/" : "\\", rainPhase > 0.55 ? "#00ff9d" : "#ffaa00");
          } else if (c === cx && (r + Math.floor(tSec * 8)) % 2 === 0) {
            put(c, r, "║", "#fcee0a");
          }
        }
      }
      // Sand particles transitioning into cyan rain streaks
      for (let i = 0; i < 38; i++) {
        const px = Math.floor((i * 19 + tSec * (rainPhase > 0.5 ? 4 : 18)) % Math.max(1, cols));
        const py = Math.floor((i * 11 + tSec * (rainPhase > 0.5 ? 16 : 3)) % Math.max(1, rows));
        put(px, py, rainPhase > 0.5 ? "│" : "·", rainPhase > 0.5 ? "#00f0ff" : "#ffaa00");
      }
      drawCentered(rows - 2, rainPhase > 0.55 ? "[!] GPS WALL -> WATSON RAIN LOOP" : "BASILISK CONVOY // BADLANDS RIDGE", rainPhase > 0.55 ? "#00f0ff" : "#00ff9d");
    } else if (animId === "temperance_static") {
      // 4. SIGNAL IN THE STATIC (TEMPERANCE): Reversing oscilloscope wave, magenta/cyan Relic chromatic glitch & ember drift
      const cy = Math.floor(rows / 2);
      // Background static snow
      for (let i = 0; i < 75; i++) {
        const sx = Math.floor((Math.sin(i * 12.9898 + tSec * 19) * 43758.5453 % 1 + 1) % 1 * cols);
        const sy = Math.floor((Math.cos(i * 78.233 + tSec * 13) * 19341.234 % 1 + 1) % 1 * rows);
        put(sx, sy, (i % 3 === 0) ? "░" : "▒", (i % 2 === 0) ? "rgba(184,41,255,0.4)" : "rgba(0,240,255,0.35)");
      }
      // Reversing dual oscilloscope sine wave (moving RIGHT-TO-LEFT for reverse metronome!)
      for (let c = 1; c < cols - 1; c++) {
        const w1 = Math.round(Math.sin(c * 0.22 + tSec * 6.5) * 4.2 + Math.cos(c * 0.55 + tSec * 3.0) * 1.6);
        const w2 = Math.round(Math.sin(c * 0.22 + tSec * 6.5 + 0.9) * 4.0);
        put(c, cy + w1, "█", "#b829ff");
        put(c, cy + w2, "▓", "#00f0ff");
        if (Math.abs(w1) >= 4) put(c, cy + w1, "⚡", "#ff0055");
      }
      // Cigarette ember sparks rising on right side
      for (let k = 0; k < 8; k++) {
        const er = (rows - 2 - Math.floor((tSec * 4 + k * 3) % Math.max(4, rows - 3)));
        const ec = cols - 6 + Math.round(Math.sin(tSec * 3 + k) * 2);
        put(ec, er, k % 2 === 0 ? "·" : "~", k < 3 ? "#ff6a00" : "rgba(226,232,240,0.45)");
      }
      drawCentered(2, "◄◄ BIOCHIP METRONOME REVERSING (-108 BPM) ◄◄", "#b829ff");
      drawCentered(rows - 2, "\"GUESS WE DIDN'T PAY THE TAB IN FULL.\"", "#fcee0a");
    } else if (animId === "quiet_tarot") {
      // 5. QUIET EXIT (TOWER / FOOL): Fading silver rain + face-down Tarot deck shuffling and flipping 0: THE FOOL
      const cy = Math.floor(rows / 2);
      const cx = Math.floor(cols / 2);

      // Soft nocturnal rain
      for (let i = 0; i < 28; i++) {
        const rx = (i * 13 + 3) % Math.max(1, cols);
        const ry = Math.floor((i * 7 + tSec * 7) % Math.max(1, rows));
        put(rx, ry, ":", "rgba(148,163,184,0.32)");
      }

      // Flatline pulse across upper band
      const ecgR = 3;
      const pulseC = Math.floor((tSec * 14) % Math.max(1, cols));
      for (let c = 1; c < cols - 1; c++) {
        const dist = Math.abs(c - pulseC);
        const ch = dist === 0 ? "▲" : (dist === 1 ? "╱" : "─");
        put(c, ecgR, ch, dist <= 2 ? "#00f0ff" : "rgba(148,163,184,0.35)");
      }

      // Shuffling 3-card Tarot spread with center card flipping into 0: THE FOOL
      const flipCycle = (tSec * 0.55) % 2;
      const isFaceUp = flipCycle > 0.85;
      const cardW = 14;
      const cardH = 11;
      const leftC = cx - Math.floor(cardW / 2);
      const topR = cy - Math.floor(cardH / 2) + 1;
      const shuf = isFaceUp ? 0 : Math.round(Math.sin(tSec * 14) * 5);

      // Ghost side cards shuffling behind
      if (!isFaceUp) {
        for (let r = 0; r < cardH; r++) {
          put(leftC - 4 + shuf, topR + r, "░", "rgba(0,240,255,0.28)");
          put(leftC + cardW + 3 - shuf, topR + r, "░", "rgba(252,238,10,0.28)");
        }
      }
      // Center Tarot card frame
      const borderCol = isFaceUp ? "#fcee0a" : "#94a3b8";
      for (let r = 0; r < cardH; r++) {
        for (let c = 0; c < cardW; c++) {
          const isEdge = r === 0 || r === cardH - 1 || c === 0 || c === cardW - 1;
          let ch = " ";
          if (r === 0 && c === 0) ch = "╔";
          else if (r === 0 && c === cardW - 1) ch = "╗";
          else if (r === cardH - 1 && c === 0) ch = "╚";
          else if (r === cardH - 1 && c === cardW - 1) ch = "╝";
          else if (r === 0 || r === cardH - 1) ch = "═";
          else if (c === 0 || c === cardW - 1) ch = "║";
          else if (!isFaceUp) ch = ((r + c) % 2 === 0) ? "▒" : "░";
          put(leftC + c, topR + r, ch, isEdge ? borderCol : "rgba(148,163,184,0.35)");
        }
      }
      if (isFaceUp) {
        drawCentered(topR + 2, "0", "#fcee0a");
        drawCentered(topR + 4, "☾ ✦ ☽", "#00f0ff");
        drawCentered(topR + 6, "THE FOOL", "#fcee0a");
        drawCentered(topR + 8, "REBOOT", "#00ff9d");
      } else {
        drawCentered(topR + 5, "SHUFFLING", "#94a3b8");
      }
      drawCentered(rows - 2, "VIKTOR'S CHAIR // AMNESIA RECOVERY", "#94a3b8");
    } else {
      // 6. XXI : THE WORLD (SECRET TRUE LOOP): Prismatic orbital ring of all 5 glyphs around spinning globe
      const cx = Math.floor(cols / 2);
      const cy = Math.floor(rows / 2);
      const orbitGlyphs = ["◈", "☀", "★", "⚡", "☾"];
      const orbitCols = ["#ffffff", "#fcee0a", "#ffaa00", "#b829ff", "#00f0ff"];

      // Matrix rain backdrop
      for (let c = 1; c < cols - 1; c += 3) {
        const dropR = Math.floor((tSec * 8 + c * 5) % Math.max(1, rows));
        put(c, dropR, "1", "rgba(0,255,157,0.55)");
        put(c, (dropR - 1 + rows) % rows, "0", "rgba(0,255,157,0.25)");
      }
      // Rotating wireframe globe
      for (let r = -5; r <= 5; r++) {
        const span = Math.round(Math.sqrt(Math.max(0, 26 - r * r)) * 1.9);
        for (let c = -span; c <= span; c++) {
          const isRim = Math.abs(Math.abs(c) - span) <= 1 || Math.abs(r) === 5;
          const merid = ((c + Math.floor(tSec * 6)) % 5 === 0);
          if (isRim) put(cx + c, cy + r, "▓", "#00ff9d");
          else if (merid || r === 0) put(cx + c, cy + r, "·", "#b829ff");
        }
      }
      // 5 Orbiting Ending Glyphs
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + tSec * 1.25;
        const ox = Math.round(cx + Math.cos(ang) * 16);
        const oy = Math.round(cy + Math.sin(ang) * 7.5);
        put(ox, oy, orbitGlyphs[i], orbitCols[i]);
      }
      drawCentered(1, "✦ XXI : THE WORLD // TRUE LOOP ✦", "#fcee0a");
      drawCentered(cy, "[ XXI ]", "#fcee0a");
      drawCentered(rows - 2, "ALL 5 ARCS CONVERGED // NIGHT CITY RE-INDEXED", "#00ff9d");
    }

    // Subtle CRT scanlines across ending canvas
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    for (let y = 0; y < cssH; y += 3) {
      ctx.fillRect(0, y, cssW, 1);
    }

    ctx.restore();
  }

  function frame(ts) {
    const cv = document.getElementById("canvas-ending");
    if (!cv) {
      ui.rafId = null;
      return;
    }
    const animId = cv.getAttribute("data-anim-id") || "choice_menu";
    drawEndingCanvas(cv, animId, ts * 0.001);

    // Advance terminal typewriter smoothly (~34 chars/sec)
    if (ui.selectedEndingId && !ui.typingDone) {
      const elapsed = Math.max(0, ts - ui.startedAt);
      const nextChars = Math.min(ui.totalChars, Math.floor(elapsed / 28));
      if (nextChars !== ui.typedChars) {
        ui.typedChars = nextChars;
        renderTerminalText();
        if (ui.typedChars - ui.lastTickChar >= 6) {
          ui.lastTickChar = ui.typedChars;
          if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.25 });
        }
        if (ui.typedChars >= ui.totalChars) {
          ui.typingDone = true;
          renderTerminalText();
          revealPostTypeCta();
        }
      }
    }

    ui.rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (!ui.rafId) {
      ui.rafId = requestAnimationFrame(frame);
    }
  }

  function stopLoop() {
    if (ui.rafId) {
      cancelAnimationFrame(ui.rafId);
      ui.rafId = null;
    }
  }

  function syncDom() {
    const cv = document.getElementById("canvas-ending");
    const shell = document.getElementById("shell");
    if (cv) {
      if (shell) shell.classList.add("phase-ending");
      if (ui.selectedEndingId) renderTerminalText();
      if (ui.typingDone) revealPostTypeCta();
      startLoop();
    } else {
      if (shell) shell.classList.remove("phase-ending");
      stopLoop();
    }
  }

  // --------------------------------------------------------------------------
  // NON-INVASIVE HOOKS INTO RenderViews & renderApp (Zero Drift)
  // --------------------------------------------------------------------------
  function installHooks() {
    if (window.RenderViews && !window.RenderViews._endingHooksInstalled) {
      const origActDone = window.RenderViews.renderActDoneHtml;
      window.RenderViews.renderActDoneHtml = function (st) {
        if (st && (st.act || 1) >= 3) {
          return renderEndingView(st);
        }
        return origActDone ? origActDone.apply(this, arguments) : "";
      };

      const origFlatline = window.RenderViews.renderFlatlineHtml;
      window.RenderViews.renderFlatlineHtml = function (st) {
        const base = origFlatline ? origFlatline.apply(this, arguments) : "";
        const leg = getLegacy();
        const done = new Set(Array.isArray(leg.completedEndings) ? leg.completedEndings : []);
        if (!done.has("quiet_exit") && window.NCS_ENDINGS && window.NCS_ENDINGS.get("quiet_exit")) {
          const nextCycle = (leg.cycleCount || 0) + 1;
          const quietBtn =
            '<div style="padding:0 8px 8px;">' +
              '<button type="button" class="cyan-btn" style="width:100%;padding:8px;font-size:10px;font-weight:900;letter-spacing:.6px;" onclick="window.EndingScreen.openPreview(\'quiet_exit\', false)">' +
                "[ ☾ QUIET EXIT // REBOOT AT VIKTOR'S CHAIR (CYCLE +" + nextCycle + ") ]" +
              "</button>" +
            "</div>";
          const lastDiv = base.lastIndexOf("</div>");
          if (lastDiv !== -1) return base.slice(0, lastDiv) + quietBtn + base.slice(lastDiv);
        }
        return base;
      };

      const origStrip = window.RenderViews.renderRunStripText;
      window.RenderViews.renderRunStripText = function (st) {
        const txt = origStrip ? origStrip.apply(this, arguments) : "";
        const leg = getLegacy();
        const cyc = (st && typeof st.cycleCount === "number") ? st.cycleCount : (leg.cycleCount || 0);
        if (cyc > 0 && txt && txt.indexOf("CYCLE +") === -1) {
          return txt.replace(/\s*═╗$/, " // CYCLE +" + cyc + " ═╗");
        }
        return txt;
      };

      window.RenderViews._endingHooksInstalled = true;
    }

    if (typeof window.renderApp === "function" && !window.renderApp._endingWrapped) {
      const origRenderApp = window.renderApp;
      const wrapped = function () {
        const res = origRenderApp.apply(this, arguments);
        syncDom();
        return res;
      };
      wrapped._endingWrapped = true;
      window.renderApp = wrapped;
    }
  }

  installHooks();
  if (typeof window !== "undefined") {
    window.addEventListener("DOMContentLoaded", installHooks);
  }

  return {
    selectEnding,
    skipTyping,
    backToMenu,
    triggerReboot,
    resetArchiveAndRefresh,
    resetSelection,
    openPreview,
    renderEndingView,
    syncDom,
    getLegacy
  };
})();
