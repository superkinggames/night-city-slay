// ============================================================================
// NIGHT CITY SLAY // COMBAT RHYTHM & FLOW-STATE ENGINE (src/combat_rhythm.js)
// Builds tactile momentum when chaining cards in a single turn:
//   - Pitch-Stepping Combo Chimes (+1.5 semitones per card played in turn)
//   - Diegetic Turn-Streak Gauge: SYNC (2-3) -> OVERCLOCK (4-5) -> REDLINE (6+)
//   - Reactive Hacker Backdrop Speedup (BgEngine.setRhythmBoost) &
//     Music Brightness / Tempo Lift (GameMusic.setRhythmBoost)
//   - Micro Hit-Stop (35-60ms crunch) on Crits, Armor Breaks & Kills
//   - End-of-Fight Finisher Rank Stamps ([ 1-TURN ZERO ], [ REDLINE CLEAR ],
//     [ OVERKILL ]) + terse SAM narrator callouts
// ============================================================================
window.CombatRhythm = (function () {
  const state = {
    streak: 0,
    maxStreakThisFight: 0,
    tier: 0,        // 0: idle, 1: SYNC (2-3), 2: OVERCLOCK (4-5), 3: REDLINE (6+)
    overkillMax: 0,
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

      // Pentatonic cyber-step rising +1.5 semitones per card in turn (capped at +18st)
      const semitones = Math.min(18, Math.max(0, (streakCount - 1) * 1.5)) + (isCrit ? 4 : 0);
      const baseHz = 330 * Math.pow(2, semitones / 12);

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = streakCount >= 4 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(baseHz * (isCrit ? 1.5 : 1.12), now + 0.085);

      const peak = Math.min(0.16, 0.065 * vol * (1 + Math.min(3, state.tier) * 0.16));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch (_) {}
  }

  function applyDomAndAudioState() {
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
        gauge.textContent = meta.icon + " " + meta.name + " x" + state.streak;
        gauge.className = "pill rhythm-pill " + meta.cls;
      } else {
        gauge.textContent = "";
        gauge.className = "pill rhythm-pill hidden";
      }
    }
    if (window.BgEngine && typeof window.BgEngine.setRhythmBoost === "function") {
      window.BgEngine.setRhythmBoost(state.tier);
    }
    if (window.GameMusic && typeof window.GameMusic.setRhythmBoost === "function") {
      window.GameMusic.setRhythmBoost(state.tier);
    }
  }

  function triggerHitStop(ms) {
    const box = document.getElementById("enemy-box");
    if (!box) return;
    box.classList.remove("hitstop-crunch");
    void box.offsetWidth;
    box.classList.add("hitstop-crunch");
    setTimeout(() => {
      if (box) box.classList.remove("hitstop-crunch");
    }, Math.max(35, Math.min(85, ms || 50)));
  }

  function onBattleStart() {
    state.streak = 0;
    state.maxStreakThisFight = 0;
    state.tier = 0;
    state.overkillMax = 0;
    if (window.DamagePopups) window.DamagePopups.clearAll();
    applyDomAndAudioState();
  }

  function onTurnEnd() {
    state.streak = 0;
    state.tier = 0;
    applyDomAndAudioState();
  }

  function onCardPlayed(opts) {
    const o = opts || {};
    state.streak++;
    if (state.streak > state.maxStreakThisFight) state.maxStreakThisFight = state.streak;
    const prevTier = state.tier;
    state.tier = computeTier(state.streak);

    playComboChime(state.streak, !!o.isCrit);
    applyDomAndAudioState();

    if (o.isCrit || o.armorBroken || o.killed) {
      triggerHitStop(o.killed ? 60 : (o.isCrit ? 52 : 40));
    }

    if (state.tier > prevTier && state.tier >= 2 && typeof window.emitBattleTicker === "function") {
      const m = tierMeta(state.tier);
      window.emitBattleTicker(m.icon + " " + m.name + " STREAK x" + state.streak + " // NEURAL MOMENTUM!", state.tier === 3 ? "pink" : "yellow");
    }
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

    // Relax streak smoothly after fight clears
    state.streak = 0;
    state.tier = 0;
    applyDomAndAudioState();
    return badge ? { label: badge, tone: tone } : null;
  }

  function getGaugeHtml() {
    const meta = tierMeta(state.tier);
    if (state.tier <= 0) return '<span id="rhythm-gauge" class="pill rhythm-pill hidden"></span>';
    return '<span id="rhythm-gauge" class="pill rhythm-pill ' + meta.cls + '">' + meta.icon + " " + meta.name + " x" + state.streak + "</span>";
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
