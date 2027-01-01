// ============================================================================
// NIGHT CITY SLAY // CARD DETAIL & HUD STATUS INSPECTION MODAL
// File: src/inspect_modal.js
//
// Implements CP - MDS Core Mechanics:
//   - Press-and-Hold (420ms), Right-Click, or [?] Card Detail Modal for Battle
//     Hand & Victory Draft cards:
//       * Flush 22x16 half-block artwork, Rarity, Type, RAM Cost (base vs live)
//       * Live Combat Math (active Buffs, Perks, Cyberware & Tarot modifiers)
//       * Color-coded Buff / Debuff / Keyword breakdown + Upgrade (+) Preview
//       * Direct [PLAY CARD] / [DRAFT CARD] action button inside modal
//   - Tap / Hold HUD Status Tooltip Modal on any V or Enemy .st-badge pill:
//       * Status Name, Category, Unit & Stacks, Exact Mechanics (incl. Machine
//         Immunity & Shock Chain Arc rarity table), Decay Rule & Synergies
// ============================================================================
window.InspectModal = (function () {
  let holdTimer = null;
  let holdStartX = 0;
  let holdStartY = 0;
  let suppressClickUntil = 0;

  const STATUS_INFO = {
    BURN: {
      name: "BURN",
      hud: "[^~^]",
      category: "Elemental DoT",
      color: "#ff6a00",
      mechanics: "Deals 2x current stacks as Thermal damage at the end of each turn.",
      decay: "Decreases by 1 stack at turn end.",
      synergies: "Overheat, Psalm 11:6, Errata, Comrade's Hammer, Page of Wands (+2 DoT DMG)."
    },
    OVERHEAT: {
      name: "OVERHEAT",
      hud: "[!RAM!]",
      category: "RAM Drain & Thermal DoT",
      color: "#ff3b30",
      mechanics: "Deals 4 internal thermal damage per turn and disrupts enemy cooling systems.",
      decay: "Decreases by 1 stack at turn end.",
      synergies: "Tech Weapons, Quick Hack combos, Cyberware Malfunction."
    },
    SHOCK: {
      name: "SHOCK",
      hud: "[⚡⚡]",
      category: "EMP / Chain Arc",
      color: "#00f0ff",
      mechanics: "+50% bonus damage vs Drones, Mechs, Bots & Augmented foes. Rolls a 35% Chain Arc chance to jump to another hostile based on card rarity (Common: 1 stack / 0% dmg; Uncommon: 35% dmg + 1 stack; Rare: 65% dmg; Epic/Iconic: up to 100% dmg + full stacks).",
      decay: "Lasts 2 turns or until discharged.",
      synergies: "Short Circuit, Fenrir, Yinglong, EMP Grenade, Agaou."
    },
    BLEED: {
      name: "BLEED",
      hud: "[///]",
      category: "Physical DoT",
      color: "#ff0055",
      mechanics: "Deals physical hemorrhage damage whenever the target attacks (or 2 DMG/turn on V). IMMUNE: Robots, Mechs, Bots, Turrets & Drones cannot bleed.",
      decay: "Decreases by 1 stack on trigger.",
      synergies: "Satori (+6 DMG vs Bleeding), Nehan, Butcher's Cleaver, Slaughterhouse perk."
    },
    PING: {
      name: "PING",
      hud: "[o_o]",
      category: "Recon & Target Lock",
      color: "#00ff9d",
      mechanics: "Removes obscured cryptic glyph static to reveal exact Enemy Intent, damage, hits, and Armor weakpoints. Unlocks Embedded Exploit & Queen of Swords Armor Ignore.",
      decay: "Persists while active on target.",
      synergies: "Ping Quick Hack, Kiroshi Optics, Murkmobile Scanner, Queen of Swords."
    },
    BLIND: {
      name: "REBOOT OPTICS // BLIND",
      hud: "[X_X]",
      category: "Sensory Control",
      color: "#b829ff",
      mechanics: "Cuts the blinded enemy's attack damage by 50% and disrupts multi-hit accuracy.",
      decay: "Lasts 1 turn; decays after enemy action.",
      synergies: "Reboot Optics, Embedded Exploit (+20% Hack DMG vs Blinded targets)."
    },
    CONTAGION: {
      name: "CONTAGION",
      hud: "[☣☣]",
      category: "Viral Bio-DoT",
      color: "#39ff14",
      mechanics: "Deals 3 Bio-DMG at turn end. When an infected enemy dies, spreads +2 CONTAGION stacks to all other organic enemies. IMMUNE: Robots, Mechs, Bots, Turrets & Drones.",
      decay: "Decreases by 1 stack at turn end.",
      synergies: "Contagion Quick Hack, Widow Maker, Divided We Stand, Hercules 3AX, Scorpion Sting."
    },
    MALFUNCTION: {
      name: "CYBERWARE MALFUNCTION",
      hud: "[ERR!]",
      category: "Disablement",
      color: "#ffaa00",
      mechanics: "Disables enemy passive cyberware, strips Armor, and increases Short Circuit damage by +25% per stack.",
      decay: "Lasts 2 turns.",
      synergies: "Cyberware Malfunction, Short Circuit, Fenrir."
    },
    GLITCH: {
      name: "RELIC GLITCH",
      hud: "[░▒▓]",
      category: "Biochip Instability",
      color: "#ff0055",
      mechanics: "Tier 1 scrambles a card title; Tier 2 fluxes a card's RAM cost by ±1; Tier 3 triggers Johnny's Lethal Override once per run (survive fatal hit at 1 HP + 2 RAM).",
      decay: "Persists until stabilized at Misty's Esoterica.",
      synergies: "Post-Heist Relic Biochip, Relic Perk Tree."
    },
    ROOT: {
      name: "CRIPPLE MOVEMENT // ROOT",
      hud: "[⛓]",
      category: "Movement Lockdown",
      color: "#94a3b8",
      mechanics: "Locks target in place, cancelling non-Boss melee/charge intents. Killing a Rooted enemy restores +6 HP and grants +1 RAM.",
      decay: "Decreases by 1 at end of enemy turn.",
      synergies: "Cripple Movement Quick Hack, Crimestopper, Rosco, Boar Carver."
    },
    JAMMED: {
      name: "WEAPON GLITCH // JAMMED",
      hud: "[🔫×]",
      category: "Weapon Disruption",
      color: "#ff4d6d",
      mechanics: "Jams target's weapon (-4 Attack Power and disables multi-hit volleys). Your Firearms gain +20% Crit Chance against Jammed enemies.",
      decay: "Decreases by 1 at end of enemy turn.",
      synergies: "Weapon Glitch Quick Hack, Smart & Power Firearms."
    },
    PSYCHOSIS: {
      name: "CYBERPSYCHOSIS",
      hud: "[☠]",
      category: "Ultimate Friendly Fire",
      color: "#ff0055",
      mechanics: "Overrides target's neural link: instead of attacking V, the enemy attacks a random ally (or itself if alone) for +40% bonus damage.",
      decay: "Lasts 2 turns; decreases by 1 after each friendly-fire turn.",
      synergies: "Cyberpsychosis Ultimate Quick Hack."
    }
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

  function cleanCardName(str) {
    if (window.NCS_CATALOG && typeof window.NCS_CATALOG.stripQualitySuffix === "function") {
      return window.NCS_CATALOG.stripQualitySuffix(str);
    }
    const s = String(str == null ? "" : str).trim();
    const pm = s.match(/(\++)$/);
    const plus = pm ? pm[1] : "";
    const core = plus ? s.slice(0, -plus.length).trim() : s;
    return core.replace(/\s*\((Common|Uncommon|Rare|Epic|Iconic|Starter)\)\s*$/i, "").trim() + plus;
  }

  function ensureDrawer() {
    let drawer = document.getElementById("drawer-item");
    if (drawer) return drawer;
    drawer = document.createElement("div");
    drawer.id = "drawer-item";
    drawer.className = "drawer";
    drawer.innerHTML =
      '<div class="drawer-box">' +
        '<div class="ascii-box-hdr">' +
          '<span id="drawer-item-title">INSPECTION</span>' +
          '<button type="button" id="btnCloseItemModal">X</button>' +
        "</div>" +
        '<div id="item-modal-body"></div>' +
      "</div>";
    document.body.appendChild(drawer);
    return drawer;
  }

  function close() {
    const drawer = document.getElementById("drawer-item");
    if (drawer) drawer.classList.remove("open");
    if (window.GameMusic) window.GameMusic.setDucked(false);
  }

  function computeLiveCardMath(st, card) {
    const lines = [];
    if (!st || !card) return lines;
    const cw = window.CombatRules ? window.CombatRules.aggregatePassives(st) : {};
    const tm = (typeof window.getTarotMods === "function") ? window.getTarotMods(st) : {};
    const P = window.Progression;
    const pStats = P ? P.getDerivedStats(st) : { bonusCritChance: 0, bonusCritDmg: 0 };
    const pFlags = (st.prog && st.prog.combatFlags) ? st.prog.combatFlags : {};
    const buffs = st.combatBuffs || {};

    if (card.type === "WEAPON") {
      let flat = (buffs.tempBonusDmg || 0) + (buffs.nextWpnBonusDmg || 0) + (buffs.combatFirepower || 0) + (cw.allWpnDmg || 0) + (cw.wpnFlatDmg || 0) + (st.lastHackBuffsWpn || 0);
      if (st.turnNum === 1) flat += (cw.turn1Dmg || 0);
      if (card.weaponClass === "Firearms") flat += (cw.firearmsDmg || 0);
      if (card.weaponClass === "Edged" || card.weaponClass === "Blunt") flat += (cw.meleeDmg || 0);
      if (card.weaponClass === "Edged") flat += (cw.edgedDmg || 0);
      if ((card.hits || 1) > 1 && card.weaponClass === "Firearms") flat += (cw.multiHitDmg || 0);
      if (card.consecBluntBonus > 0 && (st.bluntPlayedThisTurn || 0) > 0) flat += card.consecBluntBonus * st.bluntPlayedThisTurn;

      let mult = 1.0 + (tm.devilDmgMult || 0);
      if (card.weaponClass === "Edged" || card.weaponClass === "Blunt") mult += (cw.meleeMult || 0);
      if (card.weaponClass === "Firearms") mult += (cw.firearmsMult || 0);
      if (st.turnNum === 1 && !pFlags.firstWeaponDoneTurn && cw.turn1WpnMult > 0) mult += cw.turn1WpnMult;

      const baseHit = Math.max(1, (card.dmg || 0) + flat);
      const liveHit = Math.max(1, Math.round(baseHit * Math.max(0.25, mult)));
      const hits = card.hits || 1;
      const total = liveHit * hits;

      let critCh = (tm.noCrits > 0) ? 0 : (0.08 + (card.critBonus || 0) + (buffs.tempCritBonus || 0) + (buffs.nextWpnCritBonus || 0) + (pStats.bonusCritChance || 0) + (cw.critChance || 0));
      if (card.weaponClass === "Firearms") critCh += (cw.firearmsCrit || 0);
      if (card.weaponClass === "Edged") critCh += (cw.edgedCrit || 0);
      const critMult = 1.5 + (pStats.bonusCritDmg || 0) + (cw.critDmg || 0);
      const critTotal = Math.round(liveHit * critMult) * hits;

      lines.push("LIVE OUTPUT: <strong>" + (hits > 1 ? (hits + "×" + liveHit + " (" + total + " DMG)") : (total + " DMG")) + "</strong>" + (flat !== 0 || mult !== 1 ? (" <span style='color:var(--yellow);'>(Base " + (card.dmg || 0) + (hits > 1 ? ("×" + hits) : "") + ")</span>") : ""));
      lines.push("CRIT PROFILE: <strong>" + Math.round(Math.min(1, Math.max(0, critCh)) * 100) + "%</strong> chance → <strong>" + critTotal + " DMG</strong> (" + Math.round(critMult * 100) + "%)");

      if (card.blastAdjacent) {
        lines.push("TARGETING: <span class='kw-txt-burn'>ADJACENT BLAST (±1)</span> — Strikes selected target + 1 enemy above &amp; below.");
      } else if (card.bulletSweep) {
        const sw = (window.NCS_CATALOG && window.NCS_CATALOG.getSweepTargetCount) ? window.NCS_CATALOG.getSweepTargetCount(card.quality) : 1;
        lines.push("TARGETING: <span class='kw-txt-amber'>BOTTOM-UP SWEEP</span> — Cleaves " + (sw >= 99 ? "ALL enemies" : ("up to " + sw + " enemies")) + " (" + escHtml(card.quality || "Common") + " scaling).");
      } else {
        lines.push("TARGETING: Single Selected Hostile.");
      }
      if (card.stripArmor) lines.push("ARMOR PIERCE: Strips <strong>-" + (card.stripArmor + (cw.stripArmor || 0)) + " ARM</strong> before HP damage.");
      if (card.block) lines.push("GUARD: Grants <strong>+" + card.block + " BLK</strong> on play.");
    } else if (card.type === "CLOTHING") {
      let blk = (card.block || 0) + (cw.clothingBlock || 0);
      if (P && P.getSkillRank(st, "shinobi") >= 30) blk += 2;
      else if (P && P.getSkillRank(st, "shinobi") >= 10) blk += 1;
      if (cw.kerenzikov > 0 && !st.firstClothingPlayedThisTurn) blk += 3;
      if (cw.blockMult) blk = Math.max(0, Math.round(blk * Math.max(0.2, 1 + cw.blockMult)));
      if (st.turnNum === 1 && tm.noTurn1Block > 0) blk = 0;
      lines.push("LIVE BLOCK: <strong style='color:#38bdf8;'>+" + blk + " BLK</strong>" + (blk !== (card.block || 0) ? (" (Base +" + (card.block || 0) + ")") : ""));
      if (card.draw) lines.push("CARD FLOW: Draws <strong>+" + card.draw + "</strong> card(s).");
      if (card.nextHackDiscount) lines.push("SYNERGY: Next Quick Hack costs <strong style='color:var(--cyan);'>-" + card.nextHackDiscount + " RAM</strong> (pulses Hand).");
      if (card.nextHackBonusDmg) lines.push("DAEMON BOOST: Next Quick Hack deals <strong style='color:var(--cyan);'>+" + card.nextHackBonusDmg + " DMG</strong> (pulses Hand).");
      if (card.nextWpnBonusDmg || /semurai/i.test(card.name || "")) lines.push("SYNERGY: Next Weapon gains <strong style='color:var(--yellow);'>+" + (card.nextWpnBonusDmg || 3) + " DMG</strong> (pulses Hand).");
      if (card.nextWpnCritBonus) lines.push("OPTICS BOOST: Next Weapon gains <strong style='color:var(--yellow);'>+" + Math.round(card.nextWpnCritBonus * 100) + "% Crit Chance</strong> (pulses Hand).");
      if (card.combatFirepower) lines.push("FIREPOWER: Permanently grants <strong style='color:var(--yellow);'>+" + card.combatFirepower + " DMG</strong> to all attacks this combat.");
      if (card.thornsDmg) lines.push("THORNS: Reflects <strong style='color:var(--pink);'>" + card.thornsDmg + " DMG</strong> back to attackers this turn.");
      if (card.counterDmg) lines.push("COUNTER-ATTACK: Strikes back for <strong style='color:var(--pink);'>" + card.counterDmg + " DMG</strong> when hit this turn.");
      if (card.cleanseDebuff) lines.push("CLEANSE: Removes <strong style='color:var(--green);'>" + card.cleanseDebuff + "</strong> debuff stack(s) on V.");
      if (card.retainBlock) lines.push("RETAIN: Unused Block carries into your next turn.");
      if (card.dodgeHalf) lines.push("OPTICAL CAMO: Incoming enemy attack damage reduced by <strong>50%</strong> this turn.");
    } else if (card.type === "HACK") {
      let hackMult = 1.0 + (cw.hackDmgMult || 0) + (tm.devilDmgMult || 0) + (card.aoe ? (tm.aoeMultiDmgMult || 0) : 0);
      if (card.dmg) {
        const liveD = Math.max(1, Math.round((card.dmg + (cw.hackFlatDmg || 0) + (buffs.nextHackBonusDmg || 0) + (buffs.combatFirepower || 0)) * hackMult));
        lines.push("LIVE DAEMON DMG: <strong style='color:var(--cyan);'>" + liveD + " DMG</strong>" + (card.status === "SHOCK" ? " (<strong>" + Math.round(liveD * 1.5) + "</strong> vs Machines/Augmented)" : ""));
      }
      lines.push("SCOPE: <strong>" + (card.aoe ? "ALL LIVING ENEMIES (AoE)" : "SINGLE TARGET") + "</strong>" + (card.exhaust ? " • <span style='color:var(--pink);'>EXHAUSTS</span>" : ""));
      if (card.stripArmor) lines.push("BREACH: Strips <strong>-" + card.stripArmor + " ARM</strong>.");
      if (card.nextHackDiscount) lines.push("QUEUE SYNERGY: Next Quick Hack costs <strong style='color:var(--cyan);'>-" + card.nextHackDiscount + " RAM</strong>.");
      if (card.nextTurnRam) lines.push("RAM SURGE: Grants <strong style='color:var(--cyan);'>+" + card.nextTurnRam + " RAM</strong> next turn.");
    }
    return lines;
  }

  function buildUpgradePreview(card) {
    if (card && card.upgradeDesc) return card.upgradeDesc;
    if (!card) return "Upgraded stats available at V's Apartment.";
    if (card.type === "WEAPON") return "+" + Math.max(2, Math.round((card.dmg || 4) * 0.35)) + " Base DMG" + (card.status ? (", +1 " + card.status + " stack") : "") + ".";
    if (card.type === "CLOTHING") return "+" + Math.max(2, Math.round((card.block || 4) * 0.35)) + " Block" + (card.draw ? " & retain momentum." : ".");
    if (card.type === "HACK") return (card.dmg ? ("+" + Math.max(3, Math.round(card.dmg * 0.35)) + " DMG") : "-1 RAM cost or +1 stack") + ".";
    return "Enhanced stats (+).";
  }

  function openCard(source, idxOrObj) {
    const st = window.state;
    if (!st) return;
    let card = null;
    let index = null;
    if (source === "hand") {
      index = Number(idxOrObj);
      card = Array.isArray(st.hand) ? st.hand[index] : null;
    } else if (source === "draft") {
      index = Number(idxOrObj);
      card = (st.victory && Array.isArray(st.victory.cards)) ? st.victory.cards[index] : null;
    } else if (idxOrObj && typeof idxOrObj === "object") {
      card = idxOrObj;
    }
    if (!card) return;

    const drawer = ensureDrawer();
    const titleEl = document.getElementById("drawer-item-title");
    const body = document.getElementById("item-modal-body");
    if (!body) return;

    const baseCost = card.cost || 0;
    const effCost = (source === "hand" && typeof window.cardEffectiveCost === "function") ? window.cardEffectiveCost(card) : baseCost;
    const sprPath = (window.NCS_CATALOG && typeof window.NCS_CATALOG.getCardSpriteAsset === "function")
      ? window.NCS_CATALOG.getCardSpriteAsset(card)
      : (card.spriteAsset || null);

    const buffSt = (source === "hand" && typeof window.getHandCardBuffState === "function")
      ? window.getHandCardBuffState(st, card)
      : null;

    const mathLines = computeLiveCardMath(st, card);
    const stKey = card.status ? String(card.status).toUpperCase() : "";
    const stMeta = stKey && STATUS_INFO[stKey] ? STATUS_INFO[stKey] : null;
    const secKey = card.secondaryStatus ? String(card.secondaryStatus).toUpperCase() : "";
    const secMeta = secKey && STATUS_INFO[secKey] ? STATUS_INFO[secKey] : null;

    const canPlay = (source === "hand" && st.phase === "BATTLE" && effCost <= st.ram);
    const canDraft = (source === "draft" && st.phase === "VICTORY_SCREEN");

    if (titleEl) {
      titleEl.textContent = (source === "draft" ? "VICTORY DRAFT" : "CARD TELEMETRY") + " // DETAIL INSPECTION";
    }

    body.innerHTML =
      '<div class="item-modal-top">' +
        '<div class="v-avatar-box item-sprite-box">' +
          '<canvas id="canvas-inspect-card" class="sprite-canvas"></canvas>' +
        "</div>" +
        '<div class="item-modal-meta">' +
          '<div class="item-modal-name ' + rarityCls(card.quality) + '">' + escHtml(cleanCardName(card.name)) + "</div>" +
          '<div class="item-modal-sub">' +
            '<span class="type-tag type-' + escHtml(card.type || "WEAPON") + '">' + escHtml(card.type === "HACK" ? "QUICK HACK" : (card.type || "CARD")) + "</span>" +
            '<span class="pill ' + rarityCls(card.quality) + '">' + escHtml((card.quality || "Common").toUpperCase()) + "</span>" +
            '<span class="pill" style="color:' + (effCost < baseCost ? "var(--green)" : "var(--yellow)") + ';">COST: ' + effCost + "R" + (effCost !== baseCost ? (" (BASE " + baseCost + "R)") : "") + "</span>" +
          "</div>" +
          (card.subType || card.weaponClass
            ? ('<div class="item-modal-iconline">CLASS: <strong>' + escHtml(card.subType || card.weaponClass) + "</strong>" + (card.source ? (" • " + escHtml(card.source)) : "") + "</div>")
            : "") +
          (buffSt ? ('<div class="card-buff-pill tone-' + escHtml(buffSt.tone) + '" style="margin-top:2px;">▲ ' + escHtml(buffSt.badge) + "</div>") : "") +
        "</div>" +
      "</div>" +

      '<div class="item-modal-card">' +
        '<div class="item-field-lbl">CARD EFFECT</div>' +
        '<div class="item-field-val ok">' + escHtml(card.desc || "") + "</div>" +
        (mathLines.length
          ? ('<div class="inspect-math-box">' +
              '<div class="item-field-lbl">LIVE COMBAT MATH (WITH ACTIVE BUILD)</div>' +
              mathLines.map(l => '<div class="inspect-math-line">• ' + l + "</div>").join("") +
            "</div>")
          : "") +
        (stMeta
          ? ('<div class="inspect-status-callout" style="border-left-color:' + stMeta.color + ';">' +
              '<strong style="color:' + stMeta.color + ';">' + escHtml(stMeta.hud + " " + stMeta.name) + " (+" + (card.stacks || 1) + ")</strong> — " + escHtml(stMeta.mechanics) +
            "</div>")
          : "") +
        (secMeta
          ? ('<div class="inspect-status-callout" style="border-left-color:' + secMeta.color + ';">' +
              '<strong style="color:' + secMeta.color + ';">' + escHtml(secMeta.hud + " " + secMeta.name) + "</strong> — " + escHtml(secMeta.mechanics) +
            "</div>")
          : "") +
        '<div class="inspect-upg-box">' +
          '<div class="item-field-lbl" style="color:var(--yellow);">UPGRADE (+) PREVIEW</div>' +
          '<div class="item-field-val" style="color:var(--cyan);">' + escHtml(buildUpgradePreview(card)) + "</div>" +
        "</div>" +
      "</div>" +

      '<div class="modal-btn-row">' +
        (source === "hand"
          ? ('<button type="button" id="btnInspectPlayCard" class="primary" ' + (canPlay ? "" : "disabled") + '>[ PLAY CARD • ' + effCost + "R ]</button>")
          : "") +
        (canDraft
          ? '<button type="button" id="btnInspectDraftCard" class="primary">[ DRAFT THIS CARD ]</button>'
          : "") +
        '<button type="button" id="btnInspectClose">CLOSE</button>' +
      "</div>";

    const closeTop = document.getElementById("btnCloseItemModal");
    if (closeTop) closeTop.onclick = close;
    const closeBot = document.getElementById("btnInspectClose");
    if (closeBot) closeBot.onclick = close;

    const btnPlay = document.getElementById("btnInspectPlayCard");
    if (btnPlay) {
      btnPlay.onclick = () => {
        close();
        if (typeof window.playCard === "function") window.playCard(index);
      };
    }
    const btnDraft = document.getElementById("btnInspectDraftCard");
    if (btnDraft) {
      btnDraft.onclick = () => {
        close();
        if (typeof window.claimCard === "function") window.claimCard(index);
      };
    }

    drawer.classList.add("open");
    if (window.GameAudio) window.GameAudio.playEvent("ui_select");
    if (window.GameMusic) window.GameMusic.setDucked(true);

    const cv = document.getElementById("canvas-inspect-card");
    if (cv && window.ItemModal && typeof window.ItemModal.drawAssetToCanvas === "function") {
      window.ItemModal.drawAssetToCanvas(cv, sprPath, "[" + (card.type || "CARD") + "]", 88);
    }
  }

  function openStatus(unitKey, statusKey) {
    const st = window.state;
    const sKey = String(statusKey || "").toUpperCase();
    const info = STATUS_INFO[sKey] || {
      name: sKey || "STATUS",
      hud: "[" + sKey + "]",
      category: "Combat Status",
      color: "#00f0ff",
      mechanics: "Active status condition.",
      decay: "Decays at turn end.",
      synergies: "Combat cards & Quick Hacks."
    };

    let unitLabel = "UNIT";
    let stacks = 1;
    let isMech = false;
    if (st) {
      if (unitKey === "player-v") {
        unitLabel = "V (" + (st.lifepath || "RUNNER").toUpperCase() + ")";
        stacks = (st.playerStatus && st.playerStatus[sKey]) || 1;
      } else if (unitKey && unitKey.indexOf("enemy-") === 0) {
        const eId = unitKey.slice(6);
        const found = (st.enemies || []).find(e => e && e.id === eId);
        if (found) {
          unitLabel = found.name.toUpperCase() + " [" + found.tier + "]";
          stacks = (found.status && found.status[sKey]) || 1;
          isMech = !!(window.CombatRules && window.CombatRules.isMechanicalUnit(found));
        }
      }
    }

    const drawer = ensureDrawer();
    const titleEl = document.getElementById("drawer-item-title");
    const body = document.getElementById("item-modal-body");
    if (!body) return;

    if (titleEl) titleEl.textContent = "HUD STATUS // TELEMETRY INSPECTOR";

    body.innerHTML =
      '<div class="status-modal-banner" style="border-color:' + info.color + ';">' +
        '<div class="status-modal-title" style="color:' + info.color + ';">' + escHtml(info.hud + " " + info.name) + "</div>" +
        '<div class="item-modal-sub">' +
          '<span class="pill" style="color:' + info.color + ';border-color:' + info.color + ';">STACKS: x' + stacks + "</span>" +
          '<span class="pill">' + escHtml(info.category.toUpperCase()) + "</span>" +
          '<span class="pill">ON: ' + escHtml(unitLabel) + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="item-modal-card">' +
        '<div class="item-field-lbl">COMBAT MECHANICS</div>' +
        '<div class="item-field-val ok">' + escHtml(info.mechanics) + "</div>" +
        '<div class="item-field-lbl" style="margin-top:7px;">DURATION &amp; DECAY RULE</div>' +
        '<div class="item-field-val warn">' + escHtml(info.decay) + "</div>" +
        '<div class="item-field-lbl" style="margin-top:7px;">SYNERGIES &amp; COUNTERS</div>' +
        '<div class="item-field-val" style="color:var(--cyan);">' + escHtml(info.synergies) + "</div>" +
        (isMech ? '<div class="item-modal-lock" style="margin-top:8px;margin-bottom:0;">UNIT NOTE: Mechanical target — IMMUNE to BLEED &amp; CONTAGION, takes +50% DMG from SHOCK!</div>' : "") +
      "</div>" +
      '<div class="modal-btn-row">' +
        '<button type="button" id="btnInspectClose" class="primary">CLOSE</button>' +
      "</div>";

    const closeTop = document.getElementById("btnCloseItemModal");
    if (closeTop) closeTop.onclick = close;
    const closeBot = document.getElementById("btnInspectClose");
    if (closeBot) closeBot.onclick = close;

    drawer.classList.add("open");
    if (window.GameAudio) window.GameAudio.playEvent("ui_tick", { gainScale: 0.7 });
    if (window.GameMusic) window.GameMusic.setDucked(true);
  }

  function shouldSuppressClick() {
    return performance.now() < suppressClickUntil;
  }

  function clearHold() {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  }

  // Global Press-and-Hold (420ms) & Right-Click delegation for Hand/Draft Cards
  function bindGlobalHoldListeners() {
    if (typeof document === "undefined") return;

    document.addEventListener("pointerdown", e => {
      if (e.button && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest(".card-inspect-btn, .type-inspect-btn, .st-badge")) return;
      const cardEl = e.target && e.target.closest ? e.target.closest("[data-inspect-card]") : null;
      if (!cardEl) return;
      clearHold();
      holdStartX = e.clientX || 0;
      holdStartY = e.clientY || 0;
      const src = cardEl.getAttribute("data-inspect-card");
      const idx = parseInt(cardEl.getAttribute("data-inspect-idx"), 10);
      holdTimer = setTimeout(() => {
        holdTimer = null;
        suppressClickUntil = performance.now() + 500;
        openCard(src, idx);
      }, 420);
    }, { passive: true });

    document.addEventListener("pointermove", e => {
      if (!holdTimer) return;
      const dx = (e.clientX || 0) - holdStartX;
      const dy = (e.clientY || 0) - holdStartY;
      if (dx * dx + dy * dy > 100) clearHold();
    }, { passive: true });

    document.addEventListener("pointerup", clearHold, { passive: true });
    document.addEventListener("pointercancel", clearHold, { passive: true });

    document.addEventListener("contextmenu", e => {
      const cardEl = e.target && e.target.closest ? e.target.closest("[data-inspect-card]") : null;
      if (cardEl) {
        e.preventDefault();
        clearHold();
        const src = cardEl.getAttribute("data-inspect-card");
        const idx = parseInt(cardEl.getAttribute("data-inspect-idx"), 10);
        openCard(src, idx);
      }
    });
  }

  bindGlobalHoldListeners();

  return {
    openCard,
    openStatus,
    close,
    shouldSuppressClick,
    STATUS_INFO
  };
})();
