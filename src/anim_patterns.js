// Night City Slay - Sheet-Faithful Sprite Animation Choreography (src/anim_patterns.js)
// Implements:
// - Stacking of all active status effects on the same unit sprite
// - Distinct spatial/motion patterns per status effect & all 17 Quick Hacks
// - Initial cast bursts (0.65-1.1s) + 1-3s staggered loop scheduling (0.5-1.0s pulse windows)
// - One-shot casts (Ping, Detonate Grenade) + default cryptic-text glitching

window.SpriteAnim = (function () {
  const CRYPTIC = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
  const FLAME_GLYPHS = ["^", "~", "*", "▓", "░"];
  const HEAT_GLYPHS = ["~", "^", "*", "░"];
  const SHOCK_GLYPHS = ["⚡", "/", "\\", "|", "+"];
  const BLEED_GLYPHS = ["/", "|", "v", ".", "▓"];
  const ROUND_GLYPHS = ["o", "O", "0", "°", "●"];
  const BLIND_GLYPHS = [".", "-", ":", "_", "░"];
  const BIO_GLYPHS = ["☣", "o", "O", "°", "●"];
  const CHUNK_GLYPHS = ["▓", "█", "▒", "#", "?", "!"];

  // Track active cast bursts and per-status loop windows keyed by unitId
  const castBursts = {};      // unitId -> [{ pattern, startedAt, duration, oneShot, cryptic }]
  const loopSchedule = {};    // unitId:statusKey -> { nextStart, endAt, seed }

  function hash2(r, c, s) {
    let n = (r * 374761393 + c * 668265263 + s * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) % 1000;
  }

  function triggerCast(unitId, pattern, opts) {
    if (!unitId || !pattern) return;
    const o = opts || {};
    const now = performance.now();
    if (!castBursts[unitId]) castBursts[unitId] = [];
    castBursts[unitId].push({
      pattern: pattern,
      startedAt: now,
      duration: o.duration || 950,
      cryptic: o.cryptic !== false
    });
  }

  function clearUnit(unitId) {
    delete castBursts[unitId];
    Object.keys(loopSchedule).forEach(k => {
      if (k.indexOf(unitId + ":") === 0) delete loopSchedule[k];
    });
  }

  function getLoopProgress(unitId, key, now) {
    const sk = unitId + ":" + key;
    let slot = loopSchedule[sk];
    if (!slot) {
      // Stagger initial loop start slightly so stacked statuses pulse organically
      const delay = 300 + Math.floor(Math.random() * 900);
      const dur = 650 + Math.floor(Math.random() * 350);
      slot = { nextStart: now + delay, endAt: now + delay + dur, seed: Math.floor(Math.random() * 9999) };
      loopSchedule[sk] = slot;
    }
    if (now > slot.endAt) {
      // Roll every 1-3 seconds for a 0.5-1.0s active pulse window
      const wait = 1000 + Math.floor(Math.random() * 2000);
      const dur = 550 + Math.floor(Math.random() * 450);
      slot.nextStart = now + wait;
      slot.endAt = slot.nextStart + dur;
      slot.seed = (slot.seed + 137) % 9999;
    }
    if (now >= slot.nextStart && now <= slot.endAt) {
      return {
        active: true,
        progress: (now - slot.nextStart) / Math.max(1, slot.endAt - slot.nextStart),
        seed: slot.seed
      };
    }
    return { active: false, progress: 0, seed: slot.seed };
  }

  function applyPatternToBuffer(buf, rows, cols, pattern, p, frame, seed, crypticDefault) {
    const topTwoThirds = Math.max(1, Math.ceil(rows * 0.67));
    const midR = rows / 2;
    const midC = cols / 2;
    const maxDist = Math.hypot(midR, midC) || 1;

    // 1. BURN: bottom-to-top clustered flame glyphs on top 2/3; red top, orange mid, yellow bottom
    if (pattern === "burn" || pattern === "overheat") {
      const isOverheat = pattern === "overheat";
      const glyphs = isOverheat ? HEAT_GLYPHS : FLAME_GLYPHS;
      const cTop = isOverheat ? "#dc143c" : "#ff1e00";
      const cMid = isOverheat ? "#ff6a00" : "#ff7b00";
      const cBot = isOverheat ? "#ffbf00" : "#fcee0a";
      const waveY = Math.floor((1 - p) * topTwoThirds);

      for (let r = 0; r < topTwoThirds; r++) {
        const ratio = r / topTwoThirds;
        const bandColor = ratio < 0.34 ? cTop : (ratio < 0.68 ? cMid : cBot);
        for (let c = 0; c < cols; c++) {
          const cell = buf[r][c];
          if (cell.baseCh === " ") continue;
          const cluster = Math.sin((c * 0.45) + frame * 0.9 + (isOverheat ? r * 0.6 : 0));
          const distFromWave = Math.abs(r - waveY);
          const h = hash2(r, c, frame + seed);
          if ((cluster > 0.15 && h < 320) || (distFromWave <= 2 && h < 450)) {
            cell.ch = glyphs[(r + c + frame) % glyphs.length];
            cell.fg = bandColor;
          }
        }
      }
      return;
    }

    // 2. SHOCK: electric blue & white lightning-pattern strobe flashes
    if (pattern === "shock") {
      const bolts = 3;
      const strobeOn = (frame % 2 === 0);
      if (!strobeOn) return;
      for (let b = 0; b < bolts; b++) {
        let col = Math.floor(((seed + b * 29 + frame * 7) % Math.max(1, cols - 4)) + 2);
        for (let r = 0; r < rows; r++) {
          col = Math.max(0, Math.min(cols - 1, col + ((hash2(r, b, frame) % 3) - 1)));
          for (let dx = -1; dx <= 1; dx++) {
            const cc = col + dx;
            if (cc < 0 || cc >= cols) continue;
            if (dx !== 0 && hash2(r, cc, frame) > 350) continue;
            buf[r][cc].ch = SHOCK_GLYPHS[(r + b + frame) % SHOCK_GLYPHS.length];
            buf[r][cc].fg = (dx === 0 || (r + frame) % 3 === 0) ? "#ffffff" : "#00f0ff";
          }
        }
      }
      return;
    }

    // 3. BLEED: red top-to-bottom dripping trails
    if (pattern === "bleed") {
      const dripCount = Math.max(4, Math.floor(cols / 10));
      for (let d = 0; d < dripCount; d++) {
        const c = (seed * 3 + d * 11) % cols;
        const headR = Math.floor(p * (rows + 5));
        for (let trail = 0; trail < 5; trail++) {
          const r = headR - trail;
          if (r < 0 || r >= rows) continue;
          if (buf[r][c].baseCh === " " && trail > 1) continue;
          buf[r][c].ch = BLEED_GLYPHS[(trail + frame) % BLEED_GLYPHS.length];
          buf[r][c].fg = trail === 0 ? "#ff0055" : "#b3002d";
        }
      }
      return;
    }

    // 4. PING: single neon green radar sweep with round glyphs
    if (pattern === "ping") {
      const sweepCol = Math.floor(p * (cols + 6)) - 3;
      for (let r = 0; r < rows; r++) {
        for (let dc = -2; dc <= 2; dc++) {
          const c = sweepCol + dc;
          if (c < 0 || c >= cols) continue;
          if (Math.abs(dc) <= 1 || hash2(r, c, frame) < 420) {
            buf[r][c].ch = ROUND_GLYPHS[(r + c + frame) % ROUND_GLYPHS.length];
            buf[r][c].fg = dc === 0 ? "#b8ffdf" : "#00ff9d";
          }
        }
      }
      return;
    }

    // 5. BLIND (Reboot Optics): grey dot & line slow fade wave
    if (pattern === "blind") {
      const intensity = Math.sin(p * Math.PI);
      const threshold = Math.floor(intensity * 550);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (buf[r][c].baseCh === " ") continue;
          if (hash2(r, c, seed + Math.floor(frame / 2)) < threshold) {
            buf[r][c].ch = BLIND_GLYPHS[(r + c) % BLIND_GLYPHS.length];
            buf[r][c].fg = intensity > 0.6 ? "#cbd5e1" : "#64748b";
          }
        }
      }
      return;
    }

    // 6. CONTAGION: toxic green round glyphs pulsing outward from center like a heartbeat
    if (pattern === "contagion") {
      const ringRadius = p * maxDist;
      const band = Math.max(1.8, maxDist * 0.14);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dist = Math.hypot((r - midR) * 1.8, c - midC);
          if (Math.abs(dist - ringRadius) <= band && hash2(r, c, frame + seed) < 420) {
            buf[r][c].ch = BIO_GLYPHS[(r + c + frame) % BIO_GLYPHS.length];
            buf[r][c].fg = Math.abs(dist - ringRadius) < band * 0.45 ? "#a3ff7a" : "#39ff14";
          }
        }
      }
      return;
    }

    // 7. MALFUNCTION: yellow, white, red strobing chunky blocks
    if (pattern === "malfunction") {
      const chunks = 6;
      const colors = ["#fcee0a", "#ffffff", "#ff0055"];
      for (let k = 0; k < chunks; k++) {
        const r0 = hash2(k, 1, frame + seed) % Math.max(1, rows - 2);
        const c0 = hash2(k, 2, frame + seed) % Math.max(1, cols - 5);
        const h = 2 + (k % 2);
        const w = 4 + (k % 4);
        const colr = colors[(k + frame) % colors.length];
        for (let r = r0; r < Math.min(rows, r0 + h); r++) {
          for (let c = c0; c < Math.min(cols, c0 + w); c++) {
            buf[r][c].ch = CHUNK_GLYPHS[(r + c + frame + k) % CHUNK_GLYPHS.length];
            buf[r][c].fg = colr;
          }
        }
      }
      return;
    }

    // 8. SYNAPSE BURNOUT: violent white flashing random vertical columns with line glyphs
    if (pattern === "synapse_burnout") {
      const lineGlyphs = ["|", "│", "║", "!", "/"];
      for (let k = 0; k < 8; k++) {
        const c = hash2(k, 9, frame + seed) % cols;
        for (let r = 0; r < rows; r++) {
          buf[r][c].ch = lineGlyphs[(r + frame) % lineGlyphs.length];
          buf[r][c].fg = (r + frame) % 3 === 0 ? "#e2e8f0" : "#ffffff";
        }
      }
      return;
    }

    // 9. CRIPPLE MOVEMENT: grey chain-like glyphs sliding horizontally across sprite
    if (pattern === "cripple") {
      const chain = ["=", "o", "-", "O", "⛓", "="];
      const dir = (seed % 2 === 0) ? 1 : -1;
      const shift = Math.floor(p * cols) * dir;
      for (let band = 0; band < 3; band++) {
        const r = Math.min(rows - 1, Math.floor(((band + 1) * rows) / 4));
        for (let c = 0; c < cols; c++) {
          const idx = ((c + shift) % chain.length + chain.length) % chain.length;
          buf[r][c].ch = chain[idx];
          buf[r][c].fg = (idx % 2 === 0) ? "#cbd5e1" : "#64748b";
        }
      }
      return;
    }

    // 10. WEAPON GLITCH: red square/right-angle glyphs forming a flashing cross
    if (pattern === "weapon_glitch") {
      const wgGlyphs = ["[", "]", "╔", "╗", "╚", "╝", "╬", "#"];
      const cr = Math.floor(midR);
      const cc = Math.floor(midC);
      for (let r = 0; r < rows; r++) {
        for (let dx = -1; dx <= 1; dx++) {
          const c = cc + dx;
          if (c >= 0 && c < cols) {
            buf[r][c].ch = wgGlyphs[(r + frame) % wgGlyphs.length];
            buf[r][c].fg = "#ff0055";
          }
        }
      }
      for (let c = 0; c < cols; c++) {
        buf[cr][c].ch = wgGlyphs[(c + frame) % wgGlyphs.length];
        buf[cr][c].fg = (c % 2 === 0) ? "#ff0055" : "#ff4d79";
      }
      return;
    }

    // 11. BAIT: pulsing target lock-on sweep (o), >, !, * in neon magenta & amber
    if (pattern === "bait") {
      const baitGlyphs = ["o", ">", "!", "*"];
      const radius = Math.max(2, Math.floor((1 - Math.abs(0.5 - p) * 1.4) * Math.min(rows, cols / 2)));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const d = Math.hypot((r - midR) * 1.8, c - midC);
          if (Math.abs(d - radius) < 1.3 || (Math.abs(r - midR) < 1 && Math.abs(c - midC) < 2)) {
            buf[r][c].ch = baitGlyphs[(r + c + frame) % baitGlyphs.length];
            buf[r][c].fg = (frame + r) % 2 === 0 ? "#ff00cc" : "#ffaa00";
          }
        }
      }
      return;
    }

    // 12. SONIC SHOCK: corner brackets & crosshair locking inward from edges in amber & cyan
    if (pattern === "sonic_shock") {
      const insetR = Math.floor(p * (rows * 0.35));
      const insetC = Math.floor(p * (cols * 0.35));
      const top = insetR, bot = Math.max(top, rows - 1 - insetR);
      const left = insetC, right = Math.max(left, cols - 1 - insetC);
      for (let c = left; c <= right; c++) {
        if (c - left < 4 || right - c < 4) {
          buf[top][c].ch = "-"; buf[top][c].fg = "#00f0ff";
          buf[bot][c].ch = "-"; buf[bot][c].fg = "#ffaa00";
        }
      }
      for (let r = top; r <= bot; r++) {
        if (r - top < 2 || bot - r < 2) {
          buf[r][left].ch = "["; buf[r][left].fg = "#ffaa00";
          buf[r][right].ch = "]"; buf[r][right].fg = "#00f0ff";
        }
      }
      buf[Math.floor(midR)][Math.floor(midC)].ch = "+";
      buf[Math.floor(midR)][Math.floor(midC)].fg = "#fcee0a";
      return;
    }

    // 13. MEMORY WIPE: violet & static-grey soundwave ring collapsing inward
    if (pattern === "memory_wipe") {
      const ring = (1 - p) * maxDist;
      const g = ["(", ")", "/", "x"];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const d = Math.hypot((r - midR) * 1.8, c - midC);
          if (Math.abs(d - ring) < 2.2) {
            buf[r][c].ch = g[(r + c + frame) % g.length];
            buf[r][c].fg = (r + c) % 2 === 0 ? "#b829ff" : "#94a3b8";
          }
        }
      }
      return;
    }

    // 14. REQUEST BACKUP: cool cyan & white horizontal scanline wipe top-to-bottom
    if (pattern === "request_backup") {
      const scanR = Math.floor(p * rows);
      const g = ["@", "~", "░"];
      for (let dr = -1; dr <= 1; dr++) {
        const r = scanR + dr;
        if (r < 0 || r >= rows) continue;
        for (let c = 0; c < cols; c++) {
          buf[r][c].ch = g[(c + frame) % g.length];
          buf[r][c].fg = dr === 0 ? "#ffffff" : "#00f0ff";
        }
      }
      return;
    }

    // 15. DETONATE GRENADE: pulsing radio arcs outward + neon green & amber blast
    if (pattern === "detonate") {
      const blastR = p * maxDist * 1.15;
      const g = ["|", ")", "~", "*"];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const d = Math.hypot((r - midR) * 1.8, c - midC);
          if (d <= blastR && Math.abs(d - blastR) < 4.5 && hash2(r, c, frame) < 620) {
            buf[r][c].ch = g[(r + c + frame) % g.length];
            buf[r][c].fg = (d < blastR * 0.7) ? "#ffaa00" : "#00ff9d";
          }
        }
      }
      return;
    }

    // 16. CYBERPSYCHOSIS: full-sprite glitch cycling white, red, yellow
    if (pattern === "cyberpsychosis") {
      const colors = ["#ffffff", "#ff0055", "#fcee0a"];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (buf[r][c].baseCh === " ") continue;
          if (hash2(r, c, frame + seed) < 420) {
            buf[r][c].ch = CRYPTIC[(r + c + frame) % CRYPTIC.length];
            buf[r][c].fg = colors[(r + c + frame) % colors.length];
          }
        }
      }
      return;
    }

    // 17. SUICIDE / SYSTEM COLLAPSE: crimson & stark white crosshairs / skull-static snap
    if (pattern === "suicide" || pattern === "system_collapse") {
      const g = pattern === "suicide" ? ["X", "*", "!", "░"] : ["X", "#", "!", "▒"];
      const cr = Math.floor(pattern === "suicide" ? rows * 0.3 : midR);
      const cc = Math.floor(midC);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const onCross = (r === cr || c === cc);
          const nearCenter = Math.hypot((r - cr) * 1.8, c - cc) < (pattern === "suicide" ? 6 : 8);
          if ((onCross && hash2(r, c, frame) < 750) || (nearCenter && hash2(r, c, frame) < 520)) {
            buf[r][c].ch = g[(r + c + frame) % g.length];
            buf[r][c].fg = (onCross && (r + c + frame) % 2 === 0) ? "#ffffff" : "#dc143c";
          }
        }
      }
    }
  }

  function applyCrypticLayer(buf, rows, cols, frame, density, color) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (buf[r][c].baseCh === " ") continue;
        if (hash2(r, c, frame * 7) < density) {
          buf[r][c].ch = CRYPTIC[(r + c + frame) % CRYPTIC.length];
          if (color) buf[r][c].fg = color;
        }
      }
    }
  }

  // Composite ALL active status loops + any active cast bursts onto a fresh frame buffer
  function composeFrame(grid, opts) {
    const o = opts || {};
    const now = o.now || performance.now();
    const frame = Math.floor(now / 110);
    const unitId = o.unitId || "unit";
    const statusObj = o.status || {};
    const isDead = !!o.isDead;
    const flatlineTint = !!o.flatlineTint;

    const buf = [];
    for (let r = 0; r < grid.rows; r++) {
      const row = [];
      for (let c = 0; c < grid.cols; c++) {
        const src = grid.cells[r][c];
        let fg = src.fg || "#e6f4ff";
        if (flatlineTint && src.ch !== " ") {
          fg = (r + frame) % 2 === 0 ? "#ff0055" : "#ff4d79";
        }
        row.push({ ch: src.ch, baseCh: src.ch, fg: fg, bg: src.bg });
      }
      buf.push(row);
    }

    let anyCryptic = false;

    // A. Stack ALL active looping status effects (each on its own 1-3s -> 0.5-1.0s schedule)
    const keys = Object.keys(statusObj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!statusObj[k]) continue;
      const meta = (window.STATUS_EFFECTS && window.STATUS_EFFECTS[k]) || null;
      if (!meta || meta.mode === "oneshot") continue;
      const lp = getLoopProgress(unitId, k, now);
      if (lp.active) {
        applyPatternToBuffer(buf, grid.rows, grid.cols, meta.pattern, lp.progress, frame, lp.seed, meta.cryptic);
        if (meta.cryptic) anyCryptic = true;
      }
    }

    // B. Stack any active initial cast bursts (Quick Hacks, one-shot Ping, FX Lab previews)
    if (castBursts[unitId] && castBursts[unitId].length) {
      castBursts[unitId] = castBursts[unitId].filter(b => (now - b.startedAt) <= b.duration);
      for (let i = 0; i < castBursts[unitId].length; i++) {
        const b = castBursts[unitId][i];
        const p = Math.min(1, Math.max(0, (now - b.startedAt) / b.duration));
        applyPatternToBuffer(buf, grid.rows, grid.cols, b.pattern, p, frame, 42 + i * 19, b.cryptic);
        if (b.cryptic) anyCryptic = true;
      }
    }

    // C. Default cryptic sprite glitch layer (subtle on active hack/status, heavy on flatlined unit)
    if (isDead) {
      applyCrypticLayer(buf, grid.rows, grid.cols, frame, 260, "#ff0055");
    } else if (anyCryptic) {
      applyCrypticLayer(buf, grid.rows, grid.cols, frame, 38, null);
    }

    return { buf: buf, frame: frame };
  }

  return { triggerCast: triggerCast, clearUnit: clearUnit, composeFrame: composeFrame };
})();
