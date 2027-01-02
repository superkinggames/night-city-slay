// ============================================================================
// NIGHT CITY SLAY // WEAPON-ANIMATED FLOATING DAMAGE POPUPS (src/damage_popups.js)
// Renders zero-lockout, physics-driven ASCII damage popups directly over
// #enemy-box (.enemy-slot) so rapid card combos stack cleanly without overlap:
//   - Firearms:        Sideways recoil kick -> gravity drop + single floor bounce
//   - SMG / Sweeps:    Staggered bottom-to-top popcorn spray + bold [TOTAL]
//   - Shotgun Blast:   Heavy shake + outward ASCII buckshot pellets (· * ')
//   - Sniper / Pierce: Horizontal rail flash + tumbling cyan armor shards ([ ])
//   - Edged / Blades:  45° diagonal slash glide + dripping bleed tags
//   - Blunt / Heavy:   Drop-and-squash slam straight down with impact thud
//   - Quick Hacks:     ~85ms cryptic glyph (░▒▓) decrypt -> rising data readout
//                      + jagged ~/\/~ Shock chain-arc bridges
//   - Crits & Kills:   Neon-yellow double-bounce * CRIT * & chromatic FLATLINED
// ============================================================================
window.DamagePopups = (function () {
  const GLYPHS = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘"];
  const MAX_ACTIVE = 28;
  const particles = [];
  let rafId = null;
  let idSeq = 1;

  function getLayer() {
    return document.getElementById("enemy-popups-layer");
  }

  function clearAll() {
    particles.forEach(p => {
      if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
    });
    particles.length = 0;
  }

  function ensureLayerBounds() {
    const layer = getLayer();
    if (!layer) return null;
    const w = layer.clientWidth || 320;
    const h = layer.clientHeight || 160;
    return { layer, w, h };
  }

  function pushParticle(cfg) {
    const env = ensureLayerBounds();
    if (!env) return null;

    // Trim oldest if crowded during huge bullet hoses
    while (particles.length >= MAX_ACTIVE) {
      const old = particles.shift();
      if (old && old.el && old.el.parentNode) old.el.parentNode.removeChild(old.el);
    }

    const el = document.createElement("div");
    el.className = "dmg-pop " + (cfg.cls || "pop-firearm");
    el.textContent = cfg.initialText || cfg.text || "";
    if (cfg.color) el.style.color = cfg.color;
    env.layer.appendChild(el);

    const now = performance.now();
    const p = {
      id: idSeq++,
      el: el,
      style: cfg.style || "firearm",
      text: cfg.text || "",
      bornAt: now + (cfg.delayMs || 0),
      dur: cfg.dur || 860,
      decryptMs: cfg.decryptMs || 0,
      x: cfg.x != null ? cfg.x : (env.w * (0.28 + Math.random() * 0.44)),
      y: cfg.y != null ? cfg.y : (env.h * (0.26 + Math.random() * 0.36)),
      vx: cfg.vx || 0,
      vy: cfg.vy || 0,
      gravity: cfg.gravity || 0,
      floorY: env.h - 16,
      bounced: false,
      rot: cfg.rot || 0,
      vRot: cfg.vRot || 0,
      scaleStart: cfg.scaleStart || 1.0
    };
    el.style.opacity = "0";
    particles.push(p);
    startLoop();
    return p;
  }

  function scrambleLike(str, seed) {
    let out = "";
    for (let i = 0; i < str.length; i++) {
      out += str[i] === " " ? " " : GLYPHS[(i + seed) % GLYPHS.length];
    }
    return out;
  }

  function step(ts) {
    if (!particles.length) {
      rafId = null;
      return;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (!p.el || !p.el.isConnected) {
        particles.splice(i, 1);
        continue;
      }
      if (ts < p.bornAt) {
        p.el.style.opacity = "0";
        continue;
      }
      const age = ts - p.bornAt;
      if (age >= p.dur) {
        if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
        particles.splice(i, 1);
        continue;
      }

      const t = age / p.dur;
      const dt = 0.016; // Fixed 60fps-normalized step feel

      // Physics per style
      if (p.style === "firearm" || p.style === "shard" || p.style === "pellet") {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        if (p.y >= p.floorY && !p.bounced) {
          p.y = p.floorY;
          p.vy = -Math.abs(p.vy) * 0.42;
          p.vx *= 0.65;
          p.bounced = true;
        } else if (p.y > p.floorY) {
          p.y = p.floorY;
          p.vy = 0;
        }
      } else if (p.style === "blunt") {
        // Drop-and-squash slam
        p.vy += p.gravity * dt;
        p.y += p.vy * dt;
        if (p.y > p.floorY - 6) {
          p.y = p.floorY - 6;
          p.vy = 0;
        }
      } else {
        // Linear / damped float (blade slash, hack float, crit, kill, stamp)
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.95;
      }

      // Decrypt phase for Quick Hacks
      if (p.decryptMs > 0 && age < p.decryptMs) {
        p.el.textContent = scrambleLike(p.text, Math.floor(age / 22) + p.id);
      } else if (p.el.textContent !== p.text) {
        p.el.textContent = p.text;
      }

      // Scale & opacity curves
      let sx = 1, sy = 1;
      if (p.style === "crit") {
        const bounce = age < 130 ? (1.45 - 0.35 * (age / 130)) : (age < 240 ? 1.18 : 1.0);
        sx = bounce; sy = bounce;
      } else if (p.style === "blunt") {
        if (p.y >= p.floorY - 8 && age < 260) { sx = 1.32; sy = 0.72; }
        else { sx = 1.08; sy = 1.05; }
      } else if (p.style === "stamp") {
        sx = age < 120 ? (1.4 - 0.4 * (age / 120)) : 1.0;
        sy = sx;
      } else {
        const pop = age < 85 ? (p.scaleStart * (1.22 - 0.22 * (age / 85))) : 1.0;
        sx = pop; sy = pop;
      }

      const alpha = t < 0.70 ? 1 : Math.max(0, 1 - (t - 0.70) / 0.30);
      p.el.style.opacity = alpha.toFixed(2);
      p.el.style.transform =
        "translate3d(" + Math.round(p.x) + "px," + Math.round(p.y) + "px,0) " +
        "translate(-50%,-50%) rotate(" + Math.round(p.rot) + "deg) scale(" + sx.toFixed(2) + "," + sy.toFixed(2) + ")";
    }

    rafId = requestAnimationFrame(step);
  }

  function startLoop() {
    if (!rafId) rafId = requestAnimationFrame(step);
  }

  // --------------------------------------------------------------------------
  // PUBLIC SPAWNERS (Called by engine.js / combat_rules.js / combat_rhythm.js)
  // --------------------------------------------------------------------------
  function detectWeaponStyle(card) {
    if (!card) return "firearm";
    const nm = String(card.name || "").toLowerCase();
    const sub = String(card.subType || "").toLowerCase();
    if (card.type === "HACK") return "hack";
    if (card.blastAdjacent || /shotgun|carnage|tactician|guts|mox|sovereign|satara|igla|crusher|pozhar|order|headsman|dezerter|alabai|zhuo/.test(nm + " " + sub)) {
      return "shotgun";
    }
    if (card.twinPierce || /sniper|grad|nekomata|ashura|overwatch|breakthrough|foxhound|rasetsu|osprey|sparky|o'five/.test(nm + " " + sub)) {
      return "sniper";
    }
    if (card.bulletSweep || (card.hits || 1) >= 3) return "smg";
    if (card.weaponClass === "Edged" || card.actionFx === "blood") return "blade";
    if (card.weaponClass === "Blunt" || card.actionFx === "impact" || card.heavy) return "blunt";
    return "firearm";
  }

  function spawnWeaponHit(opts) {
    const env = ensureLayerBounds();
    if (!env) return;
    const o = opts || {};
    const style = o.style || detectWeaponStyle(o.card);
    const dmg = Math.max(0, Math.round(o.dmg || 0));
    const hits = Math.max(1, Math.round(o.hits || 1));
    const isCrit = !!o.isCrit;
    const stripArm = Math.max(0, Math.round(o.stripArmor || 0));
    const total = dmg * hits;

    if (isCrit && total > 0) {
      pushParticle({
        style: "crit",
        cls: "pop-crit",
        text: "* CRIT -" + total + " *",
        x: env.w * (0.36 + Math.random() * 0.28),
        y: env.h * (0.22 + Math.random() * 0.16),
        vx: (Math.random() - 0.5) * 35,
        vy: -42,
        dur: 1050
      });
    }

    if (style === "smg" && hits > 1) {
      // Staggered bottom-to-top popcorn spray + final cumulative badge
      const showHits = Math.min(6, hits);
      for (let i = 0; i < showHits; i++) {
        const frac = showHits > 1 ? (i / (showHits - 1)) : 0.5;
        pushParticle({
          style: "firearm",
          cls: "pop-smg",
          text: "-" + dmg,
          delayMs: i * 68,
          x: env.w * (0.24 + frac * 0.52 + (Math.random() - 0.5) * 0.08),
          y: env.h * (0.68 - frac * 0.42),
          vx: (Math.random() - 0.5) * 75,
          vy: -65 - Math.random() * 35,
          gravity: 240,
          dur: 680
        });
      }
      if (!isCrit) {
        pushParticle({
          style: "stamp",
          cls: "pop-total",
          text: "[" + total + " DMG]",
          delayMs: showHits * 68 + 40,
          x: env.w * 0.5,
          y: env.h * 0.22,
          vx: 0,
          vy: -16,
          dur: 860
        });
      }
    } else if (style === "shotgun") {
      if (!isCrit) {
        pushParticle({
          style: "firearm",
          cls: "pop-shotgun",
          text: "-" + total,
          x: env.w * 0.5,
          y: env.h * 0.42,
          vx: (Math.random() - 0.5) * 40,
          vy: -85,
          gravity: 280,
          scaleStart: 1.35,
          dur: 920
        });
      }
      // Outward ASCII buckshot pellets
      const pellets = ["·", "*", "'", "×", "·", "*"];
      for (let i = 0; i < pellets.length; i++) {
        const ang = (i / pellets.length) * Math.PI * 2 + Math.random() * 0.4;
        pushParticle({
          style: "pellet",
          cls: "pop-pellet",
          text: pellets[i],
          x: env.w * 0.5,
          y: env.h * 0.44,
          vx: Math.cos(ang) * (95 + Math.random() * 55),
          vy: Math.sin(ang) * (70 + Math.random() * 45) - 25,
          gravity: 220,
          dur: 560
        });
      }
    } else if (style === "sniper") {
      pushParticle({
        style: "stamp",
        cls: "pop-sniper",
        text: "── -" + total + " ──►",
        x: env.w * 0.5,
        y: env.h * (0.34 + Math.random() * 0.20),
        vx: 48,
        vy: 0,
        dur: 880
      });
    } else if (style === "blade") {
      if (!isCrit) {
        pushParticle({
          style: "blade",
          cls: "pop-blade",
          text: "/ -" + total + " /",
          x: env.w * (0.32 + Math.random() * 0.22),
          y: env.h * (0.28 + Math.random() * 0.16),
          vx: 72,
          vy: 48,
          rot: -14,
          dur: 840
        });
      }
    } else if (style === "blunt") {
      if (!isCrit) {
        pushParticle({
          style: "blunt",
          cls: "pop-blunt",
          text: "(( -" + total + " ))",
          x: env.w * (0.38 + Math.random() * 0.24),
          y: env.h * 0.18,
          vx: 0,
          vy: 145,
          gravity: 420,
          dur: 940
        });
      }
    } else if (!isCrit) {
      // Standard Firearm: sideways recoil kick + gravity drop + single brass bounce
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (let h = 0; h < Math.min(3, hits); h++) {
        pushParticle({
          style: "firearm",
          cls: "pop-firearm",
          text: "-" + dmg,
          delayMs: h * 75,
          x: env.w * (0.42 + (Math.random() - 0.5) * 0.22),
          y: env.h * (0.36 + (Math.random() - 0.5) * 0.16),
          vx: dir * (55 + Math.random() * 45),
          vy: -88 - Math.random() * 35,
          gravity: 310,
          vRot: dir * 24,
          dur: 880
        });
      }
    }

    if (stripArm > 0) {
      spawnArmorStrip(stripArm);
    }
  }

  function spawnHackHit(opts) {
    const env = ensureLayerBounds();
    if (!env) return;
    const o = opts || {};
    const dmg = Math.max(0, Math.round(o.dmg || 0));
    const status = o.status ? String(o.status).toUpperCase() : "";
    const label = dmg > 0
      ? ("-" + dmg + (status === "SHOCK" ? " ⚡" : (status === "BURN" ? " ^~^" : (status === "CONTAGION" ? " ☣" : " ◈"))))
      : (status ? ("+" + status) : "BREACH");

    const colorMap = {
      SHOCK: "#00f0ff",
      BURN: "#ff6a00",
      CONTAGION: "#39ff14",
      BLIND: "#b829ff",
      PING: "#00ff9d"
    };

    pushParticle({
      style: "hack",
      cls: "pop-hack",
      text: label,
      color: colorMap[status] || "#00f0ff",
      decryptMs: 95,
      x: env.w * (0.30 + Math.random() * 0.40),
      y: env.h * (0.48 + Math.random() * 0.18),
      vx: (Math.random() - 0.5) * 20,
      vy: -56,
      dur: 960
    });
  }

  function spawnArmorStrip(amt) {
    const env = ensureLayerBounds();
    if (!env || !amt) return;
    pushParticle({
      style: "shard",
      cls: "pop-armor-shard",
      text: "[-" + amt + " ARM]",
      x: env.w * (0.35 + Math.random() * 0.30),
      y: env.h * 0.42,
      vx: (Math.random() < 0.5 ? -1 : 1) * 78,
      vy: -70,
      gravity: 290,
      vRot: (Math.random() < 0.5 ? -1 : 1) * 45,
      dur: 840
    });
  }

  function spawnShockArc(dmg) {
    const env = ensureLayerBounds();
    if (!env) return;
    pushParticle({
      style: "hack",
      cls: "pop-shock-arc",
      text: "⚡ ~/\\/~ ARC" + (dmg > 0 ? (" -" + dmg) : ""),
      decryptMs: 60,
      x: env.w * 0.5,
      y: env.h * (0.28 + Math.random() * 0.25),
      vx: (Math.random() - 0.5) * 30,
      vy: -38,
      dur: 900
    });
  }

  function spawnKillStamp(enemyName) {
    const env = ensureLayerBounds();
    if (!env) return;
    pushParticle({
      style: "stamp",
      cls: "pop-kill",
      text: "✕ FLATLINED ✕",
      x: env.w * 0.5,
      y: env.h * 0.52,
      vx: 0,
      vy: -12,
      dur: 1150
    });
  }

  function spawnFinisherStamp(rankText, tone) {
    const env = ensureLayerBounds();
    if (!env || !rankText) return;
    pushParticle({
      style: "stamp",
      cls: "pop-finisher tone-" + (tone || "yellow"),
      text: "[ " + String(rankText).toUpperCase() + " ]",
      x: env.w * 0.5,
      y: env.h * 0.32,
      vx: 0,
      vy: -10,
      dur: 1450
    });
  }

  return {
    detectWeaponStyle,
    spawnWeaponHit,
    spawnHackHit,
    spawnArmorStrip,
    spawnShockArc,
    spawnKillStamp,
    spawnFinisherStamp,
    clearAll
  };
})();
