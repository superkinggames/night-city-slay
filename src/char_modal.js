// ============================================================================
// NIGHT CITY SLAY // V CHARACTER & INSPECTION MODAL (src/char_modal.js)
// Synced 1:1 with data/progression_data.js, src/progression.js & data/vehicles_catalog.js:
//   - OVERVIEW Tab: Level XP & Street Cred animated bars (ANM-072), Street Cred
//     Night City Logistics tiers (minSc/maxSc/title/logistics), derived combat
//     bonuses, Active Ride quick summary, and owned Major Arcana Tarots (18x36)
//   - PERKS Tab: 5 Core Attributes (statRule/affinities), free perk respec,
//     tier-gated Option B perks (pk.req)
//   - SKILLS Tab: All 5 PASSIVE_SKILLS tracks (1-60) & 12 milestones each
//   - CYBERWARE Tab: Embedded 2.0+ Interactive Cyberware Screen (field view)
//   - VEHICLE Tab: Active Vehicle 80x22 portrait (same size as enemy portrait),
//     active perk details, and owned fleet inspection
//   - RELIC Tab: Post-Heist ONLY (hidden prior to completing 4. The Heist)
// ============================================================================
window.CharModal = (function () {
  const ui = {
    tab: "OVERVIEW",
    attr: "body",
    previewVehId: null
  };

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rarityCls(r) {
    return "rarity-" + escHtml(r || "Common");
  }

  function cyberBar(pct, valText, colorVar) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct || 0)));
    return (
      '<div class="cyber-prog-wrap">' +
        '<div class="cyber-prog-track"><div class="cyber-prog-fill" style="width:' + clamped + "%;--bar-col:" + (colorVar || "var(--green)") + ';"></div></div>' +
        '<span class="cyber-prog-val">' + escHtml(valText) + "</span>" +
      "</div>"
    );
  }

  function getDrawer() {
    return document.getElementById("drawer-char");
  }

  function getBodyEl() {
    return document.getElementById("char-modal-body") || document.getElementById("char-body");
  }

  function open(tabName) {
    if (tabName) ui.tab = tabName;
    if (window.state) {
      window.state.levelUpPulseUntil = 0; // Acknowledge Level-Up pulse
      if (!window.state.relicUnlocked && ui.tab === "RELIC") ui.tab = "OVERVIEW";
    }
    const d = getDrawer();
    if (d) d.classList.add("open");
    if (window.BgEngine) window.BgEngine.onCharModalOpen();
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    render();
  }

  function close() {
    const d = getDrawer();
    if (d) d.classList.remove("open");
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.6 });
  }

  function setTab(tabName) {
    if (tabName === "RELIC" && (!window.state || !window.state.relicUnlocked)) return;
    ui.tab = tabName || "OVERVIEW";
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.6 });
    render();
  }

  function selectAttr(attrKey) {
    ui.attr = attrKey || "body";
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.5 });
    render();
  }

  function previewVehicle(vehId) {
    ui.previewVehId = vehId || null;
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.5 });
    render();
  }

  function renderOverviewPane(st) {
    const P = window.Progression;
    const PD = window.NCS_PROGRESSION_DATA || {};
    const p = (P && P.ensure) ? P.ensure(st) : (st.prog || {});
    const stats = (P && P.getDerivedStats)
      ? P.getDerivedStats(st)
      : { bonusMaxHp: 0, bonusMaxRam: 0, bonusStartBlock: 0, bonusCritChance: 0, bonusCritDmg: 0, vendorDiscount: 0 };

    const xpCur = p.xp || 0;
    const xpMax = p.xpNext || 70;
    const scCur = p.streetCredXp || 0;
    const scMax = p.streetCredNext || 60;
    const scLvl = p.streetCred || 1;
    const curTier = (P && P.getStreetCredTier) ? P.getStreetCredTier(st) : null;

    const lvlPct = Math.min(100, Math.round((xpCur / Math.max(1, xpMax)) * 100));
    const scPct = Math.min(100, Math.round((scCur / Math.max(1, scMax)) * 100));
    const tiers = Array.isArray(PD.STREET_CRED_TIERS) ? PD.STREET_CRED_TIERS : [];
    const tarots = Array.isArray(st.tarots) ? st.tarots : [];
    const activeVeh = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActive(st) : null;
    const cwList = Array.isArray(st.cyberware) ? st.cyberware : [];
    const cwCount = cwList.length;
    const cwPassives = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};
    const vMods = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActiveMods(st) : {};
    const tm = (typeof window.getTarotMods === "function") ? window.getTarotMods(st) : {};

    const totalStartBlk = Math.max(0, (stats.bonusStartBlock || 0) + (cwPassives.startBlock || 0) + (vMods.startBlock || 0));
    const totalCritPct = Math.round((0.08 + (stats.bonusCritChance || 0) + (cwPassives.critChance || 0)) * 1000) / 10;
    const totalCritDmgPct = Math.round((1.5 + (stats.bonusCritDmg || 0) + (cwPassives.critDmg || 0)) * 100);
    const totalShopDisc = Math.round(((stats.vendorDiscount || 0) - (cwPassives.shopMarkup || 0)) * 100);
    const cwCapUsed = cwList.reduce((sum, x) => sum + (x && x.capacity ? x.capacity : 0), 0);
    const cwCapMax = (window.NCS_CYBERWARE && typeof window.NCS_CYBERWARE.getMaxCapacity === "function")
      ? window.NCS_CYBERWARE.getMaxCapacity(st)
      : (40 + ((st.level || 1) - 1) * 3 + (((p.attrs && p.attrs.tech) || 3) * 2) + (tm.cwCapBonus || 0));
    const heatVal = st.heat || 0;
    const heatStars = window.formatHeatStars ? window.formatHeatStars(heatVal) : ("★".repeat(heatVal) + "☆".repeat(5 - heatVal));

    const statRows = [
      {
        label: "VITALITY // MAX HP",
        val: st.hp + " / " + st.maxHp,
        color: "var(--green)",
        desc: "Your life pool in combat. Dropping below 30% triggers adrenaline BPM boost & low-HP audio bitcrush.",
        how: "Raise BODY (+2 HP/pt), install Skeleton/Circulatory chrome at Viktor's, or equip King of Pentacles."
      },
      {
        label: "CYBERDECK // MAX RAM",
        val: st.maxRam + " RAM / TURN",
        color: "var(--cyan)",
        desc: "Energy refreshed every turn to fire Weapons, equip Clothing, and upload Quick Hacks.",
        how: "Raise INTELLIGENCE (+1 RAM per 4 pts), install Cyberdecks / Ex-Disk chrome, or unlock Queen of Wands."
      },
      {
        label: "COMBAT ARMOR // START BLOCK",
        val: "+" + totalStartBlk + " BLK",
        color: "#38bdf8",
        desc: "Absorbs incoming enemy damage before it hits HP on Turn 1 of every encounter.",
        how: "Raise TECHNICAL ABILITY (+1 Start BLK/2 pts), install Subdermal Armor / Carapace, or ride Armored Vehicles."
      },
      {
        label: "OPTICS // CRIT CHANCE",
        val: totalCritPct + "%",
        color: "var(--yellow)",
        desc: "Probability for Weapon attacks to strike critically (rings out with Crit Echo & triggers bleed/strip perks).",
        how: "Raise REFLEXES (+0.5%/pt), invest in Focus/Deadeye perks, install Kiroshi Optics, or acquire The Sun / King of Swords."
      },
      {
        label: "LETHALITY // CRIT DAMAGE",
        val: totalCritDmgPct + "%",
        color: "var(--amber)",
        desc: "Total damage multiplier dealt whenever a Weapon or Quick Hack lands a Critical Hit (base 150%).",
        how: "Raise COOL (+1.25%/pt), unlock Deadeye & Relic Spatial Mapping, or equip The Sun Tarot."
      },
      {
        label: "FIXER LOGISTICS // SHOP RATE",
        val: totalShopDisc >= 0 ? ("-" + totalShopDisc + "% OFF") : ("+" + Math.abs(totalShopDisc) + "% MARKUP"),
        color: totalShopDisc >= 0 ? "var(--green)" : "var(--pink)",
        desc: "Applies to Ripperdoc Cyberware, Misty's Tarots, Belt Meds, and Autofixer Vehicles.",
        how: "Build Street Cred (up to -15% at SC 40+) or equip Knight of Pentacles (-10%). Watch High Priestess/World markups."
      },
      {
        label: "CHROME LOAD // CYBERWARE",
        val: cwCount + " IMPLANTS (" + cwCapUsed + "/" + cwCapMax + " CAP)",
        color: "var(--purple)",
        desc: "Installed body implants granting passive armor, RAM, crit, and kill triggers.",
        how: "Level up Runner Level, raise TECHNICAL ABILITY, install Chrome Compressor, or equip Queen of Pentacles (+10 Cap)."
      }
    ];

    return (
      '<div class="char-tab-pane">' +
        '<div class="prog-card ov-hero-card">' +
          '<div class="prog-card-hdr">' +
            '<span>RUNNER DOSSIER // LVL ' + st.level + " / 60</span>" +
            '<span class="ov-hero-badges">' +
              (function () {
                const leg = (window.SaveSystem && window.SaveSystem.getLoopLegacy) ? window.SaveSystem.getLoopLegacy() : null;
                const cyc = (st && st.cycleCount) || (leg && leg.cycleCount) || 0;
                return cyc > 0 ? ('<span class="pill" style="color:var(--yellow);border-color:var(--yellow);">CYCLE +' + cyc + "</span>") : "";
              })() +
              '<span class="pill">' + escHtml(st.lifepath.toUpperCase()) + "</span>" +
              '<span class="pill heat-pill heat-lvl-' + Math.min(5, heatVal) + '">HEAT ' + heatStars + "</span>" +
            "</span>" +
          "</div>" +
          cyberBar(lvlPct, xpCur + "/" + xpMax + " XP", "var(--cyan)") +
          '<div class="ov-pts-banner">' +
            '<span class="pill">ATTR PTS: <strong>' + (p.attrPoints || 0) + "</strong></span>" +
            '<span class="pill" style="color:var(--yellow);">PERK PTS: <strong>' + (p.perkPoints || 0) + "</strong></span>" +
            (st.relicUnlocked ? ('<span class="pill" style="color:var(--pink);">RELIC PTS: <strong>' + (p.relicPoints || 0) + "</strong></span>") : "") +
            '<span class="eddies-text" style="margin-left:auto;">E$' + st.eddies + "</span>" +
          "</div>" +
          (activeVeh
            ? ('<div class="ov-ride-bar">' +
                '<span>ACTIVE RIDE: <strong class="' + rarityCls(activeVeh.rarity) + '">' + escHtml(activeVeh.name) + "</strong></span>" +
                '<span style="color:var(--cyan);">' + escHtml(activeVeh.perk) + "</span>" +
              "</div>")
            : "") +
          (function () {
            const leg = (window.SaveSystem && window.SaveSystem.getLoopLegacy) ? window.SaveSystem.getLoopLegacy() : null;
            if (!leg || (!leg.cycleCount && !(leg.completedEndings && leg.completedEndings.length))) return "";
            const done = Array.isArray(leg.completedEndings) ? leg.completedEndings : [];
            const activeEnd = (window.NCS_ENDINGS && leg.activeEndingId) ? window.NCS_ENDINGS.get(leg.activeEndingId) : null;
            const glyphs = done.map(id => {
              const e = window.NCS_ENDINGS ? window.NCS_ENDINGS.get(id) : null;
              return e
                ? '<span class="ending-glyph-stamp" style="border-color:' + e.accent + ';color:' + e.accent + ';" title="' + escHtml(e.name + " — " + e.archetype) + '">' + escHtml(e.glyph) + "</span>"
                : "";
            }).join("");
            return (
              '<div class="ov-legacy-bar">' +
                '<div class="ov-legacy-top">' +
                  '<span style="color:var(--yellow);font-weight:900;">LOOP LEGACY // CYCLE +' + (leg.cycleCount || 0) + "</span>" +
                  '<span class="ending-glyph-row">' + glyphs + "</span>" +
                "</div>" +
                (activeEnd
                  ? ('<div style="font-size:8.5px;color:var(--cyan);margin-top:2px;">ACTIVE MOD (' + escHtml(activeEnd.name) + "): " + escHtml(activeEnd.carryoverSummary) + "</div>")
                  : "") +
              "</div>"
            );
          })() +
        "</div>" +

        '<div class="prog-card">' +
          '<div class="prog-card-hdr"><span>COMBAT TELEMETRY // STAT BREAKDOWN</span><span class="pill">LIVE BUILD</span></div>' +
          '<div class="ov-stat-stack">' +
            statRows.map(sr => (
              '<div class="ov-stat-row" style="border-left-color:' + sr.color + ';">' +
                '<div class="ov-stat-top">' +
                  '<span class="ov-stat-lbl">' + escHtml(sr.label) + "</span>" +
                  '<strong class="ov-stat-val" style="color:' + sr.color + ';">' + escHtml(sr.val) + "</strong>" +
                "</div>" +
                '<div class="ov-stat-desc">' + escHtml(sr.desc) + "</div>" +
                '<div class="ov-stat-how"><span>BOOST:</span> ' + escHtml(sr.how) + "</div>" +
              "</div>"
            )).join("") +
          "</div>" +
        "</div>" +

        '<div class="prog-card">' +
          '<div class="prog-card-hdr">' +
            "<span>STREET CRED " + scLvl + " // " + escHtml((curTier && curTier.title ? curTier.title : "STREET NOBODY").toUpperCase()) + "</span>" +
            '<span class="pill">SC LOGISTICS</span>' +
          "</div>" +
          cyberBar(scPct, scCur + "/" + scMax + " SC", "var(--yellow)") +
          '<div class="prog-tier-list">' +
            tiers.map(t => {
              const minV = t.minSc != null ? t.minSc : 1;
              const maxV = t.maxSc != null ? t.maxSc : 50;
              const cur = scLvl >= minV && scLvl <= maxV;
              const unl = scLvl >= minV;
              return (
                '<div class="prog-tier-row ' + (cur ? "is-current" : (unl ? "is-unlocked" : "is-locked")) + '">' +
                  "<strong>SC " + minV + "–" + maxV + " • " + escHtml(t.title || "") + "</strong>" +
                  '<span style="color:var(--muted);">' + escHtml(t.logistics || "") + "</span>" +
                "</div>"
              );
            }).join("") +
          "</div>" +
        "</div>" +

        '<div class="prog-card">' +
          '<div class="prog-card-hdr"><span>TAROT RELICS (' + tarots.length + ' / 38)</span><span class="pill">36×18 ART</span></div>' +
          (tarots.length
            ? ('<div class="char-gear-list">' + tarots.map((tc, i) => (
                '<div class="char-gear-chip">' +
                  '<div class="char-gear-sprite-wide">' +
                    '<canvas id="canvas-char-tarot-' + i + '" class="sprite-canvas" data-shop-sprite="' + escHtml(tc.spriteAsset || "") + '" data-shop-fallback="' + escHtml(tc.symbol || "[T]") + '" data-shop-w="72"></canvas>' +
                  "</div>" +
                  '<div class="char-gear-txt">' +
                    '<strong class="rarity-Iconic">' + escHtml(tc.name) + ' <span style="color:var(--muted);font-size:8px;">(' + escHtml(tc.arcana || "") + ")</span></strong>" +
                    '<span class="hub-tarot-buff">+ ' + escHtml(tc.buff) + "</span>" +
                    '<span class="hub-tarot-debuff">- ' + escHtml(tc.debuff) + "</span>" +
                  "</div>" +
                "</div>"
              )).join("") + "</div>")
            : '<div class="prog-sub">No Tarot cards yet. Defeat Elites/Bosses or visit Misty\'s Esoterica (all 22 Major Arcana &amp; 16 Court Cards available).</div>') +
        "</div>" +
      "</div>"
    );
  }

  function renderAttrPerksPane(st) {
    const P = window.Progression;
    const PD = window.NCS_PROGRESSION_DATA || {};
    const p = (P && P.ensure) ? P.ensure(st) : (st.prog || { attrs: {}, perks: {}, attrPoints: 0, perkPoints: 0 });
    const attrKeys = Array.isArray(PD.ATTRIBUTES) ? PD.ATTRIBUTES : [];
    const selKey = ui.attr || (attrKeys[0] && attrKeys[0].id) || "body";
    const selDef = attrKeys.find(a => a.id === selKey) || { name: selKey.toUpperCase(), statRule: "", affinities: "" };
    const selVal = (p.attrs && p.attrs[selKey]) || 3;
    const perksAll = Array.isArray(PD.PERKS) ? PD.PERKS : [];
    const treePerks = perksAll.filter(pk => pk.attr === selKey);

    return (
      '<div class="char-tab-pane">' +
        '<div class="prog-bar-row">' +
          '<span class="pill">ATTR PTS: ' + (p.attrPoints || 0) + ' | PERK PTS: ' + (p.perkPoints || 0) + "</span>" +
          '<button type="button" class="cyan-btn" onclick="if(window.Progression){window.Progression.respecAllPerks(window.state);window.CharModal.render();if(window.renderApp)window.renderApp();}">FREE PERK RESPEC</button>' +
        "</div>" +
        '<div class="prog-sub" style="margin:-2px 0 6px;color:var(--cyan);">RATE: +2 AP / LEVEL • +1 PP EVERY 2 LEVELS' +
          ((P && typeof P.getNextPerkPointLevel === "function" && P.getNextPerkPointLevel(st))
            ? (' <span style="color:var(--yellow);">(NEXT PP: LVL ' + P.getNextPerkPointLevel(st) + ")</span>")
            : "") +
        "</div>" +
        '<div class="attr-strip">' +
          attrKeys.map(a => {
            const k = a.id;
            const val = (p.attrs && p.attrs[k]) || 3;
            const isSel = k === selKey;
            const canAdd = (p.attrPoints || 0) > 0 && val < 20;
            return (
              '<div class="attr-chip' + (isSel ? " is-selected" : "") + '" style="border-color:' + (isSel ? (a.color || "var(--cyan)") : "var(--border)") + ';" onclick="window.CharModal.selectAttr(\'' + escHtml(k) + '\')">' +
                '<div class="attr-chip-top"><strong style="color:' + (a.color || "var(--text)") + ';">' + escHtml(a.short || k.toUpperCase()) + '</strong><span style="color:var(--yellow);font-size:12px;">' + val + "</span></div>" +
                '<button type="button" class="attr-plus-btn" ' + (canAdd ? "" : "disabled") + ' onclick="event.stopPropagation();if(window.Progression){window.Progression.investAttribute(window.state,\'' + escHtml(k) + '\');window.CharModal.render();if(window.renderApp)window.renderApp();}">+1</button>' +
              "</div>"
            );
          }).join("") +
        "</div>" +
        '<div class="prog-card" style="margin-top:4px;">' +
          '<div class="prog-card-hdr"><span style="color:' + (selDef.color || "var(--yellow)") + ';">' + escHtml(selDef.name) + " (" + selVal + '/20)</span><span class="hub-meta-txt">' + escHtml(selDef.statRule || "") + "</span></div>" +
          '<div class="prog-sub">AFFINITIES: ' + escHtml(selDef.affinities || "") + "</div>" +
        "</div>" +
        '<div class="perk-list">' +
          treePerks.map(pk => {
            const rank = (P && P.getPerkRank) ? P.getPerkRank(st, pk.id) : ((p.perks && p.perks[pk.id]) || 0);
            const maxR = pk.maxRank || 1;
            const reqAttr = pk.req != null ? pk.req : 4;
            const unlocked = selVal >= reqAttr;
            const canBuy = unlocked && (p.perkPoints || 0) > 0 && rank < maxR;
            const canRefund = rank > 0;
            const cls = rank > 0 ? "is-owned" : (unlocked ? "is-open" : "is-locked");
            return (
              '<div class="perk-row ' + cls + '">' +
                "<div>" +
                  '<div class="perk-row-hdr">' +
                    '<span class="perk-tier-tag">' + escHtml((pk.tier || "TIER") + " • " + reqAttr) + "</span>" +
                    (pk.optionB ? '<span class="optb-tag">OPT-B</span>' : "") +
                    "<strong>" + escHtml(pk.name) + "</strong>" +
                    '<span class="perk-rank-pill">' + rank + "/" + maxR + "</span>" +
                  "</div>" +
                  '<div class="perk-desc">' + escHtml(pk.desc) + "</div>" +
                "</div>" +
                '<div class="perk-row-btns">' +
                  '<button type="button" class="primary" ' + (canBuy ? "" : "disabled") + ' onclick="if(window.Progression){window.Progression.investPerk(window.state,\'' + escHtml(pk.id) + '\');window.CharModal.render();if(window.renderApp)window.renderApp();}">+</button>' +
                  '<button type="button" ' + (canRefund ? "" : "disabled") + ' onclick="if(window.Progression){window.Progression.refundPerk(window.state,\'' + escHtml(pk.id) + '\');window.CharModal.render();if(window.renderApp)window.renderApp();}">-</button>' +
                "</div>" +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</div>"
    );
  }

  function renderSkillsPane(st) {
    const P = window.Progression;
    const PD = window.NCS_PROGRESSION_DATA || {};
    const p = (P && P.ensure) ? P.ensure(st) : (st.prog || { skills: {} });
    const skillsDef = Array.isArray(PD.PASSIVE_SKILLS) ? PD.PASSIVE_SKILLS : [];

    return (
      '<div class="char-tab-pane">' +
        skillsDef.map(sk => {
          const k = sk.id;
          const cur = (p.skills && p.skills[k]) || { rank: 1, xp: 0, next: 25 };
          const nextXp = cur.next || 25;
          const pct = Math.min(100, Math.round(((cur.xp || 0) / Math.max(1, nextXp)) * 100));
          const ms = Array.isArray(sk.milestones) ? sk.milestones : [];
          return (
            '<div class="prog-card">' +
              '<div class="prog-card-hdr"><span style="color:' + (sk.color || "var(--yellow)") + ';">' + escHtml((sk.name || k).toUpperCase()) + '</span><span class="pill">RANK ' + (cur.rank || 1) + "/60</span></div>" +
              '<div class="prog-sub">XP SOURCE: ' + escHtml(sk.xpHint || "") + "</div>" +
              cyberBar(pct, (cur.xp || 0) + "/" + nextXp + " XP", sk.color || "var(--green)") +
              '<div class="ms-row">' +
                ms.map(m => {
                  const hit = (cur.rank || 1) >= m.rank;
                  const isPerk = !!m.perkPt;
                  return '<span class="ms-chip' + (hit ? " hit" : "") + (isPerk ? " perk-ms" : "") + '" title="' + escHtml(m.desc || "") + '">R' + m.rank + ": " + escHtml((m.desc || "").slice(0, 28)) + "</span>";
                }).join("") +
              "</div>" +
            "</div>"
          );
        }).join("") +
      "</div>"
    );
  }

  function renderCyberwarePane(st) {
    if (window.CyberwareScreen && typeof window.CyberwareScreen.renderHtml === "function") {
      return window.CyberwareScreen.renderHtml(st, { mode: "field" });
    }
    return '<div class="prog-card"><div class="prog-sub">Cyberware module unavailable.</div></div>';
  }

  function renderVehiclePane(st) {
    const V = window.NCS_VEHICLES;
    const activeVeh = V ? V.getActive(st) : null;
    const ownedIds = Array.isArray(st.ownedVehicles) ? st.ownedVehicles : ["archer_hella"];
    const ownedList = ownedIds.map(id => (V ? V.get(id) : null)).filter(Boolean);
    const shownVeh = (ui.previewVehId && V && V.get(ui.previewVehId)) || activeVeh || ownedList[0] || null;
    const isShowingActive = !!(shownVeh && activeVeh && shownVeh.id === activeVeh.id);

    if (!shownVeh) {
      return '<div class="prog-card"><div class="prog-sub">No vehicles owned yet. Visit The Garage after a contract.</div></div>';
    }

    return (
      '<div class="char-tab-pane">' +
        '<div class="prog-card">' +
          '<div class="prog-card-hdr">' +
            '<span class="' + rarityCls(shownVeh.rarity) + '">' + escHtml(shownVeh.name) + (isShowingActive ? " [ACTIVE]" : " [PARKED]") + "</span>" +
            '<span class="hub-slot-pill">' + escHtml(shownVeh.vClass) + " • 80×22</span>" +
          "</div>" +
          '<div class="vehicle-portrait-box">' +
            '<canvas id="canvas-char-vehicle" class="sprite-canvas" data-shop-sprite="' + escHtml(shownVeh.spriteAsset || "") + '" data-shop-fallback="' + escHtml(shownVeh.name) + '" data-shop-w="auto"></canvas>' +
          "</div>" +
          '<div class="garage-vehicle-perk">ACTIVE PERK: ' + escHtml(shownVeh.perk) + "</div>" +
          '<div class="prog-sub">UNLOCK SOURCE: ' + escHtml(shownVeh.unlockSource) + "</div>" +
          '<div class="prog-sub" style="color:var(--yellow);margin-top:4px;">Visit <strong>THE GARAGE</strong> Hub between quests to swap your active ride or purchase Autofixer vehicles.</div>' +
        "</div>" +
        '<div class="prog-card" style="margin-top:4px;">' +
          '<div class="prog-card-hdr"><span>OWNED VEHICLES (' + ownedList.length + " / " + (V ? V.LIST.length : 22) + ')</span><span class="pill">TAP TO INSPECT</span></div>' +
          '<div class="hub-list">' +
            ownedList.map(v => {
              const isAct = activeVeh && activeVeh.id === v.id;
              const isPre = shownVeh.id === v.id;
              return (
                '<div class="hub-card-row" style="' + (isPre ? "border-color:var(--cyan);" : "") + '">' +
                  '<div class="hub-card-info">' +
                    '<strong class="' + rarityCls(v.rarity) + '">' + escHtml(v.name) + "</strong>" + (isAct ? ' <span class="pill">ACTIVE</span>' : "") +
                    '<div class="hub-card-desc">' + escHtml(v.perk) + "</div>" +
                  "</div>" +
                  '<button type="button" class="' + (isPre ? "primary" : "cyan-btn") + '" onclick="window.CharModal.previewVehicle(\'' + escHtml(v.id) + '\')">' + (isPre ? "VIEWING" : "INSPECT") + "</button>" +
                "</div>"
              );
            }).join("") +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderRelicPane(st) {
    const P = window.Progression;
    const PD = window.NCS_PROGRESSION_DATA || {};
    const p = (P && P.ensure) ? P.ensure(st) : (st.prog || { relicPoints: 0, relicPerks: {} });
    const relics = Array.isArray(PD.RELIC_PERKS) ? PD.RELIC_PERKS : [];
    return (
      '<div class="char-tab-pane">' +
        '<div class="prog-bar-row"><span class="pill" style="color:var(--pink);">RELIC POINTS: ' + (p.relicPoints || 0) + '</span><span class="hub-meta-txt">POST-HEIST BIOCHIP UNLOCKED</span></div>' +
        '<div class="perk-list">' +
          relics.map(rp => {
            const owned = (P && P.hasRelic) ? P.hasRelic(st, rp.id) : !!(p.relicPerks && p.relicPerks[rp.id]);
            const check = (P && P.canInvestRelic) ? P.canInvestRelic(st, rp.id) : { ok: false };
            const cost = rp.cost || 1;
            const cls = owned ? "is-owned" : (check.ok ? "is-open" : "is-locked");
            return (
              '<div class="perk-row ' + cls + '">' +
                "<div>" +
                  '<div class="perk-row-hdr"><span class="perk-tier-tag">' + escHtml(rp.tier || "RELIC") + "</span><strong>" + escHtml(rp.name) + '</strong><span class="perk-rank-pill">' + (owned ? "ACTIVE" : (cost + " PT")) + "</span></div>" +
                  '<div class="perk-desc">' + escHtml(rp.desc) + "</div>" +
                "</div>" +
                '<div class="perk-row-btns">' +
                  '<button type="button" class="primary" ' + (check.ok ? "" : "disabled") + ' onclick="if(window.Progression){window.Progression.investRelic(window.state,\'' + escHtml(rp.id) + '\');window.CharModal.render();if(window.renderApp)window.renderApp();}">' + (owned ? "✓" : "INSTALL") + "</button>" +
                "</div>" +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</div>"
    );
  }

  function render() {
    const st = window.state;
    const root = getBodyEl();
    if (!st || !root) return;

    const tabs = [
      { id: "OVERVIEW",   label: "OVERVIEW" },
      { id: "ATTR_PERKS", label: "PERKS" },
      { id: "SKILLS",     label: "SKILLS" },
      { id: "CYBERWARE",  label: "CYBERWARE" },
      { id: "VEHICLE",    label: "VEHICLE" }
    ];
    if (st.relicUnlocked) tabs.push({ id: "RELIC", label: "RELIC" });

    let contentHtml = "";
    if (ui.tab === "OVERVIEW") contentHtml = renderOverviewPane(st);
    else if (ui.tab === "ATTR_PERKS") contentHtml = renderAttrPerksPane(st);
    else if (ui.tab === "SKILLS") contentHtml = renderSkillsPane(st);
    else if (ui.tab === "CYBERWARE") contentHtml = renderCyberwarePane(st);
    else if (ui.tab === "VEHICLE") contentHtml = renderVehiclePane(st);
    else if (ui.tab === "RELIC" && st.relicUnlocked) contentHtml = renderRelicPane(st);
    else contentHtml = renderOverviewPane(st);

    root.innerHTML =
      '<div class="char-tabs">' +
        tabs.map(t =>
          '<button type="button" class="char-tab-btn' + (ui.tab === t.id ? " active" : "") + '" onclick="window.CharModal.setTab(\'' + t.id + '\')">' + t.label + "</button>"
        ).join("") +
      "</div>" +
      contentHtml;

    const closeBtn = document.getElementById("btnCloseCharModal");
    if (closeBtn) closeBtn.onclick = close;
    if (window.ItemModal && typeof window.ItemModal.renderShopCanvases === "function") {
      window.ItemModal.renderShopCanvases(root);
    }
    if (ui.tab === "CYBERWARE" && window.CyberwareScreen && typeof window.CyberwareScreen.mount === "function") {
      window.CyberwareScreen.mount(root);
    }
  }

  return {
    open,
    close,
    setTab,
    selectAttr,
    previewVehicle,
    render
  };
})();
