// ============================================================================
// NIGHT CITY SLAY // WEAPON-ANIMATED FLOATING DAMAGE POPUPS (src/damage_popups.js)
// Rebuild-proof floating ASCII damage-number & impact particle engine over
// #enemy-box (.enemy-slot). Survives window.renderApp() innerHTML redraws via
// syncLayer() + automatic rAF re-parenting so rapid card combos stack smoothly:
//   - Firearms:        Sideways recoil kick -> gravity drop + single floor bounce
//   - SMG / Sweeps:    Staggered bottom-to-top popcorn spray + bold [TOTAL]
//   - Shotgun Blast:   Heavy scatter + outward ASCII buckshot pellets (· * ' ×)
//   - Sniper / Pierce: Horizontal rail-beam flash + tumbling cyan armor shards
//   - Edged / Blades:  45° diagonal slash glide + dripping bleed tags
//   - Blunt / Heavy:   Drop-and-squash slam straight down with impact thud
//   - Quick Hacks:     ~95ms cryptic glyph (░▒▓) decrypt -> rising data readout
//                      + jagged ~/\/~ Shock chain-arc bridges
//   - Crits & Kills:   Neon-yellow double-bounce * CRIT * & chromatic FLATLINED
// ============================================================================
window.DamagePopups = (function () {
  const GLYPHS = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘"];
  const MAX_ACTIVE = 34;
  const particles = [];
  let rafId = null;
  let idSeq = 1;

  function getLayer() {
    return document.getElementById("enemy-popups-layer");
  }

  function getLayerBounds() {
    const layer = getLayer();
    if (!layer) return { layer: null, w: 380, h: 195 };
    const w = layer.clientWidth || 380;
    const h = layer.clientHeight || 195;
    return { layer, w, h };
  }

  function clearAll() {
    particles.forEach(p => {
      if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
    });
    particles.length = 0;
  }

  // Re-attach all still-alive popup nodes whenever renderApp() rebuilds #view
  function syncLayer() {
    const layer = getLayer();
    if (!layer || !particles.length) return;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.el && p.el.parentNode !== layer) {
        layer.appendChild(p.el);
      }
    }
    startLoop();
  }

  function pushParticle(cfg) {
    const env = getLayerBounds();

    while (particles.length >= MAX_ACTIVE) {
      const old = particles.shift();
      if (old && old.el && old.el.parentNode) old.el.parentNode.removeChild(old.el);
    }

    const el = document.createElement("div");
    el.className = "dmg-pop " + (cfg.cls || "pop-firearm");
    el.textContent = cfg.initialText || cfg.text || "";
    if (cfg.color) el.style.color = cfg.color;
    if (env.layer) env.layer.appendChild(el);

    const now = performance.now();
    const p = {
      id: idSeq++,
      el: el,
      style: cfg.style || "firearm",
      text: cfg.text || "",
      bornAt: now + (cfg.delayMs || 0),
      dur: cfg.dur || 1050,
      decryptMs: cfg.decryptMs || 0,
      x: cfg.x != null ? cfg.x : (env.w * (0.28 + Math.random() * 0.44)),
      y: cfg.y != null ? cfg.y : (env.h * (0.24 + Math.random() * 0.38)),
      vx: cfg.vx || 0,
      vy: cfg.vy || 0,
      gravity: cfg.gravity || 0,
      floorY: Math.max(80, env.h - 18),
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

    const layer = getLayer();
    const layerH = layer ? (layer.clientHeight || 195) : 195;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      const age = ts - p.bornAt;

      // Expire strictly by time — NEVER drop just because renderApp() replaced #view!
      if (age >= p.dur) {
        if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
        particles.splice(i, 1);
        continue;
      }

      // Self-heal DOM attachment across renderApp() innerHTML rebuilds
      if (layer && p.el && p.el.parentNode !== layer) {
        layer.appendChild(p.el);
      }

      if (age < 0) {
        if (p.el) p.el.style.opacity = "0";
        continue;
      }

      const t = age / p.dur;
      const dt = 0.016;
      const floorY = Math.max(80, layerH - 18);

      if (p.style === "firearm" || p.style === "shard" || p.style === "pellet") {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        if (p.y >= floorY && !p.bounced) {
          p.y = floorY;
          p.vy = -Math.abs(p.vy) * 0.45;
          p.vx *= 0.68;
          p.bounced = true;
        } else if (p.y > floorY) {
          p.y = floorY;
          p.vy = 0;
        }
      } else if (p.style === "blunt") {
        p.vy += p.gravity * dt;
        p.y += p.vy * dt;
        if (p.y > floorY - 6) {
          p.y = floorY - 6;
          p.vy = 0;
        }
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.95;
      }

      if (p.decryptMs > 0 && age < p.decryptMs) {
        p.el.textContent = scrambleLike(p.text, Math.floor(age / 22) + p.id);
      } else if (p.el.textContent !== p.text) {
        p.el.textContent = p.text;
      }

      let sx = 1, sy = 1;
      if (p.style === "crit") {
        const bounce = age < 140 ? (1.55 - 0.35 * (age / 140)) : (age < 260 ? 1.22 : 1.04);
        sx = bounce; sy = bounce;
      } else if (p.style === "blunt") {
        if (p.y >= floorY - 10 && age < 300) { sx = 1.38; sy = 0.70; }
        else { sx = 1.12; sy = 1.06; }
      } else if (p.style === "stamp" || p.style === "tier") {
        sx = age < 130 ? (1.42 - 0.42 * (age / 130)) : 1.0;
        sy = sx;
      } else {
        const pop = age < 95 ? (p.scaleStart * (1.28 - 0.28 * (age / 95))) : 1.0;
        sx = pop; sy = pop;
      }

      const alpha = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
      if (p.el) {
        p.el.style.opacity = alpha.toFixed(2);
        p.el.style.transform =
          "translate3d(" + Math.round(p.x) + "px," + Math.round(p.y) + "px,0) " +
          "translate(-50%,-50%) rotate(" + Math.round(p.rot) + "deg) scale(" + sx.toFixed(2) + "," + sy.toFixed(2) + ")";
      }
    }

    rafId = requestAnimationFrame(step);
  }

  function startLoop() {
    if (!rafId) rafId = requestAnimationFrame(step);
  }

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
    const env = getLayerBounds();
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
        text: "★ CRIT -" + total + " ★",
        x: env.w * (0.36 + Math.random() * 0.28),
        y: env.h * (0.24 + Math.random() * 0.16),
        vx: (Math.random() - 0.5) * 32,
        vy: -44,
        dur: 1200
      });
    }

    if (style === "smg" && hits > 1) {
      const showHits = Math.min(6, hits);
      for (let i = 0; i < showHits; i++) {
        const frac = showHits > 1 ? (i / (showHits - 1)) : 0.5;
        pushParticle({
          style: "firearm",
          cls: "pop-smg",
          text: "-" + dmg,
          delayMs: i * 62,
          x: env.w * (0.22 + frac * 0.56 + (Math.random() - 0.5) * 0.08),
          y: env.h * (0.68 - frac * 0.42),
          vx: (Math.random() - 0.5) * 80,
          vy: -74 - Math.random() * 35,
          gravity: 250,
          dur: 840
        });
      }
      if (!isCrit) {
        pushParticle({
          style: "stamp",
          cls: "pop-total",
          text: "[" + total + " DMG]",
          delayMs: showHits * 62 + 30,
          x: env.w * 0.5,
          y: env.h * 0.22,
          vx: 0,
          vy: -14,
          dur: 1000
        });
      }
    } else if (style === "shotgun") {
      if (!isCrit) {
        pushParticle({
          style: "firearm",
          cls: "pop-shotgun",
          text: "-" + total,
          x: env.w * 0.5,
          y: env.h * 0.40,
          vx: (Math.random() - 0.5) * 44,
          vy: -92,
          gravity: 280,
          scaleStart: 1.4,
          dur: 1050
        });
      }
      const pellets = ["·", "*", "'", "×", "·", "*", "✦"];
      for (let i = 0; i < pellets.length; i++) {
        const ang = (i / pellets.length) * Math.PI * 2 + Math.random() * 0.4;
        pushParticle({
          style: "pellet",
          cls: "pop-pellet",
          text: pellets[i],
          x: env.w * 0.5,
          y: env.h * 0.44,
          vx: Math.cos(ang) * (105 + Math.random() * 55),
          vy: Math.sin(ang) * (75 + Math.random() * 45) - 25,
          gravity: 220,
          dur: 680
        });
      }
    } else if (style === "sniper") {
      pushParticle({
        style: "stamp",
        cls: "pop-sniper",
        text: "── -" + total + " ──►",
        x: env.w * 0.5,
        y: env.h * (0.34 + Math.random() * 0.20),
        vx: 52,
        vy: 0,
        dur: 1020
      });
    } else if (style === "blade") {
      if (!isCrit) {
        pushParticle({
          style: "blade",
          cls: "pop-blade",
          text: "/ -" + total + " /",
          x: env.w * (0.30 + Math.random() * 0.24),
          y: env.h * (0.26 + Math.random() * 0.16),
          vx: 82,
          vy: 52,
          rot: -16,
          dur: 980
        });
      }
    } else if (style === "blunt") {
      if (!isCrit) {
        pushParticle({
          style: "blunt",
          cls: "pop-blunt",
          text: "(( -" + total + " ))",
          x: env.w * (0.38 + Math.random() * 0.24),
          y: env.h * 0.16,
          vx: 0,
          vy: 155,
          gravity: 440,
          dur: 1080
        });
      }
    } else if (!isCrit) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (let h = 0; h < Math.min(3, hits); h++) {
        pushParticle({
          style: "firearm",
          cls: "pop-firearm",
          text: "-" + dmg,
          delayMs: h * 72,
          x: env.w * (0.42 + (Math.random() - 0.5) * 0.24),
          y: env.h * (0.34 + (Math.random() - 0.5) * 0.18),
          vx: dir * (58 + Math.random() * 48),
          vy: -98 - Math.random() * 38,
          gravity: 310,
          vRot: dir * 24,
          dur: 1040
        });
      }
    }

    if (stripArm > 0) {
      spawnArmorStrip(stripArm);
    }
  }

  function spawnHackHit(opts) {
    const env = getLayerBounds();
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
      decryptMs: 105,
      x: env.w * (0.28 + Math.random() * 0.44),
      y: env.h * (0.50 + Math.random() * 0.18),
      vx: (Math.random() - 0.5) * 20,
      vy: -58,
      dur: 1100
    });
  }

  function spawnArmorStrip(amt) {
    const env = getLayerBounds();
    if (!amt) return;
    pushParticle({
      style: "shard",
      cls: "pop-armor-shard",
      text: "[-" + amt + " ARM]",
      x: env.w * (0.34 + Math.random() * 0.32),
      y: env.h * 0.42,
      vx: (Math.random() < 0.5 ? -1 : 1) * 82,
      vy: -76,
      gravity: 290,
      vRot: (Math.random() < 0.5 ? -1 : 1) * 45,
      dur: 980
    });
  }

  function spawnShockArc(dmg) {
    const env = getLayerBounds();
    pushParticle({
      style: "hack",
      cls: "pop-shock-arc",
      text: "⚡ ~/\\/~ ARC" + (dmg > 0 ? (" -" + dmg) : ""),
      decryptMs: 65,
      x: env.w * 0.5,
      y: env.h * (0.28 + Math.random() * 0.24),
      vx: (Math.random() - 0.5) * 28,
      vy: -38,
      dur: 1020
    });
  }

  function spawnKillStamp() {
    const env = getLayerBounds();
    pushParticle({
      style: "stamp",
      cls: "pop-kill",
      text: "✕ FLATLINED ✕",
      x: env.w * 0.5,
      y: env.h * 0.50,
      vx: 0,
      vy: -12,
      dur: 1280
    });
  }

  function spawnTierBanner(text, tierCls) {
    const env = getLayerBounds();
    if (!text) return;
    pushParticle({
      style: "tier",
      cls: "pop-tier-banner " + (tierCls || "rhythm-overclock"),
      text: text,
      x: env.w * 0.5,
      y: env.h * 0.20,
      vx: 0,
      vy: -8,
      dur: 1350
    });
  }

  function spawnFinisherStamp(rankText, tone) {
    const env = getLayerBounds();
    if (!rankText) return;
    pushParticle({
      style: "stamp",
      cls: "pop-finisher tone-" + (tone || "yellow"),
      text: "[ " + String(rankText).toUpperCase() + " ]",
      x: env.w * 0.5,
      y: env.h * 0.30,
      vx: 0,
      vy: -10,
      dur: 1500
    });
  }

  return {
    detectWeaponStyle,
    spawnWeaponHit,
    spawnHackHit,
    spawnArmorStrip,
    spawnShockArc,
    spawnKillStamp,
    spawnTierBanner,
    spawnFinisherStamp,
    syncLayer,
    clearAll
  };
})();
