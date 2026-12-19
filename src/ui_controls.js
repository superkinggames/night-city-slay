// Night City Slay - Topbar, Deck Drawer & FX Lab Controls (src/ui_controls.js)
(function () {
  function refitAll() {
    if (window.fitArt) window.fitArt();
  }

  function ensureBattleTarget() {
    const st = window.state;
    if (!st) return null;
    if (st.phase !== "BATTLE") {
      if (st.phase === "TITLE") startRun("Corpo");
      if (window.state.phase === "BOARD") startQuest(0);
    }
    return window.state.enemies[window.state.targetIdx] || window.state.enemies[0] || null;
  }

  function buildFxLab() {
    const body = document.getElementById("fx-lab-body");
    if (!body) return;
    const statuses = Object.keys(window.STATUS_EFFECTS || {});
    const hacks = Object.keys(window.QUICK_HACK_FX || {});

    body.innerHTML =
      '<div style="font-size:9px;color:var(--muted);margin-bottom:6px;">Tap any Status or Quick Hack below to trigger its exact sheet animation on the active enemy sprite (auto-enters a test battle if needed).</div>' +
      '<div class="fx-section-title">1. STATUS EFFECTS (STACKABLE + 3-FRAME HUD INTRO)</div>' +
      '<div class="fx-btn-grid">' +
      statuses.map(k => '<button data-fx-status="' + k + '">' + k + '</button>').join("") +
      '<button id="btnFxStackDemo" class="primary">STACK: BURN+SHOCK+BLEED</button>' +
      '<button id="btnFxClear" class="danger">CLEAR STATUSES</button>' +
      '</div>' +
      '<div class="fx-section-title">2. ALL 17 QUICK HACK CAST ANIMATIONS</div>' +
      '<div class="fx-btn-grid">' +
      hacks.map(h => '<button data-fx-hack="' + h + '">' + h + '</button>').join("") +
      '</div>' +
      '<div class="fx-section-title">3. DISTRICT &amp; SCREEN HEADERS</div>' +
      '<div class="fx-btn-grid">' +
      '<button id="btnDistWatson">DISTRICT: WATSON</button>' +
      '<button id="btnDistJapantown">DISTRICT: JAPANTOWN</button>' +
      '<button id="btnTestCrit" class="primary">TEST CRIT</button>' +
      '</div>';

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

    document.getElementById("btnFxClear").onclick = () => {
      const target = ensureBattleTarget();
      if (target) {
        target.status = {}; target.statusAt = {};
        if (window.SpriteAnim) window.SpriteAnim.clearUnit("enemy-" + target.id);
        document.getElementById("drawer-fx").classList.remove("open");
        window.renderApp();
      }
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
    document.getElementById("btnTestCrit").onclick = () => {
      ensureBattleTarget();
      document.getElementById("drawer-fx").classList.remove("open");
      window.renderApp();
      if (window.fireVfx) window.fireVfx("enemy-vfx", "enemy-box", "crit", true);
    };
  }

  document.getElementById("btnView").onclick = () => {
    const p7 = document.getElementById("shell").classList.toggle("pixel7");
    document.getElementById("btnView").textContent = p7 ? "PIXEL 7" : "FULL";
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
    window.state = makeState("Corpo");
    if (window.renderApp) window.renderApp();
  };

  window.addEventListener("resize", refitAll);
})();
