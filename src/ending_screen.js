// ============================================================================
// NIGHT CITY SLAY // LOOP ENDINGS TERMINAL & ANIMATION ENGINE (src/ending_screen.js)
// Splash-sized (80x86 / 520px+) finale experience with:
//   - Terminal Choice Menu (automatically removes previously selected endings
//     on subsequent wins; unlocks XXI : The World after all 5 arcs clear)
//   - Full-bleed 30-frame GIF-extracted 80x86 ending animations via
//     window.EndingAnimPlayer with universal glitch FX & Phase 1 -> Phase 2
//     crossfade after text finishes typing out
//   - Diegetic CRT terminal typewriter overlaid directly on the animation
//   - [ REBOOT // CYCLE +N ] transition into New Game+ with persisted legacy
// ============================================================================
window.EndingScreen = (function () {
  const ui = {
    selectedEndingId: null,
    previewOnly: false,
    startedAt: 0,
    activeLineIdx: 0,
    lineStartedAt: 0,
    lastCharRendered: -1,
    typingDone: false,
    textHidden: false,
    rafId: null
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
    ui.activeLineIdx = 0;
    ui.typingDone = false;
    ui.textHidden = false;
    if (window.GameVoice) window.GameVoice.stopNarration();
    if (window.EndingAnimPlayer) window.EndingAnimPlayer.reset();
    stopLoop();
  }

  function startEndingNarration(end) {
    if (!end) return;
    ui.activeLineIdx = 0;
    ui.lineStartedAt = performance.now();
    ui.lastCharRendered = -1;
    ui.typingDone = false;
    if (window.GameVoice && typeof window.GameVoice.narrateEnding === "function") {
      window.GameVoice.narrateEnding(end, {
        onLineStart: idx => {
          ui.activeLineIdx = idx;
          ui.lineStartedAt = performance.now();
          ui.lastCharRendered = -1;
          renderTerminalText(performance.now());
        },
        onComplete: () => {
          onTypingFinished(performance.now());
        }
      });
    } else {
      onTypingFinished(performance.now());
    }
  }

  function selectEnding(endingId, opts) {
    const end = window.NCS_ENDINGS && window.NCS_ENDINGS.get(endingId);
    if (!end) return;
    const o = opts || {};
    ui.selectedEndingId = end.id;
    ui.previewOnly = !!o.previewOnly;
    ui.startedAt = performance.now();
    ui.activeLineIdx = 0;
    ui.typingDone = false;
    ui.textHidden = false;

    if (window.EndingAnimPlayer) {
      window.EndingAnimPlayer.startEnding(end);
    }
    if (window.GameAudio) {
      window.GameAudio.playEvent(end.id === "flatline_protocol" || end.id === "signal_static" ? "relic_glitch" : "ui_select");
    }
    if (window.renderApp) window.renderApp();
    startEndingNarration(end);
  }

  function replayNarration() {
    if (!ui.selectedEndingId || !window.NCS_ENDINGS) return;
    const end = window.NCS_ENDINGS.get(ui.selectedEndingId);
    if (!end) return;
    // Ensure Voice & Narration are enabled when user explicitly taps 🔊 VOICE
    if (window.GameVoice) {
      const vs = window.GameVoice.getStatus ? window.GameVoice.getStatus() : {};
      if (vs.muted) window.GameVoice.setMuted(false);
      if (vs.narrationEnabled === false) window.GameVoice.setNarrationEnabled(true);
    }
    ui.typingDone = false;
    ui.textHidden = false;
    ui.activeLineIdx = 0;
    ui.lineStartedAt = performance.now();
    ui.lastCharRendered = -1;
    const ov = document.getElementById("ending-term-overlay");
    if (ov) { ov.classList.remove("is-collapsed", "is-done"); }
    const skipBtn = document.getElementById("btnEndingSkip");
    if (skipBtn) skipBtn.style.display = "";
    const txtBtn = document.getElementById("btnEndingToggleText");
    if (txtBtn) txtBtn.textContent = "TEXT:ON";
    renderTerminalText(performance.now());
    startEndingNarration(end);
  }

  function onTypingFinished(nowMs) {
    if (ui.typingDone) return;
    ui.typingDone = true;
    ui.activeLineIdx = -1;
    renderTerminalText();
    revealPostTypeCta();
    if (window.EndingAnimPlayer) {
      window.EndingAnimPlayer.beginFadeToPhase2(nowMs || performance.now());
    }
    if (window.GameAudio) {
      window.GameAudio.playEvent("relic_glitch", { gainScale: 0.55 });
    }
  }

  function skipTyping() {
    if (!ui.selectedEndingId) return;
    if (window.GameVoice) window.GameVoice.stopNarration();
    onTypingFinished(performance.now());
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
  }

  function toggleTextOverlay() {
    ui.textHidden = !ui.textHidden;
    const ov = document.getElementById("ending-term-overlay");
    if (ov) ov.classList.toggle("is-collapsed", ui.textHidden);
    const btn = document.getElementById("btnEndingToggleText");
    if (btn) btn.textContent = ui.textHidden ? "TEXT:OFF" : "TEXT:ON";
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.5 });
  }

  function backToMenu() {
    ui.selectedEndingId = null;
    ui.typingDone = false;
    ui.textHidden = false;
    if (window.GameVoice) window.GameVoice.stopNarration();
    if (window.EndingAnimPlayer) window.EndingAnimPlayer.reset();
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.renderApp) window.renderApp();
  }

  function triggerReboot(endingId) {
    const id = endingId || ui.selectedEndingId;
    if (!id) return;
    stopLoop();
    ui.selectedEndingId = null;
    ui.previewOnly = false;
    ui.textHidden = false;
    if (window.GameVoice) window.GameVoice.stopNarration();
    if (window.EndingAnimPlayer) window.EndingAnimPlayer.reset();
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
      if (window.EndingAnimPlayer) window.EndingAnimPlayer.preloadMenuBackground();
      if (window.renderApp) window.renderApp();
    }
    if (window.GameMusic) window.GameMusic.syncToState(st);
  }

  // --------------------------------------------------------------------------
  // RENDER HTML: TERMINAL CHOICE MENU OR SPLASH-SIZED OVERLAY CUTSCENE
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
              "&gt; CHOOSE RE-INDEX VECTOR (PREVIOUSLY SELECTED ENDINGS ARE REMOVED ON FUTURE WINS):" +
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
            '<button type="button" id="btnEndingReplayVox" class="cyan-btn" onclick="window.EndingScreen.replayNarration()" title="Replay SAM Narration">🔊 VOICE</button>' +
            '<button type="button" id="btnEndingSkip" class="cyan-btn" onclick="window.EndingScreen.skipTyping()">SKIP &gt;&gt;</button>' +
            '<button type="button" id="btnEndingToggleText" onclick="window.EndingScreen.toggleTextOverlay()">' + (ui.textHidden ? "TEXT:OFF" : "TEXT:ON") + "</button>" +
            (ui.previewOnly ? '<button type="button" onclick="window.EndingScreen.backToMenu()">MENU</button>' : "") +
          "</div>" +
        "</div>" +
        '<div class="ending-stage ending-stage-cutscene ending-stage-full">' +
          '<canvas id="canvas-ending" class="ending-canvas ending-canvas-full" data-anim-id="' + escHtml(end.animId) + '"></canvas>' +
          '<div id="ending-term-overlay" class="ending-term-overlay' + (ui.typingDone ? " is-done" : "") + (ui.textHidden ? " is-collapsed" : "") + '">' +
            '<div class="ending-terminal-hdr">' +
              '<span style="color:' + end.accent + ';">' + escHtml(end.archetype.toUpperCase()) + "</span>" +
              '<span id="ending-phase-pill" style="color:var(--muted);">CYCLE +' + nextCycle + " VECTOR</span>" +
            "</div>" +
            '<pre id="ending-terminal-out" class="ending-terminal-out"></pre>' +
          "</div>" +
        "</div>" +
        '<div id="ending-cta-panel" class="ending-cta-panel is-ready">' +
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
  // COLOR-CODED & ANIMATED TERMINAL TYPEWRITER (OVERLAID ON 80x86 ANIMATION)
  // --------------------------------------------------------------------------
  function colorizeTerminalLine(rawText) {
    let safe = escHtml(rawText);
    safe = safe.replace(
      /(\[!\]|ERR_[A-Z0-9_]+|CRT FAULT|WARNING|BREACHED|FLATLINED|0x[0-9A-Fa-f]+)/g,
      '<span class="ending-tok-pink">$1</span>'
    );
    safe = safe.replace(
      /(\+\d+%?\s*(?:MAX HP|MAX RAM|PERMANENT MAX RAM|ENEMY HP(?:\/DMG)?|HP|RAM|DRAW)|-\d+★|-\d+\s*CYBERWARE SLOT CAP|99\.98%|5\/5)/g,
      '<span class="ending-tok-green">$1</span>'
    );
    safe = safe.replace(
      /(MALORIAN ARMS 3516|RELIC SKILL TREE|XXI\s*:\s*THE WORLD|0\s*—\s*THE FOOL|THE MAGICIAN|JOHNNY SILVERHAND|ADAM SMASHER|MIKOSHI|ARASAKA|ALDECALDOS|MISTY'S ESOTERICA|VIKTOR'S CHAIR|AFTERLIFE|NIGHT CITY)/g,
      '<span class="ending-tok-gold">$1</span>'
    );
    safe = safe.replace(
      /(RAM FLUX|BLEED\/CRIT|TAROT|BLACKWALL|KONPEKI|WATSON|BADLANDS|CYBERWARE|BIOCHIP|KIROSHI OPTICS|BASILISK)/g,
      '<span class="ending-tok-cyan">$1</span>'
    );
    return safe;
  }

  function classifyTerminalLine(fullLine, idx, totalLines) {
    if (idx === 0) return "is-header";
    if (idx === totalLines - 1) return "is-final";
    if (/\[!?\]|ERR_|WARNING|FAULT|BREACHED/i.test(fullLine)) return "is-warn";
    if (/"/.test(fullLine)) return "is-quote";
    return "is-body";
  }

  function renderTerminalText(nowMs) {
    const out = document.getElementById("ending-terminal-out");
    if (!out || !ui.selectedEndingId || !window.NCS_ENDINGS) return;
    const end = window.NCS_ENDINGS.get(ui.selectedEndingId);
    if (!end) return;

    const ts = nowMs || performance.now();
    const lines = end.terminalLines || [];
    const rows = [];

    for (let i = 0; i < lines.length; i++) {
      const fullLine = lines[i];
      if (!ui.typingDone && i > ui.activeLineIdx) break;

      const cls = classifyTerminalLine(fullLine, i, lines.length);
      const isSpeaking = !ui.typingDone && ui.activeLineIdx === i;
      let shownText = fullLine;
      if (isSpeaking) {
        const elapsed = Math.max(0, ts - (ui.lineStartedAt || ts));
        const charsPerSec = 36; // Crisp CRT terminal speed synced with SAM speech
        const visChars = Math.min(fullLine.length, Math.max(1, Math.floor((elapsed / 1000) * charsPerSec)));
        if (visChars === ui.lastCharRendered && out.childElementCount === i + 1) return;
        ui.lastCharRendered = visChars;
        shownText = fullLine.slice(0, visChars);
      }

      const promptHtml = '<span class="ending-prompt">&gt;</span> ';
      const bodyHtml = colorizeTerminalLine(shownText);
      const cursorHtml = isSpeaking ? '<span class="ending-cursor">█</span>' : "";
      rows.push(
        '<span class="ending-line ' + cls + (isSpeaking ? " is-active is-speaking" : " is-typed") + '">' +
          promptHtml + bodyHtml + cursorHtml +
        "</span>"
      );
    }

    out.innerHTML = rows.join("");
    const activeEl = out.querySelector(".ending-line.is-speaking");
    if (activeEl && typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
  }

  function revealPostTypeCta() {
    const cta = document.getElementById("ending-cta-panel");
    if (cta) cta.classList.add("is-ready");
    const ov = document.getElementById("ending-term-overlay");
    if (ov) ov.classList.add("is-done");
    const skipBtn = document.getElementById("btnEndingSkip");
    if (skipBtn) skipBtn.style.display = "none";
  }

  function frame(ts) {
    const cv = document.getElementById("canvas-ending");
    if (!cv) {
      ui.rafId = null;
      return;
    }

    const animId = cv.getAttribute("data-anim-id") || "choice_menu";
    if (window.EndingAnimPlayer) {
      if (animId === "choice_menu") {
        window.EndingAnimPlayer.drawMenuBanner(cv, ts);
      } else if (ui.selectedEndingId && window.NCS_ENDINGS) {
        const end = window.NCS_ENDINGS.get(ui.selectedEndingId);
        if (end) window.EndingAnimPlayer.drawCutscene(cv, end, ts);
      }
    }

    if (ui.selectedEndingId && !ui.typingDone) renderTerminalText(ts);

    ui.rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (!ui.rafId) ui.rafId = requestAnimationFrame(frame);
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
      if (ui.selectedEndingId) {
        renderTerminalText();
        if (ui.typingDone) revealPostTypeCta();
      } else if (window.EndingAnimPlayer) {
        window.EndingAnimPlayer.preloadMenuBackground();
      }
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
    replayNarration,
    toggleTextOverlay,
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
