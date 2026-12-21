// ============================================================================
// NIGHT CITY SLAY // SPRITE ANIMATION CHOREOGRAPHY ENGINE (src/anim_patterns.js)
// Implements CP - MDS Animations & Status Effects & Attacks:
// - Stacking of all active status effects on the same unit sprite
// - Intermittent active status loop cadence: 4-7 seconds (ANM-044)
// - All 17 Quick Hack patterns aligned (Bait, Sonic Shock, Memory Wipe,
//   Request Backup, Detonate Grenade shrapnel burst, etc.)
// - ANM-046: Victory 80x12 bottom-to-top sparkle sweep + ongoing glitter
// - ANM-049: Belt Item Activation FX on V Avatar (item_heal/item_boost/item_ram)
// - ANM-066: Bayer 4x4 Boot Dissolve support
// - ANM-068: Enemy Defense/Heal/Buff/Daemon sprite telegraphs
// - Header Glitch Tear (periodic + manual triggerHeaderTear)
// ============================================================================
window.SpriteAnim = (function () {
  const CRYPTIC       = ["░", "▒", "▓", "§", "Ø", "҂", "╳", "╬", "⌘", "¿"];
  const FLAME_GLYPHS  = ["^", "~", "*", "▓", "░"];
  const HEAT_GLYPHS   = ["~", "^", "*", "░"];
  const SHOCK_GLYPHS  = ["⚡", "/", "\\", "|", "+"];
  const BLEED_GLYPHS  = ["/", "|", "v", ".", "▓"];
  const ROUND_GLYPHS  = ["o", "O", "0", "°", "●"];
  const BLIND_GLYPHS  = [".", "-", ":", "_", "░"];
  const BIO_GLYPHS    = ["☣", "o", "O", "°", "●"];
  const CHUNK_GLYPHS  = ["▓", "█", "▒", "#", "?", "!"];
  const SPARKLE_GLYPHS = ["*", "+", "✦", "°", "·"];

  // Standard Bayer 4x4 normalized threshold matrix (0..15) for ANM-066 boot dissolve
  const BAYER4 = [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
  ];

  // Runtime state stores
  const castBursts   = {};  // unitId -> [{ pattern, startedAt, duration, cryptic }]
  const loopSchedule = {};  // unitId:statusKey -> { nextStart, endAt, seed }
  const headerTears  = {};  // unitId -> { nextStart, endAt, seed }
  const victorySweep = {};  // unitId -> { startedAt }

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

  function triggerHeaderTear(unitId, durationMs) {
    if (!unitId) return;
    const now = performance.now();
    const dur = Math.max(180, durationMs || 460);
    headerTears[unitId] = {
      nextStart: now,
      endAt: now + dur,
      seed: Math.floor(Math.random() * 9999)
    };
  }

  function clearUnit(unitId) {
    delete castBursts[unitId];
    delete victorySweep[unitId];
    Object.keys(loopSchedule).forEach(k => {
      if (k.indexOf(unitId + ":") === 0) delete loopSchedule[k];
    });
  }

  // ANM-044: Intermittent Active Status Loop (rolls every 4-7 seconds for 0.55-1.0s pulse)
  function getLoopProgress(unitId, key, now) {
    const cfg = window.STATUS_ANIM_CONFIG || {};
    const minWait = cfg.activeLoopMinMs || 4000;
    const maxWait = cfg.activeLoopMaxMs || 7000;
    const minDur  = cfg.pulseDurMinMs   || 550;
    const maxDur  = cfg.pulseDurMaxMs   || 1000;

    const sk = unitId + ":" + key;
    let slot = loopSchedule[sk];
    if (!slot) {
      // First intermittent loop fires 2.5-4.5s after initial cast so it doesn't collide immediately
      const delay = 2500 + Math.floor(Math.random() * 2000);
      const dur = minDur + Math.floor(Math.random() * Math.max(1, maxDur - minDur));
      slot = { nextStart: now + delay, endAt: now + delay + dur, seed: Math.floor(Math.random() * 9999) };
      loopSchedule[sk] = slot;
    }
    if (now > slot.endAt) {
      const wait = minWait + Math.floor(Math.random() * Math.max(1, maxWait - minWait));
      const dur = minDur + Math.floor(Math.random() * Math.max(1, maxDur - minDur));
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

  function applyHeaderGlitchTear(buf, rows, cols, unitId, now, frame) {
    let slot = headerTears[unitId];
    if (!slot) {
      const wait = 3800 + Math.floor(Math.random() * 4200);
      const dur = 320 + Math.floor(Math.random() * 220);
      slot = { nextStart: now + wait, endAt: now + wait + dur, seed: Math.floor(Math.random() * 9999) };
      headerTears[unitId] = slot;
    }
    if (now > slot.endAt) {
      const wait = 4800 + Math.floor(Math.random() * 4500);
      const dur = 300 + Math.floor(Math.random() * 240);
      slot.nextStart = now + wait;
      slot.endAt = slot.nextStart + dur;
      slot.seed = (slot.seed + 251) % 9999;
    }
    if (now < slot.nextStart || now > slot.endAt) return;

    const slices = Math.min(3, Math.max(1, Math.floor(rows / 4)));
    for (let s = 0; s < slices; s++) {
      const r0 = hash2(s, 3, slot.seed + frame) % Math.max(1, rows);
      const shift = ((hash2(s, 7, slot.seed + frame) % 2 === 0) ? 1 : -1) * (1 + (hash2(s, 11, frame) % 3));
      const origRow = buf[r0].map(cell => ({ ch: cell.ch, baseCh: cell.baseCh, fg: cell.fg, bg: cell.bg }));
      for (let c = 0; c < cols; c++) {
        const srcC = c - shift;
        if (srcC >= 0 && srcC < cols) {
          buf[r0][c].ch = origRow[srcC].ch;
          buf[r0][c].fg = (c % 5 === 0) ? (shift > 0 ? "#00f0ff" : "#ff0055") : origRow[srcC].fg;
          buf[r0][c].bg = origRow[srcC].bg;
        } else {
          buf[r0][c].ch = CRYPTIC[(c + frame) % CRYPTIC.length];
          buf[r0][c].fg = shift > 0 ? "#ff0055" : "#00f0ff";
        }
      }
    }
  }

  // ANM-046: Victory Banner (victory01) bottom-to-top sparkle sweep + ongoing celebratory twinkle
  function applyVictorySparkle(buf, rows, cols, unitId, now, frame) {
    if (!victorySweep[unitId]) {
      victorySweep[unitId] = { startedAt: now };
    }
    const elapsed = now - victorySweep[unitId].startedAt;
    const sweepDur = 1100;
    const palette = ["#00ff9d", "#fcee0a", "#00f0ff", "#ffffff"];

    if (elapsed <= sweepDur) {
      const p = elapsed / sweepDur;
      const sweepRow = Math.floor((1 - p) * (rows + 3)) - 1;
      for (let r = 0; r < rows; r++) {
        const dist = Math.abs(r - sweepRow);
        if (dist <= 2) {
          for (let c = 0; c < cols; c++) {
            if (dist === 0 || hash2(r, c, frame) < 420) {
              buf[r][c].ch = SPARKLE_GLYPHS[(r + c + frame) % SPARKLE_GLYPHS.length];
              buf[r][c].fg = palette[(c + frame) % palette.length];
            }
          }
        }
      }
    } else {
      // Subtle celebratory sparkle shimmer after sweep completes
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (hash2(r, c, frame) < 34) {
            buf[r][c].ch = SPARKLE_GLYPHS[(r + c + frame) % SPARKLE_GLYPHS.length];
            buf[r][c].fg = palette[(r + c + frame) % 3];
          }
        }
      }
    }
  }

  // ANM-066: Idempotent Bayer 4x4 Boot Dissolve
  function applyBootDissolve(buf, rows, cols, progress) {
    const p = Math.max(0, Math.min(1, progress));
    if (p >= 0.999) return;
    const threshold = p * 16;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (BAYER4[r & 3][c & 3] >= threshold) {
          buf[r][c].ch = " ";
          buf[r][c].bg = null;
        }
      }
    }
  }

  function applyPatternToBuffer(buf, rows, cols, pattern, p, frame, seed) {
    const topTwoThirds = Math.max(1, Math.ceil(rows * 0.67));
    const midR = rows / 2;
    const midC = cols / 2;
    const maxDist = Math.hypot(midR, midC) || 1;

    // 1. BURN & OVERHEAT: bottom-to-top clustered flame / heat-shimmer on top 2/3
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
      if (frame % 2 !== 0) return;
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

    // 11. BAIT (Aligned): magenta/amber lock-on crosshair sweep (<, +, >, *)
    if (pattern === "bait") {
      const baitGlyphs = ["<", "+", ">", "*"];
      const radius = Math.max(2, Math.floor((1 - Math.abs(0.5 - p) * 1.4) * Math.min(rows, cols / 2)));
      const cr = Math.floor(midR), cc = Math.floor(midC);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const d = Math.hypot((r - midR) * 1.8, c - midC);
          const onCross = (r === cr && Math.abs(c - cc) <= radius) || (c === cc && Math.abs(r - cr) <= Math.ceil(radius / 2));
          if (Math.abs(d - radius) < 1.3 || onCross) {
            buf[r][c].ch = baitGlyphs[(r + c + frame) % baitGlyphs.length];
            buf[r][c].fg = (frame + r + c) % 2 === 0 ? "#ff00cc" : "#ffaa00";
          }
        }
      }
      return;
    }

    // 12. SONIC SHOCK (Aligned): inward corner-bracket compression & soundwave collapse (>, [, *, ], <, /)
    if (pattern === "sonic_shock") {
      const insetR = Math.floor(p * (rows * 0.36));
      const insetC = Math.floor(p * (cols * 0.36));
      const top = insetR, bot = Math.max(top, rows - 1 - insetR);
      const left = insetC, right = Math.max(left, cols - 1 - insetC);
      for (let c = left; c <= right; c++) {
        if (c - left < 5 || right - c < 5) {
          buf[top][c].ch = (c % 2 === 0) ? ">" : "<"; buf[top][c].fg = "#00f0ff";
          buf[bot][c].ch = (c % 2 === 0) ? "<" : "/"; buf[bot][c].fg = "#ffaa00";
        }
      }
      for (let r = top; r <= bot; r++) {
        if (r - top < 3 || bot - r < 3) {
          buf[r][left].ch = "["; buf[r][left].fg = "#ffaa00";
          buf[r][right].ch = "]"; buf[r][right].fg = "#00f0ff";
        }
      }
      const cr = Math.floor(midR), cc = Math.floor(midC);
      buf[cr][cc].ch = "*"; buf[cr][cc].fg = "#00f0ff";
      if (cc + 1 < cols) { buf[cr][cc + 1].ch = "/"; buf[cr][cc + 1].fg = "#ffaa00"; }
      return;
    }

    // 13. MEMORY WIPE (Aligned): inward soundwave collapse with spiral & blank-space erasure (@, ~, ░, ))
    if (pattern === "memory_wipe") {
      const ring = (1 - p) * maxDist;
      const g = ["@", "~", "░", ")"];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const d = Math.hypot((r - midR) * 1.8, c - midC);
          if (Math.abs(d - ring) < 2.2) {
            buf[r][c].ch = g[(r + c + frame) % g.length];
            buf[r][c].fg = (r + c) % 2 === 0 ? "#b829ff" : "#94a3b8";
          } else if (d > ring && hash2(r, c, frame + seed) < 380) {
            // Blank-space erasure behind the collapsing wave
            buf[r][c].ch = " ";
            buf[r][c].bg = null;
          }
        }
      }
      return;
    }

    // 14. REQUEST BACKUP (Aligned): top-to-bottom scanline wipe & pulsing radio signal (=, |, ), ~, *)
    if (pattern === "request_backup") {
      const scanR = Math.floor(p * rows);
      const g = ["=", "|", ")", "~", "*"];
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

    // 15. DETONATE GRENADE (Aligned): blinking explosive timer -> fiery orange/red/yellow radial shrapnel burst
    if (pattern === "detonate") {
      const blastColors = ["#fcee0a", "#ff6a00", "#ff1e00"];
      const cr = Math.floor(midR), cc = Math.floor(midC);
      if (p < 0.25) {
        // Blinking explosive timer phase at center
        const blinkOn = (frame % 2 === 0);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const r = cr + dr, c = cc + dc;
            if (r >= 0 && r < rows && c >= 0 && c < cols) {
              buf[r][c].ch = blinkOn ? "!" : "#";
              buf[r][c].fg = blinkOn ? "#fcee0a" : "#ff1e00";
            }
          }
        }
        return;
      }
      const bp = (p - 0.25) / 0.75;
      const blastR = bp * maxDist * 1.25;
      const shrapnel = ["*", "#", "+", "!"];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const d = Math.hypot((r - midR) * 1.8, c - midC);
          if (d <= blastR && Math.abs(d - blastR) < 5.0 && hash2(r, c, frame) < 680) {
            buf[r][c].ch = shrapnel[(r + c + frame) % shrapnel.length];
            const ratio = d / Math.max(1, blastR);
            buf[r][c].fg = ratio < 0.5 ? blastColors[0] : (ratio < 0.8 ? blastColors[1] : blastColors[2]);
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
      return;
    }

    // 18. ANM-049 BELT ITEM ACTIVATION FX (item_heal / item_boost / item_ram)
    if (pattern === "item_heal" || pattern === "item_boost" || pattern === "item_ram") {
      const waveR = Math.floor((1 - p) * (rows + 3)) - 1;
      const g = pattern === "item_heal"
        ? ["+", "*", "·", "✦"]
        : (pattern === "item_boost" ? ["^", "▲", "!", "*"] : ["0", "1", "⚡", "▓"]);
      const c1 = pattern === "item_heal" ? "#00ff9d" : (pattern === "item_boost" ? "#fcee0a" : "#00f0ff");
      const c2 = pattern === "item_heal" ? "#ffffff" : (pattern === "item_boost" ? "#ffaa00" : "#ffffff");
      for (let r = 0; r < rows; r++) {
        const dist = Math.abs(r - waveR);
        if (dist <= 2) {
          for (let c = 0; c < cols; c++) {
            if (hash2(r, c, frame) < (dist === 0 ? 640 : 320)) {
              buf[r][c].ch = g[(r + c + frame) % g.length];
              buf[r][c].fg = (dist === 0 && (c + frame) % 2 === 0) ? c2 : c1;
            }
          }
        }
      }
      return;
    }

    // 19. ANM-068 ENEMY ACTION TELEGRAPHS (enemy_armor / enemy_heal / enemy_buff / enemy_daemon)
    if (pattern === "enemy_armor") {
      // Steel-cyan plating border + center hex-lock sweep
      const bandC = Math.floor(p * cols);
      const g = ["[", "#", "]", "═", "▓"];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isEdge = (r === 0 || r === rows - 1 || c <= 1 || c >= cols - 2);
          const onSweep = Math.abs(c - bandC) <= 2 && buf[r][c].baseCh !== " ";
          if ((isEdge && hash2(r, c, frame) < 620) || (onSweep && hash2(r, c, frame) < 520)) {
            buf[r][c].ch = g[(r + c + frame) % g.length];
            buf[r][c].fg = (c % 2 === 0) ? "#38bdf8" : "#e0f2fe";
          }
        }
      }
      return;
    }

    if (pattern === "enemy_heal") {
      // Rising green repair crosses across sprite
      const waveR = Math.floor((1 - p) * (rows + 2));
      const g = ["+", "~", "*", "°"];
      for (let r = 0; r < rows; r++) {
        if (Math.abs(r - waveR) <= 2) {
          for (let c = 0; c < cols; c++) {
            if (buf[r][c].baseCh !== " " && hash2(r, c, frame + seed) < 420) {
              buf[r][c].ch = g[(r + c + frame) % g.length];
              buf[r][c].fg = (r + frame) % 2 === 0 ? "#00ff9d" : "#a7f3d0";
            }
          }
        }
      }
      return;
    }

    if (pattern === "enemy_buff") {
      // Amber / orange rising chevron power surge
      const waveR = Math.floor((1 - p) * (rows + 2));
      const g = ["▲", "^", "!", "▓"];
      for (let r = 0; r < rows; r++) {
        if (Math.abs(r - waveR) <= 2) {
          for (let c = 0; c < cols; c++) {
            if (buf[r][c].baseCh !== " " && hash2(r, c, frame + seed) < 460) {
              buf[r][c].ch = g[(r + c + frame) % g.length];
              buf[r][c].fg = (c + frame) % 2 === 0 ? "#ffaa00" : "#fcee0a";
            }
          }
        }
      }
      return;
    }

    if (pattern === "enemy_daemon") {
      // Crimson / magenta horizontal hostile daemon broadcast lines
      const scanR = Math.floor(p * rows);
      const g = [">", "░", "▒", "×", "!"];
      for (let dr = -1; dr <= 1; dr++) {
        const r = scanR + dr;
        if (r < 0 || r >= rows) continue;
        for (let c = 0; c < cols; c++) {
          if (hash2(r, c, frame) < 620) {
            buf[r][c].ch = g[(c + frame) % g.length];
            buf[r][c].fg = dr === 0 ? "#ff0055" : "#ff4dff";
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

  // Composite ALL active status loops + cast bursts + header/victory effects onto a fresh buffer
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

    // A. Stack ALL active looping status effects (each on its own 4-7s -> 0.55-1.0s schedule)
    const keys = Object.keys(statusObj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!statusObj[k]) continue;
      const meta = (window.STATUS_EFFECTS && window.STATUS_EFFECTS[k]) || null;
      if (!meta || meta.mode === "oneshot") continue;
      const lp = getLoopProgress(unitId, k, now);
      if (lp.active) {
        applyPatternToBuffer(buf, grid.rows, grid.cols, meta.pattern, lp.progress, frame, lp.seed);
        if (meta.cryptic) anyCryptic = true;
      }
    }

    // B. Stack any active initial cast bursts (Quick Hacks, Belt Items, Enemy Actions, FX Lab)
    if (castBursts[unitId] && castBursts[unitId].length) {
      castBursts[unitId] = castBursts[unitId].filter(b => (now - b.startedAt) <= b.duration);
      for (let i = 0; i < castBursts[unitId].length; i++) {
        const b = castBursts[unitId][i];
        const p = Math.min(1, Math.max(0, (now - b.startedAt) / b.duration));
        applyPatternToBuffer(buf, grid.rows, grid.cols, b.pattern, p, frame, 42 + i * 19);
        if (b.cryptic) anyCryptic = true;
      }
    }

    // C. Victory Banner Sparkle Sweep (ANM-046)
    if (o.victorySparkle) {
      applyVictorySparkle(buf, grid.rows, grid.cols, unitId, now, frame);
    }

    // D. Header Glitch Tear (periodic or manual triggerHeaderTear)
    if (o.headerGlitchTear) {
      applyHeaderGlitchTear(buf, grid.rows, grid.cols, unitId, now, frame);
    }

    // E. Default cryptic sprite glitch layer
    if (isDead) {
      applyCrypticLayer(buf, grid.rows, grid.cols, frame, 260, "#ff0055");
    } else if (anyCryptic) {
      applyCrypticLayer(buf, grid.rows, grid.cols, frame, 38, null);
    }

    // F. Bayer 4x4 Title Boot Dissolve (ANM-066)
    if (typeof o.bootDissolve === "number" && o.bootDissolve < 1) {
      applyBootDissolve(buf, grid.rows, grid.cols, o.bootDissolve);
    }

    return { buf: buf, frame: frame };
  }

  return {
    triggerCast: triggerCast,
    triggerHeaderTear: triggerHeaderTear,
    clearUnit: clearUnit,
    composeFrame: composeFrame
  };
})();
