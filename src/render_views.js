// ============================================================================
// NIGHT CITY SLAY // MODULAR HTML VIEW TEMPLATES (src/render_views.js)
// Pure view/DOM template module separated from canvas orchestration
// (src/render.js) and Hub interiors (src/hub_views.js) to prevent code drift.
//
// Playtest Fixes & Features Wired Here:
//   - ANM-071 Level-Up V Avatar Pulsing Alert: pulsing gold/cyan border & glow
//     whenever Level-Up triggered OR unspent Attribute/Perk/Relic points exist
//   - V HUD BLK <-> GLITCH Swap: GLITCH:T# moved to top-right V header pill,
//     BLK:# moved to bottom V mini-row alongside DECK and DISC
//   - Mechanical Unit Tag: shows [MECH • NO BLD/CTG] on Drones/Turrets/Mechs
//   - Victory Screen: displays Major Arcana Tarot drops with 36x18 preview slot
//   - Gig Board: hidden rewards, battle-count range, no duplicate "Gig:" prefix
//   - Hand Cards: Card Type badge + Rarity-colored Card Name + ANM-070 glitch
// ============================================================================
window.RenderViews = (function () {
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function eddiesSpan(amount, pulse) {
    return '<span class="eddies-text' + (pulse ? " eddies-hub-pulse" : "") + '">E$' + amount + "</span>";
  }

  function isIntentRevealed(st, enemy) {
    if (window.revealIntentsOverride === true) return true;
    if (window.revealIntentsOverride === false) return false;
    if (!enemy) return false;
    if (enemy.status && enemy.status.PING) return true;
    if (window.GigMutators && window.GigMutators.isForceObscured(st)) return false;
    const tm = (typeof window.getTarotMods === "function") ? window.getTarotMods(st) : {};
    if (st && st.turnNum === 1 && tm.obscureTurn1Intents > 0) return false;
    if (st && Array.isArray(st.cyberware)) {
      const hasOptics = st.cyberware.some(cw =>
        cw && (
          cw.id === "basic_kiroshi_optics" ||
          cw.id === "kiroshi_clairvoyant_optics" ||
          cw.id === "kiroshi_the_oracle_optics" ||
          cw.id === "kiroshi_stalker_optics" ||
          cw.id === "kiroshi_cockatrice_optics"
        )
      );
      if (hasOptics) return true;
    }
    if (st && st.turnNum === 1 && window.NCS_VEHICLES) {
      const vm = window.NCS_VEHICLES.getActiveMods(st);
      if (vm && vm.turn1RevealIntents) return true;
    }
    return false;
  }

  function formatObscuredIntent(kind, tickVal, seed) {
    const k = String(kind || "ATTACK").toUpperCase();
    const labelMap = {
      ATTACK: "ATTACK",
      DEFEND: "DEFEND",
      HEAL:   "HEAL",
      BUFF:   "BUFF",
      DAEMON: "DAEMON",
      CANCELLED: "DISRUPTED"
    };
    const cat = labelMap[k] || "ACTION";
    if (k === "CANCELLED") return "[DISRUPTED] ACTION CANCELLED";
    const glyphs = window.NCS_CRYPTIC || ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
    const t = Math.floor(tickVal || 0);
    const s = seed || 0;
    let stream = "";
    for (let i = 0; i < 12; i++) {
      stream += glyphs[(i + t + s) % glyphs.length];
    }
    return "[" + cat + "] " + stream;
  }

  function incomingThreatTotal(st) {
    if (!st || st.phase !== "BATTLE" || !Array.isArray(st.enemies)) return 0;
    let blockable = 0;
    let piercing = 0;
    st.enemies.forEach(e => {
      if (!e || e.hp <= 0 || !e.intent || e.intent.kind === "CANCELLED") return;
      // ANM-036 / ANM-075: Never leak incoming HP loss in V's HUD while enemy intent is obscured
      if (!isIntentRevealed(st, e)) return;
      const d = (window.EnemyAI && typeof window.EnemyAI.getEffectiveEnemyDmg === "function")
        ? window.EnemyAI.getEffectiveEnemyDmg(e, st)
        : ((e.status && e.status.BLIND) ? Math.floor((e.intentDmg || 0) * 0.5) : (e.intentDmg || 0));
      if (d <= 0) return;
      if (e.intent && e.intent.piercing) piercing += d;
      else blockable += d;
    });
    return Math.max(0, blockable - (st.block || 0)) + piercing;
  }

  function buildHpBar(st) {
    const len = 16;
    const maxHp = Math.max(1, st.maxHp || 1);
    const hpCells = Math.round((Math.max(0, st.hp) / maxHp) * len);
    const threat = incomingThreatTotal(st);
    const threatCells = Math.min(hpCells, Math.round((threat / maxHp) * len));
    const safeCells = Math.max(0, hpCells - threatCells);
    const pct = st.hp / maxHp;
    const cls = pct > 0.55 ? "hp-ok" : (pct > 0.30 ? "hp-mid" : "hp-low");
    return (
      '<span class="meter-line ' + cls + '">HP [' +
        "█".repeat(safeCells) +
        (threatCells > 0 ? '<span class="hp-threat">' + "▒".repeat(threatCells) + "</span>" : "") +
        "░".repeat(Math.max(0, len - hpCells)) +
      "] " + st.hp + "/" + st.maxHp + (threat > 0 ? " (-" + threat + "!)" : "") + "</span>"
    );
  }

  function buildRamBar(st) {
    const maxRam = Math.max(1, st.maxRam || 3);
    const segCount = Math.max(maxRam, st.ram || 0);
    const segs = Array.from({ length: segCount }, (_, i) => {
      const over = i >= maxRam;
      const active = i < st.ram;
      const cls = active ? (over ? "active overcap" : "active") : "empty";
      return '<span class="ram-seg ' + cls + '">' + (active ? "▮" : "·") + "</span>";
    }).join("");
    return '<div class="ram-2077"><span>RAM</span>' + segs + "<strong>" + st.ram + "/" + st.maxRam + "</strong></div>";
  }

  function getStatusVisualMeta(k) {
    if (window.STATUS_EFFECTS && window.STATUS_EFFECTS[k]) return window.STATUS_EFFECTS[k];
    if (window.InspectModal && window.InspectModal.STATUS_INFO && window.InspectModal.STATUS_INFO[k]) {
      const m = window.InspectModal.STATUS_INFO[k];
      return { hud: m.hud, color: m.color };
    }
    return { hud: "[" + k + "]", color: "#00f0ff" };
  }

  function formatBadgeLabel(k, stacks, appliedAt, now) {
    const meta = getStatusVisualMeta(k);
    const frames = meta.frames;
    if (frames && frames.length && appliedAt) {
      const elapsed = now - appliedAt;
      const stepMs = 260;
      const totalIntro = frames.length * stepMs;
      if (elapsed >= 0 && elapsed < totalIntro) {
        const idx = Math.min(frames.length - 1, Math.floor(elapsed / stepMs));
        return { text: frames[idx], intro: true };
      }
    }
    return { text: meta.hud + " x" + stacks, intro: false };
  }

  function renderStatusPills(statusObj, statusAtMap, unitKey, now) {
    const keys = Object.keys(statusObj || {});
    if (!keys.length) return "";
    const ts = now || performance.now();
    return (
      '<div class="status-row">' +
      keys.map(k => {
        const meta = getStatusVisualMeta(k);
        const badge = formatBadgeLabel(k, statusObj[k], statusAtMap && statusAtMap[k], ts);
        return (
          '<span class="st-badge clickable-status ' + (badge.intro ? "intro-active" : "") +
          '" role="button" tabindex="0" title="Tap to inspect ' + escHtml(k) + '" data-unit="' + escHtml(unitKey) + '" data-status="' + escHtml(k) +
          '" onclick="event.stopPropagation();if(window.InspectModal)window.InspectModal.openStatus(\'' + escHtml(unitKey) + '\',\'' + escHtml(k) + '\')"' +
          ' style="color:' + meta.color + ';border-color:' + meta.color + ';">' +
          escHtml(badge.text) + "</span>"
        );
      }).join("") +
      "</div>"
    );
  }

  function formatCardTypeLabel(type) {
    const t = String(type || "CARD").toUpperCase();
    if (t === "HACK") return "QUICK HACK";
    return t;
  }

  function renderCardTypeTag(c) {
    if (!c || !c.type) return "";
    const t = String(c.type).toUpperCase();
    return '<span class="type-tag type-' + escHtml(t) + '">' + escHtml(formatCardTypeLabel(t)) + "</span>";
  }

  function getRarityClass(rarity) {
    const r = rarity || "Common";
    return "rarity-" + escHtml(r);
  }

  function cleanDisplayName(str) {
    if (window.NCS_CATALOG && typeof window.NCS_CATALOG.stripQualitySuffix === "function") {
      return window.NCS_CATALOG.stripQualitySuffix(str);
    }
    const s = String(str == null ? "" : str).trim();
    const pm = s.match(/(\++)$/);
    const plus = pm ? pm[1] : "";
    const core = plus ? s.slice(0, -plus.length).trim() : s;
    return core.replace(/\s*\((Common|Uncommon|Rare|Epic|Iconic|Starter)\)\s*$/i, "").trim() + plus;
  }

  function renderCardNameHtml(c, displayLabel, uidAttr, isRelicScrambled) {
    const rCls = getRarityClass(c && c.quality);
    const orig = cleanDisplayName((c && c.name) ? c.name : (displayLabel || ""));
    const shown = isRelicScrambled ? String(displayLabel || orig) : cleanDisplayName(displayLabel || orig);
    const uid = uidAttr || (c && c.uid) || "";
    const dataAttrs = uid
      ? (' data-card-uid="' + escHtml(uid) + '" data-orig-title="' + escHtml(orig) + '"' + (isRelicScrambled ? ' data-relic-scramble="1"' : ""))
      : "";
    return '<span class="card-title-text ' + rCls + '"' + dataAttrs + ">" + escHtml(shown) + "</span>";
  }

  function scrambleTitle(name, tick) {
    const chars = String(name || "").split("");
    const glyphs = window.NCS_CRYPTIC || ["░", "▒", "▓"];
    const t = tick || 0;
    for (let i = 0; i < Math.min(3, chars.length); i++) {
      const pos = (i * 3 + t) % chars.length;
      if (chars[pos] !== " ") chars[pos] = glyphs[(pos + t) % glyphs.length];
    }
    return chars.join("");
  }

  function renderRunStripText(st) {
    if (!st) return "";
    if (st.phase === "SPLASH") {
      return "╔═ NIGHT CITY SLAY // BOOTING NEURAL LINK ═╗";
    }
    if (st.phase === "ACT_SPLASH") {
      return "╔═ NIGHT CITY SLAY // ENTERING ACT " + (st.actSplashNum || st.act || 1) + " ═╗";
    }
    if (st.phase === "TITLE") {
      const sel = (st.selectedLifepath || "Corpo").toUpperCase();
      return "╔═ NCS.OS // LIFEPATH DOSSIER: " + sel + " // RANDOM ORIGIN • GEAR & PERKS ═╗";
    }
    const cleanQName = st.active
      ? ((window.NCS_CATALOG && window.NCS_CATALOG.formatQuestBoardTitle)
          ? window.NCS_CATALOG.formatQuestBoardTitle(st.active.quest)
          : st.active.quest.name)
      : ("ACT " + (st.act || 1) + " • MAIN " + st.mainIdx + "/" + ((st.act || 1) >= 3 ? 5 : ((st.act || 1) === 2 ? 10 : 4)));
    const stage = st.phase === "BATTLE" ? ("STAGE " + st.battleIdx + "/" + st.battleTotal) : st.phase;
    const heatTag = (st.heat && st.heat > 0) ? (" // HEAT " + (window.formatHeatStars ? window.formatHeatStars(st.heat) : (st.heat + "★"))) : "";
    return "╔═ " + (st.district || "WATSON").toUpperCase() + " // " + st.lifepath.toUpperCase() + " // " + cleanQName + " // " + stage + heatTag + " ═╗";
  }

  // Click-to-Inspect Belt Slots
  function renderBeltHtml(st) {
    if (!st || !Array.isArray(st.belt)) return "";
    return st.belt.map((raw, i) => {
      if (!raw) {
        return '<div class="belt-slot empty">SLOT ' + (i + 1) + "</div>";
      }
      const check = window.BeltItems
        ? window.BeltItems.canUseSlot(st, i)
        : { ok: false, reason: "Inspect item", item: null, ramCost: 0 };
      const item = check.item || { name: raw, icon: "[ITM]", rarity: "Common", desc: raw, tradeoff: "" };
      const tip = "Click to inspect " + item.name + (check.ok ? " (Ready)" : (" (" + check.reason + ")"));
      const cls = "belt-slot filled " + (check.ok ? "usable" : "locked");
      const ramBadge = check.ramCost > 0 ? ('<span class="belt-ram">' + check.ramCost + "R</span>") : "";
      const rCls = getRarityClass(item.rarity);
      return (
        '<button type="button" class="' + cls + '" title="' + escHtml(tip) + '" ' +
        'onclick="window.ItemModal ? window.ItemModal.open(' + i + ') : (window.Modals ? window.Modals.openBeltItem(' + i + ') : useBeltSlot(' + i + '))">' +
          '<span class="belt-icon">' + escHtml(item.icon || "[ITM]") + "</span>" +
          '<span class="belt-name ' + rCls + '">' + escHtml(item.name) + "</span>" +
          ramBadge +
        "</button>"
      );
    }).join("");
  }

  function renderActiveBuffChips(st) {
    const b = st && st.combatBuffs;
    const chips = [];
    if (b) {
      if (b.tempBonusDmg > 0) chips.push('<span class="buff-chip buff-atk">+' + b.tempBonusDmg + " ATK</span>");
      if (b.tempCritBonus > 0) chips.push('<span class="buff-chip buff-atk">+' + Math.round(b.tempCritBonus * 100) + "% CRIT</span>");
      if (b.regenTurns > 0 && b.regenPerTurn > 0) chips.push('<span class="buff-chip buff-heal">REGEN ' + b.regenPerTurn + "x" + b.regenTurns + "T</span>");
      const hDisc = (b.turnHackDiscount || 0) + (b.nextHackDiscount || 0);
      if (hDisc > 0) chips.push('<span class="buff-chip buff-ram">HACK -' + hDisc + "R</span>");
      if (b.retainBlock) chips.push('<span class="buff-chip buff-def">RETAIN BLK</span>');
      if (b.dodgeHalf) chips.push('<span class="buff-chip buff-def">CAMO 50%</span>');
      if (b.combatFirepower > 0) chips.push('<span class="buff-chip buff-atk">+' + b.combatFirepower + " FIREPWR</span>");
      if (b.nextWpnBonusDmg > 0) chips.push('<span class="buff-chip buff-atk">NEXT WPN +' + b.nextWpnBonusDmg + "</span>");
      if (b.nextWpnCritBonus > 0) chips.push('<span class="buff-chip buff-atk">NEXT CRIT +' + Math.round(b.nextWpnCritBonus * 100) + "%</span>");
      if (b.nextHackBonusDmg > 0) chips.push('<span class="buff-chip buff-ram">NEXT HACK +' + b.nextHackBonusDmg + "</span>");
      if ((b.turnThornsDmg || 0) + (b.turnCounterDmg || 0) > 0) chips.push('<span class="buff-chip buff-def">THORNS/CTR ' + ((b.turnThornsDmg || 0) + (b.turnCounterDmg || 0)) + "</span>");
    }
    // Battle HUD Visibility: hide installed Cyberware chips on the Battle screen HUD
    if (st && st.phase !== "BATTLE" && Array.isArray(st.cyberware) && st.cyberware.length) {
      st.cyberware.forEach(cw => {
        chips.push('<span class="buff-chip buff-cw" title="' + escHtml(cw.name + ": " + cw.desc) + '">' + escHtml((cw.icon || "[CW]") + " " + cw.name) + "</span>");
      });
    }
    // Battle HUD Visibility: hide Tarot chips on the Battle screen HUD (viewable in Board/Hub & CharModal)
    if (st && st.phase !== "BATTLE" && Array.isArray(st.tarots) && st.tarots.length) {
      st.tarots.forEach(tc => {
        chips.push('<span class="buff-chip buff-tarot" title="' + escHtml(tc.name + ": +" + tc.buff + " / -" + tc.debuff) + '">' + escHtml(tc.symbol || tc.name) + "</span>");
      });
    }
    return chips.length ? ('<div class="buff-strip">' + chips.join("") + "</div>") : "";
  }

  // V HUD: Swapped BLK <-> GLITCH locations + ANM-071 Level-Up V Avatar Pulse
  function renderVHudHtml(st, now) {
    const ts = now || performance.now();
    const p = st.prog || null;
    const sc = p ? p.streetCred : 1;
    const unspent = p ? ((p.attrPoints || 0) + (p.perkPoints || 0) + (p.relicPoints || 0)) : 0;
    const recentLevelUp = !!(st.levelUpPulseUntil && ts < st.levelUpPulseUntil);
    const shouldPulse = recentLevelUp || unspent > 0;

    const ptsBadge = recentLevelUp
      ? ('<span class="avatar-pts-badge lvl-up-flash" title="LEVEL UP! Click V Avatar">LVL UP! +' + unspent + "</span>")
      : (unspent > 0
          ? ('<span class="avatar-pts-badge" title="Unspent Character Points — Click V Avatar">+' + unspent + " PTS</span>")
          : '<span class="avatar-hint-badge">CHAR</span>');

    return (
      '<div id="v-box" class="ascii-box cyan">' +
        '<div class="ascii-box-hdr">' +
          "<span>╟─V [" + escHtml(st.lifepath.toUpperCase()) + "]─╢</span>" +
          '<span class="pill">GLITCH:T' + st.glitchTier + " | " + eddiesSpan(st.eddies, st.phase === "HUB") + " | L" + st.level + " • SC" + sc + "</span>" +
        "</div>" +
        '<div class="v-grid">' +
          "<div>" +
            buildHpBar(st) +
            buildRamBar(st) +
            renderStatusPills(st.playerStatus, st.playerStatusAt, "player-v", ts) +
            renderActiveBuffChips(st) +
            '<div class="v-mini-row">' +
              '<div class="v-mini-cell">DECK:' + st.deck.length + "</div>" +
              '<div class="v-mini-cell">DISC:' + st.discardPile.length + "</div>" +
              '<div class="v-mini-cell v-blk-cell">BLK:' + st.block + "</div>" +
            "</div>" +
          "</div>" +
          '<div class="v-avatar-box clickable' + (shouldPulse ? " level-up-pulse" : "") + '" role="button" tabindex="0" title="Click V Avatar: Level, Street Cred, Attributes, Perks, Passive Skills & Relic Tree" onclick="window.CharModal ? window.CharModal.open() : (window.Modals && window.Modals.openCharModal())">' +
            ptsBadge +
            '<div id="v-vfx" class="vfx-layer"></div>' +
            '<canvas id="canvas-v" class="sprite-canvas"></canvas>' +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderSplashHtml() {
    const resume = (window.SaveSystem && typeof window.SaveSystem.getBestResumeInfo === "function")
      ? window.SaveSystem.getBestResumeInfo()
      : null;
    const resumeBtn = resume
      ? ('<button type="button" class="resume-run-btn" onclick="window.SaveSystem.resumeLatest()">[ ▶ RESUME SAVED RUN // ' + escHtml(resume.label) + " ]</button>")
      : "";
    return (
      '<div class="ascii-box cyan splash-box">' +
        '<div class="canvas-slot splash-canvas-slot" role="button" tabindex="0" title="Click to enter Night City Slay" onclick="dismissSplash()">' +
          '<canvas id="canvas-splash" class="sprite-canvas splash-canvas"></canvas>' +
        "</div>" +
        resumeBtn +
        '<button type="button" class="jack-in-btn splash-cta-btn" onclick="dismissSplash()">[ PRESS TO JACK IN ]</button>' +
      "</div>"
    );
  }

  function renderActSplashHtml(st) {
    const actNum = Math.max(1, Math.min(3, Number((st && (st.actSplashNum || st.act)) || 1)));
    const meta = {
      1: {
        boxCls: "cyan act-splash-1",
        cta: "[ ENTER ACT 1 // WATSON LOCKDOWN ]",
        sub: "ACT 1 // WATSON • NEURAL LINK STABLE"
      },
      2: {
        boxCls: "act-splash-2",
        cta: "[ ENTER ACT 2 // OPEN NIGHT CITY ]",
        sub: "ACT 2 // OPEN NIGHT CITY • RELIC INTERFERENCE: MODERATE"
      },
      3: {
        boxCls: "pink act-splash-3",
        cta: "[ ENTER ACT 3 // DOGTOWN & ARASAKA ]",
        sub: "ACT 3 // DOGTOWN & ARASAKA TOWER • BLACKWALL SURGE: CRITICAL"
      }
    }[actNum];
    return (
      '<div class="ascii-box ' + meta.boxCls + ' splash-box act-splash-box">' +
        '<div class="canvas-slot splash-canvas-slot act-splash-slot" role="button" tabindex="0" title="Click to continue into Act ' + actNum + '" onclick="dismissActSplash()">' +
          '<canvas id="canvas-act-splash" class="sprite-canvas splash-canvas"></canvas>' +
        "</div>" +
        '<div class="act-splash-sub">' + escHtml(meta.sub) + "</div>" +
        '<button type="button" class="jack-in-btn splash-cta-btn" onclick="dismissActSplash()">' + escHtml(meta.cta) + "</button>" +
      "</div>"
    );
  }

  function renderTitleDossierHtml(st) {
    const lps = (window.NCS_CATALOG && window.NCS_CATALOG.LIFEPATHS) || (typeof LIFEPATHS !== "undefined" ? LIFEPATHS : {});
    const sel = st.selectedLifepath || "Corpo";
    const lp = lps[sel] || lps.Corpo || { weapons: [] };
    const dossier = window.TitleScreen
      ? window.TitleScreen.getDossier(sel)
      : { tabCls: "lp-corpo", passive: "", hpLabel: "75 HP • 3 RAM" };
    const keys = Object.keys(lps);

    return (
      '<div class="ascii-box cyan">' +
        '<div class="ascii-box-hdr"><span>╔═SELECT LIFEPATH DOSSIER═╗</span><span class="pill">RANDOM ORIGIN • GEAR & PERKS</span></div>' +
        '<div class="lp-tabs">' +
          keys.map(k => {
            const d = window.TitleScreen ? window.TitleScreen.getDossier(k) : { tabCls: "lp-corpo" };
            const active = k === sel ? "active" : "";
            return '<button class="lp-tab-btn ' + d.tabCls + " " + active + '" onclick="window.TitleScreen.selectLifepathPreview(\'' + k + '\')">' + escHtml(k.toUpperCase()) + "</button>";
          }).join("") +
        "</div>" +
        '<div class="canvas-slot dossier-banner-slot"><canvas id="canvas-lifepath-dossier" class="sprite-canvas"></canvas></div>' +
        '<div class="dossier-grid">' +
          "<div>" +
            '<div class="dossier-statline">' + escHtml(dossier.hpLabel) + "</div>" +
            '<div class="dossier-passive">' + escHtml(dossier.passive) + "</div>" +
            '<div class="dossier-loadout">' +
              (lp.weapons || []).map(w =>
                '<div class="dossier-weapon-row"><span>' + renderCardTypeTag(w) + '<strong class="' + getRarityClass(w.quality) + '">' + escHtml(cleanDisplayName(w.name)) + '</strong></span><span style="color:var(--muted);">' + escHtml(w.desc) + "</span></div>"
              ).join("") +
            "</div>" +
          "</div>" +
          '<div class="v-avatar-box"><canvas id="canvas-title-v" class="sprite-canvas"></canvas></div>' +
        "</div>" +
        ((function () {
          const res = (window.SaveSystem && typeof window.SaveSystem.getBestResumeInfo === "function")
            ? window.SaveSystem.getBestResumeInfo()
            : null;
          return res
            ? ('<button type="button" class="resume-run-btn" style="margin-top:6px;" onclick="window.SaveSystem.resumeLatest()">[ ▶ RESUME SAVED RUN // ' + escHtml(res.label) + " ]</button>")
            : "";
        })()) +
        '<button class="jack-in-btn" onclick="window.TitleScreen.jackIn()">[ JACK IN // ' + escHtml(sel.toUpperCase()) + " ]</button>" +
      "</div>"
    );
  }

  function renderBoardHtml(st, now) {
    const fmtTitle = (window.NCS_CATALOG && window.NCS_CATALOG.formatQuestBoardTitle)
      ? window.NCS_CATALOG.formatQuestBoardTitle
      : (q => String((q && q.name) || "").replace(/^Gig:\s*/i, ""));
    const fmtRange = (window.NCS_CATALOG && window.NCS_CATALOG.formatBattleRange)
      ? window.NCS_CATALOG.formatBattleRange
      : (q => (q && q.battles ? (Math.max(1, q.battles - 1) + "-" + (q.battles + 1)) : "3-5") + " BATTLES");

    const activeVeh = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActive(st) : null;
    const vMods = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActiveMods(st) : {};
    const tmBoard = (typeof window.getTarotMods === "function") ? window.getTarotMods(st) : {};
    const canRerollGigs = !!((vMods.gigReroll || tmBoard.freeReroll > 0) && !st.gigRerollUsed && st.gigPool && st.gigPool.length > 2);

    return (
      renderVHudHtml(st, now) +
      '<div class="ascii-box">' +
        '<div class="ascii-box-hdr">' +
          "<span>" + escHtml((st.district || "WATSON").toUpperCase()) + " BOARD [GIGS:" + st.gigPool.length + "]</span>" +
          '<span style="display:inline-flex;gap:4px;align-items:center;">' +
            (canRerollGigs ? '<button type="button" class="cyan-btn" onclick="rerollGigBoard()">↻ REROLL</button>' : "") +
            '<span class="pill">ACT ' + (st.act || 1) + "</span>" +
          "</span>" +
        "</div>" +
        ((st.originRoll && (st.actContractsCleared || 0) === 0 && (st.act || 1) === 1)
          ? ('<div class="board-origin-strip">' +
              '<span><strong>ORIGIN ROLL:</strong> ' + escHtml((st.originRoll.attrsRolled || []).join(" ") || "CUSTOM") +
              ((st.originRoll.perksRolled && st.originRoll.perksRolled.length) ? (' • <span style="color:var(--yellow);">PERK: ' + escHtml(st.originRoll.perksRolled.join(", ")) + "</span>") : "") +
              "</span>" +
              '<span style="color:var(--green);">' +
                ((st.originRoll.beltItems && st.originRoll.beltItems.length) ? ("GEAR: " + escHtml(st.originRoll.beltItems.join(" + "))) : "") +
              "</span>" +
            "</div>")
          : "") +
        (activeVeh
          ? ('<div class="board-ride-strip"><span>RIDE: <strong class="' + getRarityClass(activeVeh.rarity) + '">' + escHtml(activeVeh.name) + '</strong></span><span style="color:var(--muted);">' + escHtml(activeVeh.perk) + "</span></div>")
          : "") +
        ((function () {
          const sc = (typeof window.getDifficultyScaling === "function")
            ? window.getDifficultyScaling(st)
            : { depth: 0, heat: 0, hpMult: 1, dmgMult: 1, eddiesBonus: 0, rareBonus: 0 };
          const stars = window.formatHeatStars ? window.formatHeatStars(sc.heat) : ("★".repeat(sc.heat) + "☆".repeat(5 - sc.heat));
          const hpPct = Math.round((sc.hpMult - 1) * 100);
          const dmgPct = Math.round((sc.dmgMult - 1) * 100);
          const edPct = Math.round(sc.eddiesBonus * 100);
          const rarePct = Math.round(sc.rareBonus * 100);
          const modSummary = (hpPct > 0 || edPct > 0)
            ? ("FOES +" + hpPct + "% HP/+" + dmgPct + "% DMG • LOOT +" + edPct + "% E$/+" + rarePct + "% RARE")
            : "BASELINE THREAT • CLEAN WINS (≥75% HP) BUILD +2★ HEAT & LOOT";
          return (
            '<div class="board-heat-strip heat-lvl-' + sc.heat + '">' +
              '<span>HEAT <strong class="heat-stars">' + stars + '</strong> • DEPTH ' + sc.depth + "</span>" +
              '<span class="heat-mods">' + escHtml(modSummary) + "</span>" +
            "</div>"
          );
        })()) +
        '<div class="choice-stack">' +
          st.options.map((o, i) => {
            const q = o.quest;
            const title = fmtTitle(q);
            const range = fmtRange(q);
            const isSel = st.selectedBoardIdx === i;
            const arch = window.GigMutators ? window.GigMutators.classifyQuestPin(q, o.kind) : { glyph: o.kind === "MAIN" ? "◈" : "◆", tag: o.kind, color: o.kind === "MAIN" ? "#fcee0a" : "#00f0ff" };
            const mutsHtml = (Array.isArray(o.mutators) && o.mutators.length)
              ? ('<div class="gig-mut-row">' + o.mutators.map(m =>
                  '<span class="gig-mut-pill" style="color:' + m.color + ';border-color:' + m.color + ';" title="' + escHtml(m.desc) + '">[' + escHtml(m.tag) + "] " + escHtml(m.short) + "</span>"
                ).join("") + "</div>")
              : "";
            return (
              '<button type="button" class="choice-btn ' + (o.kind === "MAIN" ? "main" : "") + (isSel ? " selected" : "") + '" onclick="selectBoardQuest(' + i + ')">' +
                '<div class="choice-btn-main">' +
                  (isSel ? '<span class="sel-pin">► </span>' : "") +
                  '<span class="pin-arch-tag" style="color:' + arch.color + ';border-color:' + arch.color + ';">' + escHtml(arch.glyph + " " + arch.tag) + "</span> " +
                  escHtml(title) + " [" + escHtml(q.district || "Watson") + " • " + escHtml(range) + "]" +
                "</div>" +
                mutsHtml +
              "</button>"
            );
          }).join("") +
        "</div>" +
        ((function () {
          const selOpt = (typeof st.selectedBoardIdx === "number" && st.options[st.selectedBoardIdx])
            ? st.options[st.selectedBoardIdx]
            : null;
          const pinMeta = (selOpt && window.NCS_MAP_LOCATIONS)
            ? window.NCS_MAP_LOCATIONS.resolveQuest(selOpt.quest)
            : null;
          const mapTitle = selOpt
            ? ("GPS TARGET // " + String((pinMeta && pinMeta.landmark) || selOpt.quest.location || fmtTitle(selOpt.quest)).toUpperCase())
            : ("NIGHT CITY GPS // " + String(st.district || "WATSON").toUpperCase());
          const mapPill = selOpt
            ? (String((pinMeta && pinMeta.subDistrict) || selOpt.quest.district || "WATSON").toUpperCase() + " • LOCKED")
            : "STANDBY";
          const acceptLabel = selOpt
            ? ("[ ▶ ACCEPT CONTRACT // " + escHtml(fmtTitle(selOpt.quest).toUpperCase()) + " ]")
            : "[ SELECT A CONTRACT ABOVE TO LOCK TARGET ]";
          const fixerInfo = (selOpt && window.GigMutators)
            ? window.GigMutators.getFixerIntercept(selOpt.quest, selOpt.kind)
            : null;
          const fixerStrip = fixerInfo
            ? ('<div class="fixer-intercept-bar" style="border-left-color:' + fixerInfo.color + ';">' +
                '<span class="fixer-name" style="color:' + fixerInfo.color + ';">[' + escHtml(fixerInfo.name) + ']</span> ' +
                '<span class="fixer-quote">"' + escHtml(fixerInfo.quote) + '"</span>' +
              "</div>")
            : "";
          return (
            '<div class="board-map-wrap">' +
              fixerStrip +
              '<div class="board-map-hdr">' +
                "<span>" + escHtml(mapTitle) + "</span>" +
                '<span class="pill' + (selOpt ? " map-locked-pill" : "") + '">' + escHtml(mapPill) + "</span>" +
              "</div>" +
              '<div class="canvas-slot board-map-slot">' +
                '<canvas id="canvas-board-map" class="sprite-canvas board-map-canvas"></canvas>' +
              "</div>" +
              '<button type="button" class="jack-in-btn accept-gig-btn' + (selOpt ? " ready" : "") + '" ' + (selOpt ? "" : "disabled") + ' onclick="acceptSelectedQuest()">' +
                acceptLabel +
              "</button>" +
            "</div>"
          );
        })()) +
      "</div>"
    );
  }

  function renderBattleHtml(st, now, tick) {
    const target = st.enemies[st.targetIdx] || st.enemies[0];
    const effCostFn = typeof cardEffectiveCost === "function" ? cardEffectiveCost : (c => c.cost || 0);
    const tickerText = st.battleTicker || "SYS.NET // HOSTILES LOCKED";
    const tickerTone = "ticker-" + (st.battleTickerTone || "cyan");

    return (
      '<div id="enemy-box" class="ascii-box pink">' +
        '<div class="ascii-box-hdr"><span>[' + escHtml(target.faction.toUpperCase()) + " // " + escHtml(target.tier) + "] " + escHtml(target.name) + "</span><span>STAGE " + st.battleIdx + "/" + st.battleTotal + "</span></div>" +
        '<div class="canvas-slot enemy-slot"><div id="enemy-vfx" class="vfx-layer"></div><div id="enemy-popups-layer" class="enemy-popups-layer"></div><canvas id="canvas-enemy" class="sprite-canvas"></canvas></div>' +
        ((window.GigMutators && window.GigMutators.getActiveMutators(st).length)
          ? ('<div class="battle-mut-strip">' + window.GigMutators.getActiveMutators(st).map(m =>
              '<span class="gig-mut-pill" style="color:' + m.color + ';border-color:' + m.color + ';" title="' + escHtml(m.desc) + '">[' + escHtml(m.tag) + "]</span>"
            ).join("") + "</div>")
          : "") +
      "</div>" +
      '<div class="ascii-box pink">' +
        '<div class="ascii-box-hdr hostiles-hdr">' +
          '<span id="battle-ticker" class="battle-ticker ' + escHtml(tickerTone) + '">' + escHtml(tickerText) + "</span>" +
          ((st.heat || 0) > 0 ? ('<span class="pill heat-pill heat-lvl-' + Math.min(5, st.heat) + '" title="Night City Heat: +' + (st.heat * 8) + '% Enemy HP/DMG, +' + (st.heat * 12) + '% E$ & +' + (st.heat * 8) + '% Rare Loot">★' + st.heat + "</span>") : "") +
          '<span class="pill">TURN ' + (st.turnNum || 1) + "</span>" +
        "</div>" +
        '<div class="enemy-list">' +
          st.enemies.map((e, i) => {
            const dead = e.hp <= 0;
            const sel = !dead && i === st.targetIdx;
            const barLen = 12;
            const filled = Math.round((Math.max(0, e.hp) / Math.max(1, e.maxHp)) * barLen);
            const bar = "█".repeat(filled) + "░".repeat(Math.max(0, barLen - filled));
            const displayName = dead && window.SpriteFX
              ? window.SpriteFX.scrollingGlitchName(e.name, now, "dead-" + e.id)
              : e.name;
            const isDisabled = !dead && ((e.status && (e.status.BLIND || e.status.MALFUNCTION)) || e.intentKind === "CANCELLED");
            const revealed = dead || e.intentKind === "CANCELLED" || isIntentRevealed(st, e);
            const intentCls = "intent-" + (dead ? "DEAD" : (e.intentKind || "ATTACK"));
            const intentText = dead
              ? "// SIGNAL LOST //"
              : (!revealed
                  ? ("INTENT: " + formatObscuredIntent(e.intentKind, tick, i * 3 + 1))
                  : (isDisabled && e.intentKind !== "CANCELLED" ? "[DISABLED] " + e.intentDetail : "INTENT: " + e.intentDetail));
            const isMech = !dead && window.CombatRules && window.CombatRules.isMechanicalUnit(e);
            const mods = [];
            if (isMech) mods.push("MECH•IMM:BLD/CTG");
            if (!dead && e.bonusDmg > 0) mods.push("+" + e.bonusDmg + "ATK");
            if (!dead && e.dmgMult && e.dmgMult > 1.01) mods.push("x" + e.dmgMult + "ATK");
            if (!dead && e.counterDmg > 0) mods.push("CTR:" + e.counterDmg);
            const modStr = mods.length ? (' <span class="enemy-mod-tag">[' + mods.join(" ") + "]</span>") : "";

            return (
              '<div class="enemy-row ' + (sel ? "target" : "") + " " + (dead ? "defeated" : "") + '" data-enemy-id="' + escHtml(e.id) + '" onclick="if(' + !dead + '){window.state.targetIdx=' + i + ';window.renderApp();}">' +
                '<div><strong class="enemy-name-text">' + (sel ? "[X] " : "") + escHtml(displayName) + "</strong> [" + escHtml(e.tier) + "] HP:" + e.hp + "/" + e.maxHp + " ARM:" + e.armor + modStr + "</div>" +
                '<div class="meter-line hp-low">[' + bar + "]</div>" +
                renderStatusPills(e.status, e.statusAt, "enemy-" + e.id, now) +
                '<div class="enemy-intent-line ' + intentCls + " " + (isDisabled ? "disabled-intent" : "") + (!revealed ? " obscured-intent" : "") + '"' + (!revealed ? (' data-obscured-intent="1" data-intent-kind="' + escHtml(e.intentKind || "ATTACK") + '" data-intent-seed="' + (i * 3 + 1) + '"') : "") + '>' + escHtml(intentText) + "</div>" +
                '<div class="enemy-row-fx" data-row-fx-for="' + escHtml(e.id) + '"></div>' +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</div>" +
      renderVHudHtml(st, now) +
      '<div class="ascii-box cyan">' +
        '<div class="ascii-box-hdr hand-hdr">' +
          '<span class="hand-hdr-left">HAND [D:' + st.drawPile.length + " X:" + st.discardPile.length + "] " +
            (window.CombatRhythm ? window.CombatRhythm.getGaugeHtml() : "") +
          "</span>" +
          '<span class="hand-hdr-actions">' +
            '<button type="button" class="cyan-btn hand-sort-btn" title="Sort Hand (cycles Type, Rarity, DMG, BLK, RAM, Name)" onclick="cycleHandSort()">SORT' + (st.handSortMode ? (":" + escHtml(st.handSortMode)) : "") + "</button>" +
            '<button class="primary" onclick="endTurn()">END TURN</button>' +
          "</span>" +
        "</div>" +
        '<div class="card-grid">' +
          st.hand.map((c, i) => {
            const effCost = effCostFn(c);
            const cleanCardTitle = cleanDisplayName(c.name);
      const labelName = c.glitchScramble ? scrambleTitle(cleanCardTitle, tick) : cleanCardTitle;
            const glitchCls = (c.glitchScramble || typeof c.tempCost === "number") ? "glitch-card" : "";
            const discounted = effCost < (c.cost || 0) ? " discounted-ram" : "";
            const cardUid = (c.uid || ("h_" + i)) + "_" + i;
            const buffSt = (typeof window.getHandCardBuffState === "function") ? window.getHandCardBuffState(st, c) : null;
            const buffCls = buffSt
              ? (" card-buffed buff-tone-" + escHtml(buffSt.tone) + (buffSt.freshPulse ? " buff-fresh-pulse" : ""))
              : "";
            const buffBadge = buffSt
              ? ('<span class="card-buff-inline tone-' + escHtml(buffSt.tone) + '">▲ ' + escHtml(buffSt.badge) + "</span>")
              : "";
            const sprPath = (window.NCS_CATALOG && typeof window.NCS_CATALOG.getCardSpriteAsset === "function")
              ? window.NCS_CATALOG.getCardSpriteAsset(c)
              : (c.spriteAsset || null);
            const artCol = sprPath
              ? (
                  '<div class="hand-card-art ' + getRarityClass(c.quality) + '">' +
                    '<canvas class="sprite-canvas" data-shop-sprite="' + escHtml(sprPath) + '" data-shop-fallback="' + escHtml("[" + (c.type || "CARD") + "]") + '" data-shop-w="66"></canvas>' +
                  "</div>"
                )
              : "";
            const typeBtn = '<button type="button" class="type-tag type-inspect-btn type-' + escHtml(c.type || "WEAPON") + '" title="Tap to inspect card details" onclick="event.stopPropagation();if(window.InspectModal)window.InspectModal.openCard(\'hand\',' + i + ')">' + escHtml(formatCardTypeLabel(c.type)) + "</button>";
            return (
              '<div class="card hand-card ' + (sprPath ? "has-art " : "") + escHtml(c.type) + " " + glitchCls + buffCls + " " + (effCost > st.ram ? "low-ram" : "") + '" data-inspect-card="hand" data-inspect-idx="' + i + '" onclick="if(window.InspectModal&&window.InspectModal.shouldSuppressClick())return;playCard(' + i + ')">' +
                '<div class="hand-card-main">' +
                  '<div class="hand-card-top">' +
                    typeBtn +
                    '<span class="ram-tag' + discounted + '">' + effCost + "R</span>" +
                    buffBadge +
                  "</div>" +
                  '<div class="hand-card-name">' + renderCardNameHtml(c, labelName, cardUid, !!c.glitchScramble) + "</div>" +
                  '<div class="hand-card-desc">' + escHtml(c.desc) + "</div>" +
                "</div>" +
                artCol +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</div>"
    );
  }

  function renderVictoryHtml(st) {
    const w = st.victory;
    const scLine = w.scXp ? ("  //  SC: +" + w.scXp) : "";
    const tarotBlock = w.droppedTarot
      ? (
          '<div class="hub-tarot-card" style="margin-bottom:6px;border-color:var(--yellow);">' +
            '<div class="hub-tarot-sprite-36">' +
              '<canvas id="canvas-victory-tarot" class="sprite-canvas" data-shop-sprite="' + escHtml(w.droppedTarot.spriteAsset || "") + '" data-shop-fallback="' + escHtml(w.droppedTarot.symbol || "[TAROT]") + '" data-shop-w="108"></canvas>' +
            "</div>" +
            '<div class="hub-shop-body">' +
              '<div class="hub-shop-title"><strong class="rarity-Iconic">MAJOR ARCANA DROP: ' + escHtml(w.droppedTarot.name) + "</strong></div>" +
              '<div class="hub-tarot-buff">+ ' + escHtml(w.droppedTarot.buff) + "</div>" +
              '<div class="hub-tarot-debuff">- ' + escHtml(w.droppedTarot.debuff) + "</div>" +
            "</div>" +
          "</div>"
        )
      : "";

    const vMods = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActiveMods(st) : {};
    const tmVic = (typeof window.getTarotMods === "function") ? window.getTarotMods(st) : {};
    const canRerollDraft = !!((vMods.draftReroll || tmVic.freeReroll > 0) && !st.draftRerollUsed);

    return (
      '<div class="ascii-box green">' +
        '<div class="ascii-box-hdr">' +
          "<span>╔═BATTLE VICTORY═╗</span>" +
          '<span style="display:inline-flex;gap:4px;">' +
            (canRerollDraft ? '<button type="button" class="cyan-btn" onclick="rerollVictoryDraft()">↻ REROLL</button>' : "") +
            '<button onclick="skipCard()">SKIP</button>' +
          "</span>" +
        "</div>" +
        '<div class="canvas-slot banner-slot"><canvas id="canvas-victory" class="sprite-canvas"></canvas></div>' +
        (w.finisherBadge
          ? ('<div class="victory-finisher-banner tone-' + escHtml(w.finisherBadge.tone || "yellow") + '">★ ' + escHtml(w.finisherBadge.label) + (w.extractBonus ? ("  •  EXTRACTION BONUS +E$" + w.extractBonus) : "") + " ★</div>")
          : (w.extractBonus ? ('<div class="victory-finisher-banner tone-green">★ EXTRACTION PAR HIT: +E$' + w.extractBonus + " ★</div>") : "")) +
        '<div class="victory-ascii-box">PAYOUT: +' + eddiesSpan(w.ed, false) + "  //  XP: +" + w.xp + scLine + "  //  SELECT 1 CARD</div>" +
        tarotBlock +
        '<div class="card-grid victory-card-grid">' +
          w.cards.map((c, i) => {
            const sprPath = (window.NCS_CATALOG && typeof window.NCS_CATALOG.getCardSpriteAsset === "function")
              ? window.NCS_CATALOG.getCardSpriteAsset(c)
              : (c.spriteAsset || null);
            const artSlot = sprPath
              ? (
                  '<div class="victory-card-art ' + getRarityClass(c.quality) + '">' +
                    '<canvas class="sprite-canvas" data-shop-sprite="' + escHtml(sprPath) + '" data-shop-fallback="' + escHtml("[" + (c.type || "CARD") + "]") + '" data-shop-w="88"></canvas>' +
                  "</div>"
                )
              : "";
            const vTypeBtn = '<button type="button" class="type-tag type-inspect-btn type-' + escHtml(c.type || "WEAPON") + '" title="Tap to inspect card details" onclick="event.stopPropagation();if(window.InspectModal)window.InspectModal.openCard(\'draft\',' + i + ')">' + escHtml(formatCardTypeLabel(c.type)) + "</button>";
            return (
              '<div class="card victory-card ' + escHtml(c.type) + '" data-inspect-card="draft" data-inspect-idx="' + i + '" onclick="if(window.InspectModal&&window.InspectModal.shouldSuppressClick())return;claimCard(' + i + ')">' +
                '<div class="hand-card-top">' +
                  vTypeBtn +
                  '<span class="ram-tag">' + c.cost + "R</span>" +
                "</div>" +
                '<div class="hand-card-name">' + renderCardNameHtml(c, c.name, "", false) + "</div>" +
                '<div class="victory-card-body">' +
                  artSlot +
                  '<div class="victory-card-desc">' + escHtml(c.desc) + "</div>" +
                "</div>" +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</div>"
    );
  }

  function renderHubHtml(st, manifest, now) {
    const vHud = renderVHudHtml(st, now);
    if (window.HubViews && typeof window.HubViews.renderHubHtml === "function") {
      return window.HubViews.renderHubHtml(st, manifest, now, vHud);
    }
    return vHud;
  }

  function renderFlatlineHtml() {
    const firstEcg = (window.ECG_FRAMES && window.ECG_FRAMES[0]) || "___FLATLINE___";
    return (
      '<div class="ascii-box pink">' +
        '<div class="ascii-box-hdr"><span>[ SIGNAL LOST // FLATLINE ]</span><button class="primary" onclick="rebootToTitle()">REBOOT</button></div>' +
        '<div class="canvas-slot banner-slot"><canvas id="canvas-defeat" class="sprite-canvas"></canvas></div>' +
        '<div id="flatline-ecg" class="flatline-ecg">' + escHtml(firstEcg) + "</div>" +
      "</div>"
    );
  }

  function renderActDoneHtml(st) {
    const sc = (st.prog && st.prog.streetCred) ? st.prog.streetCred : 1;
    const actNum = st.act || 1;
    const statsLine =
      "LIFEPATH: <strong>" + escHtml(st.lifepath.toUpperCase()) + "</strong> // LEVEL: <strong>" + st.level +
      "</strong> // SC: <strong>" + sc + "</strong> // EDDIES: <strong>" + eddiesSpan(st.eddies, false) +
      "</strong> // DECK: <strong>" + st.deck.length + "</strong>";

    if (actNum === 1) {
      return (
        '<div class="ascii-box green">' +
          '<div class="ascii-box-hdr"><span>╔═ACT 1 COMPLETE // WATSON CLEARED═╗</span><button onclick="rebootToTitle()">NEW RUN</button></div>' +
          '<div style="padding:8px;font-size:10px;color:var(--text);line-height:1.5;">' +
            statsLine + "<br/>" +
            '<span style="color:var(--cyan);">The lockdown is lifted. Badlands, Westbrook, Heywood, Santo Domingo, Pacifica, Sunset Motel &amp; 10 Act 2 Main Missions are now open.</span>' +
          "</div>" +
          '<button type="button" class="jack-in-btn" onclick="startAct2()">[ CONTINUE TO ACT 2 // OPEN NIGHT CITY ]</button>' +
        "</div>"
      );
    }
    if (actNum === 2) {
      return (
        '<div class="ascii-box green">' +
          '<div class="ascii-box-hdr"><span>╔═ACT 2 COMPLETE // ENTER DOGTOWN &amp; EMBERS═╗</span><button onclick="rebootToTitle()">NEW RUN</button></div>' +
          '<div style="padding:8px;font-size:10px;color:var(--text);line-height:1.5;">' +
            statsLine + "<br/>" +
            '<span style="color:var(--yellow);">Night City is yours — now breach the Dogtown combat zone (Chimera, Kurt Hansen, Cerberus), prep at Afterlife &amp; Embers, and storm Arasaka Tower to face Adam Smasher.</span>' +
          "</div>" +
          '<button type="button" class="jack-in-btn" onclick="startAct3()">[ CONTINUE TO ACT 3 // DOGTOWN &amp; ARASAKA TOWER ]</button>' +
        "</div>"
      );
    }
    const cwCnt = Array.isArray(st.cyberware) ? st.cyberware.length : 0;
    const tarCnt = Array.isArray(st.tarots) ? st.tarots.length : 0;
    const activeVeh = window.NCS_VEHICLES ? window.NCS_VEHICLES.getActive(st) : null;
    return (
      '<div class="ascii-box green">' +
        '<div class="ascii-box-hdr"><span>╔═NIGHT CITY LEGEND // CAMPAIGN COMPLETE═╗</span><button class="primary" onclick="rebootToTitle()">NEW LEGEND RUN</button></div>' +
        '<div style="padding:9px;font-size:10px;color:var(--text);line-height:1.55;">' +
          statsLine + "<br/>" +
          "CHROME INSTALLED: <strong>" + cwCnt + "</strong> // TAROT RELICS: <strong>" + tarCnt + "</strong>" +
          (activeVeh ? (' // RIDE: <strong class="' + getRarityClass(activeVeh.rarity) + '">' + escHtml(activeVeh.name) + "</strong>") : "") + "<br/><br/>" +
          '<span style="color:var(--yellow);font-weight:900;">ADAM SMASHER FLATLINED. MIKOSHI BREACHED.</span><br/>' +
          '<span style="color:var(--cyan);">You conquered Acts 1, 2 &amp; 3 — from Watson Scavs to Dogtown&apos;s Chimera &amp; Cerberus to the top of Arasaka Tower. Claire just added your drink to the Afterlife menu.</span>' +
        "</div>" +
        '<button type="button" class="jack-in-btn" onclick="rebootToTitle()">[ START NEW LEGEND RUN ]</button>' +
      "</div>"
    );
  }

  return {
    incomingThreatTotal,
    buildHpBar,
    buildRamBar,
    formatBadgeLabel,
    renderStatusPills,
    renderCardTypeTag,
    renderCardQualityTag: renderCardTypeTag,
    getRarityClass,
    renderCardNameHtml,
    scrambleTitle,
    renderRunStripText,
    renderBeltHtml,
    renderVHudHtml,
    renderSplashHtml,
    renderActSplashHtml,
    renderTitleDossierHtml,
    renderBoardHtml,
    renderBattleHtml,
    renderVictoryHtml,
    renderHubHtml,
    renderFlatlineHtml,
    renderActDoneHtml,
    isIntentRevealed,
    formatObscuredIntent
  };
})();
