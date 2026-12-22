// ============================================================================
// NIGHT CITY SLAY // INTERACTIVE MODALS MODULE (src/modals.js)
// Implements two core CP - MDS UI modals with zero engine/renderer drift:
//   1. Belt Item Inspection & Use Modal (Core Mechanics!A64 / Items!J9)
//      - Click any filled Belt slot to inspect Primary Effect, Tradeoff,
//        RAM Cost, Rarity-colored Name, and a V-Avatar-sized (22x16) sprite
//        preview box (auto-loads item_<slug>_22x16.json with ASCII fallback)
//      - Explicit [USE ITEM] and [CLOSE] buttons to prevent blind accidental use
//   2. V Avatar Character & Leveling Modal (CP2077 2.0+ / Phantom Liberty / Option B)
//      - Click V Avatar in HUD to open 4-tab progression window:
//        OVERVIEW (Level 1-60, Street Cred 1-50 & Night City Logistics, Vitals)
//        ATTRIBUTES & PERKS (5 Core Attributes, 4/9/15/20 tiers, Free Respec)
//        PASSIVE SKILLS (Headhunter, Netrunner, Shinobi, Solo, Engineer 1-60)
//        RELIC TREE (Phantom Liberty 9 Perks / 15 Relic Points)
// ============================================================================
window.Modals = (function () {
  const ui = {
    beltSlotIdx: null,
    charTab: "overview",   // overview | attrs | skills | relic
    selectedAttr: "body"   // body | reflexes | tech | intelligence | cool
  };

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rarityClass(r) {
    if (window.RenderViews && window.RenderViews.getRarityClass) {
      return window.RenderViews.getRarityClass(r);
    }
    return "rarity-" + escHtml(r || "Common");
  }

  function ensureDrawerDom(drawerId, titleHtml, bodyId, closeBtnId) {
    let drawer = document.getElementById(drawerId);
    if (drawer) return drawer;
    drawer = document.createElement("div");
    drawer.id = drawerId;
    drawer.className = "drawer";
    drawer.innerHTML =
      '<div class="drawer-box">' +
        '<div class="ascii-box-hdr">' +
          '<span id="' + drawerId + '-title">' + titleHtml + "</span>" +
          '<button type="button" id="' + closeBtnId + '">X</button>' +
        "</div>" +
        '<div id="' + bodyId + '"></div>' +
      "</div>";
    document.body.appendChild(drawer);
    return drawer;
  }

  function buildBar(cur, max, len) {
    const n = len || 14;
    const m = Math.max(1, max || 1);
    const fill = Math.min(n, Math.max(0, Math.round((cur / m) * n)));
    return "[" + "█".repeat(fill) + "░".repeat(Math.max(0, n - fill)) + "]";
  }

  // Build a crisp 22x16 ASCII fallback card if item_<slug>_22x16.json is not yet in assets/
  function buildItemFallbackArt(item) {
    const icon = String((item && item.icon) || "[ITM]").slice(0, 14);
    const cat = String((item && item.category) || "ITEM").toUpperCase().slice(0, 18);
    const padCenter = (s, w) => {
      const str = String(s || "").slice(0, w);
      const l = Math.floor((w - str.length) / 2);
      return " ".repeat(Math.max(0, l)) + str + " ".repeat(Math.max(0, w - str.length - l));
    };
    const lines = [
      "╔════════════════════╗",
      "║" + padCenter("22x16 ITEM ART", 20) + "║",
      "╠════════════════════╣",
      "║" + " ".repeat(20) + "║",
      "║" + padCenter("░░▒▒▓▓▒▒░░", 20) + "║",
      "║" + " ".repeat(20) + "║",
      "║" + padCenter(icon, 20) + "║",
      "║" + " ".repeat(20) + "║",
      "║" + padCenter("░░▒▒▓▓▒▒░░", 20) + "║",
      "║" + " ".repeat(20) + "║",
      "╠════════════════════╣",
      "║" + padCenter(cat, 20) + "║",
      "║" + padCenter((item && item.rarity ? item.rarity.toUpperCase() : "COMMON"), 20) + "║",
      "║" + padCenter("STUDIO READY", 20) + "║",
      "║" + " ".repeat(20) + "║",
      "╚════════════════════╝"
    ];
    return lines.join("\n");
  }

  // ==========================================================================
  // 1. BELT ITEM INSPECTION & USE MODAL (22x16 V-Avatar-Sized Sprite Box)
  // ==========================================================================
  function drawBeltItemSprite(item) {
    if (!item || !window.SpriteCanvas) return;
    const canvas = document.getElementById("canvas-modal-item");
    if (!canvas) return;
    const fallback = buildItemFallbackArt(item);
    const fn = item.spriteAsset || null;

    const cached = (fn && window.RenderAssets) ? window.RenderAssets.getCachedAsset(fn) : null;
    if (cached) {
      const grid = window.SpriteCanvas.getGrid("item:" + fn, cached, fallback);
      window.SpriteCanvas.draw(canvas, grid, { unitId: "modal-item", forceWidth: 96 });
      return;
    }

    // Draw instant fallback immediately, then upgrade seamlessly if 22x16 asset exists on disk
    const fbGrid = window.SpriteCanvas.getGrid("item_fb:" + item.id, null, fallback);
    window.SpriteCanvas.draw(canvas, fbGrid, { unitId: "modal-item", forceWidth: 96 });

    if (fn && window.RenderAssets) {
      window.RenderAssets.fetchAsset(fn).then(raw => {
        if (!raw) return;
        const el = document.getElementById("canvas-modal-item");
        if (!el) return;
        const grid = window.SpriteCanvas.getGrid("item:" + fn, raw, fallback);
        window.SpriteCanvas.draw(el, grid, { unitId: "modal-item", forceWidth: 96 });
      });
    }
  }

  function renderBeltItemModal() {
    const st = window.state;
    const slotIdx = ui.beltSlotIdx;
    const drawer = ensureDrawerDom("drawer-item", "BELT ITEM INSPECTION", "item-modal-body", "btnCloseItemModal");
    const body = document.getElementById("item-modal-body");
    if (!body || !st || slotIdx == null) return;

    const raw = st.belt && st.belt[slotIdx];
    if (!raw) {
      closeBeltItem();
      return;
    }

    const check = window.BeltItems
      ? window.BeltItems.canUseSlot(st, slotIdx)
      : { ok: false, reason: "Belt engine unavailable", item: null, ramCost: 0 };
    const item = check.item || { id: "unknown", name: raw, category: "Consumable", rarity: "Common", icon: "[ITM]", desc: raw, tradeoff: "None" };

    // Respect Health Freak perk display (0 RAM in combat for Medical Inhalers)
    const healthFreak = window.Progression && window.Progression.getPerkRank(st, "tech_health_freak") > 0;
    const effRam = (st.phase === "BATTLE" && item.category === "Medical Inhaler" && healthFreak) ? 0 : check.ramCost;
    const canActuallyUse = check.ok || (st.phase === "BATTLE" && effRam === 0 && item.category === "Medical Inhaler");

    const titleEl = document.getElementById("drawer-item-title");
    if (titleEl) titleEl.textContent = "BELT SLOT " + (slotIdx + 1) + " // ITEM INSPECTION";

    body.innerHTML =
      '<div class="item-modal-top">' +
        '<div class="v-avatar-box item-sprite-box" title="22x16 Item Sprite Slot (' + escHtml(item.spriteAsset || "ASCII Fallback") + ')">' +
          '<canvas id="canvas-modal-item" class="sprite-canvas"></canvas>' +
        "</div>" +
        '<div class="item-modal-meta">' +
          '<div class="item-modal-name ' + rarityClass(item.rarity) + '">' + escHtml(item.name) + "</div>" +
          '<div class="item-modal-sub">' +
            '<span class="type-tag type-ITEM">' + escHtml(item.category || "ITEM") + "</span>" +
            '<span class="pill">RARITY: ' + escHtml(item.rarity || "Common") + "</span>" +
            '<span class="pill">COST: ' + (st.phase === "BATTLE" ? (effRam + " RAM") : "0 RAM (MAP)") + "</span>" +
          "</div>" +
          '<div class="item-modal-iconline">HUD ICON: <strong>' + escHtml(item.icon || "[ITM]") + "</strong> • SPRITE: <strong>22×16</strong></div>" +
        "</div>" +
      "</div>" +
      '<div class="item-modal-card">' +
        '<div class="item-field-lbl">PRIMARY EFFECT</div>' +
        '<div class="item-field-val ok">' + escHtml(item.desc || "No description.") + "</div>" +
        '<div class="item-field-lbl" style="margin-top:6px;">SECONDARY / TRADEOFF</div>' +
        '<div class="item-field-val warn">' + escHtml(item.tradeoff || "None.") + "</div>" +
      "</div>" +
      (!canActuallyUse && check.reason ? ('<div class="item-modal-lock">STATUS: ' + escHtml(check.reason) + "</div>") : "") +
      '<div class="modal-btn-row">' +
        '<button type="button" id="btnConfirmUseBelt" class="primary" ' + (canActuallyUse ? "" : "disabled") + '>[ USE ITEM' + (effRam > 0 ? (" • " + effRam + "R") : "") + " ]</button>" +
        '<button type="button" id="btnCancelBeltModal">CLOSE</button>' +
      "</div>";

    const closeBtn = document.getElementById("btnCloseItemModal");
    if (closeBtn) closeBtn.onclick = closeBeltItem;
    const cancelBtn = document.getElementById("btnCancelBeltModal");
    if (cancelBtn) cancelBtn.onclick = closeBeltItem;
    const useBtn = document.getElementById("btnConfirmUseBelt");
    if (useBtn) {
      useBtn.onclick = () => {
        const idx = ui.beltSlotIdx;
        closeBeltItem();
        if (typeof window.useBeltSlot === "function") window.useBeltSlot(idx);
      };
    }

    drawer.classList.add("open");
    drawBeltItemSprite(item);
  }

  function openBeltItem(slotIdx) {
    const st = window.state;
    if (!st || !st.belt || !st.belt[slotIdx]) return;
    ui.beltSlotIdx = slotIdx;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.GameMusic) window.GameMusic.setDucked(true);
    renderBeltItemModal();
  }

  function closeBeltItem() {
    ui.beltSlotIdx = null;
    const drawer = document.getElementById("drawer-item");
    if (drawer) drawer.classList.remove("open");
    if (window.GameMusic) window.GameMusic.setDucked(false);
  }

  // ==========================================================================
  // 2. V AVATAR CHARACTER & LEVELING MODAL (CP2077 2.0+ / Phantom Liberty)
  // ==========================================================================
  function renderCharOverviewTab(st, p, D) {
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
      ? st.cyberware.map(cw => '<span class="buff-chip buff-cw">' + escHtml((cw.icon || "[CW]") + " " + cw.name) + "</span>").join("")
      : '<span style="font-size:9px;color:var(--muted);">No Cyberware installed yet (visit Viktor&apos;s Clinic).</span>';

    return (
      '<div class="prog-grid-2">' +
        '<div class="prog-card">' +
          '<div class="prog-card-hdr"><span>CHARACTER LEVEL</span><strong>LVL ' + p.level + "/" + caps.maxLevel + "</strong></div>" +
          '<div class="meter-line hp-ok">' + buildBar(p.xp, p.xpNext, 16) + " " + p.xp + "/" + p.xpNext + " XP</div>" +
          '<div class="prog-sub">Each level grants +1 Attribute Pt &amp; +1 Perk Pt.</div>' +
          '<div class="prog-pts-row">' +
            '<span class="pill">ATTR PTS: ' + p.attrPoints + "</span>" +
            '<span class="pill">PERK PTS: ' + p.perkPoints + "</span>" +
            '<span class="pill">RELIC PTS: ' + p.relicPoints + "/" + caps.maxRelicPoints + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="prog-card">' +
          '<div class="prog-card-hdr"><span>STREET CRED (OPTION B)</span><strong>SC ' + p.streetCred + "/" + caps.maxStreetCred + "</strong></div>" +
          '<div class="meter-line" style="color:var(--cyan);">' + buildBar(p.streetCredXp, p.streetCredNext, 16) + " " + p.streetCredXp + "/" + p.streetCredNext + "</div>" +
          '<div class="prog-sub">Rank: <strong style="color:var(--yellow);">' + escHtml(scTier ? scTier.title : "Street Nobody") + "</strong> • Vendor Discount: <strong>" + Math.round((stats.vendorDiscount || 0) * 100) + "%</strong></div>" +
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
        '<div class="prog-card-hdr"><span>NIGHT CITY LOGISTICS MILESTONES (STREET CRED)</span><span>OPTION B LOCKED</span></div>' +
        '<div class="prog-tier-list">' + logisticsRows + "</div>" +
      "</div>" +
      '<div class="prog-card" style="margin-top:6px;">' +
        '<div class="prog-card-hdr"><span>INSTALLED CYBERWARE</span><span>' + (st.cyberware ? st.cyberware.length : 0) + " ACTIVE</span></div>" +
        '<div class="buff-strip">' + cwList + "</div>" +
      "</div>"
    );
  }

  function renderCharAttrsPerksTab(st, p, D) {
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

  function renderCharSkillsTab(st, p, D) {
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
          '<div class="meter-line" style="color:' + sk.color + ';">' + buildBar(s.xp, s.next, 14) + " " + s.xp + "/" + s.next + " XP • " + unlockedCount + "/12 Milestones</div>" +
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

  function renderCharRelicTab(st, p, D) {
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

  function renderCharModal() {
    const st = window.state;
    if (!st || !window.Progression || !window.NCS_PROGRESSION_DATA) return;
    const p = window.Progression.ensure(st);
    const D = window.NCS_PROGRESSION_DATA;

    const drawer = ensureDrawerDom("drawer-char", "V // CHARACTER &amp; PROGRESSION", "char-modal-body", "btnCloseCharModal");
    const body = document.getElementById("char-modal-body");
    if (!body) return;

    const titleEl = document.getElementById("drawer-char-title");
    if (titleEl) {
      titleEl.textContent = "V [" + st.lifepath.toUpperCase() + "] // LVL " + p.level + " • SC " + p.streetCred;
    }

    const tabs = [
      { id: "overview", label: "OVERVIEW" },
      { id: "attrs",    label: "ATTRS & PERKS" + ((p.attrPoints + p.perkPoints) > 0 ? (" (" + (p.attrPoints + p.perkPoints) + ")") : "") },
      { id: "skills",   label: "PASSIVE SKILLS" },
      { id: "relic",    label: "RELIC TREE" + (p.relicPoints > 0 ? (" (" + p.relicPoints + ")") : "") }
    ];

    let tabBody = "";
    if (ui.charTab === "overview") tabBody = renderCharOverviewTab(st, p, D);
    else if (ui.charTab === "attrs") tabBody = renderCharAttrsPerksTab(st, p, D);
    else if (ui.charTab === "skills") tabBody = renderCharSkillsTab(st, p, D);
    else tabBody = renderCharRelicTab(st, p, D);

    body.innerHTML =
      '<div class="char-tabs">' +
        tabs.map(t => '<button type="button" class="char-tab-btn ' + (ui.charTab === t.id ? "active" : "") + '" data-char-tab="' + t.id + '">' + escHtml(t.label) + "</button>").join("") +
      "</div>" +
      '<div class="char-tab-pane">' + tabBody + "</div>";

    const closeBtn = document.getElementById("btnCloseCharModal");
    if (closeBtn) closeBtn.onclick = closeCharModal;

    body.querySelectorAll("[data-char-tab]").forEach(btn => {
      btn.onclick = () => {
        ui.charTab = btn.getAttribute("data-char-tab");
        renderCharModal();
      };
    });

    body.querySelectorAll("[data-sel-attr]").forEach(el => {
      el.onclick = e => {
        if (e.target && e.target.hasAttribute("data-add-attr")) return;
        ui.selectedAttr = el.getAttribute("data-sel-attr");
        renderCharModal();
      };
    });

    body.querySelectorAll("[data-add-attr]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const attrId = btn.getAttribute("data-add-attr");
        if (window.Progression.investAttribute(st, attrId)) {
          ui.selectedAttr = attrId;
          renderCharModal();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    body.querySelectorAll("[data-add-perk]").forEach(btn => {
      btn.onclick = () => {
        if (window.Progression.investPerk(st, btn.getAttribute("data-add-perk"))) {
          renderCharModal();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    body.querySelectorAll("[data-sub-perk]").forEach(btn => {
      btn.onclick = () => {
        if (window.Progression.refundPerk(st, btn.getAttribute("data-sub-perk"))) {
          renderCharModal();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    const respecBtn = document.getElementById("btnRespecPerks");
    if (respecBtn) {
      respecBtn.onclick = () => {
        const n = window.Progression.respecAllPerks(st);
        if (n > 0 && typeof window.logMsg === "function") window.logMsg(">> FREE PERK RESPEC: Refunded " + n + " Perk Point(s).");
        renderCharModal();
        if (window.renderApp) window.renderApp();
      };
    }

    body.querySelectorAll("[data-buy-relic]").forEach(btn => {
      btn.onclick = () => {
        if (window.Progression.investRelic(st, btn.getAttribute("data-buy-relic"))) {
          renderCharModal();
          if (window.renderApp) window.renderApp();
        }
      };
    });

    drawer.classList.add("open");
  }

  function openCharModal(tabName) {
    if (tabName) ui.charTab = tabName;
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.GameMusic) window.GameMusic.setDucked(true);
    renderCharModal();
  }

  function closeCharModal() {
    const drawer = document.getElementById("drawer-char");
    if (drawer) drawer.classList.remove("open");
    if (window.GameMusic) window.GameMusic.setDucked(false);
  }

  function closeAll() {
    closeBeltItem();
    closeCharModal();
  }

  return {
    openBeltItem,
    closeBeltItem,
    openCharModal,
    closeCharModal,
    closeAll
  };
})();
