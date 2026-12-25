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
    const cwCount = Array.isArray(st.cyberware) ? st.cyberware.length : 0;

    return (
      '<div class="char-tab-pane">' +
        '<div class="prog-grid-2">' +
          '<div class="prog-card">' +
            '<div class="prog-card-hdr"><span>RUNNER LEVEL ' + st.level + ' / 60</span><span class="pill">' + escHtml(st.lifepath.toUpperCase()) + "</span></div>" +
            cyberBar(lvlPct, xpCur + "/" + xpMax + " XP", "var(--cyan)") +
            '<div class="prog-pts-row">' +
              '<span class="pill">ATTR PTS: ' + (p.attrPoints || 0) + "</span>" +
              '<span class="pill" style="color:var(--yellow);">PERK PTS: ' + (p.perkPoints || 0) + "</span>" +
              (st.relicUnlocked ? ('<span class="pill" style="color:var(--pink);">RELIC PTS: ' + (p.relicPoints || 0) + "</span>") : "") +
            "</div>" +
            '<div class="prog-stat-pills">' +
              '<span class="ms-chip hit">HP ' + st.hp + "/" + st.maxHp + "</span>" +
              '<span class="ms-chip hit">RAM ' + st.maxRam + "</span>" +
              '<span class="ms-chip">START BLK +' + (stats.bonusStartBlock || 0) + "</span>" +
              '<span class="ms-chip">CRIT +' + (Math.round((stats.bonusCritChance || 0) * 1000) / 10) + "%</span>" +
              '<span class="ms-chip">CRIT DMG +' + Math.round((stats.bonusCritDmg || 0) * 100) + "%</span>" +
              '<span class="ms-chip">SHOP -' + Math.round((stats.vendorDiscount || 0) * 100) + "%</span>" +
              '<span class="ms-chip">IMPLANTED: ' + cwCount + "</span>" +
            "</div>" +
            (activeVeh
              ? ('<div class="prog-sub" style="margin-top:6px;padding-top:4px;border-top:1px dotted var(--border);">' +
                  'ACTIVE RIDE: <strong class="' + rarityCls(activeVeh.rarity) + '">' + escHtml(activeVeh.name) + '</strong><br/>' +
                  '<span style="color:var(--cyan);">' + escHtml(activeVeh.perk) + "</span>" +
                "</div>")
              : "") +
          "</div>" +
          '<div class="prog-card">' +
            '<div class="prog-card-hdr">' +
              "<span>STREET CRED " + scLvl + " // " + escHtml((curTier && curTier.title ? curTier.title : "STREET NOBODY").toUpperCase()) + "</span>" +
              '<span class="eddies-text">E$' + st.eddies + "</span>" +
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
        "</div>" +
        '<div class="prog-card" style="margin-top:4px;">' +
          '<div class="prog-card-hdr"><span>MAJOR ARCANA TAROT RELICS (' + tarots.length + ')</span><span class="pill">18×36</span></div>' +
          (tarots.length
            ? ('<div class="char-gear-list">' + tarots.map((tc, i) => (
                '<div class="char-gear-chip">' +
                  '<div class="char-gear-sprite-wide">' +
                    '<canvas id="canvas-char-tarot-' + i + '" class="sprite-canvas" data-shop-sprite="' + escHtml(tc.spriteAsset || "") + '" data-shop-fallback="' + escHtml(tc.symbol || "[T]") + '" data-shop-w="44"></canvas>' +
                  "</div>" +
                  '<div class="char-gear-txt">' +
                    '<strong class="rarity-Iconic">' + escHtml(tc.name) + "</strong>" +
                    '<span class="hub-tarot-buff">+ ' + escHtml(tc.buff) + "</span>" +
                    '<span class="hub-tarot-debuff">- ' + escHtml(tc.debuff) + "</span>" +
                  "</div>" +
                "</div>"
              )).join("") + "</div>")
            : '<div class="prog-sub">No Tarot cards yet. Defeat Elites/Bosses or visit Misty\'s Esoterica.</div>') +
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
