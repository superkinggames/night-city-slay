// ============================================================================
// NIGHT CITY SLAY // V CHARACTER & INSPECTION MODAL (src/char_modal.js)
// Implements:
//   - OVERVIEW Tab: Level XP & Street Cred animated bars (ANM-072), Night City
//     Logistics tiers, derived stats, and owned Major Arcana Tarots (18x36)
//   - ATTR & PERKS Tab: 5 Core Attributes, free perk respec, tier-gated perks
//   - SKILLS Tab: 5 auto-leveling Passive Skill tracks (1-60) & milestones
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
    if (window.state && !window.state.relicUnlocked && ui.tab === "RELIC") ui.tab = "OVERVIEW";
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
    const p = st.prog || { xp: 0, xpToNext: 100, streetCred: 1, scXp: 0, scXpToNext: 80, attrPoints: 0, perkPoints: 0, relicPoints: 0 };
    const stats = P ? P.getDerivedStats(st) : { bonusHp: 0, bonusRam: 0, startBlock: 0, bonusCritChance: 0, bonusCritDmg: 0, vendorDiscount: 0 };
    const lvlPct = Math.min(100, Math.round(((p.xp || 0) / Math.max(1, p.xpToNext || 100)) * 100));
    const scPct = Math.min(100, Math.round(((p.scXp || 0) / Math.max(1, p.scXpToNext || 80)) * 100));
    const tiers = Array.isArray(PD.STREET_CRED_TIERS) ? PD.STREET_CRED_TIERS : [];
    const tarots = Array.isArray(st.tarots) ? st.tarots : [];

    return (
      '<div class="char-tab-pane">' +
        '<div class="prog-grid-2">' +
          '<div class="prog-card">' +
            '<div class="prog-card-hdr"><span>RUNNER LEVEL ' + st.level + '</span><span class="pill">' + escHtml(st.lifepath.toUpperCase()) + "</span></div>" +
            cyberBar(lvlPct, (p.xp || 0) + "/" + (p.xpToNext || 100) + " XP", "var(--cyan)") +
            '<div class="prog-pts-row">' +
              '<span class="pill">ATTR PTS: ' + (p.attrPoints || 0) + "</span>" +
              '<span class="pill" style="color:var(--yellow);">PERK PTS: ' + (p.perkPoints || 0) + "</span>" +
              (st.relicUnlocked ? ('<span class="pill" style="color:var(--pink);">RELIC PTS: ' + (p.relicPoints || 0) + "</span>") : "") +
            "</div>" +
            '<div class="prog-stat-pills">' +
              '<span class="ms-chip hit">HP ' + st.hp + "/" + st.maxHp + "</span>" +
              '<span class="ms-chip hit">RAM ' + st.maxRam + "</span>" +
              '<span class="ms-chip">CRIT +' + Math.round((stats.bonusCritChance || 0) * 100) + "%</span>" +
              '<span class="ms-chip">SHOP -' + Math.round((stats.vendorDiscount || 0) * 100) + "%</span>" +
            "</div>" +
          "</div>" +
          '<div class="prog-card">' +
            '<div class="prog-card-hdr"><span>STREET CRED ' + (p.streetCred || 1) + '</span><span class="eddies-text">E$' + st.eddies + "</span></div>" +
            cyberBar(scPct, (p.scXp || 0) + "/" + (p.scXpToNext || 80) + " SC", "var(--yellow)") +
            '<div class="prog-tier-list">' +
              tiers.map(t => {
                const cur = (p.streetCred || 1) >= t.min && (p.streetCred || 1) <= (t.max || 99);
                const unl = (p.streetCred || 1) >= t.min;
                return (
                  '<div class="prog-tier-row ' + (cur ? "is-current" : (unl ? "is-unlocked" : "is-locked")) + '">' +
                    "<strong>SC " + t.min + "+ — " + escHtml(t.label || t.name) + "</strong>" +
                    '<span style="color:var(--muted);">' + escHtml(t.perk || t.desc || "") + "</span>" +
                  "</div>"
                );
              }).join("") +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="prog-card" style="margin-top:4px;">' +
          '<div class="prog-card-hdr"><span>MAJOR ARCANA TAROT RELICS (' + tarots.length + ")</span><span class=\"pill\">18×36</span></div>" +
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
    const p = st.prog || { attrs: {}, perks: {}, attrPoints: 0, perkPoints: 0 };
    const attrsDef = PD.ATTRIBUTES || [];
    const attrKeys = Array.isArray(attrsDef)
      ? attrsDef
      : Object.keys(attrsDef).map(k => ({ key: k, ...(attrsDef[k] || {}) }));
    const selKey = ui.attr || (attrKeys[0] && attrKeys[0].key) || "body";
    const selVal = (p.attrs && p.attrs[selKey]) || 3;
    const perksAll = Array.isArray(PD.PERKS) ? PD.PERKS : [];
    const treePerks = perksAll.filter(pk => pk.attr === selKey);

    return (
      '<div class="char-tab-pane">' +
        '<div class="prog-bar-row">' +
          '<span class="pill">ATTR PTS: ' + (p.attrPoints || 0) + ' | PERK PTS: ' + (p.perkPoints || 0) + "</span>" +
          '<button type="button" class="cyan-btn" onclick="if(window.Progression){window.Progression.respecAllPerks(window.state,window.logMsg);window.CharModal.render();if(window.renderApp)window.renderApp();}">FREE PERK RESPEC</button>' +
        "</div>" +
        '<div class="attr-strip">' +
          attrKeys.map(a => {
            const k = a.key || a.id;
            const val = (p.attrs && p.attrs[k]) || 3;
            const isSel = k === selKey;
            const canAdd = (p.attrPoints || 0) > 0 && val < 20;
            return (
              '<div class="attr-chip' + (isSel ? " is-selected" : "") + '" onclick="window.CharModal.selectAttr(\'' + escHtml(k) + '\')">' +
                '<div class="attr-chip-top"><strong>' + escHtml((a.short || a.name || k).toUpperCase().slice(0, 5)) + '</strong><span style="color:var(--yellow);font-size:12px;">' + val + "</span></div>" +
                '<button type="button" class="attr-plus-btn" ' + (canAdd ? "" : "disabled") + ' onclick="event.stopPropagation();if(window.Progression){window.Progression.investAttribute(window.state,\'' + escHtml(k) + '\',window.logMsg);window.CharModal.render();if(window.renderApp)window.renderApp();}">+1</button>' +
              "</div>"
            );
          }).join("") +
        "</div>" +
        '<div class="perk-list">' +
          treePerks.map(pk => {
            const rank = (P && P.getPerkRank) ? P.getPerkRank(st, pk.id) : ((p.perks && p.perks[pk.id]) || 0);
            const maxR = pk.maxRank || 1;
            const reqAttr = pk.reqAttr || 4;
            const unlocked = selVal >= reqAttr;
            const canBuy = unlocked && (p.perkPoints || 0) > 0 && rank < maxR;
            const canRefund = rank > 0;
            const cls = rank > 0 ? "is-owned" : (unlocked ? "is-open" : "is-locked");
            return (
              '<div class="perk-row ' + cls + '">' +
                "<div>" +
                  '<div class="perk-row-hdr">' +
                    '<span class="perk-tier-tag">' + escHtml(pk.tier || ("REQ " + reqAttr)) + "</span>" +
                    "<strong>" + escHtml(pk.name) + "</strong>" +
                    '<span class="perk-rank-pill">' + rank + "/" + maxR + "</span>" +
                  "</div>" +
                  '<div class="perk-desc">' + escHtml(pk.desc) + " (Req " + escHtml(selKey.toUpperCase()) + " " + reqAttr + ")</div>" +
                "</div>" +
                '<div class="perk-row-btns">' +
                  '<button type="button" class="primary" ' + (canBuy ? "" : "disabled") + ' onclick="if(window.Progression){window.Progression.investPerk(window.state,\'' + escHtml(pk.id) + '\',window.logMsg);window.CharModal.render();if(window.renderApp)window.renderApp();}">+</button>' +
                  '<button type="button" ' + (canRefund ? "" : "disabled") + ' onclick="if(window.Progression){window.Progression.refundPerk(window.state,\'' + escHtml(pk.id) + '\',window.logMsg);window.CharModal.render();if(window.renderApp)window.renderApp();}">-</button>' +
                "</div>" +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</div>"
    );
  }

  function renderSkillsPane(st) {
    const PD = window.NCS_PROGRESSION_DATA || {};
    const p = st.prog || { skills: {} };
    const skillsDef = Array.isArray(PD.SKILLS) ? PD.SKILLS : Object.keys(PD.SKILLS || {}).map(k => ({ key: k, ...(PD.SKILLS[k] || {}) }));

    return (
      '<div class="char-tab-pane">' +
        skillsDef.map(sk => {
          const k = sk.key || sk.id;
          const cur = (p.skills && p.skills[k]) || { rank: 1, xp: 0, xpToNext: 100 };
          const pct = Math.min(100, Math.round(((cur.xp || 0) / Math.max(1, cur.xpToNext || 100)) * 100));
          const ms = Array.isArray(sk.milestones) ? sk.milestones : [];
          return (
            '<div class="prog-card">' +
              '<div class="prog-card-hdr"><span>' + escHtml((sk.name || k).toUpperCase()) + '</span><span class="pill">RANK ' + (cur.rank || 1) + "/60</span></div>" +
              cyberBar(pct, (cur.xp || 0) + "/" + (cur.xpToNext || 100) + " XP", "var(--green)") +
              '<div class="ms-row">' +
                ms.map(m => {
                  const hit = (cur.rank || 1) >= m.rank;
                  const isPerk = /perk/i.test(m.desc || "");
                  return '<span class="ms-chip' + (hit ? " hit" : "") + (isPerk ? " perk-ms" : "") + '" title="' + escHtml(m.desc || "") + '">R' + m.rank + ": " + escHtml((m.desc || "").slice(0, 26)) + "</span>";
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
            '<canvas id="canvas-char-vehicle" class="sprite-canvas" data-shop-sprite="' + escHtml(shownVeh.spriteAsset || "") + '" data-shop-fallback="' + escHtml(shownVeh.name) + '"></canvas>' +
          "</div>" +
          '<div class="garage-vehicle-perk">ACTIVE PERK: ' + escHtml(shownVeh.perk) + "</div>" +
          '<div class="prog-sub">UNLOCK SOURCE: ' + escHtml(shownVeh.unlockSource) + "</div>" +
          '<div class="prog-sub" style="color:var(--yellow);margin-top:4px;">Visit <strong>THE GARAGE</strong> Hub between quests to swap your active ride or purchase Autofixer vehicles.</div>' +
        "</div>" +
        '<div class="prog-card" style="margin-top:4px;">' +
          '<div class="prog-card-hdr"><span>OWNED VEHICLES (' + ownedList.length + " / " + (V ? V.LIST.length : 22) + ")</span><span class=\"pill\">TAP TO INSPECT</span></div>" +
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
    const p = st.prog || { relicPoints: 0, relics: {} };
    const relics = Array.isArray(PD.RELIC_PERKS) ? PD.RELIC_PERKS : [];
    return (
      '<div class="char-tab-pane">' +
        '<div class="prog-bar-row"><span class="pill" style="color:var(--pink);">RELIC POINTS: ' + (p.relicPoints || 0) + '</span><span class="hub-meta-txt">POST-HEIST BIOCHIP UNLOCKED</span></div>' +
        '<div class="perk-list">' +
          relics.map(rp => {
            const owned = (P && P.hasRelic) ? P.hasRelic(st, rp.id) : !!(p.relics && p.relics[rp.id]);
            const cost = rp.cost || 1;
            const canBuy = !owned && (p.relicPoints || 0) >= cost;
            return (
              '<div class="perk-row ' + (owned ? "is-owned" : "is-open") + '">' +
                "<div>" +
                  '<div class="perk-row-hdr"><span class="perk-tier-tag">' + escHtml(rp.tier || "RELIC") + "</span><strong>" + escHtml(rp.name) + '</strong><span class="perk-rank-pill">' + (owned ? "ACTIVE" : (cost + " PT")) + "</span></div>" +
                  '<div class="perk-desc">' + escHtml(rp.desc) + "</div>" +
                "</div>" +
                '<div class="perk-row-btns">' +
                  '<button type="button" class="primary" ' + (canBuy ? "" : "disabled") + ' onclick="if(window.Progression){window.Progression.investRelic(window.state,\'' + escHtml(rp.id) + '\',window.logMsg);window.CharModal.render();if(window.renderApp)window.renderApp();}">' + (owned ? "✓" : "INSTALL") + "</button>" +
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

    if (window.RenderAssets && typeof window.RenderAssets.paintShopSprites === "function") {
      window.RenderAssets.paintShopSprites(root);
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
