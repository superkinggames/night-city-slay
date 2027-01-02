// ============================================================================
// NIGHT CITY SLAY // OVERCLOCK-TO-REDLINE RPM DIAL & FLOW ENGINE (src/combat_rhythm.js)
// Continuous momentum tachometer mechanic with real-time cooldown decay:
//   - Playing cards revs the neural RPM dial (0..100%):
//       0-29%   -> IDLE      (Baseline)
//       30-59%  -> ◈ SYNC    (Cyan surge, pitch-stepping combo chimes)
//       60-84%  -> ⚡ OVERCLOCK (+1 DMG on Weapons & Hacks, yellow/cyan sparks,
//                               dual-harmonic overdrive chimes)
//       85-100% -> 🔥 REDLINE   (+2 DMG & +10% CRIT, chromatic border overdrive,
//                               flank neon embers, card shockwaves & SAM callout)
//   - Active Cooldown / Decay:
//       * Short hold grace (~1.4s; ~1.2s in Redline) after each card played
//       * If the user stops playing cards, the dial smoothly cools down toward 0%
//         (faster heat bleed in Redline -> Overclock -> Sync -> 0% IDLE)
//       * Keep playing cards in rhythm to catch the needle & sustain Redline!
//       * END TURN vents the dial rapidly back to 0%
// ============================================================================
window.CombatRhythm = (function () {
  const TICK_MS = 50; // Smooth 20Hz tachometer animation & cooldown tick

  const state = {
    rpm: 0,                // 0..100 continuous dial value
    streak: 0,             // Active chain count while dial > 0
    maxStreakThisFight: 0,
    maxRpmThisFight: 0,
    tier: 0,               // 0: IDLE, 1: SYNC (>=30), 2: OVERCLOCK (>=60), 3: REDLINE (>=85)
    overkillMax: 0,
    holdUntil: 0,          // Grace period before active cooldown starts
    cooling: false,        // True while dial is actively dropping
    venting: false,        // True during fast End-Turn vent-to-zero
    hitstopUntil: 0,
    revKickUntil: 0,
    lastTickAt: 0,
    decayTimerId: null,
    emberTimerId: null,
    chimeCtx: null
  };

  function computeTier(rpm) {
    if (rpm >= 85) return 3;
    if (rpm >= 60) return 2;
    if (rpm >= 30) return 1;
    return 0;
  }

  function tierMeta(tier) {
    if (tier === 3) return { name: "REDLINE",   icon: "🔥", cls: "rhythm-redline",   bonus: "+2D/+10%C" };
    if (tier === 2) return { name: "OVERCLOCK", icon: "⚡", cls: "rhythm-overclock", bonus: "+1 DMG" };
    if (tier === 1) return { name: "SYNC",      icon: "◈", cls: "rhythm-sync",      bonus: "" };
    return { name: "IDLE", icon: "○", cls: "rhythm-idle", bonus: "" };
  }

  function getCombatBonus() {
    if (state.tier >= 3) return { tier: 3, rpm: Math.round(state.rpm), bonusDmg: 2, bonusCrit: 0.10, label: "REDLINE" };
    if (state.tier === 2) return { tier: 2, rpm: Math.round(state.rpm), bonusDmg: 1, bonusCrit: 0,    label: "OVERCLOCK" };
    return { tier: state.tier, rpm: Math.round(state.rpm), bonusDmg: 0, bonusCrit: 0, label: state.tier === 1 ? "SYNC" : "IDLE" };
  }

  function playComboChime(streakCount, isCrit) {
    if (window.GameAudio && window.GameAudio.getStatus && window.GameAudio.getStatus().muted) return;
    const vol = (window.GameAudio && window.GameAudio.getStatus)
      ? (window.GameAudio.getStatus().masterVolume || 0.78)
      : 0.78;
    if (vol <= 0.01) return;

    try {
      if (!state.chimeCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        state.chimeCtx = new AC();
      }
      if (state.chimeCtx.state === "suspended") state.chimeCtx.resume().catch(() => {});
      const ctx = state.chimeCtx;
      const now = ctx.currentTime + 0.005;

      // Pitch scales smoothly with both RPM and streak (capped at +20st)
      const rpmSemi = (state.rpm / 100) * 12;
      const semitones = Math.min(20, Math.max(0, rpmSemi + Math.min(6, streakCount - 1) * 0.9)) + (isCrit ? 4 : 0);
      const baseHz = 310 * Math.pow(2, semitones / 12);

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = state.tier >= 3 ? "sawtooth" : (state.tier === 2 ? "square" : "triangle");
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(baseHz * (isCrit ? 1.5 : 1.16), now + 0.095);

      const peak = Math.min(0.18, 0.07 * vol * (1 + Math.min(3, state.tier) * 0.22));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      // Dual-harmonic overdrive fifth / octave at OVERCLOCK & REDLINE
      if (state.tier >= 2) {
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc2.type = "triangle";
        const ratio = state.tier >= 3 ? 2.0 : 1.498;
        osc2.frequency.setValueAtTime(baseHz * ratio, now + 0.015);
        osc2.frequency.exponentialRampToValueAtTime(baseHz * ratio * 1.12, now + 0.13);
        g2.gain.setValueAtTime(0.0001, now + 0.015);
        g2.gain.linearRampToValueAtTime(peak * 0.65, now + 0.025);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc2.connect(g2);
        g2.connect(ctx.destination);
        osc2.start(now + 0.015);
        osc2.stop(now + 0.19);
      }
    } catch (_) {}
  }

  // Persistent flank spark / ember layer attached directly to #shell (immune to renderApp)
  function ensureFxLayer() {
    const shell = document.getElementById("shell");
    if (!shell) return null;
    let layer = document.getElementById("rhythm-fx-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "rhythm-fx-layer";
      layer.className = "rhythm-fx-layer";
      shell.appendChild(layer);
    }
    return layer;
  }

  function spawnFlankEmber(tier) {
    const layer = ensureFxLayer();
    if (!layer || tier < 2) return;
    const isRed = tier >= 3;
    const glyphs = isRed ? ["🔥", "⚡", "▓", "✦", "*", "^", "◈"] : ["⚡", "✦", "·", "◈", "+"];
    const el = document.createElement("span");
    el.className = "rhythm-ember " + (isRed ? "ember-redline" : "ember-overclock");
    el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    const onLeft = Math.random() < 0.5;
    const xPct = onLeft ? (1 + Math.random() * 7) : (92 + Math.random() * 7);
    el.style.left = xPct.toFixed(1) + "%";
    el.style.bottom = (4 + Math.random() * 28).toFixed(0) + "%";
    el.style.animationDuration = (isRed ? (0.85 + Math.random() * 0.65) : (1.15 + Math.random() * 0.65)).toFixed(2) + "s";
    layer.appendChild(el);
    setTimeout(() => {
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, 1600);
  }

  function syncEmberSpawner() {
    if (state.tier >= 2) {
      if (!state.emberTimerId) {
        state.emberTimerId = setInterval(() => {
          const st = window.state;
          if (!st || st.phase !== "BATTLE" || state.tier < 2) {
            stopEmberSpawner();
            return;
          }
          spawnFlankEmber(state.tier);
          if (state.tier >= 3) spawnFlankEmber(state.tier);
        }, 175);
      }
    } else {
      stopEmberSpawner();
    }
  }

  function stopEmberSpawner() {
    if (state.emberTimerId) {
      clearInterval(state.emberTimerId);
      state.emberTimerId = null;
    }
    const layer = document.getElementById("rhythm-fx-layer");
    if (layer) layer.innerHTML = "";
  }

  function pulseShellShockwave(tier) {
    const shell = document.getElementById("shell");
    if (!shell || tier < 1) return;
    shell.classList.remove("rhythm-jolt-1", "rhythm-jolt-2", "rhythm-jolt-3");
    void shell.offsetWidth;
    shell.classList.add("rhythm-jolt-" + Math.min(3, tier));
    setTimeout(() => {
      if (shell) shell.classList.remove("rhythm-jolt-1", "rhythm-jolt-2", "rhythm-jolt-3");
    }, 320);
  }

  // Smoothly update just the tachometer dial DOM at 20Hz without re-rendering #view
  function updateDialDom(now) {
    const dial = document.getElementById("rhythm-dial");
    if (!dial) return;
    const pct = Math.max(0, Math.min(100, Math.round(state.rpm)));
    const meta = tierMeta(state.tier);
    const revKick = now < state.revKickUntil;

    dial.className = "rhythm-dial " + meta.cls +
      (state.cooling && pct > 0 ? " is-cooling" : "") +
      (revKick ? " rhythm-rev-kick" : "");

    const lbl = document.getElementById("rhythm-dial-lbl");
    if (lbl) {
      if (pct <= 0) {
        lbl.textContent = "RPM 0%";
      } else {
        const coolArrow = state.cooling ? " ▼" : "";
        const bonusTxt = meta.bonus ? (" " + meta.bonus) : "";
        lbl.textContent = meta.icon + " " + meta.name + " " + pct + "%" + bonusTxt + coolArrow;
      }
    }
    const fill = document.getElementById("rhythm-dial-fill");
    if (fill) fill.style.width = pct + "%";

    const needle = document.getElementById("rhythm-dial-needle");
    if (needle) needle.style.left = pct + "%";
  }

  function applyDomAndAudioState() {
    const now = performance.now();
    const shell = document.getElementById("shell");
    if (shell) {
      shell.classList.remove("rhythm-sync", "rhythm-overclock", "rhythm-redline");
      if (state.tier > 0) {
        const meta = tierMeta(state.tier);
        if (meta.cls) shell.classList.add(meta.cls);
      }
    }

    updateDialDom(now);

    // Preserve active hitstop crunch across renderApp()
    const box = document.getElementById("enemy-box");
    if (box) {
      if (now < state.hitstopUntil) {
        box.classList.add("hitstop-crunch");
        setTimeout(() => {
          const b2 = document.getElementById("enemy-box");
          if (b2 && performance.now() >= state.hitstopUntil) b2.classList.remove("hitstop-crunch");
        }, Math.max(15, Math.ceil(state.hitstopUntil - now)));
      } else {
        box.classList.remove("hitstop-crunch");
      }
    }

    syncEmberSpawner();

    if (window.BgEngine && typeof window.BgEngine.setRhythmBoost === "function") {
      window.BgEngine.setRhythmBoost(state.tier);
    }
    if (window.GameMusic && typeof window.GameMusic.setRhythmBoost === "function") {
      window.GameMusic.setRhythmBoost(state.tier);
    }
  }

  // Real-time Cooldown / Decay Loop (runs while rpm > 0 in BATTLE)
  function startDecayLoop() {
    if (state.decayTimerId) return;
    state.lastTickAt = performance.now();
    state.decayTimerId = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0.01, (now - state.lastTickAt) / 1000));
      state.lastTickAt = now;

      const st = window.state;
      if (!st || st.phase !== "BATTLE") {
        if (state.rpm > 0) {
          state.rpm = 0;
          state.tier = 0;
          state.streak = 0;
          state.cooling = false;
          state.venting = false;
          applyDomAndAudioState();
        }
        stopDecayLoop();
        return;
      }

      if (state.rpm <= 0) {
        state.rpm = 0;
        state.cooling = false;
        state.venting = false;
        if (state.streak !== 0 || state.tier !== 0) {
          state.streak = 0;
          state.tier = 0;
          applyDomAndAudioState();
        } else {
          updateDialDom(now);
        }
        stopDecayLoop();
        return;
      }

      // Pause decay briefly while any modal/drawer is open so players can inspect cards fairly
      const anyDrawerOpen = !!document.querySelector(".drawer.open");
      if (anyDrawerOpen && !state.venting) {
        state.holdUntil = Math.max(state.holdUntil, now + 200);
        return;
      }

      if (!state.venting && now < state.holdUntil) {
        state.cooling = false;
        updateDialDom(now);
        return;
      }

      // Active cooldown drain rate — faster in Redline so player must keep playing cards!
      state.cooling = true;
      let drainPerSec = 10.5;
      if (state.venting) drainPerSec = 95;
      else if (state.rpm >= 85) drainPerSec = 17.5;
      else if (state.rpm >= 60) drainPerSec = 14.0;
      else if (state.rpm >= 30) drainPerSec = 11.5;

      state.rpm = Math.max(0, state.rpm - drainPerSec * dt);
      const prevTier = state.tier;
      state.tier = computeTier(state.rpm);

      if (state.rpm <= 0.01) {
        state.rpm = 0;
        state.tier = 0;
        state.streak = 0;
        state.cooling = false;
        state.venting = false;
        applyDomAndAudioState();
        stopDecayLoop();
        return;
      }

      if (state.tier !== prevTier) {
        applyDomAndAudioState();
      } else {
        updateDialDom(now);
      }
    }, TICK_MS);
  }

  function stopDecayLoop() {
    if (state.decayTimerId) {
      clearInterval(state.decayTimerId);
      state.decayTimerId = null;
    }
  }

  function triggerHitStop(ms) {
    const dur = Math.max(45, Math.min(90, ms || 60));
    state.hitstopUntil = performance.now() + dur;
    const box = document.getElementById("enemy-box");
    if (box) {
      box.classList.remove("hitstop-crunch");
      void box.offsetWidth;
      box.classList.add("hitstop-crunch");
      setTimeout(() => {
        const b2 = document.getElementById("enemy-box");
        if (b2 && performance.now() >= state.hitstopUntil) b2.classList.remove("hitstop-crunch");
      }, dur);
    }
  }

  function onBattleStart() {
    state.rpm = 0;
    state.streak = 0;
    state.maxStreakThisFight = 0;
    state.maxRpmThisFight = 0;
    state.tier = 0;
    state.overkillMax = 0;
    state.holdUntil = 0;
    state.cooling = false;
    state.venting = false;
    state.hitstopUntil = 0;
    state.revKickUntil = 0;
    stopDecayLoop();
    stopEmberSpawner();
    if (window.DamagePopups) window.DamagePopups.clearAll();
    applyDomAndAudioState();
  }

  function onTurnEnd() {
    // Rapidly vent the dial down to 0 so player sees the tachometer drop cleanly
    if (state.rpm > 0) {
      state.venting = true;
      state.holdUntil = 0;
      startDecayLoop();
    } else {
      state.streak = 0;
      state.tier = 0;
      stopEmberSpawner();
      applyDomAndAudioState();
    }
  }

  function onCardPlayed(opts) {
    const o = opts || {};
    const now = performance.now();

    state.venting = false;
    state.cooling = false;
    state.streak++;
    if (state.streak > state.maxStreakThisFight) state.maxStreakThisFight = state.streak;

    const prevTier = state.tier;

    // Rev up the RPM tachometer!
    let revGain = 28;
    if (o.isCrit) revGain += 7;
    if (o.armorBroken) revGain += 5;
    if (o.killed) revGain += 9;
    state.rpm = Math.min(100, state.rpm + revGain);
    if (state.rpm > state.maxRpmThisFight) state.maxRpmThisFight = Math.round(state.rpm);

    state.tier = computeTier(state.rpm);
    state.revKickUntil = now + 260;

    // Grace hold before cooldown drain resumes (tighter in Redline to keep the pressure on!)
    const holdMs = state.tier >= 3
      ? (o.isCrit || o.killed ? 1550 : 1200)
      : (o.isCrit || o.killed ? 1750 : 1450);
    state.holdUntil = now + holdMs;

    playComboChime(state.streak, !!o.isCrit);
    pulseShellShockwave(state.tier);
    startDecayLoop();

    if (o.isCrit || o.armorBroken || o.killed) {
      triggerHitStop(o.killed ? 72 : (o.isCrit ? 62 : 48));
    }

    // Tier-Up Escalation Banners + Burst Embers + Redline Comic Callout
    if (state.tier > prevTier) {
      const m = tierMeta(state.tier);
      if (state.tier === 1 && window.DamagePopups) {
        window.DamagePopups.spawnTierBanner("◈ SYNC ONLINE " + Math.round(state.rpm) + "% ◈", "rhythm-sync");
      } else if (state.tier === 2) {
        if (window.DamagePopups) window.DamagePopups.spawnTierBanner("⚡ OVERCLOCK +1 DMG ⚡", "rhythm-overclock");
        for (let k = 0; k < 5; k++) spawnFlankEmber(2);
      } else if (state.tier === 3) {
        if (window.DamagePopups) window.DamagePopups.spawnTierBanner("══ 🔥 REDLINE +2 DMG / +10% CRIT 🔥 ══", "rhythm-redline");
        for (let k = 0; k < 12; k++) spawnFlankEmber(3);
        triggerHitStop(70);
        if (window.GameVoice && typeof window.GameVoice.triggerComicSfx === "function") {
          window.GameVoice.triggerComicSfx("redline", { force: true });
        }
      }
      if (state.tier >= 2 && typeof window.emitBattleTicker === "function") {
        window.emitBattleTicker(m.icon + " " + m.name + " " + Math.round(state.rpm) + "% // KEEP PLAYING TO HOLD RPM!", state.tier === 3 ? "pink" : "yellow");
      }
    } else if (state.tier >= 3) {
      for (let k = 0; k < 5; k++) spawnFlankEmber(3);
    }

    applyDomAndAudioState();
  }

  function recordOverkill(excessDmg) {
    if (excessDmg > state.overkillMax) state.overkillMax = Math.round(excessDmg);
  }

  function evaluateBattleFinisher(st) {
    let badge = null;
    let tone = "yellow";

    if ((st && st.turnNum) === 1) {
      badge = "1-TURN ZERO";
      tone = "yellow";
    } else if (state.maxRpmThisFight >= 85 || state.maxStreakThisFight >= 5) {
      badge = "REDLINE CLEAR";
      tone = "pink";
    } else if (state.overkillMax >= 10) {
      badge = "OVERKILL +" + state.overkillMax;
      tone = "cyan";
    } else if (state.maxRpmThisFight >= 60 || state.maxStreakThisFight >= 3) {
      badge = "OVERCLOCK CLEAR";
      tone = "green";
    }

    if (badge) {
      if (window.DamagePopups) window.DamagePopups.spawnFinisherStamp(badge, tone);
      if (window.GameVoice) window.GameVoice.triggerEvent("combat_finisher", { rank: badge });
    }

    state.rpm = 0;
    state.streak = 0;
    state.tier = 0;
    state.cooling = false;
    state.venting = false;
    stopDecayLoop();
    stopEmberSpawner();
    applyDomAndAudioState();
    return badge ? { label: badge, tone: tone } : null;
  }

  function getGaugeHtml() {
    const pct = Math.max(0, Math.min(100, Math.round(state.rpm)));
    const meta = tierMeta(state.tier);
    const revKick = performance.now() < state.revKickUntil;
    const cls = "rhythm-dial " + meta.cls + (state.cooling && pct > 0 ? " is-cooling" : "") + (revKick ? " rhythm-rev-kick" : "");
    const lblText = pct <= 0
      ? "RPM 0%"
      : (meta.icon + " " + meta.name + " " + pct + "%" + (meta.bonus ? (" " + meta.bonus) : "") + (state.cooling ? " ▼" : ""));
    return (
      '<div id="rhythm-dial" class="' + cls + '" title="Overclock-to-Redline Momentum Dial: Keep playing cards to rev up! OVERCLOCK (60%+): +1 DMG • REDLINE (85%+): +2 DMG & +10% CRIT. Pauses cool the dial back to 0%.">' +
        '<span id="rhythm-dial-lbl" class="rhythm-dial-lbl">' + lblText + "</span>" +
        '<div class="rhythm-dial-track">' +
          '<div class="rhythm-zone-oc"></div>' +
          '<div class="rhythm-zone-rl"></div>' +
          '<div id="rhythm-dial-fill" class="rhythm-dial-fill" style="width:' + pct + '%;"></div>' +
          '<div id="rhythm-dial-needle" class="rhythm-dial-needle" style="left:' + pct + '%;"></div>' +
        "</div>" +
      "</div>"
    );
  }

  function getState() {
    return { rpm: Math.round(state.rpm), streak: state.streak, tier: state.tier, cooling: state.cooling, maxStreak: state.maxStreakThisFight };
  }

  return {
    onBattleStart,
    onTurnEnd,
    onCardPlayed,
    recordOverkill,
    triggerHitStop,
    evaluateBattleFinisher,
    getCombatBonus,
    getGaugeHtml,
    getState,
    syncDom: applyDomAndAudioState
  };
})();
