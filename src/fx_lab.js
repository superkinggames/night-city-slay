// ============================================================================
// NIGHT CITY SLAY // EXPANDED FX, MUSIC, PROGRESSION & 8-BIT SFX LAB (src/fx_lab.js)
// Split out of src/ui_controls.js to prevent drift. Covers:
//   1. 5-Track 8-Bit Music Studio Test Deck (BGM Mute/Vol + Track Picker + Reactive FX)
//   2. Progression, Modals & Loot/Grace Testers (V Char Modal, Belt Inspect, XP/SC/Relic)
//   3. Directional MG/SMG Bullet Sweeps (ANM-069), Action Sprites & Shock Chain Arcs
//   4. Belt Consumables (ANM-049) & Enemy Intent AI (ANM-068)
//   5. Turn-Start Status Animations (ANM-044) & Luminance-Masked Weathering (ANM-057)
//   6. All 17 Quick Hack Cast Animations (+ 8-Bit SFX)
//   7. 8-Bit SFX Audition Pad & Hubs / Headers / Studio Bridge
// ============================================================================
window.FxLab = (function () {
  function ensureBattleTarget() {
    const st = window.state;
    if (!st) return null;
    if (st.phase !== "BATTLE") {
      if (st.phase === "TITLE" && typeof startRun === "function") {
        startRun(st.selectedLifepath || "Corpo");
      }
      if (window.state && window.state.phase !== "BATTLE") {
        if (!window.state.active && typeof startQuest === "function") startQuest(0);
        else window.state.phase = "BATTLE";
      }
    }
    return (window.state && window.state.enemies)
      ? (window.state.enemies[window.state.targetIdx] || window.state.enemies[0] || null)
      : null;
  }

  function closeDrawer() {
    const el = document.getElementById("drawer-fx");
    if (el) el.classList.remove("open");
  }

  function build() {
    const body = document.getElementById("fx-lab-body");
    if (!body) return;

    const statuses = Object.keys(window.STATUS_EFFECTS || {});
    const hacks = Object.keys(window.QUICK_HACK_FX || {});
    const shOv = window.weatheringOverride || { mode: "auto", animated: false };
    const studioCount = Object.keys(window.studioOverrides || {}).length;
    const st = window.state;
    const vStyle = st ? String(st.weatheringStyle || "wear").toUpperCase() : "WEAR";

    const beltNames = (window.NCS_CATALOG && window.NCS_CATALOG.listBeltItemNames)
      ? window.NCS_CATALOG.listBeltItemNames()
      : ["MaxDoc Mk.1", "Black Lace", "Frag Grenade", "EMP Grenade", "RAM Jolt"];

    const audioStatus = window.GameAudio ? window.GameAudio.getStatus() : { muted: false, masterVolume: 0.78, cueCount: 0 };
    const cueIds = window.GameAudio ? window.GameAudio.listCues() : [];
    const musStatus = window.GameMusic ? window.GameMusic.getStatus() : { muted: false, volume: 0.56, playing: false, currentFile: null };

    const trackButtons = [
      { label: "WATSON STATIC (108B)", file: "watson_static_108B_Fm_CAP8.json", mode: "explore" },
      { label: "ZERO-BREACH (136B)",   file: "zero-breach_136B_Gm_CAP8.json",   mode: "combat" },
      { label: "BLACKWALL SPIKE (145B)", file: "blackwall-spike_145B_Dm_CAP8.json", mode: "boss" },
      { label: "FRACTURED VICTORY (150B)", file: "fractured_victory_150B_Am_CAP8.json", mode: "victory" },
      { label: "STATIC DEFEAT (88B)",  file: "static_defeat_88B_Cm_CAP8.json",  mode: "flatline" }
    ];

    body.innerHTML =
      '<div style="font-size:9px;color:var(--muted);margin-bottom:6px;">' +
        "Test 5 Uploaded 8-Bit Music Tracks, CP2077 Leveling Modal, Belt Inspection (22x16), MG/SMG Bullet Sweeps (ANM-069), Turn-Start Statuses (ANM-044), Luminance-Masked Weathering (ANM-057), and " + audioStatus.cueCount + " SFX cues." +
      "</div>" +

      // SECTION 1: 5-TRACK 8-BIT MUSIC PLAYER
      '<div class="fx-section-title">1. 8-BIT SOUNDTRACK DECK (assets/audio/music/ • VOL: <span id="fxBgmVolLbl">' + Math.round(musStatus.volume * 100) + '%</span>)</div>' +
      '<div class="fx-audio-bar">' +
        '<button id="btnFxBgmMute" class="' + (musStatus.muted ? "danger" : "cyan-btn") + '">' + (musStatus.muted ? "BGM: MUTED" : "BGM: ON") + "</button>" +
        '<input id="rngFxBgmVol" type="range" min="0" max="100" step="2" value="' + Math.round(musStatus.volume * 100) + '" />' +
        '<button id="btnFxBgmSweep">NETHACK SWEEP</button>' +
        '<button id="btnFxBgmGlitch" class="danger">RELIC DETUNE</button>' +
        '<button id="btnFxBgmBridge" class="cyan-btn">SYNC STUDIO SONG</button>' +
      "</div>" +
      '<div class="fx-btn-grid">' +
        trackButtons.map(t => {
          const active = musStatus.currentFile === t.file && musStatus.playing;
          return '<button data-play-bgm="' + t.file + '" data-bgm-mode="' + t.mode + '" class="' + (active ? "primary" : "") + '">♪ ' + t.label + "</button>";
        }).join("") +
      "</div>" +

      // SECTION 2: LEVELING, MODALS & NEW BUILD MECHANICS
      '<div class="fx-section-title">2. V LEVELING MODAL, BELT INSPECT &amp; NEW MECHANICS</div>' +
      '<div class="fx-btn-grid">' +
        '<button id="btnFxOpenChar" class="primary">OPEN V CHAR &amp; LEVELING MODAL</button>' +
        '<button id="btnFxGrantXp" class="cyan-btn">+120 XP (LEVEL UP)</button>' +
        '<button id="btnFxGrantSc" class="cyan-btn">+120 STREET CRED</button>' +
        '<button id="btnFxGrantRelic" class="primary">+3 RELIC PTS</button>' +
        '<button id="btnFxInspectBelt" class="cyan-btn">LOAD &amp; INSPECT BELT ITEM</button>' +
        '<button id="btnFxTickerDemo">TEST BATTLE TICKER</button>' +
        '<button id="btnFxTurnStatusBurst" class="primary">FIRE TURN-START STATUSES (ANM-044)</button>' +
      "</div>" +

      // SECTION 3: ACTION SPRITES & DIRECTIONAL MG/SMG BULLET SWEEPS (ANM-069)
      '<div class="fx-section-title">3. ACTION SPRITES &amp; ANM-069 DIRECTIONAL BULLET SWEEPS</div>' +
      '<div class="fx-btn-grid">' +
        '<button data-sweep-tgt="enemy" data-sweep-dir="smg" class="primary">ENEMY: SMG SWEEP (SIDE-TO-SIDE)</button>' +
        '<button data-sweep-tgt="enemy" data-sweep-dir="heavy" class="danger">ENEMY: HEAVY MG SWEEP (UP-DOWN)</button>' +
        '<button data-sweep-tgt="player" data-sweep-dir="smg">V: SMG SWEEP</button>' +
        '<button data-sweep-tgt="player" data-sweep-dir="heavy">V: HEAVY MG SWEEP</button>' +
        '<button data-act-tgt="enemy" data-act-cat="bullet">ENEMY: BULLET</button>' +
        '<button data-act-tgt="enemy" data-act-cat="blood" class="danger">ENEMY: BLOOD</button>' +
        '<button data-act-tgt="enemy" data-act-cat="impact">ENEMY: IMPACT</button>' +
        '<button data-act-tgt="enemy" data-act-cat="shock" class="cyan-btn">ENEMY: SHOCK (3-6 SEQ)</button>' +
        '<button data-act-tgt="enemy" data-act-cat="explode" class="danger">ENEMY: EXPLODE</button>' +
        '<button data-act-tgt="enemy" data-act-cat="special" data-act-var="0" class="primary">80x22 COMIC 01</button>' +
        '<button data-act-tgt="enemy" data-act-cat="special" data-act-var="1" class="primary">80x22 COMIC 02</button>' +
        '<button data-arc-q="Common" class="cyan-btn">SHOCK ARC: COM</button>' +
        '<button data-arc-q="Rare" class="cyan-btn">SHOCK ARC: RARE</button>' +
        '<button data-arc-q="Iconic" class="primary">SHOCK ARC: ICONIC</button>' +
      "</div>" +

      // SECTION 4: BELT ITEMS (ANM-049) & ENEMY INTENT AI (ANM-068)
      '<div class="fx-section-title">4. BELT CONSUMABLES (ANM-049) &amp; ENEMY INTENT AI (ANM-068)</div>' +
      '<div class="fx-btn-grid">' +
        '<button id="btnFillTestBelt" class="primary">LOAD 4-ITEM TEST BELT</button>' +
        beltNames.map(n => '<button data-give-item="' + n.replace(/"/g, "&quot;") + '" class="cyan-btn">+ ' + n + "</button>").join("") +
      "</div>" +
      '<div class="fx-btn-grid" style="margin-top:4px;">' +
        '<button id="btnRerollIntents" class="primary">REROLL ENEMY INTENTS</button>' +
        '<button data-anm68="enemy_armor" data-vfx68="enemyArmor" data-sfx68="enemy_armor_up">ENEMY: [+ARMOR]</button>' +
        '<button data-anm68="enemy_heal" data-vfx68="enemyHeal" data-sfx68="enemy_heal">ENEMY: [+HP HEAL]</button>' +
        '<button data-anm68="enemy_buff" data-vfx68="enemyBuff" data-sfx68="enemy_buff">ENEMY: [▲BUFF]</button>' +
        '<button data-anm68="enemy_daemon" data-vfx68="enemyDaemon" data-sfx68="enemy_daemon_cast" class="danger">ENEMY: [HACK CAST]</button>' +
      "</div>" +

      // SECTION 5: STATUS EFFECTS & LUMINANCE-MASKED WEATHERING (ANM-057)
      '<div class="fx-section-title">5. STATUS EFFECTS (TURN-START) &amp; LUMINANCE-MASKED WEATHERING (V: ' + vStyle + " • MODE: " + String(shOv.mode).toUpperCase() + ")</div>" +
      '<div class="fx-btn-grid">' +
        statuses.map(k => '<button data-fx-status="' + k + '">' + k + "</button>").join("") +
        '<button id="btnFxStackDemo" class="primary">STACK: BURN+SHOCK+BLEED</button>' +
        '<button id="btnFxKillDemo" class="danger">TEST DEAD NAME SCROLL</button>' +
        '<button id="btnTestDamageWeather" class="cyan-btn">TEST DAMAGE (35% HP • MASKED)</button>' +
        '<button data-sh-mode="auto" data-sh-anim="0">AUTO HP</button>' +
        '<button data-sh-mode="grunge" data-sh-anim="0">GRUNGE</button>' +
        '<button data-sh-mode="wear" data-sh-anim="0">WEAR</button>' +
        '<button data-sh-mode="rust" data-sh-anim="0">RUST</button>' +
        '<button data-sh-mode="digicamo" data-sh-anim="1">DIGI CAMO</button>' +
        '<button data-sh-mode="urbancamo" data-sh-anim="1">URBAN CAMO</button>' +
        '<button id="btnFxClear" class="danger">CLEAR STATUSES</button>' +
      "</div>" +

      // SECTION 6: ALL 17 QUICK HACK CAST ANIMATIONS
      '<div class="fx-section-title">6. ALL 17 QUICK HACK CAST ANIMATIONS (+ 8-BIT SFX)</div>' +
      '<div class="fx-btn-grid">' +
        hacks.map(h => '<button data-fx-hack="' + h.replace(/"/g, "&quot;") + '">' + h + "</button>").join("") +
      "</div>" +

      // SECTION 7: 8-BIT AUDIO STUDIO SFX AUDITION PAD
      '<div class="fx-section-title">7. 8-BIT SFX AUDITION PAD (VOL: <span id="fxSfxVolLbl">' + Math.round(audioStatus.masterVolume * 100) + "%</span>)</div>" +
      '<div class="fx-audio-bar">' +
        '<button id="btnFxSfxMute" class="' + (audioStatus.muted ? "danger" : "cyan-btn") + '">' + (audioStatus.muted ? "SFX: MUTED" : "SFX: ACTIVE") + "</button>" +
        '<input id="rngFxSfxVol" type="range" min="0" max="100" step="2" value="' + Math.round(audioStatus.masterVolume * 100) + '" />' +
        '<button id="btnFxShock3Hop" class="primary">TEST 3-HOP SHOCK ARC</button>' +
        '<button id="btnFxReloadAudioBridge" class="cyan-btn">SYNC STUDIO SFX</button>' +
      "</div>" +
      '<div class="fx-btn-grid">' +
        cueIds.map(id => {
          const c = window.GameAudio.getCue(id);
          const lbl = id.replace(/^sfx_/, "").replace(/_/g, " ");
          return '<button data-play-cue="' + id + '" title="' + (c ? c.name : id) + '">▶ ' + lbl + "</button>";
        }).join("") +
      "</div>" +

      // SECTION 8: PORTRAITS, HUBS, HEADERS & STUDIO BRIDGE
      '<div class="fx-section-title">8. PORTRAITS, HUBS, HEADERS &amp; STUDIO BRIDGE</div>' +
      '<div class="fx-btn-grid">' +
        '<button id="btnTestLogoFlash" class="primary">REPLAY LOGO -&gt; PORTRAIT</button>' +
        '<button id="btnTestTitleBoot" class="primary">REPLAY TITLE BIOS BOOT</button>' +
        '<button data-hub-prev="0" class="cyan-btn">HUB: V&apos;S APT</button>' +
        '<button data-hub-prev="1" class="cyan-btn">HUB: VIKTOR</button>' +
        '<button data-hub-prev="2" class="cyan-btn">HUB: MISTY</button>' +
        '<button id="btnHeaderTearNow" class="cyan-btn">ALL HEADERS GLITCH TEAR</button>' +
        '<button id="btnVictoryPreview" class="primary">PREVIEW VICTORY (NORMAL)</button>' +
        '<button id="btnBossVictoryPreview" class="primary">PREVIEW BOSS VICTORY (ICONIC)</button>' +
        '<button id="btnDefeatPreview" class="danger">PREVIEW DEFEAT</button>' +
        '<button id="btnDistWatson">WATSON</button>' +
        '<button id="btnDistJapantown">JAPANTOWN</button>' +
        (studioCount > 0 ? '<button id="btnClearStudio" class="danger">CLEAR STUDIO OVERRIDE (' + studioCount + ")</button>" : "") +
      "</div>";

    bindEvents(body);
  }

  function bindEvents(body) {
    // 1. 8-Bit Music Deck
    const btnBgmMute = document.getElementById("btnFxBgmMute");
    if (btnBgmMute && window.GameMusic) {
      btnBgmMute.onclick = () => {
        const muted = window.GameMusic.toggleMute();
        btnBgmMute.textContent = muted ? "BGM: MUTED" : "BGM: ON";
        btnBgmMute.className = muted ? "danger" : "cyan-btn";
        const topBgm = document.getElementById("btnBgm");
        if (topBgm) {
          topBgm.textContent = muted ? "BGM:OFF" : "BGM:ON";
          topBgm.classList.toggle("danger", muted);
          topBgm.classList.toggle("cyan-btn", !muted);
        }
      };
    }

    const rngBgm = document.getElementById("rngFxBgmVol");
    const bgmLbl = document.getElementById("fxBgmVolLbl");
    if (rngBgm && window.GameMusic) {
      rngBgm.oninput = () => {
        const pct = parseInt(rngBgm.value, 10) || 0;
        window.GameMusic.setVolume(pct / 100);
        if (bgmLbl) bgmLbl.textContent = pct + "%";
      };
    }

    const btnSweep = document.getElementById("btnFxBgmSweep");
    if (btnSweep && window.GameMusic) btnSweep.onclick = () => window.GameMusic.triggerNetHackSweep();
    const btnGlitchBgm = document.getElementById("btnFxBgmGlitch");
    if (btnGlitchBgm && window.GameMusic) btnGlitchBgm.onclick = () => window.GameMusic.triggerRelicGlitch(1200);
    const btnBgmBridge = document.getElementById("btnFxBgmBridge");
    if (btnBgmBridge && window.GameMusic) btnBgmBridge.onclick = () => { window.GameMusic.checkLiveBridge(); build(); };

    body.querySelectorAll("[data-play-bgm]").forEach(btn => {
      btn.onclick = () => {
        if (!window.GameMusic) return;
        if (window.GameMusic.getStatus().muted) window.GameMusic.setMuted(false);
        window.GameMusic.playFile(btn.getAttribute("data-play-bgm"), btn.getAttribute("data-bgm-mode") || "combat").then(() => build());
      };
    });

    // 2. Progression & Modals
    const btnOpenChar = document.getElementById("btnFxOpenChar");
    if (btnOpenChar) {
      btnOpenChar.onclick = () => {
        closeDrawer();
        if (window.Modals) window.Modals.openCharModal("overview");
      };
    }

    const btnGrantXp = document.getElementById("btnFxGrantXp");
    if (btnGrantXp) {
      btnGrantXp.onclick = () => {
        if (window.state && window.Progression) {
          window.Progression.awardXp(window.state, 120, window.logMsg);
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnGrantSc = document.getElementById("btnFxGrantSc");
    if (btnGrantSc) {
      btnGrantSc.onclick = () => {
        if (window.state && window.Progression) {
          window.Progression.awardStreetCred(window.state, 120, window.logMsg);
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnGrantRelic = document.getElementById("btnFxGrantRelic");
    if (btnGrantRelic) {
      btnGrantRelic.onclick = () => {
        if (window.state && window.Progression) {
          window.Progression.awardRelicPoints(window.state, 3, window.logMsg);
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnInspectBelt = document.getElementById("btnFxInspectBelt");
    if (btnInspectBelt) {
      btnInspectBelt.onclick = () => {
        ensureBattleTarget();
        if (!window.state.belt[0]) window.state.belt[0] = "MaxDoc Mk.1";
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (window.Modals) window.Modals.openBeltItem(0);
      };
    }

    const btnTicker = document.getElementById("btnFxTickerDemo");
    if (btnTicker) {
      btnTicker.onclick = () => {
        ensureBattleTarget();
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (window.startBattleTicker) window.startBattleTicker("[>..] BREACH_TEST // DYNAMIC TELEMETRY ONLINE", "yellow");
      };
    }

    const btnTurnSt = document.getElementById("btnFxTurnStatusBurst");
    if (btnTurnSt) {
      btnTurnSt.onclick = () => {
        const target = ensureBattleTarget();
        closeDrawer();
        if (target && window.SpriteAnim) {
          if (!Object.keys(target.status || {}).length && typeof applyStatusToUnit === "function") {
            applyStatusToUnit(target, "BURN", 2, false);
            applyStatusToUnit(target, "SHOCK", 2, false);
          }
          window.SpriteAnim.triggerTurnStartStatuses("enemy-" + target.id, target.status);
          if (window.renderApp) window.renderApp();
        }
      };
    }

    // 3. Directional MG/SMG Sweeps & Action Sprites
    body.querySelectorAll("[data-sweep-dir]").forEach(btn => {
      btn.onclick = () => {
        const tgt = btn.getAttribute("data-sweep-tgt");
        const dir = btn.getAttribute("data-sweep-dir");
        const target = ensureBattleTarget();
        const uid = tgt === "player" ? "player-v" : (target ? ("enemy-" + target.id) : null);
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (uid && window.ActionOverlays) {
          window.ActionOverlays.triggerBulletSweep(uid, dir, { count: 4 });
          if (window.GameAudio) window.GameAudio.playEvent("weapon_smg");
        }
      };
    });

    body.querySelectorAll("[data-act-cat]").forEach(btn => {
      btn.onclick = () => {
        const tgt = btn.getAttribute("data-act-tgt");
        const cat = btn.getAttribute("data-act-cat");
        const varIdxRaw = btn.getAttribute("data-act-var");
        const target = ensureBattleTarget();
        const uid = tgt === "player" ? "player-v" : (target ? ("enemy-" + target.id) : null);
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (uid && window.ActionOverlays) {
          const opts = { duration: 500 };
          if (varIdxRaw !== null && varIdxRaw !== "") opts.variantIndex = parseInt(varIdxRaw, 10);
          window.ActionOverlays.trigger(uid, cat, opts);
        }
      };
    });

    body.querySelectorAll("[data-arc-q]").forEach(btn => {
      btn.onclick = () => {
        const qual = btn.getAttribute("data-arc-q");
        const target = ensureBattleTarget();
        closeDrawer();
        if (target) {
          if (typeof applyStatusToUnit === "function") applyStatusToUnit(target, "SHOCK", 2, false);
          if (window.ActionOverlays) window.ActionOverlays.trigger("enemy-" + target.id, "shock", { duration: 500 });
          if (window.GameAudio) window.GameAudio.playEvent("hack_short_circuit");
          if (typeof tryShockChainArc === "function") tryShockChainArc(target, 10, 2, qual, true);
          if (window.renderApp) window.renderApp();
        }
      };
    });

    // 4. Belt Items & Enemy Intent AI
    const btnFillBelt = document.getElementById("btnFillTestBelt");
    if (btnFillBelt) {
      btnFillBelt.onclick = () => {
        ensureBattleTarget();
        window.state.belt[0] = "MaxDoc Mk.1";
        window.state.belt[1] = "Black Lace";
        window.state.belt[2] = "Frag Grenade";
        window.state.belt[3] = "RAM Jolt";
        if (typeof logMsg === "function") logMsg(">> FX LAB: Loaded 4 test consumables into Belt (tap any slot to inspect).");
        if (window.GameAudio) window.GameAudio.playEvent("ui_select");
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    body.querySelectorAll("[data-give-item]").forEach(btn => {
      btn.onclick = () => {
        const itemName = btn.getAttribute("data-give-item");
        ensureBattleTarget();
        if (window.BeltItems) {
          const slot = window.BeltItems.addToBelt(window.state, itemName, window.logMsg);
          if (slot === -1) {
            window.state.belt[window.state.belt.length - 1] = itemName;
            if (typeof logMsg === "function") logMsg(">> FX LAB: Replaced last Belt slot with " + itemName);
          }
        }
        if (window.GameAudio) window.GameAudio.playEvent("ui_select");
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    });

    const btnReroll = document.getElementById("btnRerollIntents");
    if (btnReroll) {
      btnReroll.onclick = () => {
        ensureBattleTarget();
        if (window.EnemyAI && window.state && window.state.enemies) {
          window.state.enemies.forEach(e => { if (e.hp > 0) window.EnemyAI.rollNextIntent(e); });
          if (typeof logMsg === "function") logMsg(">> FX LAB: Rerolled weighted enemy intents.");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    body.querySelectorAll("[data-anm68]").forEach(btn => {
      btn.onclick = () => {
        const pat = btn.getAttribute("data-anm68");
        const vfx = btn.getAttribute("data-vfx68");
        const sfx = btn.getAttribute("data-sfx68");
        const target = ensureBattleTarget();
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (target) {
          if (window.SpriteAnim) window.SpriteAnim.triggerCast("enemy-" + target.id, pat, { duration: 900, cryptic: pat === "enemy_daemon" });
          if (window.fireVfx && vfx) window.fireVfx("enemy-vfx", "enemy-box", vfx, false);
          if (window.GameAudio && sfx) window.GameAudio.playEvent(sfx);
        }
      };
    });

    // 5. Status Effects & Weathering
    body.querySelectorAll("[data-fx-status]").forEach(btn => {
      btn.onclick = () => {
        const key = btn.getAttribute("data-fx-status");
        const target = ensureBattleTarget();
        if (target && typeof applyStatusToUnit === "function") {
          applyStatusToUnit(target, key, 2, false);
          closeDrawer();
          if (window.renderApp) window.renderApp();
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
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    });

    const btnDmgWeather = document.getElementById("btnTestDamageWeather");
    if (btnDmgWeather) {
      btnDmgWeather.onclick = () => {
        const target = ensureBattleTarget();
        window.weatheringOverride = { mode: "auto", animated: false };
        if (window.state && typeof rollDamageWeather === "function") {
          const rwP = rollDamageWeather();
          window.state.weatheringStyle = rwP.style;
          window.state.weatheringSeed = rwP.seed;
          window.state.hp = Math.max(1, Math.floor(window.state.maxHp * 0.35));
        }
        if (target && typeof rollDamageWeather === "function") {
          const rwE = rollDamageWeather();
          target.weatheringStyle = rwE.style;
          target.weatheringSeed = rwE.seed;
          target.hp = Math.max(1, Math.floor(target.maxHp * 0.35));
        }
        if (typeof logMsg === "function") {
          logMsg(">> LUMINANCE-MASKED DAMAGE WEATHERING: V=" + window.state.weatheringStyle.toUpperCase() + " | ENEMY=" + (target ? target.weatheringStyle.toUpperCase() : "-"));
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnStack = document.getElementById("btnFxStackDemo");
    if (btnStack) {
      btnStack.onclick = () => {
        const target = ensureBattleTarget();
        if (target && typeof applyStatusToUnit === "function") {
          applyStatusToUnit(target, "BURN", 3, false);
          applyStatusToUnit(target, "SHOCK", 2, false);
          applyStatusToUnit(target, "BLEED", 2, false);
          closeDrawer();
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnKill = document.getElementById("btnFxKillDemo");
    if (btnKill) {
      btnKill.onclick = () => {
        ensureBattleTarget();
        if (window.state && window.state.enemies && window.state.enemies.length > 1) {
          window.state.enemies[1].hp = 0;
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnClear = document.getElementById("btnFxClear");
    if (btnClear) {
      btnClear.onclick = () => {
        const target = ensureBattleTarget();
        if (target) {
          target.status = {};
          target.statusAt = {};
          if (window.SpriteAnim) window.SpriteAnim.clearUnit("enemy-" + target.id);
          closeDrawer();
          if (window.renderApp) window.renderApp();
        }
      };
    }

    // 6. All 17 Quick Hacks
    body.querySelectorAll("[data-fx-hack]").forEach(btn => {
      btn.onclick = () => {
        const name = btn.getAttribute("data-fx-hack");
        const target = ensureBattleTarget();
        const fx = window.QUICK_HACK_FX && window.QUICK_HACK_FX[name];
        if (target && fx) {
          if (fx.status && typeof applyStatusToUnit === "function") applyStatusToUnit(target, fx.status, 2, false);
          if (window.SpriteAnim) window.SpriteAnim.triggerCast("enemy-" + target.id, fx.pattern, { duration: 1100 });
          if (window.GameAudio) window.GameAudio.playQuickHack(name);
          if (window.GameMusic) window.GameMusic.triggerNetHackSweep();
          if (typeof logDaemonUpload === "function") logDaemonUpload(name, target.name);
          closeDrawer();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    // 7. 8-Bit SFX Audition Pad
    const btnMute = document.getElementById("btnFxSfxMute");
    if (btnMute && window.GameAudio) {
      btnMute.onclick = () => {
        const muted = window.GameAudio.toggleMute();
        btnMute.textContent = muted ? "SFX: MUTED" : "SFX: ACTIVE";
        btnMute.className = muted ? "danger" : "cyan-btn";
        const topBtn = document.getElementById("btnSfx");
        if (topBtn) {
          topBtn.textContent = muted ? "SFX:OFF" : "SFX:ON";
          topBtn.classList.toggle("danger", muted);
        }
      };
    }

    const rngVol = document.getElementById("rngFxSfxVol");
    const volLbl = document.getElementById("fxSfxVolLbl");
    if (rngVol && window.GameAudio) {
      rngVol.oninput = () => {
        const pct = parseInt(rngVol.value, 10) || 0;
        window.GameAudio.setMasterVolume(pct / 100);
        if (volLbl) volLbl.textContent = pct + "%";
      };
    }

    const btn3Hop = document.getElementById("btnFxShock3Hop");
    if (btn3Hop && window.GameAudio) {
      btn3Hop.onclick = () => {
        for (let hop = 0; hop < 3; hop++) {
          window.GameAudio.playEvent("hack_shock_arc", { chainHop: hop, delaySec: hop * 0.11 });
        }
      };
    }

    const btnBridge = document.getElementById("btnFxReloadAudioBridge");
    if (btnBridge && window.GameAudio) {
      btnBridge.onclick = () => {
        const n = window.GameAudio.reloadBridge();
        if (typeof logMsg === "function") {
          logMsg(n > 0 ? (">> AUDIO BRIDGE: Synced " + n + " Studio cue(s).") : ">> AUDIO BRIDGE: No live Studio SFX payload found.");
        }
        build();
      };
    }

    body.querySelectorAll("[data-play-cue]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-play-cue");
        if (window.GameAudio) window.GameAudio.playCue(id);
      };
    });

    // 8. Portraits, Hubs, Headers & Studio Bridge
    const btnLogo = document.getElementById("btnTestLogoFlash");
    if (btnLogo) {
      btnLogo.onclick = () => {
        ensureBattleTarget();
        window.state.battleIntroUntil = performance.now() + (500 + Math.floor(Math.random() * 301));
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnBoot = document.getElementById("btnTestTitleBoot");
    if (btnBoot) {
      btnBoot.onclick = () => {
        closeDrawer();
        if (window.rebootToTitle) window.rebootToTitle();
      };
    }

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
          closeDrawer();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    const btnTear = document.getElementById("btnHeaderTearNow");
    if (btnTear) {
      btnTear.onclick = () => {
        if (window.SpriteAnim) {
          window.SpriteAnim.triggerHeaderTear("header", 500);
          window.SpriteAnim.triggerHeaderTear("district", 500);
          window.SpriteAnim.triggerHeaderTear("victory-banner", 500);
          window.SpriteAnim.triggerHeaderTear("defeat-banner", 500);
        }
        if (window.GameAudio) window.GameAudio.playEvent("relic_glitch", { gainScale: 0.75 });
        closeDrawer();
      };
    }

    const btnVic = document.getElementById("btnVictoryPreview");
    if (btnVic) {
      btnVic.onclick = () => {
        ensureBattleTarget();
        const pool = (window.NCS_CATALOG && window.NCS_CATALOG.getDraftPool)
          ? window.NCS_CATALOG.getDraftPool(false, false)
          : [];
        window.state.victory = { ed: 54, xp: 40, scXp: 24, allowIconic: false, cards: pool.slice(0, 3), final: false };
        window.state.phase = "VICTORY_SCREEN";
        if (window.GameAudio) window.GameAudio.playEvent("victory");
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (window.SpriteAnim) window.SpriteAnim.triggerHeaderTear("victory-banner", 500);
      };
    }

    const btnBossVic = document.getElementById("btnBossVictoryPreview");
    if (btnBossVic) {
      btnBossVic.onclick = () => {
        ensureBattleTarget();
        const pool = (window.NCS_CATALOG && window.NCS_CATALOG.getDraftPool)
          ? window.NCS_CATALOG.getDraftPool(true, true)
          : [];
        const iconics = pool.filter(c => c.quality === "Iconic");
        window.state.victory = { ed: 180, xp: 140, scXp: 140, allowIconic: true, cards: (iconics.length >= 3 ? iconics : pool).slice(0, 3), final: false };
        window.state.phase = "VICTORY_SCREEN";
        if (window.GameAudio) window.GameAudio.playEvent("victory");
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (window.SpriteAnim) window.SpriteAnim.triggerHeaderTear("victory-banner", 500);
      };
    }

    const btnDef = document.getElementById("btnDefeatPreview");
    if (btnDef) {
      btnDef.onclick = () => {
        window.state.phase = "FLATLINE";
        if (window.GameAudio) window.GameAudio.playEvent("flatline");
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (window.SpriteAnim) window.SpriteAnim.triggerHeaderTear("defeat-banner", 500);
      };
    }

    const btnWat = document.getElementById("btnDistWatson");
    if (btnWat) btnWat.onclick = () => { window.state.district = "Watson"; closeDrawer(); if (window.renderApp) window.renderApp(); };
    const btnJap = document.getElementById("btnDistJapantown");
    if (btnJap) btnJap.onclick = () => { window.state.district = "Japantown"; closeDrawer(); if (window.renderApp) window.renderApp(); };

    const clearStudioBtn = document.getElementById("btnClearStudio");
    if (clearStudioBtn) {
      clearStudioBtn.onclick = () => {
        if (window.clearStudioBridge) window.clearStudioBridge();
        closeDrawer();
      };
    }
  }

  return {
    build: build,
    ensureBattleTarget: ensureBattleTarget
  };
})();
