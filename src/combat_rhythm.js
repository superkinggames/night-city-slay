// ============================================================================
// NIGHT CITY SLAY // COMBAT RHYTHM & FLOW-STATE ENGINE (src/combat_rhythm.js)
// Stepped-up escalating flow feedback across SYNC -> OVERCLOCK -> REDLINE:
//   - Pitch-Stepping Combo Chimes (+1.5st/card; dual-harmonic chord at Tier 2/3)
//   - Live Segmented ASCII Momentum Gauge in Hand header:
//       Tier 1 (2-3): ◈ SYNC      [▮▮░░░░] — Cyan pulse & scanline card wave
//       Tier 2 (4-5): ⚡ OVERCLOCK [▮▮▮▮░░] — Yellow/cyan surge, tier-up banner
//                                            & rising electric sparks
//       Tier 3 (6+):  🔥 REDLINE   [██████] — Chromatic overdrive borders,
//                                            ignition shake, hazard rail &
//                                            flank neon embers across viewport
//   - Rebuild-proof Micro Hit-Stop (45-70ms crunch) surviving renderApp()
//   - End-of-Fight Finisher Rank Stamps + SAM narrator callouts
// ============================================================================
window.CombatRhythm = (function () {
  const state = {
    streak: 0,
    maxStreakThisFight: 0,
    tier: 0,
    overkillMax: 0,
    hitstopUntil: 0,
    cardPulseUntil: 0,
    emberTimerId: null,
    chimeCtx: null
  };

  function computeTier(n) {
    if (n >= 6) return 3;
    if (n >= 4) return 2;
    if (n >= 2) return 1;
    return 0;
  }

  function tierMeta(tier) {
    if (tier === 3) return { name: "REDLINE",   icon: "🔥", cls: "rhythm-redline" };
    if (tier === 2) return { name: "OVERCLOCK", icon: "⚡", cls: "rhythm-overclock" };
    if (tier === 1) return { name: "SYNC",      icon: "◈", cls: "rhythm-sync" };
    return { name: "", icon: "", cls: "" };
  }

  function buildPips(n) {
    const filled = Math.min(6, Math.max(0, n));
    return "[" + "▮".repeat(filled) + "░".repeat(6 - filled) + "]";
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

      const semitones = Math.min(18, Math.max(0, (streakCount - 1) * 1.5)) + (isCrit ? 4 : 0);
      const baseHz = 330 * Math.pow(2, semitones / 12);

      // Primary chime oscillator
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = state.tier >= 3 ? "sawtooth" : (state.tier === 2 ? "square" : "triangle");
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(baseHz * (isCrit ? 1.5 : 1.15), now + 0.095);

      const peak = Math.min(0.18, 0.07 * vol * (1 + Math.min(3, state.tier) * 0.22));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      // Harmonic overdrive fifth / octave at OVERCLOCK & REDLINE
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
    }, 340);
  }

  function applyDomAndAudioState() {
    const now = performance.now();
    const shell = document.getElementById("shell");
    if (shell) {
      shell.classList.remove("rhythm-sync", "rhythm-overclock", "rhythm-redline");
      const meta = tierMeta(state.tier);
      if (meta.cls) shell.classList.add(meta.cls);
    }

    const gauge = document.getElementById("rhythm-gauge");
    if (gauge) {
      const meta = tierMeta(state.tier);
      if (state.tier > 0) {
        gauge.textContent = meta.icon + " " + meta.name + " " + buildPips(state.streak) + " x" + state.streak;
        gauge.className = "pill rhythm-pill " + meta.cls + (now < state.cardPulseUntil ? " rhythm-pop" : "");
      } else {
        gauge.textContent = "";
        gauge.className = "pill rhythm-pill hidden";
      }
    }

    // Re-apply active hitstop crunch if renderApp() just rebuilt #enemy-box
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
    state.streak = 0;
    state.maxStreakThisFight = 0;
    state.tier = 0;
    state.overkillMax = 0;
    state.hitstopUntil = 0;
    state.cardPulseUntil = 0;
    stopEmberSpawner();
    if (window.DamagePopups) window.DamagePopups.clearAll();
    applyDomAndAudioState();
  }

  function onTurnEnd() {
    state.streak = 0;
    state.tier = 0;
    state.hitstopUntil = 0;
    stopEmberSpawner();
    applyDomAndAudioState();
  }

  function onCardPlayed(opts) {
    const o = opts || {};
    state.streak++;
    if (state.streak > state.maxStreakThisFight) state.maxStreakThisFight = state.streak;
    const prevTier = state.tier;
    state.tier = computeTier(state.streak);
    state.cardPulseUntil = performance.now() + 260;

    playComboChime(state.streak, !!o.isCrit);
    pulseShellShockwave(state.tier);

    if (o.isCrit || o.armorBroken || o.killed) {
      triggerHitStop(o.killed ? 72 : (o.isCrit ? 62 : 48));
    }

    // Dramatic Tier-Up Escalation Banners + burst embers
    if (state.tier > prevTier) {
      const m = tierMeta(state.tier);
      if (state.tier === 1 && window.DamagePopups) {
        window.DamagePopups.spawnTierBanner("◈ SYNC ONLINE x" + state.streak + " ◈", "rhythm-sync");
      } else if (state.tier === 2) {
        if (window.DamagePopups) window.DamagePopups.spawnTierBanner("⚡ OVERCLOCK ENGAGED // x" + state.streak + " ⚡", "rhythm-overclock");
        for (let k = 0; k < 5; k++) spawnFlankEmber(2);
      } else if (state.tier === 3) {
        if (window.DamagePopups) window.DamagePopups.spawnTierBanner("══ 🔥 REDLINE OVERDRIVE x" + state.streak + " 🔥 ══", "rhythm-redline");
        for (let k = 0; k < 10; k++) spawnFlankEmber(3);
        triggerHitStop(70);
      }
      if (state.tier >= 2 && typeof window.emitBattleTicker === "function") {
        window.emitBattleTicker(m.icon + " " + m.name + " STREAK x" + state.streak + " // NEURAL OVERDRIVE!", state.tier === 3 ? "pink" : "yellow");
      }
    } else if (state.tier >= 3) {
      // Every additional card inside REDLINE bursts extra embers!
      for (let k = 0; k < 4; k++) spawnFlankEmber(3);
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
    } else if (state.maxStreakThisFight >= 6) {
      badge = "REDLINE CLEAR";
      tone = "pink";
    } else if (state.overkillMax >= 10) {
      badge = "OVERKILL +" + state.overkillMax;
      tone = "cyan";
    } else if (state.maxStreakThisFight >= 4) {
      badge = "OVERCLOCK CLEAR";
      tone = "green";
    }

    if (badge) {
      if (window.DamagePopups) window.DamagePopups.spawnFinisherStamp(badge, tone);
      if (window.GameVoice) window.GameVoice.triggerEvent("combat_finisher", { rank: badge });
    }

    state.streak = 0;
    state.tier = 0;
    stopEmberSpawner();
    applyDomAndAudioState();
    return badge ? { label: badge, tone: tone } : null;
  }

  function getGaugeHtml() {
    const meta = tierMeta(state.tier);
    if (state.tier <= 0) return '<span id="rhythm-gauge" class="pill rhythm-pill hidden"></span>';
    const popCls = performance.now() < state.cardPulseUntil ? " rhythm-pop" : "";
    return '<span id="rhythm-gauge" class="pill rhythm-pill ' + meta.cls + popCls + '">' +
      meta.icon + " " + meta.name + " " + buildPips(state.streak) + " x" + state.streak +
    "</span>";
  }

  function getState() {
    return { streak: state.streak, tier: state.tier, maxStreak: state.maxStreakThisFight };
  }

  return {
    onBattleStart,
    onTurnEnd,
    onCardPlayed,
    recordOverkill,
    triggerHitStop,
    evaluateBattleFinisher,
    getGaugeHtml,
    getState,
    syncDom: applyDomAndAudioState
  };
})();
