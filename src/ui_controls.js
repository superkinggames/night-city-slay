// Night City Slay - Topbar, Deck Drawer & Expanded FX Lab (src/ui_controls.js)
(function () {
  function refitAll() {
    if (window.fitArt) window.fitArt();
  }

  function ensureBattleTarget() {
    const st = window.state;
    if (!st) return null;
    if (st.phase !== "BATTLE") {
      if (st.phase === "TITLE") startRun(st.selectedLifepath || "Corpo");
      if (window.state.phase === "BOARD" || window.state.phase === "HUB" || window.state.phase === "VICTORY_SCREEN" || window.state.phase === "FLATLINE") {
        if (!window.state.active) startQuest(0);
        else { window.state.phase = "BATTLE"; }
      }
    }
    return window.state.enemies[window.state.targetIdx] || window.state.enemies[0] || null;
  }

  function buildFxLab() {
    const body = document.getElementById("fx-lab-body");
    if (!body) return;
    const statuses = Object.keys(window.STATUS_EFFECTS || {});
    const hacks = Object.keys(window.QUICK_HACK_FX || {});
    const shOv = window.weatheringOverride || { mode: "auto", animated: false };
    const studioCount = Object.keys(window.studioOverrides || {}).length;
    const st = window.state;
    const vStyle = st ? String(st.weatheringStyle || "wear").toUpperCase() : "WEAR";

    body.innerHTML =
      '<div style="font-size:9px;color:var(--muted);margin-bottom:6px;">Test Battle-Start Logo->Portrait flash, Quality-Scaled Shock Chain Arc, 3-6 Sequential Shock Flashes, Action Sprites, Hubs, and Start Screen Boot.</div>' +
      '<div class="fx-section-title">1. NEW: PORTRAITS, SHOCK CHAIN ARC &amp; START SCREEN</div>' +
      '<div class="fx-btn-grid">' +
      '<button id="btnTestLogoFlash" class="primary">REPLAY LOGO -> PORTRAIT (0.5-0.8S)</button>' +
      '<button data-arc-q="Common" class="cyan-btn">SHOCK ARC: COMMON (1 STACK)</button>' +
      '<button data-arc-q="Rare" class="cyan-btn">SHOCK ARC: RARE (65% DMG)</button>' +
      '<button data-arc-q="Iconic" class="primary">SHOCK ARC: ICONIC (FULL)</button>' +
      '<button id="btnTestTitleBoot" class="primary">REPLAY TITLE BIOS BOOT</button>' +
      '</div>' +
      '<div class="fx-section-title">2. ACTION SPRITES (0.5S • ROTATED 90° &amp; MIRRORED • SHOCK = 3-6 SEQUENTIAL)</div>' +
      '<div class="fx-btn-grid">' +
      '<button data-act-tgt="enemy" data-act-cat="bullet" class="primary">ENEMY: BULLET</button>' +
      '<button data-act-tgt="enemy" data-act-cat="blood" class="danger">ENEMY: BLOOD</button>' +
      '<button data-act-tgt="enemy" data-act-cat="impact" class="primary">ENEMY: IMPACT</button>' +
      '<button data-act-tgt="enemy" data-act-cat="shock" class="cyan-btn">ENEMY: SHOCK (3-6 SEQ)</button>' +
      '<button data-act-tgt="enemy" data-act-cat="explode" class="danger">ENEMY: EXPLODE</button>' +
      '<button data-act-tgt="enemy" data-act-cat="special" data-act-var="0" class="primary">80x22 COMIC BURST 01</button>' +
      '<button data-act-tgt="enemy" data-act-cat="special" data-act-var="1" class="primary">80x22 COMIC BORDER 02</button>' +
      '<button data-act-tgt="player" data-act-cat="bullet">V: BULLET</button>' +
      '<button data-act-tgt="player" data-act-cat="blood">V: BLOOD</button>' +
      '<button data-act-tgt="player" data-act-cat="impact">V: IMPACT</button>' +
      '<button data-act-tgt="player" data-act-cat="shock">V: SHOCK (3-6 SEQ)</button>' +
      '<button data-act-tgt="player" data-act-cat="explode">V: EXPLODE</button>' +
      '</div>' +
      '<div class="fx-section-title">3. STATUS EFFECTS &amp; WEATHERING (V STYLE: ' + vStyle + ' • ACTIVE: ' + String(shOv.mode).toUpperCase() + ')</div>' +
      '<div class="fx-btn-grid">' +
      statuses.map(k => '<button data-fx-status="' + k + '">' + k + '</button>').join("") +
      '<button id="btnFxStackDemo" class="primary">STACK: BURN+SHOCK+BLEED</button>' +
      '<button id="btnFxKillDemo" class="danger">TEST DEAD NAME SCROLL</button>' +
      '<button id="btnTestDamageWeather" class="cyan-btn">TEST DAMAGE (35% HP)</button>' +
      '<button data-sh-mode="auto" data-sh-anim="0">AUTO HP</button>' +
      '<button data-sh-mode="grunge" data-sh-anim="0">GRUNGE</button>' +
      '<button data-sh-mode="wear" data-sh-anim="0">WEAR</button>' +
      '<button data-sh-mode="rust" data-sh-anim="0">RUST</button>' +
      '<button data-sh-mode="digicamo" data-sh-anim="1">DIGI CAMO</button>' +
      '<button data-sh-mode="urbancamo" data-sh-anim="1">URBAN CAMO</button>' +
      '<button id="btnFxClear" class="danger">CLEAR STATUSES</button>' +
      '</div>' +
      '<div class="fx-section-title">4. ALL 17 QUICK HACK CAST ANIMATIONS</div>' +
      '<div class="fx-btn-grid">' +
      hacks.map(h => '<button data-fx-hack="' + h + '">' + h + '</button>').join("") +
      '</div>' +
      '<div class="fx-section-title">5. HUBS (80x14 + 80x22), HEADERS &amp; STUDIO BRIDGE</div>' +
      '<div class="fx-btn-grid">' +
      '<button data-hub-prev="0" class="cyan-btn">HUB: V&apos;S APT</button>' +
      '<button data-hub-prev="1" class="cyan-btn">HUB: VIKTOR</button>' +
      '<button data-hub-prev="2" class="cyan-btn">HUB: MISTY</button>' +
      '<button id="btnHeaderTearNow" class="cyan-btn">ALL HEADERS GLITCH TEAR NOW</button>' +
      '<button id="btnVictoryPreview" class="primary">PREVIEW VICTORY</button>' +
      '<button id="btnDefeatPreview" class="danger">PREVIEW DEFEAT</button>' +
      '<button id="btnDistWatson">WATSON</button>' +
      '<button id="btnDistJapantown">JAPANTOWN</button>' +
      (studioCount > 0 ? '<button id="btnClearStudio" class="danger">CLEAR STUDIO OVERRIDE (' + studioCount + ')</button>' : '') +
      '</div>';

    document.getElementById("btnTestLogoFlash").onclick = () => {
      ensureBattleTarget();
      window.state.battleIntroUntil = performance.now() + (500 + Math.floor(Math.random() * 301));
      document.getElementById("drawer-fx").classList.remove("open");
      window.renderApp();
    };

    body.querySelectorAll("[data-arc-q]").forEach(btn => {
      btn.onclick = () => {
        const qual = btn.getAttribute("data-arc-q");
        const target = ensureBattleTarget();
        document.getElementById("drawer-fx").classList.remove("open");
        if (target) {
          applyStatusToUnit(target, "SHOCK", 2, false);
          if (window.ActionOverlays) window.ActionOverlays.trigger("enemy-" + target.id, "shock", { duration: 500 });
          tryShockChainArc(target, 10, 2, qual, true);
          window.renderApp();
        }
      };
    });

    document.getElementById("btnTestTitleBoot").onclick = () => {
      document.getElementById("drawer-fx").classList.remove("open");
      if (window.rebootToTitle) window.rebootToTitle();
    };

    body.querySelectorAll("[data-act-cat]").forEach(btn => {
      btn.onclick = () => {
        const tgt = btn.getAttribute("data-act-tgt");
        const cat = btn.getAttribute("data-act-cat");
        const varIdxRaw = btn.getAttribute("data-act-var");
        const target = ensureBattleTarget();
        const uid = tgt === "player" ? "player-v" : (target ? ("enemy-" + target.id) : null);
        document.getElementById("drawer-fx").classList.remove("open");
        window.renderApp();
        if (uid && window.ActionOverlays) {
          const opts = { duration: 500 };
          if (varIdxRaw !== null && varIdxRaw !== "") opts.variantIndex = parseInt(varIdxRaw, 10);
          window.ActionOverlays.trigger(uid, cat, opts);
        }
      };
    });

    const HUB_NAMES = ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica"];
    body.querySelectorAll("[data-hub-prev]").forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute("data-hub-prev"), 10) || 0;
        const cur = window.state;
        if (cur) {
          cur.hubs = HUB_NAMES.slice();
          cur.activeHub = HUB_NAMES[idx] || HUB_NAMES[0];
          cur.hubPicks = 3;
          cur.hubsUsed = [];
          cur.phase = "HUB";
          document.getElementById("drawer-fx").classList.remove("open");
          window.renderApp();
        }
      };
    });

    body.querySelectorAll("[data-fx-status]").forEach(btn => {
      btn.onclick = () => {
        const key = btn.getAttribute("data-fx-status");
        const target = ensureBattleTarget();
        if (target) {
          applyStatusToUnit(target, key, 2, false);
          document.getElementById("drawer-fx").classList.remove("open");
          window.renderApp();
        }
      };
    });

    body.querySelectorAll("[data-sh-mode]").forEach(btn => {
      btn.onclick = () => {
        window.weatheringOverride = {
          mode: btn.getAttribute("data-sh-mode"),
          animated: btn.getAttribute("data-sh-anim") === "1"
        };
        ensureBattleTarget();
        document.getElementById("drawer-fx").classList.remove("open");
        window.renderApp();
      };
    });

    document.getElementById("btnTestDamageWeather").onclick = () => {
      const target = ensureBattleTarget();
      window.weatheringOverride = { mode: "auto", animated: false };
      if (window.state) {
        const rwP = rollDamageWeather();
        window.state.weatheringStyle = rwP.style;
        window.state.weatheringSeed = rwP.seed;
        window.state.hp = Math.max(1, Math.floor(window.state.maxHp * 0.35));
      }
      if (target) {
        const rwE = rollDamageWeather();
        target.weatheringStyle = rwE.style;
        target.weatheringSeed = rwE.seed;
        target.hp = Math.max(1, Math.floor(target.maxHp * 0.35));
      }
      logMsg(">> ROLLED DAMAGE WEATHERING: V=" + window.state.weatheringStyle.toUpperCase() + " | ENEMY=" + (target ? target.weatheringStyle.toUpperCase() : "-"));
      document.getElementById("drawer-fx").classList.remove("open");
      window.renderApp();
    };

    body.querySelectorAll("[data-fx-hack]").forEach(btn => {
      btn.onclick = () => {
        const name = btn.getAttribute("data-fx-hack");
        const target = ensureBattleTarget();
        const fx = window.QUICK_HACK_FX && window.QUICK_HACK_FX[name];
        if (target && fx) {
          if (fx.status) applyStatusToUnit(target, fx.status, 2, false);
          if (window.SpriteAnim) window.SpriteAnim.triggerCast("enemy-" + target.id, fx.pattern, { duration: 1100 });
          logDaemonUpload(name, target.name);
          document.getElementById("drawer-fx").classList.remove("open");
          window.renderApp();
        }
      };
    });

    document.getElementById("btnFxStackDemo").onclick = () => {
      const target = ensureBattleTarget();
      if (target) {
        applyStatusToUnit(target, "BURN", 3, false);
        applyStatusToUnit(target, "SHOCK", 2, false);
        applyStatusToUnit(target, "BLEED", 2, false);
        document.getElementById("drawer-fx").classList.remove("open");
        window.renderApp();
      }
    };

    document.getElementById("btnFxKillDemo").onclick = () => {
      ensureBattleTarget();
      if (window.state && window.state.enemies && window.state.enemies.length > 1) {
        window.state.enemies[1].hp = 0;
      }
      document.getElementById("drawer-fx").classList.remove("open");
      window.renderApp();
    };

    document.getElementById("btnFxClear").onclick = () => {
      const target = ensureBattleTarget();
      if (target) {
        target.status = {}; target.statusAt = {};
        if (window.SpriteAnim) window.SpriteAnim.clearUnit("enemy-" + target.id);
        document.getElementById("drawer-fx").classList.remove("open");
        window.renderApp();
      }
    };

    document.getElementById("btnHeaderTearNow").onclick = () => {
      if (window.SpriteAnim) {
        window.SpriteAnim.triggerHeaderTear("header", 500);
        window.SpriteAnim.triggerHeaderTear("district", 500);
        window.SpriteAnim.triggerHeaderTear("victory-banner", 500);
        window.SpriteAnim.triggerHeaderTear("defeat-banner", 500);
      }
      document.getElementById("drawer-fx").classList.remove("open");
    };

    document.getElementById("btnVictoryPreview").onclick = () => {
      ensureBattleTarget();
      window.state.victory = {
        ed: 54,
        xp: 40,
        cards: REWARD_POOL.slice(0, 2),
        final: false
      };
      window.state.phase = "VICTORY_SCREEN";
      document.getElementById("drawer-fx").classList.remove("open");
      window.renderApp();
      if (window.SpriteAnim) window.SpriteAnim.triggerHeaderTear("victory-banner", 500);
    };

    document.getElementById("btnDefeatPreview").onclick = () => {
      window.state.phase = "FLATLINE";
      document.getElementById("drawer-fx").classList.remove("open");
      window.renderApp();
      if (window.SpriteAnim) window.SpriteAnim.triggerHeaderTear("defeat-banner", 500);
    };

    document.getElementById("btnDistWatson").onclick = () => {
      window.state.district = "Watson";
      document.getElementById("drawer-fx").classList.remove("open");
      window.renderApp();
    };
    document.getElementById("btnDistJapantown").onclick = () => {
      window.state.district = "Japantown";
      document.getElementById("drawer-fx").classList.remove("open");
      window.renderApp();
    };

    const clearStudioBtn = document.getElementById("btnClearStudio");
    if (clearStudioBtn) {
      clearStudioBtn.onclick = () => {
        if (window.clearStudioBridge) window.clearStudioBridge();
        document.getElementById("drawer-fx").classList.remove("open");
      };
    }
  }

  document.getElementById("btnView").onclick = () => {
    const p11 = document.getElementById("shell").classList.toggle("pixel11xl");
    document.getElementById("btnView").textContent = p11 ? "PIXEL 11 XL" : "FULL";
    setTimeout(refitAll, 40);
  };

  document.getElementById("btnCrt").onclick = () => {
    const on = document.body.classList.toggle("crt");
    document.getElementById("btnCrt").textContent = "CRT:" + (on ? "ON" : "OFF");
  };

  document.getElementById("btnDeck").onclick = () => {
    const st = window.state;
    if (!st) return;
    document.getElementById("deck-cnt").textContent = st.deck.length;
    document.getElementById("deck-grid").innerHTML = st.deck.map(c =>
      '<div class="card ' + c.type + '"><div class="card-hdr"><span>' + c.name + '</span><span class="ram-tag">' + c.cost + 'R</span></div><div style="font-size:9px;color:var(--muted);">' + c.desc + '</div></div>'
    ).join("");
    document.getElementById("drawer-deck").classList.add("open");
  };

  document.getElementById("btnCloseDeck").onclick = () => {
    document.getElementById("drawer-deck").classList.remove("open");
  };

  document.getElementById("btnFxLab").onclick = () => {
    buildFxLab();
    document.getElementById("drawer-fx").classList.add("open");
  };

  document.getElementById("btnCloseFx").onclick = () => {
    document.getElementById("drawer-fx").classList.remove("open");
  };

  document.getElementById("btnGlitch").onclick = () => {
    if (window.toggleGlitch) window.toggleGlitch();
  };

  document.getElementById("btnReset").onclick = () => {
    if (window.rebootToTitle) window.rebootToTitle();
  };

  window.addEventListener("resize", refitAll);
})();
