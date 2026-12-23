// ============================================================================
// NIGHT CITY SLAY // INTERACTIVE HUB VIEW TEMPLATES (src/hub_views.js)
// Split out of src/render_views.js to prevent view drift.
// Renders both the Hub Selector (80x14 location banner + 80x22 hub sprite +
// animated ENTER [HUB] CTA ANM-074) AND full interactive interior screens:
//   - V's Apartment: Full HP Rest (+The Hermit bonus) & Workbench Card Upgrade
//   - Viktor's Clinic: Full 2.0+ Cyberware Screen (window.CyberwareScreen) with
//       1-removal-per-visit rule, Free Tune-Up & Clinic Meds
//   - Misty's Esoterica: Major Arcana shop (36x18 assets/tarot/ sprites),
//       Sell 1 Action Card per visit, Free Reading, and Post-Heist-only Relic
//       Omega Blocker stabilizer (hidden before Main Quest 4: The Heist)
// All Eddies (E$) readouts render in neon green + pulsing Hub glow (ANM-073).
// ============================================================================
window.HubViews = (function () {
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

  function eddiesSpan(amount, pulse) {
    return '<span class="eddies-text' + (pulse ? " eddies-hub-pulse" : "") + '">E$' + amount + "</span>";
  }

  function priceOf(st, baseCost) {
    if (window.HubServices && typeof window.HubServices.getAdjustedPrice === "function") {
      return window.HubServices.getAdjustedPrice(st, baseCost);
    }
    return baseCost || 0;
  }

  function renderPriceModifierPill(st) {
    const scTier = (window.Progression && window.Progression.getStreetCredTier)
      ? window.Progression.getStreetCredTier(st)
      : null;
    const discPct = scTier ? Math.round((scTier.discount || 0) * 100) : 0;
    const markupPct = (window.CombatRules && window.CombatRules.aggregatePassives)
      ? Math.round((window.CombatRules.aggregatePassives(st).shopMarkup || 0) * 100)
      : 0;
    const parts = [];
    if (discPct > 0) parts.push("SC -" + discPct + "%");
    if (markupPct > 0) parts.push("PRIESTESS +" + markupPct + "%");
    return parts.length ? ('<span class="pill">' + parts.join(" • ") + "</span>") : "";
  }

  // --- V'S APARTMENT INTERIOR ---
  function renderApartmentInterior(st, sess) {
    const passives = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};
    const restDesc = passives.safehouseBonus
      ? "Restore Full HP (" + st.maxHp + ") + [THE HERMIT] +5 Max HP"
      : "Restore Full HP (" + st.hp + " -> " + st.maxHp + ")";

    const upgradable = (st.deck || [])
      .map((c, idx) => ({ c, idx }))
      .filter(x => x.c && !x.c.upgraded);

    const upgradeRows = upgradable.length
      ? upgradable.slice(0, 8).map(({ c, idx }) => (
          '<div class="hub-card-row">' +
            '<div class="hub-card-info">' +
              '<span class="type-tag type-' + escHtml(c.type) + '">' + escHtml(c.type === "HACK" ? "HACK" : c.type) + "</span> " +
              '<strong class="' + rarityCls(c.quality) + '">' + escHtml(c.name) + "</strong>" +
              '<div class="hub-card-desc">' + escHtml(c.desc) + "</div>" +
            "</div>" +
            '<button type="button" class="primary" ' + (sess.didUpgrade ? "disabled" : "") + ' onclick="window.HubServices.apartmentUpgradeCard(window.state,' + idx + ')">' + (sess.didUpgrade ? "DONE" : "UPGRADE +") + "</button>" +
          "</div>"
        )).join("")
      : '<div class="hub-empty-note">All cards in your deck are already upgraded (+).</div>';

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>SLEEP &amp; RECOVERY</strong><div class="hub-card-desc">' + escHtml(restDesc) + "</div></div>" +
          '<button type="button" class="primary" ' + (sess.didRest ? "disabled" : "") + ' onclick="window.HubServices.apartmentRest(window.state)">' + (sess.didRest ? "RESTED ✓" : "REST (FREE)") + "</button>" +
        "</div>" +
        '<div class="hub-sub-hdr"><span>WORKBENCH // UPGRADE 1 CARD (+2 DMG / +3 BLK / +1 STACK)</span><span>' + (sess.didUpgrade ? "USED" : "1 FREE") + "</span></div>" +
        '<div class="hub-list">' + upgradeRows + "</div>" +
      "</div>"
    );
  }

  // --- VIKTOR'S CLINIC (RIPPERDOC) INTERIOR ---
  function renderViktorInterior(st, sess) {
    const maxDocPrice = priceOf(st, 40);
    const bouncePrice = priceOf(st, 45);
    const beltFull = Array.isArray(st.belt) && !st.belt.includes(null);
    const cwScreenHtml = (window.CyberwareScreen && typeof window.CyberwareScreen.renderHtml === "function")
      ? window.CyberwareScreen.renderHtml(st, { mode: "viktor", sess: sess })
      : '<div class="hub-empty-note">Cyberware Screen module not loaded.</div>';

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>VIKTOR&apos;S FREE TUNE-UP</strong><div class="hub-card-desc">+5 Max HP &amp; heal +15 HP (once per clinic visit).</div></div>' +
          '<button type="button" class="primary" ' + (sess.didTuneUp ? "disabled" : "") + ' onclick="window.HubServices.viktorTuneUp(window.state)">' + (sess.didTuneUp ? "TUNED ✓" : "TUNE-UP (FREE)") + "</button>" +
        "</div>" +
        '<div class="hub-service-row">' +
          '<div><strong>CLINIC MEDICAL SUPPLIES (BELT)</strong><div class="hub-card-desc">' + (beltFull ? "Belt full — use or clear a slot first." : "Restock inhalers directly into your Belt.") + "</div></div>" +
          '<div class="hub-inline-btns">' +
            '<button type="button" class="cyan-btn" ' + (beltFull || st.eddies < maxDocPrice ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'MaxDoc Mk.1\')">MAXDOC ' + eddiesSpan(maxDocPrice, false) + "</button>" +
            '<button type="button" class="cyan-btn" ' + (beltFull || st.eddies < bouncePrice ? "disabled" : "") + ' onclick="window.HubServices.viktorBuyMed(window.state,\'Bounce Back Mk.1\')">BOUNCE ' + eddiesSpan(bouncePrice, false) + "</button>" +
          "</div>" +
        "</div>" +
        cwScreenHtml +
      "</div>"
    );
  }

  // --- MISTY'S ESOTERICA (TAROT & CARD BROKER) INTERIOR ---
  function renderMistyInterior(st, sess) {
    const stock = Array.isArray(sess.mistyStock) ? sess.mistyStock : [];
    const owned = Array.isArray(st.tarots) ? st.tarots : [];
    const sellValFn = (window.HubServices && window.HubServices.getCardSellValue) || (() => 30);

    const buyGrid = stock.length
      ? stock.map((tc, i) => {
          const cost = priceOf(st, tc.buyPrice);
          const afford = st.eddies >= cost;
          const canvasId = "canvas-hub-tarot-" + i;
          return (
            '<div class="hub-tarot-card">' +
              '<div class="hub-tarot-sprite-36">' +
                '<canvas id="' + canvasId + '" class="sprite-canvas" data-shop-sprite="' + escHtml(tc.spriteAsset || "") + '" data-shop-fallback="' + escHtml(tc.symbol || "[TAROT]") + '" data-shop-w="118"></canvas>' +
              "</div>" +
              '<div class="hub-shop-body">' +
                '<div class="hub-shop-title">' +
                  '<strong class="rarity-Iconic">' + escHtml(tc.name) + "</strong>" +
                  '<span class="hub-slot-pill">' + escHtml(tc.arcana) + "</span>" +
                "</div>" +
                '<div class="hub-tarot-buff">+ ' + escHtml(tc.buff) + "</div>" +
                '<div class="hub-tarot-debuff">- ' + escHtml(tc.debuff) + "</div>" +
                '<div class="hub-shop-foot">' +
                  '<span class="hub-meta-txt">SELL: ' + eddiesSpan(tc.sellPrice || 60, false) + "</span>" +
                  '<button type="button" class="primary" ' + (afford ? "" : "disabled") + ' onclick="window.HubServices.mistyBuyTarot(window.state,\'' + escHtml(tc.id) + '\')">BUY ' + eddiesSpan(cost, false) + "</button>" +
                "</div>" +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">Misty has no additional unowned Major Arcana right now.</div>';

    const ownedRows = owned.length
      ? owned.map(tc => (
          '<div class="hub-card-row">' +
            '<div class="hub-card-info">' +
              '<strong class="rarity-Iconic">' + escHtml(tc.symbol + " " + tc.name) + "</strong>" +
              '<div class="hub-card-desc">+ ' + escHtml(tc.buff) + " / - " + escHtml(tc.debuff) + "</div>" +
            "</div>" +
            '<button type="button" class="danger" onclick="window.HubServices.mistySellTarot(window.state,\'' + escHtml(tc.id) + '\')">SELL +' + eddiesSpan(tc.sellPrice || 60, false) + "</button>" +
          "</div>"
        )).join("")
      : '<div class="hub-empty-note">No Tarot relics carried yet. Buy here or defeat Elites &amp; Bosses.</div>';

    // Sell 1 Action Card per visit (minimum 5 cards kept in deck)
    const canSellCard = !sess.didSellCard && Array.isArray(st.deck) && st.deck.length > 5;
    const sellCardRows = (Array.isArray(st.deck) && st.deck.length)
      ? st.deck.slice(0, 10).map((c, idx) => {
          const val = sellValFn(c);
          return (
            '<div class="hub-card-row">' +
              '<div class="hub-card-info">' +
                '<span class="type-tag type-' + escHtml(c.type) + '">' + escHtml(c.type === "HACK" ? "HACK" : c.type) + "</span> " +
                '<strong class="' + rarityCls(c.quality) + '">' + escHtml(c.name) + "</strong>" +
                '<div class="hub-card-desc">' + escHtml(c.desc) + "</div>" +
              "</div>" +
              '<button type="button" class="danger" ' + (canSellCard ? "" : "disabled") + ' onclick="window.HubServices.mistySellCard(window.state,' + idx + ')">' +
                (sess.didSellCard ? "SOLD (1/1)" : ("SELL +" + eddiesSpan(val, false))) +
              "</button>" +
            "</div>"
          );
        }).join("")
      : '<div class="hub-empty-note">No action cards available to sell.</div>';

    // Hide Relic / Omega Blocker service completely until Main Quest 4 (The Heist) is cleared
    const relicRow = st.relicUnlocked
      ? (
          '<div class="hub-service-row">' +
            '<div><strong>OMEGA BLOCKERS (RELIC STABILIZER)</strong><div class="hub-card-desc">Reduce active Relic Glitch Tier by 1 (Current: T' + (st.glitchTier || 0) + ").</div></div>" +
            '<button type="button" class="cyan-btn" ' + (sess.didStabilize || (st.glitchTier || 0) <= 0 ? "disabled" : "") + ' onclick="window.HubServices.mistyStabilizeRelic(window.state)">' + (sess.didStabilize ? "STABILIZED ✓" : "STABILIZE") + "</button>" +
          "</div>"
        )
      : "";

    return (
      '<div class="hub-interior-panel">' +
        '<div class="hub-service-row">' +
          '<div><strong>MISTY&apos;S TAROT READING</strong><div class="hub-card-desc">Receive +' + eddiesSpan(45, false) + " &amp; a random Belt consumable (if slot free).</div></div>" +
          '<button type="button" class="primary" ' + (sess.didReading ? "disabled" : "") + ' onclick="window.HubServices.mistyReading(window.state)">' + (sess.didReading ? "READ ✓" : "READING (FREE)") + "</button>" +
        "</div>" +
        relicRow +
        '<div class="hub-sub-hdr"><span>MAJOR ARCANA FOR SALE (' + eddiesSpan(st.eddies, true) + ")</span>" + renderPriceModifierPill(st) + "</div>" +
        '<div class="hub-tarot-list">' + buyGrid + "</div>" +
        '<div class="hub-sub-hdr" style="margin-top:6px;"><span>SELL 1 ACTION CARD PER VISIT (DECK: ' + (st.deck ? st.deck.length : 0) + ")</span><span>" + (sess.didSellCard ? "0/1 LEFT" : "1/1 LEFT") + "</span></div>" +
        '<div class="hub-list">' + sellCardRows + "</div>" +
        '<div class="hub-sub-hdr" style="margin-top:6px;"><span>YOUR TAROT RELICS (' + owned.length + ")</span><span>TRADE / SELL</span></div>" +
        '<div class="hub-list">' + ownedRows + "</div>" +
      "</div>"
    );
  }

  function renderHubHtml(st, manifest, now, vHudHtml) {
    const sess = window.HubServices ? window.HubServices.ensureHubSession(st) : { inside: null };
    const insideHub = sess && sess.inside ? sess.inside : null;
    const curHub = insideHub || st.activeHub || (st.hubs && st.hubs[0]) || "V's Apartment";
    const used = Array.isArray(st.hubsUsed) && st.hubsUsed.includes(curHub);
    const hubMeta = manifest && manifest.hubs ? manifest.hubs[curHub] : null;
    const hubDesc = (hubMeta && hubMeta.desc) ? hubMeta.desc : "Safehouse stop.";

    if (insideHub) {
      let interiorHtml = "";
      if (insideHub === "V's Apartment") interiorHtml = renderApartmentInterior(st, sess);
      else if (insideHub === "Viktor's Clinic") interiorHtml = renderViktorInterior(st, sess);
      else interiorHtml = renderMistyInterior(st, sess);

      return (
        '<div class="ascii-box green">' +
          '<div class="ascii-box-hdr">' +
            "<span>╔═INSIDE // " + escHtml(insideHub.toUpperCase()) + "═╗</span>" +
            '<button type="button" class="danger" onclick="leaveCurrentHub()">[ LEAVE HUB ]</button>' +
          "</div>" +
          '<div class="canvas-slot hub-header-slot"><canvas id="canvas-hub-header" class="sprite-canvas"></canvas></div>' +
          interiorHtml +
          '<div class="hub-action-bar">' +
            '<span style="font-size:9px;color:var(--muted);">PICKS LEFT AFTER EXIT: ' + Math.max(0, (st.hubPicks || 1) - 1) + " • EDDIES: " + eddiesSpan(st.eddies, true) + "</span>" +
            '<button type="button" class="primary" onclick="leaveCurrentHub()">[ LEAVE ' + escHtml(insideHub.toUpperCase()) + " ]</button>" +
          "</div>" +
        "</div>" +
        (vHudHtml || "")
      );
    }

    // Hub Selector View (ANM-074 animated ENTER [HUB] CTA text)
    return (
      '<div class="ascii-box green">' +
        '<div class="ascii-box-hdr">' +
          "<span>╔═SAFE HUBS // " + escHtml(curHub.toUpperCase()) + "═╗</span>" +
          '<span class="pill">PICKS:' + st.hubPicks + (st.postHeistFree ? " (FREE)" : "") + "</span>" +
        "</div>" +
        '<div class="canvas-slot hub-header-slot"><canvas id="canvas-hub-header" class="sprite-canvas"></canvas></div>' +
        '<div class="canvas-slot hub-sprite-slot"><canvas id="canvas-hub-sprite" class="sprite-canvas"></canvas></div>' +
        '<div class="hub-tabs">' +
          (st.hubs || []).map((h, hi) => {
            const isSel = h === curHub;
            const isUsed = st.hubsUsed.includes(h);
            return '<button type="button" class="hub-tab-btn ' + (isSel ? "active" : "") + '" onclick="selectHubIdx(' + hi + ')">' + escHtml(h) + (isUsed ? " [✓]" : "") + "</button>";
          }).join("") +
        "</div>" +
        '<div class="hub-action-bar">' +
          '<span style="font-size:9px;color:var(--cyan);">' + escHtml(hubDesc) + "</span>" +
          '<div class="hub-inline-btns">' +
            '<button type="button" class="primary hub-enter-btn" ' + (used ? "disabled" : "") + ' onclick="useActiveHub()">' +
              '<span class="hub-enter-txt">' + (used ? "VISITED" : ("» ENTER " + escHtml(curHub.toUpperCase()) + " «")) + "</span>" +
            "</button>" +
            '<button type="button" onclick="skipRemainingHubs()">QUEST BOARD</button>' +
          "</div>" +
        "</div>" +
      "</div>" +
      (vHudHtml || "")
    );
  }

  return {
    renderHubHtml
  };
})();
