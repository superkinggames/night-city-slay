// ============================================================================
// NIGHT CITY SLAY // 2.0+ INTERACTIVE CYBERWARE SCREEN (src/cyberware_screen.js)
// Reusable anatomical Cyberware UI for both V's Character Modal (field view)
// and Viktor's Clinic (Ripperdoc buy / install / 1-removal-per-visit swap).
//
// Layout (Pixel 11 Pro XL 448x997):
//   - Top Strip: LVL, SC, CYBERWARE title, neon-green E$ (pulsing in Hub),
//     and computed Cyberware Capacity bar (used / max + %).
//   - 3-Column Body Diagram:
//       * Left (5 groups): Frontal Cortex (3), Face / Eyes (1-2),
//         Circulatory System (3), Nervous System (3), Integumentary System (3)
//       * Center: assets/cyberware/cyberscreen01_40x36.json cutout body
//         silhouette layered over an animated gradient + rotating cyber circles
//       * Right (5 groups): Operating System (1), Skeleton (2-3),
//         Hands (1-2), Arms (1), Legs (1)
//       * Bottom Center (Post-Heist only): Neural / Unique (Relic Biochip)
//   - Bottom Tray: Selected slot Inspector (22x16 portrait sprite, stats,
//     1-removal-per-visit Sell button at Viktor's) + filtered Ripperdoc Stock.
// ============================================================================
window.CyberwareScreen = (function () {
  const ui = {
    selectedSlot: "Frontal Cortex",
    selectedCwId: null
  };

  const LEFT_GROUPS = [
    { slot: "Frontal Cortex",       label: "FRONTAL CORTEX", maxCap: 3 },
    { slot: "Face / Eyes",          label: "FACE / EYES",    maxCap: 2 },
    { slot: "Circulatory System",   label: "CIRCULATORY",    maxCap: 3 },
    { slot: "Nervous System",       label: "NERVOUS",        maxCap: 3 },
    { slot: "Integumentary System", label: "INTEGUMENTARY",  maxCap: 3 }
  ];

  const RIGHT_GROUPS = [
    { slot: "Operating System", label: "OPERATING SYS", maxCap: 1 },
    { slot: "Skeleton",         label: "SKELETON",      maxCap: 3 },
    { slot: "Hands",            label: "HANDS",         maxCap: 2 },
    { slot: "Arms",             label: "ARMS",          maxCap: 1 },
    { slot: "Legs",             label: "LEGS",          maxCap: 1 }
  ];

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

  function getCapacityStats(st) {
    const installed = Array.isArray(st && st.cyberware) ? st.cyberware : [];
    const used = installed.reduce((sum, c) => sum + (Number(c && c.capacity) || 0), 0);
    const lvl = (st && st.level) || 1;
    const tech = (st && st.prog && st.prog.attrs && st.prog.attrs.tech) || 3;
    const passives = (window.CombatRules && window.CombatRules.aggregatePassives)
      ? window.CombatRules.aggregatePassives(st)
      : {};
    const maxCap = Math.max(30, 35 + lvl * 4 + tech * 2 + (passives.extraCapacity || 0));
    const pct = Math.min(100, Math.round((used / Math.max(1, maxCap)) * 100));
    return { used, maxCap, pct };
  }

  function getSlotLimit(slot, st) {
    if (window.NCS_CYBERWARE && typeof window.NCS_CYBERWARE.getSlotLimit === "function") {
      return window.NCS_CYBERWARE.getSlotLimit(slot, st);
    }
    return 1;
  }

  function priceOf(st, baseCost) {
    if (window.HubServices && typeof window.HubServices.getAdjustedPrice === "function") {
      return window.HubServices.getAdjustedPrice(st, baseCost);
    }
    return baseCost || 0;
  }

  function selectSlot(slotName, cwId) {
    ui.selectedSlot = slotName || "Frontal Cortex";
    ui.selectedCwId = cwId || null;
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.5 });
    if (window.renderApp) window.renderApp();
    if (window.CharModal && document.getElementById("drawer-char") && document.getElementById("drawer-char").classList.contains("open")) {
      window.CharModal.render();
    }
  }

  function renderSlotGroup(st, grp) {
    const installed = (st && Array.isArray(st.cyberware) ? st.cyberware : []).filter(c => c && c.slot === grp.slot);
    const unlocked = getSlotLimit(grp.slot, st);
    const isSelGrp = ui.selectedSlot === grp.slot;

    const tiles = [];
    for (let i = 0; i < grp.maxCap; i++) {
      const cw = installed[i] || null;
      const locked = i >= unlocked;
      const isSelected = isSelGrp && ((cw && ui.selectedCwId === cw.id) || (!cw && !ui.selectedCwId && i === installed.length));
      if (locked) {
        tiles.push(
          '<button type="button" class="cw-tile locked" title="Locked slot (unlock via Tech/Cyberware perks)" onclick="window.CyberwareScreen.selectSlot(\'' + escHtml(grp.slot) + '\',null)">' +
            '<span class="cw-tile-lck">LCK</span>' +
          "</button>"
        );
      } else if (cw) {
        const cvId = "canvas-cw-tile-" + escHtml(cw.id) + "-" + i;
        tiles.push(
          '<button type="button" class="cw-tile equipped ' + rarityCls(cw.rarity) + (isSelected ? " selected" : "") + '" ' +
          'title="' + escHtml(cw.name + " (" + cw.rarity + ", CAP " + (cw.capacity || 0) + ")") + '" ' +
          'onclick="window.CyberwareScreen.selectSlot(\'' + escHtml(grp.slot) + '\',\'' + escHtml(cw.id) + '\')">' +
            '<canvas id="' + cvId + '" class="sprite-canvas cw-tile-canvas" data-shop-sprite="' + escHtml(cw.spriteAsset || "") + '" data-shop-fallback="' + escHtml(cw.icon || "[CW]") + '" data-shop-w="38"></canvas>' +
            '<span class="cw-tile-cap">' + (cw.capacity || 0) + "</span>" +
          "</button>"
        );
      } else {
        tiles.push(
          '<button type="button" class="cw-tile empty' + (isSelected ? " selected" : "") + '" ' +
          'title="Empty ' + escHtml(grp.slot) + ' slot" ' +
          'onclick="window.CyberwareScreen.selectSlot(\'' + escHtml(grp.slot) + '\',null)">' +
            '<span class="cw-tile-plus">+</span>' +
          "</button>"
        );
      }
    }

    return (
      '<div class="cw-group' + (isSelGrp ? " active" : "") + '">' +
        '<div class="cw-group-hdr">' +
          "<span>" + escHtml(grp.label) + "</span>" +
          '<span class="cw-group-cnt">' + installed.length + "/" + unlocked + "</span>" +
        "</div>" +
        '<div class="cw-tile-row">' + tiles.join("") + "</div>" +
      "</div>"
    );
  }

  function renderInspectorAndShop(st, opts) {
    const o = opts || {};
    const isViktor = o.mode === "viktor";
    const sess = o.sess || (window.HubServices ? window.HubServices.ensureHubSession(st) : {});
    const slot = ui.selectedSlot || "Frontal Cortex";
    const installedInSlot = (st && Array.isArray(st.cyberware) ? st.cyberware : []).filter(c => c && c.slot === slot);
    const activeCw = installedInSlot.find(c => c.id === ui.selectedCwId) || installedInSlot[0] || null;
    const limit = getSlotLimit(slot, st);
    const canRemove = isViktor && activeCw && activeCw.id !== "relic_biochip" && activeCw.rarity !== "Boss" && !sess.didRemoveCyberware;
    const sellRefund = activeCw ? Math.max(15, Math.round((activeCw.cost || 0) * 0.5)) : 0;

    let inspectorHtml = "";
    if (activeCw) {
      inspectorHtml = (
        '<div class="cw-inspector">' +
          '<div class="cw-insp-sprite portrait-22x16">' +
            '<canvas id="canvas-cw-insp" class="sprite-canvas" data-shop-sprite="' + escHtml(activeCw.spriteAsset || "") + '" data-shop-fallback="' + escHtml(activeCw.icon || "[CW]") + '" data-shop-w="56"></canvas>' +
          "</div>" +
          '<div class="cw-insp-body">' +
            '<div class="cw-insp-title">' +
              '<strong class="' + rarityCls(activeCw.rarity) + '">' + escHtml(activeCw.name) + "</strong>" +
              '<span class="hub-slot-pill">' + escHtml(slot) + " • CAP " + (activeCw.capacity || 0) + "</span>" +
            "</div>" +
            '<div class="hub-card-desc">' + escHtml(activeCw.desc) + "</div>" +
            (isViktor
              ? ('<div class="cw-insp-actions">' +
                  '<button type="button" class="danger" ' + (canRemove ? "" : "disabled") + ' onclick="window.HubServices.viktorRemoveCyberware(window.state,\'' + escHtml(activeCw.id) + '\')">' +
                    (sess.didRemoveCyberware ? "REMOVAL USED (1/1)" : ('REMOVE &amp; SELL +<span class="eddies-text">E$' + sellRefund + "</span>")) +
                  "</button>" +
                "</div>")
              : "") +
          "</div>" +
        "</div>"
      );
    } else {
      inspectorHtml = (
        '<div class="cw-inspector empty-insp">' +
          '<div class="cw-insp-body">' +
            '<div class="cw-insp-title"><strong>' + escHtml(slot.toUpperCase()) + '</strong><span class="hub-slot-pill">0/' + limit + " EQUIPPED</span></div>" +
            '<div class="hub-card-desc">' + (isViktor ? "Empty slot — select an implant below to install at Viktor's Clinic." : "Empty slot — visit Viktor's Clinic after a contract to install chrome.") + "</div>" +
          "</div>" +
        "</div>"
      );
    }

    if (!isViktor) return inspectorHtml;

    const allStock = Array.isArray(sess.viktorStock) ? sess.viktorStock : [];
    const slotStock = allStock.filter(c => c && c.slot === slot);
    const shownStock = slotStock.length ? slotStock : allStock;
    const stockLabel = slotStock.length
      ? ("VIKTOR STOCK // " + slot.toUpperCase() + " (" + slotStock.length + ")")
      : ("VIKTOR STOCK // ALL AVAILABLE (" + allStock.length + ")");

    const stockCards = shownStock.length
      ? shownStock.map((cw, i) => {
          const cost = priceOf(st, cw.cost);
          const afford = st.eddies >= cost;
          const cwLimit = getSlotLimit(cw.slot, st);
          const usedInSlot = (st.cyberware || []).filter(x => x.slot === cw.slot).length;
          const slotFull = usedInSlot >= cwLimit;
          const blockedSwap = slotFull && !!sess.didRemoveCyberware;
          const canBuy = afford && !blockedSwap;
          const btnLabel = blockedSwap
            ? "SLOT FULL (1/1 SWAP USED)"
            : ((slotFull ? "SWAP " : "INSTALL ") + '<span class="eddies-text">E$' + cost + "</span>");

          return (
            '<div class="hub-shop-item">' +
              '<div class="hub-shop-sprite-22 portrait-22x16">' +
                '<canvas id="canvas-hub-cw-' + i + '" class="sprite-canvas" data-shop-sprite="' + escHtml(cw.spriteAsset || "") + '" data-shop-fallback="' + escHtml(cw.icon || "[CW]") + '" data-shop-w="52"></canvas>' +
              "</div>" +
              '<div class="hub-shop-body">' +
                '<div class="hub-shop-title">' +
                  '<strong class="' + rarityCls(cw.rarity) + '">' + escHtml(cw.name) + "</strong>" +
                  '<span class="hub-slot-pill">' + escHtml(cw.slot) + " (" + usedInSlot + "/" + cwLimit + ")</span>" +
                "</div>" +
                '<div class="hub-card-desc">' + escHtml(cw.desc) + "</div>" +
                '<div class="hub-shop-foot">' +
                  '<span class="hub-meta-txt">CAP:' + (cw.capacity || 0) + " • " + escHtml(cw.rarity) + (slotFull ? " • FULL SLOT" : "") + "</span>" +
                  '<button type="button" class="primary" ' + (canBuy ? "" : "disabled") + ' onclick="window.HubServices.viktorBuyCyberware(window.state,\'' + escHtml(cw.id) + '\')">' + btnLabel + "</button>" +
                "</div>" +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">All available clinic stock installed this visit.</div>';

    return (
      inspectorHtml +
      '<div class="hub-sub-hdr" style="margin-top:6px;">' +
        "<span>" + escHtml(stockLabel) + "</span>" +
        '<span class="pill">REMOVALS LEFT: ' + (sess.didRemoveCyberware ? "0/1" : "1/1") + "</span>" +
      "</div>" +
      '<div class="hub-shop-grid">' + stockCards + "</div>"
    );
  }

  function renderHtml(st, opts) {
    if (!st) return "";
    const o = opts || {};
    const isHub = o.mode === "viktor";
    const sc = (st.prog && st.prog.streetCred) || 1;
    const cap = getCapacityStats(st);
    const relicCw = st.relicUnlocked
      ? ((st.cyberware || []).find(c => c.id === "relic_biochip") || (window.NCS_CYBERWARE && window.NCS_CYBERWARE.get("relic_biochip")))
      : null;

    const relicBanner = st.relicUnlocked && relicCw
      ? (
          '<button type="button" class="cw-relic-pill' + (ui.selectedSlot === "Neural / Unique" ? " active" : "") + '" onclick="window.CyberwareScreen.selectSlot(\'Neural / Unique\',\'relic_biochip\')">' +
            '<span class="rarity-Boss">RELIC BIOCHIP (JOHNNY)</span>' +
            '<span class="cw-relic-tag">ACTIVE</span>' +
          "</button>"
        )
      : "";

    return (
      '<div class="cw-screen">' +
        '<div class="cw-topbar">' +
          '<div class="cw-top-left">' +
            '<span class="pill">LVL ' + st.level + "</span>" +
            '<span class="pill" style="color:var(--yellow);">SC ' + sc + "</span>" +
          "</div>" +
          '<span class="cw-top-title">CYBERWARE</span>' +
          '<span class="eddies-pill eddies-text' + (isHub ? " eddies-hub-pulse" : "") + '">E$' + st.eddies + "</span>" +
        "</div>" +
        '<div class="cw-cap-bar-wrap">' +
          '<div class="cw-cap-hdr"><span>CAPACITY</span><span>' + cap.used + " / " + cap.maxCap + " (" + cap.pct + "%)</span></div>" +
          '<div class="cw-cap-track"><div class="cw-cap-fill" style="width:' + cap.pct + '%;"></div></div>' +
        "</div>" +
        '<div class="cw-stage">' +
          '<div class="cw-bg-fx" aria-hidden="true">' +
            '<div class="cw-ring cw-ring-outer"></div>' +
            '<div class="cw-ring cw-ring-mid"></div>' +
            '<div class="cw-ring cw-ring-inner"></div>' +
          "</div>" +
          '<div class="cw-body-grid">' +
            '<div class="cw-col cw-col-left">' + LEFT_GROUPS.map(g => renderSlotGroup(st, g)).join("") + "</div>" +
            '<div class="cw-col cw-col-center">' +
              '<div class="cw-body-canvas-wrap">' +
                '<canvas id="canvas-cw-body" class="sprite-canvas" data-shop-sprite="cyberware/cyberscreen01_40x36.json" data-shop-fallback="V" data-shop-w="136"></canvas>' +
              "</div>" +
              relicBanner +
            "</div>" +
            '<div class="cw-col cw-col-right">' + RIGHT_GROUPS.map(g => renderSlotGroup(st, g)).join("") + "</div>" +
          "</div>" +
        "</div>" +
        renderInspectorAndShop(st, o) +
      "</div>"
    );
  }

  return {
    renderHtml,
    selectSlot,
    getCapacityStats
  };
})();
