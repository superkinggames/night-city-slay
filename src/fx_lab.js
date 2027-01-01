// ============================================================================
// NIGHT CITY SLAY // EXPANDED FX, 7-TRACK MUSIC & PLAYTEST LAB (src/fx_lab.js)
// Covers all 7 uploaded 8-bit tracks, Interactive Hubs (Viktor's / Misty's /
// Apartment), Level-Up V Avatar Pulse (ANM-071), Machine Immunity (BLEED /
// CONTAGION), Quality-Scaled Sweep Cleave (ANM-069), Strictly Static Damage
// Wear (ANM-057), Belt Item 22x16 Inspection, 17 Quick Hacks, and 8-bit SFX.
// ============================================================================
window.FxLab = (function () {
  function ensureBattleTarget() {
    const st = window.state;
    if (!st) return null;
    if (st.phase !== "BATTLE") {
      if ((st.phase === "SPLASH" || st.phase === "TITLE") && typeof startRun === "function") {
        startRun(st.selectedLifepath || "Corpo", { skipActSplash: true });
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
    const musStatus = window.GameMusic ? window.GameMusic.getStatus() : { muted: false, volume: 0.56, playing: false, currentFile: null, procMode: "hybrid", isProcedural: false, procSeed: null, lockedSeed: null };
    const procMode = musStatus.procMode || "hybrid";
    const genreFiles = (window.MusicProc && typeof window.MusicProc.listGenreFiles === "function") ? window.MusicProc.listGenreFiles() : [];

    const trackButtons = [
      { label: "WATSON STATIC (108B)",     file: "watson_static_108B_Fm_CAP8.json",     mode: "explore" },
      { label: "SANDEVISTAN BURN (99B)",   file: "sandevistan-burn_99B_Cm_CAP8.json",   mode: "explore" },
      { label: "ZERO-BREACH (136B)",       file: "zero-breach_136B_Gm_CAP8.json",       mode: "combat" },
      { label: "TYGER-CHROME (122B)",      file: "tyger-chrome_122B_Dm_CAP8.json",      mode: "combat" },
      { label: "JAPANTOWN RAID (155B)",    file: "japantown-raid_155B_Em_CAP8.json",    mode: "combat" },
      { label: "ARASAKA ECHO (88B)",       file: "arasaka-echo_88B_Bm_CAP8.json",       mode: "combat" },
      { label: "BLACKWALL SPIKE (145B)",   file: "blackwall-spike_145B_Dm_CAP8.json",   mode: "boss" },
      { label: "NEON VICTORY (136B)",      file: "neon-victory_136B_Em_CAP8.json",      mode: "victory" },
      { label: "STATIC DEFEAT (88B)",      file: "static_defeat_88B_Cm_CAP8.json",      mode: "flatline" }
    ];

    body.innerHTML =
      '<div style="font-size:9px;color:var(--muted);margin-bottom:6px;">' +
        "Test all 9 curated tracks + 20 procedural banks, Interactive Hubs (118 Cyberware + 38 Tarot sprites), Machine Immunity, Quality-Scaled Sweep Cleave (ANM-069), Static Portrait Wear (ANM-057), Level-Up Pulse (ANM-071), and " + audioStatus.cueCount + " SFX cues." +
      "</div>" +

      // SECTION 1: 7-TRACK 8-BIT SOUNDTRACK DECK
      '<div class="fx-section-title">1. 9-TRACK 8-BIT SOUNDTRACK DECK (VOL: <span id="fxBgmVolLbl">' + Math.round(musStatus.volume * 100) + '%</span>)</div>' +
      '<div class="fx-audio-bar">' +
        '<button id="btnFxBgmMute" class="' + (musStatus.muted ? "danger" : "cyan-btn") + '">' + (musStatus.muted ? "BGM: MUTED" : "BGM: ON") + "</button>" +
        '<input id="rngFxBgmVol" type="range" min="0" max="100" step="2" value="' + Math.round(musStatus.volume * 100) + '" />' +
        '<button id="btnFxBgmSweep">NETHACK SWEEP</button>' +
        '<button id="btnFxBgmGlitch" class="danger">RELIC DETUNE</button>' +
        '<button id="btnFxBgmBitcrush" class="danger">LOW-HP BITCRUSH</button>' +
        '<button id="btnFxBgmBridge" class="cyan-btn">SYNC STUDIO SONG</button>' +
      "</div>" +
      '<div class="fx-btn-grid">' +
        trackButtons.map(t => {
          const active = musStatus.currentFile === t.file && musStatus.playing;
          return '<button data-play-bgm="' + t.file + '" data-bgm-mode="' + t.mode + '" class="' + (active ? "primary" : "") + '">♪ ' + t.label + "</button>";
        }).join("") +
      "</div>" +

      // SECTION 1B: LIVE PROCEDURAL MUSIC ENGINE (MusicProc + GameMusic)
      '<div class="fx-section-title">1B. LIVE PROCEDURAL MUSIC ENGINE (MODE: ' + String(procMode).toUpperCase() + (musStatus.procSeed ? (" • SEED #" + musStatus.procSeed) : "") + ")</div>" +
      '<div class="fx-audio-bar">' +
        '<button data-proc-mode="hybrid" class="' + (procMode === "hybrid" ? "primary" : "") + '">HYBRID</button>' +
        '<button data-proc-mode="proc" class="' + (procMode === "proc" ? "primary" : "") + '">PROC ONLY</button>' +
        '<button data-proc-mode="curated" class="' + (procMode === "curated" ? "primary" : "") + '">CURATED</button>' +
        '<button id="btnFxProcReroll" class="cyan-btn">↻ REROLL</button>' +
        '<button id="btnFxProcLockSeed" class="' + (musStatus.lockedSeed != null ? "primary" : "") + '">' + (musStatus.lockedSeed != null ? ("🔒 SEED #" + musStatus.lockedSeed) : "🔓 LOCK SEED") + "</button>" +
        '<button id="btnFxProcExport" class="primary" ' + (musStatus.isProcedural ? "" : "disabled") + '>EXPORT .JSON</button>' +
      "</div>" +
      '<div class="fx-btn-grid">' +
        genreFiles.map(g => '<button data-proc-genre="' + g.file + '">🎲 ' + g.label + "</button>").join("") +
      "</div>" +

      // SECTION 2: PLAYTEST FIX VERIFICATION & PROGRESSION
      '<div class="fx-section-title">2. PLAYTEST FIXES, PROGRESSION &amp; MODALS</div>' +
      '<div class="fx-btn-grid">' +
        '<button id="btnFxOpenChar" class="primary">OPEN V CHAR MODAL</button>' +
        '<button id="btnFxOpenCw" class="primary">OPEN 2.0+ CYBERWARE SCREEN</button>' +
        '<button id="btnFxToggleRelic" class="cyan-btn">TOGGLE POST-HEIST RELIC</button>' +
        '<button id="btnFxToggleIntents" class="danger">TOGGLE OBSCURED INTENTS</button>' +
        '<button id="btnFxGrantXp" class="cyan-btn">+120 XP (LVL UP + PULSE)</button>' +
        '<button id="btnFxGrantSc" class="cyan-btn">+120 STREET CRED</button>' +
        '<button id="btnFxGrantRelic" class="primary">+3 RELIC PTS</button>' +
        '<button id="btnFxGrantEddies" class="primary">+E$500 (SHOP FUNDS)</button>' +
        '<button id="btnFxInspectBelt" class="cyan-btn">INSPECT BELT (22x16 ART)</button>' +
        '<button id="btnFxTestMechImm" class="danger">SPAWN MECH &amp; TEST BLD/CTG IMMUNITY</button>' +
        '<button id="btnFxOpenVeh" class="primary">OPEN VEHICLE TAB (80x22)</button>' +
        '<button id="btnFxGiveFenrir" class="primary">ADD FENRIR (BOTTOM-UP SWEEP)</button>' +
        '<button id="btnFxGiveShotgun" class="primary">ADD TACTICIAN SHOTGUN (±1 BLAST)</button>' +
        '<button id="btnFxBgHackSurge" class="cyan-btn">BG: QUICK HACK SURGE (ANM-078)</button>' +
        '<button id="btnFxBgDmgGlitch" class="danger">BG: V DAMAGE GLITCH (ANM-079)</button>' +
        '<button id="btnFxPreviewSplash" class="cyan-btn">PREVIEW 80x86 SPLASH</button>' +
        '<button data-act-splash="1" class="cyan-btn">ACT 1 SPLASH (LIGHT GLITCH)</button>' +
        '<button data-act-splash="2" class="primary">ACT 2 SPLASH (MED GLITCH)</button>' +
        '<button data-act-splash="3" class="danger">ACT 3 SPLASH (HEAVY GLITCH)</button>' +
        '<button id="btnFxJumpAct2" class="primary">JUMP TO ACT 2 (OPEN NIGHT CITY)</button>' +
        '<button id="btnFxJumpAct3" class="primary">JUMP TO ACT 3 (DOGTOWN + ARASAKA)</button>' +
        '<button id="btnFxGiveRasetsu" class="primary">+ TSUNAMI RASETSU (TWIN-PIERCE)</button>' +
        '<button id="btnFxAddHeat" class="danger">+1 HEAT ★ (WANTED)</button>' +
        '<button id="btnFxResetHeat" class="cyan-btn">RESET HEAT (0★)</button>' +
        '<button id="btnFxAddDepth" class="cyan-btn">+1 ACT DEPTH (GIG)</button>' +
        '<button id="btnFxTurnStatusBurst">FIRE TURN-START STATUSES (ANM-044)</button>' +
        '<button id="btnFxGrantTarot" class="primary">+ RANDOM TAROT (38 POOL)</button>' +
        '<button id="btnFxTestCritDelay" class="primary">TEST CRIT DELAY SFX</button>' +
        '<button id="btnFxTestHandPulse" class="cyan-btn">TEST HAND BUFF PULSE</button>' +
        '<button id="btnFxTestRowSweep" class="danger">TEST ALL-ROW SWEEP FX</button>' +
        '<button id="btnFxGive5Hacks" class="cyan-btn">ADD 5 NEW QUICK HACKS (17/17)</button>' +
        '<button id="btnFxGiveExtWpn" class="primary">+ RANDOM EXTENDED WEAPON (172)</button>' +
        '<button id="btnFxTestCardModal" class="cyan-btn">TEST CARD DETAIL MODAL</button>' +
        '<button id="btnFxTestStatusModal" class="cyan-btn">TEST STATUS TOOLTIP MODAL</button>' +
        '<button id="btnFxRerollOrigin" class="primary">🎲 REROLL NEW RUN ORIGIN</button>' +
        '<button id="btnFxGiveEpicCloth" class="cyan-btn">+ RANDOM EPIC CLOTHING (28)</button>' +
        '<button id="btnFxGiveEpicHack" class="cyan-btn">+ RANDOM EPIC QUICK HACK (17)</button>' +
      "</div>" +

      // SECTION 3: ACTION SPRITES & DIRECTIONAL MG/SMG SWEEPS (ANM-069)
      '<div class="fx-section-title">3. ACTION SPRITES &amp; ANM-069 DIRECTIONAL BULLET SWEEPS</div>' +
      '<div class="fx-btn-grid">' +
        '<button data-sweep-tgt="enemy" data-sweep-dir="smg" class="primary">ENEMY: SMG SWEEP (SIDE-TO-SIDE)</button>' +
        '<button data-sweep-tgt="enemy" data-sweep-dir="heavy" class="danger">ENEMY: HEAVY MG SWEEP (UP-DOWN)</button>' +
        '<button id="btnFxShotgunCircle" class="primary">ENEMY: SHOTGUN BUCKSHOT CIRCLE</button>' +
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
      '<div class="fx-section-title">4. BELT CONSUMABLES (assets/items/) &amp; ENEMY INTENT AI (ANM-068)</div>' +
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

      // SECTION 5: STRICTLY STATIC HP DAMAGE WEAR (ANM-057) & STATUSES
      '<div class="fx-section-title">5. STATIC HP DAMAGE WEAR (V: ' + vStyle + " • MODE: " + String(shOv.mode).toUpperCase() + ") &amp; STATUSES</div>" +
      '<div class="fx-btn-grid">' +
        statuses.map(k => '<button data-fx-status="' + k + '">' + k + "</button>").join("") +
        '<button id="btnDmgStatic60" class="cyan-btn">DAMAGE 60% HP (STATIC)</button>' +
        '<button id="btnDmgStatic35" class="cyan-btn">DAMAGE 35% HP (STATIC)</button>' +
        '<button id="btnDmgStatic15" class="danger">DAMAGE 15% HP (STATIC)</button>' +
        '<button data-sh-mode="auto" data-sh-anim="0">AUTO HP</button>' +
        '<button data-sh-mode="grunge" data-sh-anim="0">GRUNGE</button>' +
        '<button data-sh-mode="wear" data-sh-anim="0">WEAR</button>' +
        '<button data-sh-mode="rust" data-sh-anim="0">RUST (STATIC)</button>' +
        '<button data-sh-mode="digicamo" data-sh-anim="1">DIGI CAMO</button>' +
        '<button data-sh-mode="urbancamo" data-sh-anim="1">URBAN CAMO</button>' +
        '<button id="btnFxKillDemo" class="danger">TEST DEAD NAME SCROLL</button>' +
        '<button id="btnFxClear" class="danger">CLEAR STATUSES</button>' +
      "</div>" +

      // SECTION 6: ALL 17 QUICK HACKS
      '<div class="fx-section-title">6. ALL 17 QUICK HACK CAST ANIMATIONS (+ 8-BIT SFX)</div>' +
      '<div class="fx-btn-grid">' +
        hacks.map(h => '<button data-fx-hack="' + h.replace(/"/g, "&quot;") + '">' + h + "</button>").join("") +
      "</div>" +

      // SECTION 7: 8-BIT SFX AUDITION PAD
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

      // SECTION 8: INTERACTIVE HUB SHOPS, VICTORY, DEFEAT & STUDIO BRIDGE
      '<div class="fx-section-title">8. INTERACTIVE HUB SHOPS, VICTORY, PORTRAITS &amp; BRIDGE</div>' +
      '<div class="fx-btn-grid">' +
        '<button data-hub-enter="V\'s Apartment" class="cyan-btn">ENTER: V&apos;S APARTMENT</button>' +
        '<button data-hub-enter="Viktor\'s Clinic" class="primary">ENTER: VIKTOR&apos;S CLINIC (118 CW)</button>' +
        '<button data-hub-enter="Misty\'s Esoterica" class="primary">ENTER: MISTY&apos;S ESOTERICA (38 TAROT)</button>' +
        '<button data-hub-enter="The Garage" class="primary">ENTER: THE GARAGE (22 VEHICLES)</button>' +
        '<button data-hub-enter="Sunset Motel" class="primary">ENTER: SUNSET MOTEL (ACT 2 GUN STORE)</button>' +
        '<button data-hub-enter="Afterlife" class="primary">ENTER: AFTERLIFE (ACT 3 HQ)</button>' +
        '<button data-hub-enter="Embers" class="primary">ENTER: EMBERS (FINALE PREP)</button>' +
        '<button data-hub-enter="Dogtown Black Market" class="primary">ENTER: DOGTOWN BLACK MARKET</button>' +
        '<button data-hub-enter="Dogtown Stadium" class="cyan-btn">ENTER: DOGTOWN STADIUM</button>' +
        '<button id="btnTestLogoFlash">REPLAY LOGO -&gt; PORTRAIT</button>' +
        '<button id="btnTestTitleBoot">REPLAY TITLE BIOS BOOT</button>' +
        '<button id="btnHeaderTearNow" class="cyan-btn">ALL HEADERS GLITCH TEAR</button>' +
        '<button id="btnVictoryPreview" class="primary">PREVIEW NORMAL VICTORY</button>' +
        '<button id="btnBossVictoryPreview" class="primary">PREVIEW BOSS VICTORY + TAROT</button>' +
        '<button id="btnDefeatPreview" class="danger">PREVIEW DEFEAT</button>' +
        '<button id="btnDistWatson">WATSON</button>' +
        '<button id="btnDistJapantown">JAPANTOWN</button>' +
        (studioCount > 0 ? '<button id="btnClearStudio" class="danger">CLEAR STUDIO OVERRIDE (' + studioCount + ")</button>" : "") +
      "</div>" +

      // SECTION 9: NEW V14 FACTION LOGOS & PORTRAITS AUDITION (ALL 13 FACTIONS)
      '<div class="fx-section-title">9. V14 NEW ASSETS — 1-CLICK BOSS &amp; FACTION PORTRAIT AUDITION (80x22)</div>' +
      '<div class="fx-btn-grid">' +
        [
          "Meredith Stout / Tactical Squad", "Rick Young", "Sobotka", "Maelstrom Warehouse Leader",
          "Maelstrom Netrunner", "Tyger Claws Netrunner", "Tyger Claws Ozeki", "Scav Netrunner",
          "Hiromi Sato", "Placide", "Maman Brigitte", "Voodoo Boys Malfini",
          "NCPD Beat Cop", "NCPD Tactical Officer", "MaxTac Officer",
          "BARGHEST Soldier", "BARGHEST Enforcer", "Colonel Kurt Hansen",
          "Kang Tao AV Officer", "Kang Tao Security Robot", "Arasaka Strike Commander",
          "Chimera", "Cerberus", "Adam Smasher", "Arasaka Elite Spec-Ops",
          "Animals Bouncer", "Arasaka Guard", "Wraith Raider", "Scav Thug",
          "Militech Minotaur Mech", "Wraiths Goliath", "Valentinos Sanguinario"
        ].map(nm => '<button data-spawn-unit="' + nm.replace(/"/g, "&quot;") + '" class="cyan-btn">⚔ ' + nm.replace(" / Tactical Squad", "") + "</button>").join("") +
      "</div>" +

      // SECTION 10: LOOP ENDINGS & CYCLE +N PLAYTEST
      '<div class="fx-section-title">10. LOOP ENDINGS (SPLASH TERMINAL) &amp; CYCLE +N PLAYTEST</div>' +
      '<div class="fx-btn-grid">' +
        '<button id="btnFxOpenEndingMenu" class="primary">OPEN ACT 3 ENDING CHOICE MENU</button>' +
        '<button data-ending-prev="flatline_protocol" class="cyan-btn">◈ FLATLINE PROTOCOL (DEVIL)</button>' +
        '<button data-ending-prev="redline_encore" class="primary">☀ REDLINE ENCORE (SUN)</button>' +
        '<button data-ending-prev="dust_windshield" class="cyan-btn">★ DUST ON WINDSHIELD (STAR)</button>' +
        '<button data-ending-prev="signal_static" class="danger">⚡ THE MAGICIAN (JOHNNY)</button>' +
        '<button data-ending-prev="quiet_exit">☾ QUIET EXIT (FOOL)</button>' +
        '<button data-ending-prev="the_world" class="primary">✦ XXI : THE WORLD (TRUE LOOP)</button>' +
        '<button id="btnFxUnlockAll5" class="cyan-btn">SIMULATE 5/5 CLEARED (UNLOCK WORLD)</button>' +
        '<button id="btnFxResetEndings" class="danger">RESET LOOP ARCHIVE (CYCLE 0)</button>' +
      "</div>" +

      // SECTION 11: 12 ANIMATED 80x86 SPLASH & SCENE BACKGROUNDS AUDITION
      '<div class="fx-section-title">11. 12 ANIMATED 80x86 SPLASH &amp; DISTRICT BACKGROUNDS (5 FPS + SEAM GLITCH)</div>' +
      '<div class="fx-btn-grid">' +
        ((window.BgEngine && typeof window.BgEngine.listAnimatedScenes === "function")
          ? window.BgEngine.listAnimatedScenes().map(sc => '<button data-bg-anim="' + sc.id + '" class="cyan-btn">🌆 ' + sc.label.toUpperCase() + "</button>").join("")
          : "") +
        '<button id="btnFxBgAnimAuto" class="primary">AUTO SCENE ROUTING</button>' +
      "</div>";

    bindEvents(body);
  }

  function applyStaticDamageTest(pct) {
    const target = ensureBattleTarget();
    window.weatheringOverride = { mode: "auto", animated: false };
    if (window.state) {
      window.state.hp = Math.max(1, Math.floor(window.state.maxHp * pct));
    }
    if (target) {
      target.hp = Math.max(1, Math.floor(target.maxHp * pct));
    }
    if (typeof logMsg === "function") {
      logMsg(">> STATIC DAMAGE WEAR TEST (" + Math.round(pct * 100) + "% HP): V=" + window.state.weatheringStyle.toUpperCase() + " | ENEMY=" + (target ? target.weatheringStyle.toUpperCase() : "-"));
    }
    closeDrawer();
    if (window.renderApp) window.renderApp();
  }

  function bindEvents(body) {
    // 1. 7-Track 8-Bit Soundtrack Deck
    const btnBgmMute = document.getElementById("btnFxBgmMute");
    if (btnBgmMute && window.GameMusic) {
      btnBgmMute.onclick = () => {
        const muted = window.GameMusic.toggleMute();
        btnBgmMute.textContent = muted ? "BGM: MUTED" : "BGM: ON";
        btnBgmMute.className = muted ? "danger" : "cyan-btn";
        if (typeof window.syncTopbarAudio === "function") window.syncTopbarAudio();
      };
    }

    const rngBgm = document.getElementById("rngFxBgmVol");
    const bgmLbl = document.getElementById("fxBgmVolLbl");
    if (rngBgm && window.GameMusic) {
      rngBgm.oninput = () => {
        const pct = parseInt(rngBgm.value, 10) || 0;
        window.GameMusic.setVolume(pct / 100);
        if (bgmLbl) bgmLbl.textContent = pct + "%";
        if (typeof window.syncTopbarAudio === "function") window.syncTopbarAudio();
      };
    }

    const btnSweep = document.getElementById("btnFxBgmSweep");
    if (btnSweep && window.GameMusic) btnSweep.onclick = () => window.GameMusic.triggerNetHackSweep();
    const btnGlitchBgm = document.getElementById("btnFxBgmGlitch");
    if (btnGlitchBgm && window.GameMusic) btnGlitchBgm.onclick = () => window.GameMusic.triggerRelicGlitch(1200);
    const btnBitcrushBgm = document.getElementById("btnFxBgmBitcrush");
    if (btnBitcrushBgm && window.GameMusic && typeof window.GameMusic.triggerLowHpBitcrush === "function") {
      btnBitcrushBgm.onclick = () => {
        window.GameMusic.triggerLowHpBitcrush(0.12);
        if (typeof logMsg === "function") logMsg(">> FX LAB: Low-HP Bitcrush engaged (12% HP severity).");
      };
    }
    const btnBgmBridge = document.getElementById("btnFxBgmBridge");
    if (btnBgmBridge && window.GameMusic) btnBgmBridge.onclick = () => { window.GameMusic.checkLiveBridge(); build(); };

    body.querySelectorAll("[data-play-bgm]").forEach(btn => {
      btn.onclick = () => {
        if (!window.GameMusic) return;
        if (window.GameMusic.getStatus().muted) window.GameMusic.setMuted(false);
        window.GameMusic.playFile(btn.getAttribute("data-play-bgm"), btn.getAttribute("data-bgm-mode") || "combat").then(() => {
          if (typeof window.syncTopbarAudio === "function") window.syncTopbarAudio();
          build();
        });
      };
    });

    // 1B. Live Procedural Music Engine Controls
    body.querySelectorAll("[data-proc-mode]").forEach(btn => {
      btn.onclick = () => {
        if (!window.GameMusic || typeof window.GameMusic.setProcMode !== "function") return;
        const m = btn.getAttribute("data-proc-mode");
        window.GameMusic.setProcMode(m);
        if (typeof logMsg === "function") logMsg(">> MUSIC ENGINE: Mode -> " + String(m).toUpperCase());
        if (typeof window.syncTopbarAudio === "function") window.syncTopbarAudio();
        setTimeout(() => build(), 120);
      };
    });

    const btnProcReroll = document.getElementById("btnFxProcReroll");
    if (btnProcReroll) {
      btnProcReroll.onclick = () => {
        if (!window.GameMusic || typeof window.GameMusic.rerollProcedural !== "function") return;
        if (window.GameMusic.getStatus().muted) window.GameMusic.setMuted(false);
        window.GameMusic.rerollProcedural().then(() => {
          if (typeof window.syncTopbarAudio === "function") window.syncTopbarAudio();
          build();
        });
      };
    }

    const btnProcLock = document.getElementById("btnFxProcLockSeed");
    if (btnProcLock) {
      btnProcLock.onclick = () => {
        if (!window.GameMusic || typeof window.GameMusic.setLockedSeed !== "function") return;
        const stMus = window.GameMusic.getStatus();
        if (stMus.lockedSeed != null) {
          window.GameMusic.setLockedSeed(null);
          if (typeof logMsg === "function") logMsg(">> MUSIC ENGINE: Seed unlocked.");
        } else if (stMus.procSeed != null) {
          window.GameMusic.setLockedSeed(stMus.procSeed);
          if (typeof logMsg === "function") logMsg(">> MUSIC ENGINE: Locked Seed #" + stMus.procSeed);
        }
        build();
      };
    }

    const btnProcExport = document.getElementById("btnFxProcExport");
    if (btnProcExport) {
      btnProcExport.onclick = () => {
        if (!window.GameMusic || typeof window.GameMusic.exportCurrentTrackJson !== "function") return;
        const fname = window.GameMusic.exportCurrentTrackJson();
        if (fname && typeof logMsg === "function") logMsg(">> MUSIC EXPORT: Downloaded " + fname);
      };
    }

    body.querySelectorAll("[data-proc-genre]").forEach(btn => {
      btn.onclick = () => {
        if (!window.GameMusic || typeof window.GameMusic.rerollProcedural !== "function") return;
        if (window.GameMusic.getStatus().muted) window.GameMusic.setMuted(false);
        const gFile = btn.getAttribute("data-proc-genre");
        window.GameMusic.rerollProcedural(null, gFile).then(() => {
          if (typeof window.syncTopbarAudio === "function") window.syncTopbarAudio();
          build();
        });
      };
    });

    // 2. Playtest Fixes & Progression
    const btnOpenChar = document.getElementById("btnFxOpenChar");
    if (btnOpenChar) {
      btnOpenChar.onclick = () => {
        closeDrawer();
        if (window.CharModal) window.CharModal.open("overview");
      };
    }

    const btnOpenCw = document.getElementById("btnFxOpenCw");
    if (btnOpenCw) {
      btnOpenCw.onclick = () => {
        closeDrawer();
        if (window.CharModal) window.CharModal.open("cyberware");
      };
    }

    const btnToggleRelic = document.getElementById("btnFxToggleRelic");
    if (btnToggleRelic) {
      btnToggleRelic.onclick = () => {
        if (window.state) {
          window.state.relicUnlocked = !window.state.relicUnlocked;
          if (typeof logMsg === "function") logMsg(">> FX LAB: Post-Heist Relic Unlocked = " + window.state.relicUnlocked);
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnToggleIntents = document.getElementById("btnFxToggleIntents");
    if (btnToggleIntents) {
      btnToggleIntents.onclick = () => {
        if (window.revealIntentsOverride === true) window.revealIntentsOverride = false;
        else if (window.revealIntentsOverride === false) window.revealIntentsOverride = undefined;
        else window.revealIntentsOverride = true;
        if (typeof logMsg === "function") {
          const modeTxt = window.revealIntentsOverride === true ? "FORCE REVEALED" : (window.revealIntentsOverride === false ? "FORCE OBSCURED" : "AUTO (PING/OPTICS)");
          logMsg(">> FX LAB: Enemy Intents -> " + modeTxt);
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnGrantXp = document.getElementById("btnFxGrantXp");
    if (btnGrantXp) {
      btnGrantXp.onclick = () => {
        if (window.state && window.Progression) {
          const gained = window.Progression.awardXp(window.state, 120, window.logMsg);
          if (gained > 0) window.state.levelUpPulseUntil = performance.now() + 10000;
          closeDrawer();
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

    const btnGrantEd = document.getElementById("btnFxGrantEddies");
    if (btnGrantEd) {
      btnGrantEd.onclick = () => {
        if (window.state) {
          window.state.eddies += 500;
          if (typeof logMsg === "function") logMsg(">> FX LAB: +E$500 granted (Total E$" + window.state.eddies + ").");
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnInspectBelt = document.getElementById("btnFxInspectBelt");
    if (btnInspectBelt) {
      btnInspectBelt.onclick = () => {
        ensureBattleTarget();
        if (!window.state.belt[0]) window.state.belt[0] = "Black Lace";
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (window.ItemModal) window.ItemModal.open(0);
      };
    }

    const btnMechImm = document.getElementById("btnFxTestMechImm");
    if (btnMechImm) {
      btnMechImm.onclick = () => {
        ensureBattleTarget();
        const st = window.state;
        const mechTpl = window.NCS_ENEMIES && window.NCS_ENEMIES.getByName("Militech Combat Drone");
        if (st && st.enemies && mechTpl) {
          const e = st.enemies[0];
          e.name = mechTpl.name;
          e.id = "fx_drone_0";
          e.faction = mechTpl.faction;
          e.portraitAsset = mechTpl.portraitAsset;
          e.augmented = true;
          e.isMachine = true;
          e.hp = Math.max(e.hp, 45);
          e.maxHp = Math.max(e.maxHp, 45);
          st.targetIdx = 0;
          if (typeof applyStatusToUnit === "function") {
            applyStatusToUnit(e, "BLEED", 2, false);
            applyStatusToUnit(e, "CONTAGION", 2, false);
          }
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnOpenVeh = document.getElementById("btnFxOpenVeh");
    if (btnOpenVeh) {
      btnOpenVeh.onclick = () => {
        closeDrawer();
        if (window.CharModal) window.CharModal.open("VEHICLE");
      };
    }

    const btnShotgun = document.getElementById("btnFxGiveShotgun");
    if (btnShotgun) {
      btnShotgun.onclick = () => {
        ensureBattleTarget();
        const sg = (window.NCS_CATALOG && window.NCS_CATALOG.getQuestRewardCard)
          ? window.NCS_CATALOG.getQuestRewardCard("Tactician Shotgun")
          : null;
        if (window.state && sg) {
          window.state.hand.unshift({ ...sg, cost: 0, uid: "fx_sg_" + Date.now() });
          if (typeof logMsg === "function") logMsg(">> FX LAB: Added 0-cost [Tactician Shotgun] (Target ±1 Adjacent Blast) to hand.");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnBgSurge = document.getElementById("btnFxBgHackSurge");
    if (btnBgSurge) {
      btnBgSurge.onclick = () => {
        ensureBattleTarget();
        if (window.BgEngine) window.BgEngine.triggerHackSurge(2200);
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnBgGlitch = document.getElementById("btnFxBgDmgGlitch");
    if (btnBgGlitch) {
      btnBgGlitch.onclick = () => {
        ensureBattleTarget();
        if (window.BgEngine) window.BgEngine.triggerDamageGlitch(1600);
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnAddHeat = document.getElementById("btnFxAddHeat");
    if (btnAddHeat) {
      btnAddHeat.onclick = () => {
        if (window.state && typeof window.adjustHeat === "function") {
          window.adjustHeat(1, "FX LAB +1★");
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnResetHeat = document.getElementById("btnFxResetHeat");
    if (btnResetHeat) {
      btnResetHeat.onclick = () => {
        if (window.state) {
          window.state.heat = 0;
          if (typeof logMsg === "function") logMsg(">> FX LAB: Night City Heat reset to 0★.");
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnAddDepth = document.getElementById("btnFxAddDepth");
    if (btnAddDepth) {
      btnAddDepth.onclick = () => {
        if (window.state) {
          window.state.actContractsCleared = (window.state.actContractsCleared || 0) + 1;
          const sc = window.getDifficultyScaling ? window.getDifficultyScaling(window.state) : { hpMult: 1, dmgMult: 1 };
          if (typeof logMsg === "function") {
            logMsg(">> FX LAB: Act Depth -> " + window.state.actContractsCleared + " (Foes x" + sc.hpMult + " HP / x" + sc.dmgMult + " DMG)");
          }
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnJumpAct2 = document.getElementById("btnFxJumpAct2");
    if (btnJumpAct2) {
      btnJumpAct2.onclick = () => {
        if (!window.state && typeof makeState === "function") window.state = makeState("Corpo", { skipSplash: true });
        if (typeof startAct2 === "function") startAct2();
        closeDrawer();
      };
    }

    const btnJumpAct3 = document.getElementById("btnFxJumpAct3");
    if (btnJumpAct3) {
      btnJumpAct3.onclick = () => {
        if (!window.state && typeof makeState === "function") window.state = makeState("Corpo", { skipSplash: true });
        if (typeof startAct3 === "function") startAct3();
        closeDrawer();
      };
    }

    const btnGiveRasetsu = document.getElementById("btnFxGiveRasetsu");
    if (btnGiveRasetsu) {
      btnGiveRasetsu.onclick = () => {
        ensureBattleTarget();
        const st = window.state;
        const ras = (window.NCS_CATALOG && window.NCS_CATALOG.getQuestRewardCard)
          ? window.NCS_CATALOG.getQuestRewardCard("Tsunami Rasetsu")
          : null;
        if (st && ras) {
          st.hand.unshift({ ...ras, cost: 0, uid: "fx_rasetsu_" + Date.now() });
          if (typeof logMsg === "function") logMsg(">> FX LAB: Added 0-cost [Tsunami Rasetsu] (25 DMG Twin-Pierce Rail-Beam) to Hand!");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnSgCircle = document.getElementById("btnFxShotgunCircle");
    if (btnSgCircle) {
      btnSgCircle.onclick = () => {
        const target = ensureBattleTarget();
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (target && window.ActionOverlays && typeof window.ActionOverlays.triggerShotgunCluster === "function") {
          window.ActionOverlays.triggerShotgunCluster("enemy-" + target.id, { count: 7, duration: 540 });
          if (window.GameAudio) window.GameAudio.playEvent("weapon_shotgun");
        }
      };
    }

    const btnSplashPrev = document.getElementById("btnFxPreviewSplash");
    if (btnSplashPrev) {
      btnSplashPrev.onclick = () => {
        if (window.state) window.state.phase = "SPLASH";
        if (window.BgEngine) window.BgEngine.rerollForReboot();
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }
    body.querySelectorAll("[data-act-splash]").forEach(btn => {
      btn.onclick = () => {
        const num = parseInt(btn.getAttribute("data-act-splash"), 10) || 1;
        if (!window.state && typeof makeState === "function") window.state = makeState("Corpo", { skipSplash: true });
        closeDrawer();
        if (typeof window.showActSplash === "function") {
          window.showActSplash(num, window.state && window.state.phase === "BATTLE" ? "BATTLE" : "BOARD");
        }
      };
    });

    body.querySelectorAll("[data-spawn-unit]").forEach(btn => {
      btn.onclick = () => {
        const unitName = btn.getAttribute("data-spawn-unit");
        ensureBattleTarget();
        const st = window.state;
        const tpl = window.NCS_ENEMIES && window.NCS_ENEMIES.getByName(unitName);
        if (st && st.enemies && tpl) {
          const e = st.enemies[0];
          e.id = "fx_" + tpl.id;
          e.templateId = tpl.id;
          e.name = tpl.name;
          e.faction = tpl.faction;
          e.tier = tpl.tier;
          e.augmented = !!tpl.augmented;
          e.portraitAsset = tpl.portraitAsset || null;
          e.hp = tpl.hpBase || 80;
          e.maxHp = e.hp;
          e.armor = tpl.armorBase || 10;
          e.actions = tpl.actions || e.actions;
          if (window.EnemyAI) window.EnemyAI.rollNextIntent(e);
          st.targetIdx = 0;
          st.battleIntroUntil = performance.now() + 700; // Replay Faction Logo -> Portrait transition!
          if (typeof logMsg === "function") logMsg(">> FX LAB: Spawned [" + tpl.name + "] (" + tpl.faction + " // " + tpl.tier + ")");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    });

    const btnFenrir = document.getElementById("btnFxGiveFenrir");
    if (btnFenrir) {
      btnFenrir.onclick = () => {
        ensureBattleTarget();
        const fenrir = (window.NCS_CATALOG && window.NCS_CATALOG.getQuestRewardCard)
          ? window.NCS_CATALOG.getQuestRewardCard("Fenrir")
          : null;
        if (window.state && fenrir) {
          window.state.hand.unshift({ ...fenrir, cost: 0, uid: "fx_fenrir_" + Date.now() });
          if (typeof logMsg === "function") logMsg(">> FX LAB: Added 0-cost [Fenrir] (Iconic SMG Sweep All) to hand.");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnGrantTarot = document.getElementById("btnFxGrantTarot");
    if (btnGrantTarot) {
      btnGrantTarot.onclick = () => {
        if (!window.state || !window.NCS_TAROT) return;
        const owned = new Set((window.state.tarots || []).map(t => t.id));
        const avail = window.NCS_TAROT.LIST.filter(t => !owned.has(t.id));
        if (avail.length) {
          const pick = { ...avail[Math.floor(Math.random() * avail.length)] };
          window.state.tarots.push(pick);
          if (window.CombatRules) window.CombatRules.syncPassiveVitals(window.state);
          if (typeof logMsg === "function") logMsg(">> FX LAB: Granted Tarot [" + pick.name + "] (" + pick.arcana + ")");
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnCritDelay = document.getElementById("btnFxTestCritDelay");
    if (btnCritDelay) {
      btnCritDelay.onclick = () => {
        if (window.GameAudio) {
          window.GameAudio.playWeaponCard({ weaponClass: "Firearms", hits: 1 }, true, false);
        }
      };
    }

    const btnHandPulse = document.getElementById("btnFxTestHandPulse");
    if (btnHandPulse) {
      btnHandPulse.onclick = () => {
        ensureBattleTarget();
        const st = window.state;
        if (st) {
          st.combatBuffs = st.combatBuffs || {};
          st.combatBuffs.nextWpnBonusDmg = 3;
          st.combatBuffs.nextHackDiscount = 1;
          if (typeof window.pulseHandBuff === "function") window.pulseHandBuff(st, "ALL");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnRowSweep = document.getElementById("btnFxTestRowSweep");
    if (btnRowSweep) {
      btnRowSweep.onclick = () => {
        ensureBattleTarget();
        const st = window.state;
        closeDrawer();
        if (st && Array.isArray(st.enemies) && typeof window.triggerEnemyRowFx === "function") {
          const alive = st.enemies.filter(e => e && e.hp > 0);
          window.triggerEnemyRowFx(alive.map((e, idx) => ({ enemy: e, dmg: 12 + idx * 3 })), {
            kind: "smg",
            label: "FENRIR SWEEP",
            isCrit: true,
            staggerMs: 90
          });
          if (window.GameAudio) window.GameAudio.playWeaponCard({ weaponClass: "Firearms", hits: 3 }, true, false);
          if (window.renderApp) window.renderApp();
        }
      };
    }

    const btnGive5Hacks = document.getElementById("btnFxGive5Hacks");
    if (btnGive5Hacks) {
      btnGive5Hacks.onclick = () => {
        ensureBattleTarget();
        const st = window.state;
        const names = ["Cripple Movement", "Weapon Glitch", "Cyberpsychosis", "Suicide", "System Collapse"];
        if (st && window.NCS_CATALOG && window.NCS_CATALOG.getQuestRewardCard) {
          names.forEach((nm, idx) => {
            const c = window.NCS_CATALOG.getQuestRewardCard(nm);
            if (c) st.hand.unshift({ ...c, cost: 0, uid: "fx_qh_" + Date.now() + "_" + idx });
          });
          if (typeof logMsg === "function") logMsg(">> FX LAB: Loaded all 5 new Control/Ultimate Quick Hacks at 0R into Hand!");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnGiveExtWpn = document.getElementById("btnFxGiveExtWpn");
    if (btnGiveExtWpn) {
      btnGiveExtWpn.onclick = () => {
        ensureBattleTarget();
        const st = window.state;
        const list = (window.NCS_WEAPONS && window.NCS_WEAPONS.LIST) ? window.NCS_WEAPONS.LIST : [];
        if (st && list.length) {
          const pick = list[Math.floor(Math.random() * list.length)];
          st.hand.unshift({ ...pick, cost: 0, uid: "fx_extw_" + Date.now() });
          if (typeof logMsg === "function") logMsg(">> FX LAB: Added 0-cost [" + pick.name + "] (" + pick.quality + " " + pick.subType + ") to Hand!");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnTestCardModal = document.getElementById("btnFxTestCardModal");
    if (btnTestCardModal) {
      btnTestCardModal.onclick = () => {
        ensureBattleTarget();
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (window.InspectModal) window.InspectModal.openCard("hand", 0);
      };
    }

    const btnTestStatusModal = document.getElementById("btnFxTestStatusModal");
    if (btnTestStatusModal) {
      btnTestStatusModal.onclick = () => {
        const tgt = ensureBattleTarget();
        if (tgt && typeof applyStatusToUnit === "function") {
          applyStatusToUnit(tgt, "SHOCK", 2, false);
          applyStatusToUnit(tgt, "ROOT", 1, false);
          applyStatusToUnit(tgt, "JAMMED", 1, false);
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
        if (tgt && window.InspectModal) window.InspectModal.openStatus("enemy-" + tgt.id, "SHOCK");
      };
    }

    const btnRerollOrigin = document.getElementById("btnFxRerollOrigin");
    if (btnRerollOrigin) {
      btnRerollOrigin.onclick = () => {
        const lp = (window.state && window.state.lifepath) || "Corpo";
        closeDrawer();
        if (typeof startRun === "function") startRun(lp);
      };
    }

    const btnEpicCloth = document.getElementById("btnFxGiveEpicCloth");
    if (btnEpicCloth) {
      btnEpicCloth.onclick = () => {
        ensureBattleTarget();
        const st = window.state;
        const pool = (window.NCS_CATALOG && window.NCS_CATALOG.REWARD_POOL || []).filter(c => c.type === "CLOTHING");
        if (st && pool.length) {
          const raw = pool[Math.floor(Math.random() * pool.length)];
          const scaled = (raw.quality !== "Iconic" && window.NCS_CATALOG.scaleClothingToQuality)
            ? window.NCS_CATALOG.scaleClothingToQuality(raw, "Epic")
            : { ...raw };
          st.hand.unshift({ ...scaled, cost: 0, uid: "fx_cloth_" + Date.now() });
          if (typeof logMsg === "function") logMsg(">> FX LAB: Added 0-cost [" + scaled.name + "] (" + scaled.quality + " Clothing) to Hand!");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnEpicHack = document.getElementById("btnFxGiveEpicHack");
    if (btnEpicHack) {
      btnEpicHack.onclick = () => {
        ensureBattleTarget();
        const st = window.state;
        const pool = (window.NCS_CATALOG && window.NCS_CATALOG.REWARD_POOL || []).filter(c => c.type === "HACK");
        if (st && pool.length) {
          const raw = pool[Math.floor(Math.random() * pool.length)];
          const scaled = (raw.quality !== "Iconic" && window.NCS_CATALOG.scaleQuickHackToQuality)
            ? window.NCS_CATALOG.scaleQuickHackToQuality(raw, "Epic")
            : { ...raw };
          st.hand.unshift({ ...scaled, cost: 0, uid: "fx_ehack_" + Date.now() });
          if (typeof logMsg === "function") logMsg(">> FX LAB: Added 0-cost [" + scaled.name + "] (" + scaled.quality + " Quick Hack) to Hand!");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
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
        if (typeof logMsg === "function") logMsg(">> FX LAB: Loaded 4 test consumables into Belt (tap any slot to inspect 22x16 art).");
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

    // 5. Static HP Damage Wear & Statuses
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

    const btn60 = document.getElementById("btnDmgStatic60");
    if (btn60) btn60.onclick = () => applyStaticDamageTest(0.60);
    const btn35 = document.getElementById("btnDmgStatic35");
    if (btn35) btn35.onclick = () => applyStaticDamageTest(0.35);
    const btn15 = document.getElementById("btnDmgStatic15");
    if (btn15) btn15.onclick = () => applyStaticDamageTest(0.15);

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
        window.GameAudio.reloadBridge();
        build();
      };
    }

    body.querySelectorAll("[data-play-cue]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-play-cue");
        if (window.GameAudio) window.GameAudio.playCue(id);
      };
    });

    // 8. Direct Interactive Hub Shop Entries & Screen Previews
    body.querySelectorAll("[data-hub-enter]").forEach(btn => {
      btn.onclick = () => {
        const hubName = btn.getAttribute("data-hub-enter");
        const cur = window.state;
        if (!cur) return;
        cur.hubs = ["V's Apartment", "Viktor's Clinic", "Misty's Esoterica", "The Garage", "Sunset Motel", "Afterlife", "Embers", "Dogtown Black Market", "Dogtown Stadium"];
        cur.hubPicks = 3;
        cur.hubsUsed = [];
        cur.phase = "HUB";
        if (window.HubServices) {
          window.HubServices.initPostQuestHubs(cur, { kind: "MAIN", quest: { pickCount: 3, allHubsAllowed: true } });
          window.HubServices.enterHub(cur, hubName);
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    });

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
        const cards = (window.NCS_CATALOG && window.NCS_CATALOG.rollDraftCards)
          ? window.NCS_CATALOG.rollDraftCards(3, { allowIconic: false })
          : [];
        window.state.victory = { ed: 54, xp: 30, scXp: 18, isBoss: false, allowIconic: false, droppedTarot: null, cards: cards, final: false };
        window.state.phase = "VICTORY_SCREEN";
        if (window.GameAudio) window.GameAudio.playEvent("victory");
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnBossVic = document.getElementById("btnBossVictoryPreview");
    if (btnBossVic) {
      btnBossVic.onclick = () => {
        ensureBattleTarget();
        const cards = (window.NCS_CATALOG && window.NCS_CATALOG.rollDraftCards)
          ? window.NCS_CATALOG.rollDraftCards(3, { allowIconic: true, isBoss: true })
          : [];
        const sampleTarot = (window.NCS_TAROT && window.NCS_TAROT.LIST && window.NCS_TAROT.LIST[0]) || null;
        window.state.victory = { ed: 180, xp: 105, scXp: 105, isBoss: true, allowIconic: true, droppedTarot: sampleTarot, cards: cards, final: false };
        window.state.phase = "VICTORY_SCREEN";
        if (window.GameAudio) window.GameAudio.playEvent("victory");
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnDef = document.getElementById("btnDefeatPreview");
    if (btnDef) {
      btnDef.onclick = () => {
        window.state.phase = "FLATLINE";
        if (window.GameAudio) window.GameAudio.playEvent("flatline");
        closeDrawer();
        if (window.renderApp) window.renderApp();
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

    // 10. Loop Endings & Cycle +N Playtest bindings
    const btnEndMenu = document.getElementById("btnFxOpenEndingMenu");
    if (btnEndMenu) {
      btnEndMenu.onclick = () => {
        closeDrawer();
        if (window.EndingScreen) window.EndingScreen.openPreview(null, false);
      };
    }
    body.querySelectorAll("[data-ending-prev]").forEach(btn => {
      btn.onclick = () => {
        const eid = btn.getAttribute("data-ending-prev");
        closeDrawer();
        if (window.EndingScreen) window.EndingScreen.openPreview(eid, true);
      };
    });
    const btnUnlock5 = document.getElementById("btnFxUnlockAll5");
    if (btnUnlock5) {
      btnUnlock5.onclick = () => {
        if (window.SaveSystem && window.NCS_ENDINGS) {
          const leg = window.SaveSystem.getLoopLegacy();
          leg.completedEndings = window.NCS_ENDINGS.CORE_IDS.slice();
          leg.worldUnlocked = true;
          leg.cycleCount = Math.max(5, leg.cycleCount || 0);
          window.SaveSystem.saveLoopLegacy(leg);
          if (typeof logMsg === "function") logMsg(">> FX LAB: Marked all 5 core endings cleared — XXI : THE WORLD unlocked!");
        }
        closeDrawer();
        if (window.EndingScreen) window.EndingScreen.openPreview(null, false);
      };
    }
    body.querySelectorAll("[data-bg-anim]").forEach(btn => {
      btn.onclick = () => {
        const sid = btn.getAttribute("data-bg-anim");
        if (window.BgEngine && typeof window.BgEngine.previewAnimatedScene === "function") {
          const sc = window.BgEngine.previewAnimatedScene(sid);
          if (sc && typeof logMsg === "function") logMsg(">> FX LAB: Animated BG -> [" + sc.label + "] (30fr @ 5fps + seam glitch)");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    });
    const btnBgAuto = document.getElementById("btnFxBgAnimAuto");
    if (btnBgAuto) {
      btnBgAuto.onclick = () => {
        if (window.BgEngine && typeof window.BgEngine.previewAnimatedScene === "function") {
          window.BgEngine.previewAnimatedScene(null);
          if (typeof logMsg === "function") logMsg(">> FX LAB: Animated BG restored to Auto District/Act Routing.");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }

    const btnResetEnd = document.getElementById("btnFxResetEndings");
    if (btnResetEnd) {
      btnResetEnd.onclick = () => {
        if (window.SaveSystem && typeof window.SaveSystem.resetLoopArchive === "function") {
          window.SaveSystem.resetLoopArchive(true);
          if (window.state) {
            window.state.cycleCount = 0;
            window.state.activeEndingId = null;
            window.state.legacyModifiers = {};
          }
          if (typeof logMsg === "function") logMsg(">> FX LAB: Loop Archive & Cycle counter reset to 0.");
        }
        closeDrawer();
        if (window.renderApp) window.renderApp();
      };
    }
  }

  return {
    build: build,
    ensureBattleTarget: ensureBattleTarget
  };
})();
