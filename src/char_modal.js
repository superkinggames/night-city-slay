// ============================================================================
// NIGHT CITY SLAY // V AVATAR CHARACTER & LEVELING MODAL (src/char_modal.js)
// Split out of src/modals.js to prevent drift.
// Opens when clicking the V Avatar in the HUD (acknowledging ANM-071 Level-Up
// pulse alerts) and renders the full 4-tab Cyberpunk 2077 (2.0+ / Option B)
// progression interface:
//   1. OVERVIEW: Level 1-60, Street Cred 1-50 & Night City Logistics, Derived
//      Combat Bonuses, Installed Cyberware (22x16 sprites), & Major Arcana Tarot
//   2. ATTRS & PERKS: 5 Core Attributes (4/9/15/20), Option B Perks, Free Respec
//   3. PASSIVE SKILLS: Headhunter, Netrunner, Shinobi, Solo, Engineer (1-60)
//   4. RELIC TREE: All 9 Phantom Liberty Relic Perks (15 pts cap)
// Also exposes window.Modals compatibility facade for legacy callers.
// ============================================================================
window.CharModal = (function () {
  const ui = {
    tab: "overview",      // overview | attrs | skills | relic
    selectedAttr: "body"  // body | reflexes | tech | intelligence | cool
  };

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rarityClass(r) {
    return "rarity-" + escHtml(r || "Common");
  }

  function buildAnimatedBar(cur, max, colorVar, labelRight) {
    const m = Math.max(1, max || 1);
    const pct = Math.min(100, Math.max(0, Math.round((cur / m) * 100)));
    const col = colorVar || "var(--green)";
    return (
      '<div class="cyber-prog-wrap">' +
        '<div class="cyber-prog-track">' +
          '<div class="cyber-prog-fill" style="width:' + pct + '%;--bar-col:' + col + ';"></div>' +
        "</div>" +
        '<span class="cyber-prog-val" style="color:' + col + ';">' + escHtml(labelRight || (cur + "/" + m)) + "</span>" +
      "</div>"
    );
  }

  function ensureDrawerDom() {
    let drawer = document.getElementById("drawer-char");
    if (drawer) return drawer;
    drawer = document.createElement("div");
    drawer.id = "drawer-char";
    drawer.className = "drawer";
    drawer.innerHTML =
      '<div class="drawer-box char-cyber-modal">' +
        '<div class="ascii-box-hdr">' +
          '<span id="drawer-char-title">V // CHARACTER &amp; PROGRESSION</span>' +
          '<button type="button" id="btnCloseCharModal">X</button>' +
        "</div>" +
        '<div id="char-modal-body"></div>' +
      "</div>";
    document.body.appendChild(drawer);
    return drawer;
  }

  function renderOverviewTab(st, p, D) {
    const scTier = window.Progression.getStreetCredTier(st);
    const stats = window.Progression.getDerivedStats(st);
    const caps = D.CAPS;

    const logisticsRows = (D.STREET_CRED_TIERS || []).map(t => {
      const unlocked = p.streetCred >= t.minSc;
      const current = scTier && scTier.title === t.title;
      return (
        '<div class="prog-tier-row ' + (current ? "is-current" : (unlocked ? "is-unlocked" : "is-locked")) + '">' +
          "<span><strong>SC " + t.minSc + "-" + t.maxSc + "</strong> • " + escHtml(t.title) + " (" + Math.round(t.discount * 100) + "% off)</span>" +
          '<span style="color:var(--muted);">' + escHtml(t.logistics) + "</span>" +
        "</div>"
      );
    }).join("");

    const cwList = (Array.isArray(st.cyberware) && st.cyberware.length)
      ? st.cyberware.map((cw, idx) => (
          '<div class="char-gear-chip">' +
            '<div class="char-gear-sprite"><canvas id="canvas-char-cw-' + idx + '" class="sprite-canvas" data-shop-sprite="' + escHtml(cw.spriteAsset || "") + '" data-shop-fallback="' + escHtml(cw.icon || "[CW]") + '" data-shop-w="44"></canvas></div>' +
            '<div class="char-gear-txt">' +
              '<strong class="' + rarityClass(cw.rarity) + '">' + escHtml(cw.name) + "</strong>" +
              '<span style="color:var(--muted);">' + escHtml(cw.slot) + " • " + escHtml(cw.desc) + "</span>" +
            "</div>" +
          "</div>"
        )).join("")
      : '<span style="font-size:9px;color:var(--muted);">No Cyberware installed yet (visit Viktor&apos;s Clinic).</span>';

    const tarotList = (Array.isArray(st.tarots) && st.tarots.length)
      ? st.tarots.map((tc, idx) => (
          '<div class="char-gear-chip">' +
            '<div class="char-gear-sprite-wide"><canvas id="canvas-char-tarot-' + idx + '" class="sprite-canvas" data-shop-sprite="' + escHtml(tc.spriteAsset || "") + '" data-shop-fallback="' + escHtml(tc.symbol || "[TAROT]") + '" data-shop-w="64"></canvas></div>' +
            '<div class="char-gear-txt">' +
              '<strong class="rarity-Iconic">' + escHtml(tc.name) + "</strong>" +
              '<span style="color:var(--green);">+ ' + escHtml(tc.buff) + "</span>" +
              '<span style="color:var(--pink);">- ' + escHtml(tc.debuff) + "</span>" +
            "</div>" +
          "</div>"
        )).join("")
      : '<span style="font-size:9px;color:var(--muted);">No Major Arcana Tarot carried yet (visit Misty&apos;s or defeat Elites/Bosses).</span>';

    return (
      '<div class="prog-grid-2">' +
        '<div class="prog-card">' +
          '<div class="prog-card-hdr"><span>CHARACTER LEVEL</span><strong>LVL ' + p.level + "/" + caps.maxLevel + "</strong></div>" +
          buildAnimatedBar(p.xp, p.xpNext, "var(--green)", p.xp + "/" + p.xpNext + " XP") +
          '<div class="prog-sub">Each level grants +1 Attribute Pt &amp; +1 Perk Pt.</div>' +
          '<div class="prog-pts-row">' +
            '<span class="pill">ATTR PTS: ' + p.attrPoints + "</span>" +
            '<span class="pill">PERK PTS: ' + p.perkPoints + "</span>" +
            (st.relicUnlocked ? ('<span class="pill" style="color:var(--yellow);">RELIC PTS: ' + p.relicPoints + "/" + caps.maxRelicPoints + "</span>") : "") +
          "</div>" +
        "</div>" +
        '<div class="prog-card">' +
          '<div class="prog-card-hdr"><span>STREET CRED (OPTION B)</span><strong>SC ' + p.streetCred + "/" + caps.maxStreetCred + "</strong></div>" +
          buildAnimatedBar(p.streetCredXp, p.streetCredNext, "var(--cyan)", p.streetCredXp + "/" + p.streetCredNext + " SC") +
          '<div class="prog-sub">Rank: <strong style="color:var(--yellow);">' + escHtml(scTier ? scTier.title : "Street Nobody") + "</strong> • Discount: <strong>" + Math.round((stats.vendorDiscount || 0) * 100) + "%</strong></div>" +
        "</div>" +
      "</div>" +
      '<div class="prog-card" style="margin-top:6px;">' +
        '<div class="prog-card-hdr"><span>DERIVED COMBAT BONUSES</span><span>LIFEPATH: ' + escHtml(st.lifepath.toUpperCase()) + "</span></div>" +
        '<div class="prog-stat-pills">' +
          '<span class="pill">+MAX HP: ' + stats.bonusMaxHp + "</span>" +
          '<span class="pill">+MAX RAM: ' + stats.bonusMaxRam + "</span>" +
          '<span class="pill">+START BLK: ' + stats.bonusStartBlock + "</span>" +
          '<span class="pill">+CRIT: ' + (stats.bonusCritChance * 100).toFixed(1) + "%</span>" +
          '<span class="pill">+CRIT DMG: ' + Math.round(stats.bonusCritDmg * 100) + "%</span>" +
          '<span class="pill">BELT SLOTS: ' + (st.belt ? st.belt.length : 4) + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="prog-card" style="margin-top:6px;">' +
        '<div class="prog-card-hdr"><span>INSTALLED CYBERWARE</span><span>' + (st.cyberware ? st.cyberware.length : 0) + " ACTIVE</span></div>" +
        '<div class="char-gear-list">' + cwList + "</div>" +
      "</div>" +
      '<div class="prog-card" style="margin-top:6px;">' +
        '<div class="prog-card-hdr"><span>MAJOR ARCANA TAROT RELICS</span><span>' + (st.tarots ? st.tarots.length : 0) + " CARRIED</span></div>" +
        '<div class="char-gear-list">' + tarotList + "</div>" +
      "</div>" +
      '<div class="prog-card" style="margin-top:6px;">' +
        '<div class="prog-card-hdr"><span>NIGHT CITY LOGISTICS MILESTONES (STREET CRED)</span><span>OPTION B LOCKED</span></div>' +
        '<div class="prog-tier-list">' + logisticsRows + "</div>" +
      "</div>"
    );
  }

  function renderAttrsPerksTab(st, p, D) {
    const caps = D.CAPS;
    const attrs = D.ATTRIBUTES || [];
    const curAttr = attrs.find(a => a.id === ui.selectedAttr) || attrs[0];
    const curVal = p.attrs[curAttr.id] || 3;

    const attrCards = attrs.map(a => {
      const val = p.attrs[a.id] || 3;
      const sel = a.id === curAttr.id;
      const canAdd = p.attrPoints > 0 && val < caps.maxAttribute;
      return (
        '<div class="attr-chip ' + (sel ? "is-selected" : "") + '" style="border-color:' + (sel ? a.color : "var(--border)") + ';" data-sel-attr="' + a.id + '">' +
          '<div class="attr-chip-top"><span style="color:' + a.color + ';font-weight:900;">' + a.short + '</span><strong>' + val + "/" + caps.maxAttribute + "</strong></div>" +
          '<button type="button" class="attr-plus-btn" data-add-attr="' + a.id + '" ' + (canAdd ? "" : "disabled") + ">+1</button>" +
        "</div>"
      );
    }).join("");

    const perks = (D.PERKS || []).filter(pk => pk.attr === curAttr.id);
    const perkRows = perks.map(pk => {
      const rank = p.perks[pk.id] || 0;
      const unlockedTier = curVal >= pk.req;
      const canAdd = window.Progression.canInvestPerk(st, pk.id).ok;
      const canSub = rank > 0;
      return (
        '<div class="perk-row ' + (rank > 0 ? "is-owned" : (unlockedTier ? "is-open" : "is-locked")) + '">' +
          '<div class="perk-row-main">' +
            '<div class="perk-row-hdr">' +
              '<span class="perk-tier-tag">' + escHtml(pk.tier.toUpperCase()) + " (" + pk.req + ")</span>" +
              "<strong>" + escHtml(pk.name) + "</strong>" +
              (pk.optionB ? '<span class="optb-tag">OPT-B</span>' : "") +
              '<span class="perk-rank-pill">' + rank + "/" + pk.maxRank + "</span>" +
            "</div>" +
            '<div class="perk-desc">' + escHtml(pk.desc) + "</div>" +
          "</div>" +
          '<div class="perk-row-btns">' +
            '<button type="button" class="primary" data-add-perk="' + pk.id + '" ' + (canAdd ? "" : "disabled") + ">+</button>" +
            '<button type="button" data-sub-perk="' + pk.id + '" ' + (canSub ? "" : "disabled") + ">-</button>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="prog-bar-row">' +
        '<span class="pill">ATTR PTS: ' + p.attrPoints + "</span>" +
        '<span class="pill">PERK PTS: ' + p.perkPoints + "</span>" +
        '<button type="button" id="btnRespecPerks" class="cyan-btn">FREE RESPEC ALL PERKS</button>' +
      "</div>" +
      '<div class="attr-strip">' + attrCards + "</div>" +
      '<div class="prog-card" style="margin-top:6px;">' +
        '<div class="prog-card-hdr"><span style="color:' + curAttr.color + ';">' + escHtml(curAttr.name) + " (" + curVal + "/" + caps.maxAttribute + ')</span><span style="color:var(--muted);">TIERS: 4 / 9 / 15 / 20</span></div>' +
        '<div class="prog-sub">' + escHtml(curAttr.statRule) + " • " + escHtml(curAttr.affinities) + "</div>" +
        '<div class="perk-list">' + perkRows + "</div>" +
      "</div>"
    );
  }

  function renderSkillsTab(st, p, D) {
    const tracks = (D.PASSIVE_SKILLS || []).map(sk => {
      const s = (p.skills && p.skills[sk.id]) || { rank: 1, xp: 0, next: 25 };
      const unlockedCount = (sk.milestones || []).filter(m => s.rank >= m.rank).length;
      const nextMs = (sk.milestones || []).find(m => s.rank < m.rank);
      const msChips = (sk.milestones || []).map(m => {
        const hit = s.rank >= m.rank;
        return '<span class="ms-chip ' + (hit ? "hit" : "") + (m.perkPt ? " perk-ms" : "") + '" title="Rank ' + m.rank + ": " + escHtml(m.desc) + '">R' + m.rank + (m.perkPt ? " ★" : "") + "</span>";
      }).join("");

      return (
        '<div class="prog-card" style="margin-bottom:5px;">' +
          '<div class="prog-card-hdr"><span style="color:' + sk.color + ';">' + escHtml(sk.name.toUpperCase()) + "</span><strong>RANK " + s.rank + "/60</strong></div>" +
          buildAnimatedBar(s.xp, s.next, sk.color, s.xp + "/" + s.next + " XP • " + unlockedCount + "/12 MS") +
          '<div class="prog-sub">Earned from: ' + escHtml(sk.xpHint) + "</div>" +
          '<div class="prog-sub">Next: <strong style="color:var(--text);">' + (nextMs ? ("R" + nextMs.rank + " — " + escHtml(nextMs.desc)) : "MAXED OUT!") + "</strong></div>" +
          '<div class="ms-row">' + msChips + "</div>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="prog-sub" style="margin-bottom:5px;">Passive Skills level automatically as you play matching cards. ★ = +1 Bonus Perk Point (Ranks 15 &amp; 35).</div>' +
      tracks
    );
  }

  function renderRelicTab(st, p, D) {
    const perks = (D.RELIC_PERKS || []).map(rk => {
      const owned = !!p.relicPerks[rk.id];
      const check = window.Progression.canInvestRelic(st, rk.id);
      return (
        '<div class="perk-row ' + (owned ? "is-owned" : (check.ok ? "is-open" : "is-locked")) + '">' +
          '<div class="perk-row-main">' +
            '<div class="perk-row-hdr">' +
              '<span class="perk-tier-tag" style="color:' + (rk.tier === "Major" ? "var(--yellow)" : "var(--cyan)") + ';">' + rk.tier.toUpperCase() + " (" + rk.cost + " PT)</span>" +
              "<strong>" + escHtml(rk.name) + "</strong>" +
              (owned ? '<span class="perk-rank-pill">ACTIVE</span>' : "") +
            "</div>" +
            '<div class="perk-desc">' + escHtml(rk.desc) + "</div>" +
          "</div>" +
          '<div class="perk-row-btns">' +
            '<button type="button" class="primary" data-buy-relic="' + rk.id + '" ' + (check.ok ? "" : "disabled") + ">" + (owned ? "✓" : "UNLOCK") + "</button>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="prog-bar-row">' +
        '<span class="pill" style="color:var(--yellow);">RELIC PTS AVAILABLE: ' + p.relicPoints + "</span>" +
        '<span class="pill">COLLECTED: ' + p.relicPointsTotal + "/15</span>" +
      "</div>" +
      '<div class="prog-sub" style="margin-bottom:6px;">Defeat Bosses &amp; breach Militech Data Terminals to earn up to 15 Phantom Liberty Relic Points.</div>' +
      '<div class="perk-list">' + perks + "</div>"
    );
  }

  function render() {
    const st = window.state;
    if (!st || !window.Progression || !window.NCS_PROGRESSION_DATA) return;
    const p = window.Progression.ensure(st);
    const D = window.NCS_PROGRESSION_DATA;

    const drawer = ensureDrawerDom();
    const body = document.getElementById("char-modal-body");
    if (!body) return;

    const titleEl = document.getElementById("drawer-char-title");
    if (titleEl) {
      titleEl.textContent = "V [" + st.lifepath.toUpperCase() + "] // LVL " + p.level + " • SC " + p.streetCred;
    }

    if (ui.tab === "relic" && !st.relicUnlocked) ui.tab = "overview";

    const tabs = [
      { id: "overview",  label: "OVERVIEW" },
      { id: "cyberware", label: "CYBERWARE (" + (st.cyberware ? st.cyberware.length : 0) + ")" },
      { id: "attrs",     label: "ATTRS & PERKS" + ((p.attrPoints + p.perkPoints) > 0 ? (" (" + (p.attrPoints + p.perkPoints) + ")") : "") },
      { id: "skills",    label: "PASSIVE SKILLS" }
    ];
    if (st.relicUnlocked) {
      tabs.push({ id: "relic", label: "RELIC TREE" + (p.relicPoints > 0 ? (" (" + p.relicPoints + ")") : "") });
    }

    let tabBody = "";
    if (ui.tab === "overview") tabBody = renderOverviewTab(st, p, D);
    else if (ui.tab === "cyberware") {
      tabBody = (window.CyberwareScreen && window.CyberwareScreen.renderHtml)
        ? window.CyberwareScreen.renderHtml(st, { mode: "field" })
        : renderOverviewTab(st, p, D);
    } else if (ui.tab === "attrs") tabBody = renderAttrsPerksTab(st, p, D);
    else if (ui.tab === "skills") tabBody = renderSkillsTab(st, p, D);
    else tabBody = renderRelicTab(st, p, D);

    body.innerHTML =
      '<div class="char-tabs">' +
        tabs.map(t => '<button type="button" class="char-tab-btn ' + (ui.tab === t.id ? "active" : "") + '" data-char-tab="' + t.id + '">' + escHtml(t.label) + "</button>").join("") +
      "</div>" +
      '<div class="char-tab-pane">' + tabBody + "</div>";

    const closeBtn = document.getElementById("btnCloseCharModal");
    if (closeBtn) closeBtn.onclick = close;

    body.querySelectorAll("[data-char-tab]").forEach(btn => {
      btn.onclick = () => { ui.tab = btn.getAttribute("data-char-tab"); render(); };
    });

    body.querySelectorAll("[data-sel-attr]").forEach(el => {
      el.onclick = e => {
        if (e.target && e.target.hasAttribute("data-add-attr")) return;
        ui.selectedAttr = el.getAttribute("data-sel-attr");
        render();
      };
    });

    body.querySelectorAll("[data-add-attr]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const attrId = btn.getAttribute("data-add-attr");
        if (window.Progression.investAttribute(st, attrId)) {
          ui.selectedAttr = attrId;
          render();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    body.querySelectorAll("[data-add-perk]").forEach(btn => {
      btn.onclick = () => {
        if (window.Progression.investPerk(st, btn.getAttribute("data-add-perk"))) {
          render();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    body.querySelectorAll("[data-sub-perk]").forEach(btn => {
      btn.onclick = () => {
        if (window.Progression.refundPerk(st, btn.getAttribute("data-sub-perk"))) {
          render();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    const respecBtn = document.getElementById("btnRespecPerks");
    if (respecBtn) {
      respecBtn.onclick = () => {
        const n = window.Progression.respecAllPerks(st);
        if (n > 0 && typeof window.logMsg === "function") window.logMsg(">> FREE PERK RESPEC: Refunded " + n + " Perk Point(s).");
        render();
        if (window.renderApp) window.renderApp();
      };
    }

    body.querySelectorAll("[data-buy-relic]").forEach(btn => {
      btn.onclick = () => {
        if (window.Progression.investRelic(st, btn.getAttribute("data-buy-relic"))) {
          render();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    drawer.classList.add("open");
    if (window.ItemModal && typeof window.ItemModal.renderShopCanvases === "function") {
      window.ItemModal.renderShopCanvases(body);
    }
    if (window.CyberwareScreen && typeof window.CyberwareScreen.mount === "function") {
      window.CyberwareScreen.mount(body);
    }
  }

  function open(tabName) {
    if (tabName) ui.tab = tabName;
    if (window.state) window.state.levelUpPulseUntil = 0; // Acknowledge Level-Up burst alert
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.GameMusic) window.GameMusic.setDucked(true);
    render();
  }

  function close() {
    const drawer = document.getElementById("drawer-char");
    if (drawer) drawer.classList.remove("open");
    if (window.GameMusic) window.GameMusic.setDucked(false);
    if (window.renderApp) window.renderApp();
  }

  return {
    open,
    close,
    render
  };
})();

// Backwards-compatible unified facade for callers expecting window.Modals
window.Modals = {
  openBeltItem: function (idx) { if (window.ItemModal) window.ItemModal.open(idx); },
  closeBeltItem: function () { if (window.ItemModal) window.ItemModal.close(); },
  openCharModal: function (tab) { if (window.CharModal) window.CharModal.open(tab); },
  closeCharModal: function () { if (window.CharModal) window.CharModal.close(); },
  closeAll: function () {
    if (window.ItemModal) window.ItemModal.close();
    if (window.CharModal) window.CharModal.close();
  }
};
