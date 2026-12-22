// ============================================================================
// NIGHT CITY SLAY // CUSTOM ANIMATION RUNTIME PLAYER (src/anim_player.js)
// Shared by BOTH the playable Game (index.html) and Studio (studio/index.html).
//
// Capabilities:
//  1. Plays Mode A (Procedural Multi-Layer) & Mode B (Keyframe Flipbook)
//     animations authored in the Studio Animation Creator.
//  2. Loads custom banks from data/custom_anims.json and listens to the
//     localStorage Live Bridge (`ncs_anim_live_bridge`) for instant in-game test.
//  3. Safely wraps `SpriteAnim.composeFrame` so `o.shaders` (CellShaders),
//     `ActionOverlays.compositeOntoBuffer`, and `AnimPlayer` custom layers
//     composite cleanly in exact layer order in both Game and Studio.
//  4. Provides `bakeProceduralToFrames()` so procedural recipes can be baked
//     into editable cell-grid keyframes inside the Animation Creator.
// ============================================================================
window.AnimPlayer = (function () {
  const ANIM_BRIDGE_KEY = "ncs_anim_live_bridge";
  const DEFAULT_COLORS = ["#00F0FF", "#FCEE0A", "#FF0055"];

  const registry = {};        // animId -> normalized animation definition
  const activePlays = {};     // unitId -> [{ animId, anim, startedAt, durationMs, loop, loopNextAt, seed }]
  const loopTimers = {};      // unitId:animId -> { nextStart, endAt, seed }

  // --------------------------------------------------------------------------
  // UTILITIES
  // --------------------------------------------------------------------------
  function clamp(v, lo, hi) {
    const n = Number(v);
    if (Number.isNaN(n)) return lo;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function hash2(r, c, s) {
    let n = (Math.imul(r | 0, 374761393) + Math.imul(c | 0, 668265263) + Math.imul((s | 0) + 13, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) % 1000;
  }

  function hasVisibleBg(bg) {
    return !!(bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)");
  }

  function cloneAnim(def) {
    return JSON.parse(JSON.stringify(def));
  }

  function normalizeLayer(raw, idx) {
    const l = raw || {};
    return {
      id: l.id || ("layer_" + (idx + 1)),
      name: l.name || ("Layer " + (idx + 1)),
      enabled: l.enabled !== false,
      motion: l.motion || "sweep_up",
      zone: l.zone || "full",
      glyphs: typeof l.glyphs === "string" ? l.glyphs : "✦*+°·",
      tintOnly: !!l.tintOnly,
      blendBg: !!l.blendBg,
      colors: Array.isArray(l.colors) && l.colors.length ? l.colors.slice() : DEFAULT_COLORS.slice(),
      colorMode: l.colorMode || "band_v", // band_v | cycle | progress | random
      density: clamp(l.density == null ? 65 : l.density, 1, 100),
      thickness: clamp(l.thickness == null ? 2 : l.thickness, 1, 8),
      fadeIn: clamp(l.fadeIn == null ? 0.1 : l.fadeIn, 0, 0.5),
      fadeOut: clamp(l.fadeOut == null ? 0.15 : l.fadeOut, 0, 0.5),
      seed: Math.max(1, Math.round(Number(l.seed) || (42 + idx * 17))),
      shaderMode: l.shaderMode || "rust",
      overlayCategory: l.overlayCategory || "impact"
    };
  }

  function normalizeAnimation(def) {
    if (!def || typeof def !== "object") return null;
    const type = def.type === "keyframe" ? "keyframe" : "procedural";
    const id = String(def.id || ("custom_" + Date.now())).trim();
    const out = {
      id: id,
      anmCode: def.anmCode || "ANM-CUSTOM",
      name: def.name || id,
      category: def.category || "Custom",
      status: def.status || "Custom",
      target: def.target || "80x22",
      type: type,
      mode: def.mode || "oneshot", // oneshot | loop | continuous
      durationMs: clamp(def.durationMs == null ? 900 : def.durationMs, 100, 10000),
      loopMinMs: clamp(def.loopMinMs == null ? 4000 : def.loopMinMs, 500, 20000),
      loopMaxMs: clamp(def.loopMaxMs == null ? 7000 : def.loopMaxMs, 500, 30000),
      fps: clamp(def.fps == null ? 10 : def.fps, 2, 30),
      sfxCue: def.sfxCue || "",
      screenShake: !!def.screenShake,
      screenFlash: !!def.screenFlash,
      notes: def.notes || "",
      layers: [],
      frames: []
    };

    if (Array.isArray(def.layers)) {
      out.layers = def.layers.slice(0, 6).map(normalizeLayer);
    }
    if (Array.isArray(def.frames)) {
      out.frames = def.frames.map(f => ({
        durationMs: clamp(f && f.durationMs != null ? f.durationMs : 120, 40, 4000),
        cols: (f && f.cols) || 80,
        rows: (f && f.rows) || 22,
        cells: Array.isArray(f && f.cells) ? f.cells : null,
        ops: Array.isArray(f && f.ops) ? f.ops : null
      }));
    }
    return out;
  }

  // --------------------------------------------------------------------------
  // REGISTRY & BANK LOADING
  // --------------------------------------------------------------------------
  function register(def) {
    const norm = normalizeAnimation(def);
    if (!norm) return null;
    registry[norm.id] = norm;
    return norm;
  }

  function registerBank(payload) {
    if (!payload) return 0;
    const list = Array.isArray(payload)
      ? payload
      : (Array.isArray(payload.animations) ? payload.animations : []);
    let count = 0;
    for (let i = 0; i < list.length; i++) {
      if (register(list[i])) count++;
    }
    return count;
  }

  function unregister(id) {
    delete registry[id];
  }

  function get(id) {
    return registry[id] || null;
  }

  function list() {
    return Object.keys(registry).map(k => registry[k]);
  }

  async function loadBank(url) {
    const targetUrl = url || "./data/custom_anims.json";
    try {
      const res = await fetch(targetUrl);
      if (!res.ok) return 0;
      const json = await res.json();
      return registerBank(json);
    } catch (_) {
      return 0;
    }
  }

  // --------------------------------------------------------------------------
  // ZONE, COLOR & PROCEDURAL LAYER COMPOSITOR (MODE A)
  // --------------------------------------------------------------------------
  function inZone(r, c, rows, cols, zone, cell) {
    const baseOpaque = (cell.baseCh != null ? cell.baseCh : cell.ch) !== " " || hasVisibleBg(cell.bg);
    switch (zone) {
      case "opaque_only": return baseOpaque;
      case "top_2_3":     return r < Math.max(1, Math.ceil(rows * 0.67));
      case "bottom_1_3":  return r >= Math.floor(rows * 0.67);
      case "center":      return r >= Math.floor(rows * 0.18) && r < Math.ceil(rows * 0.82) && c >= Math.floor(cols * 0.18) && c < Math.ceil(cols * 0.82);
      case "border":      return r <= 1 || r >= rows - 2 || c <= 2 || c >= cols - 3;
      case "full":
      default:            return true;
    }
  }

  function pickColor(layer, r, c, rows, cols, p, frame) {
    const colors = (layer.colors && layer.colors.length) ? layer.colors : DEFAULT_COLORS;
    if (colors.length === 1) return colors[0];
    if (layer.colorMode === "cycle") {
      return colors[Math.abs(r + c + frame) % colors.length];
    }
    if (layer.colorMode === "progress") {
      return colors[Math.min(colors.length - 1, Math.floor(clamp(p, 0, 0.999) * colors.length))];
    }
    if (layer.colorMode === "random") {
      return colors[hash2(r, c, frame + layer.seed) % colors.length];
    }
    // band_v: vertical top -> mid -> bottom band mapping
    const ratio = r / Math.max(1, rows - 1);
    return colors[Math.min(colors.length - 1, Math.floor(ratio * colors.length))];
  }

  function pickGlyph(layer, r, c, frame, idxBoost) {
    const str = layer.glyphs || "";
    if (!str.length) return null;
    // Handle surrogate pairs / emoji safely
    const chars = Array.from(str);
    return chars[Math.abs(r + c + frame + (idxBoost || 0)) % chars.length];
  }

  function computeEnvelope(p, fadeIn, fadeOut) {
    let env = 1;
    if (fadeIn > 0.001 && p < fadeIn) env = Math.min(env, p / fadeIn);
    if (fadeOut > 0.001 && p > (1 - fadeOut)) env = Math.min(env, (1 - p) / fadeOut);
    return clamp(env, 0, 1);
  }

  function paintCell(cell, glyph, color, layer) {
    if (layer.tintOnly || !glyph) {
      cell.fg = color;
      if (layer.blendBg && hasVisibleBg(cell.bg)) cell.bg = color;
    } else {
      cell.ch = glyph;
      cell.fg = color;
      if (layer.blendBg && hasVisibleBg(cell.bg)) cell.bg = color;
    }
  }

  function applyProceduralLayer(buf, rows, cols, layer, p, frame) {
    if (!layer || !layer.enabled) return;
    const env = computeEnvelope(p, layer.fadeIn, layer.fadeOut);
    if (env <= 0.02) return;

    const effDensity = Math.round(clamp(layer.density, 1, 100) * env * 10); // 0..1000 scale
    const thick = Math.max(1, Math.round(layer.thickness || 2));
    const seed = layer.seed || 42;
    const motion = layer.motion || "sweep_up";

    // Weathering shader pass (CellShaders)
    if (motion === "weathering") {
      if (window.CellShaders && typeof window.CellShaders.applyWeathering === "function") {
        const intensity = clamp((layer.density / 100) * env, 0, 1);
        const drift = {
          x: Math.round(p * 12),
          y: Math.round(p * 6),
          seedOffset: frame % 9
        };
        window.CellShaders.applyWeathering(buf, rows, cols, layer.shaderMode || "rust", intensity, seed, drift);
      }
      return;
    }

    // Glitch Tear pass (CellShaders or fallback row shift)
    if (motion === "glitch_tear") {
      const intensity = clamp((layer.density / 100) * env, 0, 1);
      if (window.CellShaders && typeof window.CellShaders.applyGlitchTear === "function") {
        window.CellShaders.applyGlitchTear(buf, rows, cols, intensity, seed + frame * 7);
      } else {
        const slices = Math.max(1, Math.min(rows, thick));
        for (let s = 0; s < slices; s++) {
          const r0 = hash2(s, 3, seed + frame) % rows;
          const shift = ((hash2(s, 9, seed + frame) % 2 === 0) ? 1 : -1) * Math.max(1, Math.round(cols * 0.08 * intensity));
          const orig = buf[r0].map(c => ({ ch: c.ch, fg: c.fg, bg: c.bg }));
          for (let c = 0; c < cols; c++) {
            const sc = clamp(c - shift, 0, cols - 1);
            buf[r0][c].ch = orig[sc].ch;
            buf[r0][c].fg = orig[sc].fg;
            buf[r0][c].bg = orig[sc].bg;
          }
        }
      }
      return;
    }

    // Action Overlay Stamp pass (preview-safe deterministic stamp)
    if (motion === "overlay_stamp") {
      if (window.ActionOverlays && typeof window.ActionOverlays.trigger === "function") {
        // Handled cleanly as transient overlay when triggered live; in deterministic preview/bake
        // we render a crisp reticle impact burst if no live overlay buffer is active
        const cr = Math.floor(rows / 2);
        const cc = Math.floor(cols / 2);
        const rad = Math.max(2, Math.round((0.4 + p * 0.6) * Math.min(rows * 0.6, cols * 0.25)));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (!inZone(r, c, rows, cols, layer.zone, buf[r][c])) continue;
            const d = Math.hypot((r - cr) * 1.8, c - cc);
            if (d <= rad && Math.abs(d - rad) <= thick && hash2(r, c, frame + seed) < effDensity) {
              paintCell(buf[r][c], pickGlyph(layer, r, c, frame, 0), pickColor(layer, r, c, rows, cols, p, frame), layer);
            }
          }
        }
      }
      return;
    }

    const midR = rows / 2;
    const midC = cols / 2;
    const maxDist = Math.hypot(midR * 1.8, midC) || 1;

    // 1. SWEEP UP / DOWN
    if (motion === "sweep_up" || motion === "sweep_down") {
      const waveR = motion === "sweep_up"
        ? Math.floor((1 - p) * (rows + thick * 2)) - thick
        : Math.floor(p * (rows + thick * 2)) - thick;
      for (let r = 0; r < rows; r++) {
        const dist = Math.abs(r - waveR);
        if (dist > thick) continue;
        const falloff = dist === 0 ? 1 : (1 - dist / (thick + 1));
        for (let c = 0; c < cols; c++) {
          if (!inZone(r, c, rows, cols, layer.zone, buf[r][c])) continue;
          if (hash2(r, c, frame + seed) < effDensity * falloff) {
            paintCell(buf[r][c], pickGlyph(layer, r, c, frame, dist), pickColor(layer, r, c, rows, cols, p, frame), layer);
          }
        }
      }
      return;
    }

    // 2. SWEEP RIGHT / LEFT
    if (motion === "sweep_right" || motion === "sweep_left") {
      const waveC = motion === "sweep_right"
        ? Math.floor(p * (cols + thick * 2)) - thick
        : Math.floor((1 - p) * (cols + thick * 2)) - thick;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dist = Math.abs(c - waveC);
          if (dist > thick) continue;
          if (!inZone(r, c, rows, cols, layer.zone, buf[r][c])) continue;
          const falloff = dist === 0 ? 1 : (1 - dist / (thick + 1));
          if (hash2(r, c, frame + seed) < effDensity * falloff) {
            paintCell(buf[r][c], pickGlyph(layer, r, c, frame, dist), pickColor(layer, r, c, rows, cols, p, frame), layer);
          }
        }
      }
      return;
    }

    // 3. SWEEP DIAGONAL
    if (motion === "sweep_diag") {
      const span = cols + rows * 2;
      const front = p * (span + thick * 4) - thick * 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const coord = c + r * 2;
          const dist = Math.abs(coord - front);
          if (dist > thick * 1.8) continue;
          if (!inZone(r, c, rows, cols, layer.zone, buf[r][c])) continue;
          if (hash2(r, c, frame + seed) < effDensity) {
            paintCell(buf[r][c], pickGlyph(layer, r, c, frame, 0), pickColor(layer, r, c, rows, cols, p, frame), layer);
          }
        }
      }
      return;
    }

    // 4. RADIAL PULSE OUT / IN
    if (motion === "radial_out" || motion === "radial_in") {
      const ringR = (motion === "radial_out" ? p : (1 - p)) * maxDist;
      const band = Math.max(1.5, thick * 1.4);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (!inZone(r, c, rows, cols, layer.zone, buf[r][c])) continue;
          const d = Math.hypot((r - midR) * 1.8, c - midC);
          if (Math.abs(d - ringR) <= band && hash2(r, c, frame + seed) < effDensity) {
            paintCell(buf[r][c], pickGlyph(layer, r, c, frame, 0), pickColor(layer, r, c, rows, cols, p, frame), layer);
          }
        }
      }
      return;
    }

    // 5. DRIP / CASCADE (falling columns with tail)
    if (motion === "drip") {
      const colCount = Math.max(3, Math.round((cols * clamp(layer.density, 5, 100)) / 360));
      const trailLen = Math.max(2, thick * 2);
      for (let k = 0; k < colCount; k++) {
        const c = hash2(k, 5, seed) % cols;
        const offset = (hash2(k, 17, seed) / 1000) * 0.45;
        const headR = Math.floor(((p + offset) % 1.15) * (rows + trailLen));
        for (let t = 0; t < trailLen; t++) {
          const r = headR - t;
          if (r < 0 || r >= rows) continue;
          if (!inZone(r, c, rows, cols, layer.zone, buf[r][c])) continue;
          paintCell(buf[r][c], pickGlyph(layer, r, c, frame, t), pickColor(layer, r, c, rows, cols, t / trailLen, frame), layer);
        }
      }
      return;
    }

    // 6. JAGGED BOLT / ARC
    if (motion === "bolt") {
      const bolts = Math.max(1, Math.min(6, thick));
      for (let b = 0; b < bolts; b++) {
        let c = Math.floor(((seed + b * 23 + frame * 5) % Math.max(1, cols - 4)) + 2);
        for (let r = 0; r < rows; r++) {
          c = clamp(c + ((hash2(r, b, frame + seed) % 3) - 1), 0, cols - 1);
          for (let dx = -1; dx <= 1; dx++) {
            const cc = c + dx;
            if (cc < 0 || cc >= cols) continue;
            if (dx !== 0 && hash2(r, cc, frame + seed) > effDensity * 0.45) continue;
            if (!inZone(r, cc, rows, cols, layer.zone, buf[r][cc])) continue;
            const colr = (dx === 0) ? (layer.colors[0] || "#FFFFFF") : pickColor(layer, r, cc, rows, cols, p, frame);
            paintCell(buf[r][cc], pickGlyph(layer, r, cc, frame, b), colr, layer);
          }
        }
      }
      return;
    }

    // 7. PERIMETER / AURA
    if (motion === "perimeter") {
      const padR = Math.min(thick, Math.floor(rows / 3));
      const padC = Math.min(thick * 2, Math.floor(cols / 3));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isEdge = r < padR || r >= rows - padR || c < padC || c >= cols - padC;
          if (!isEdge) continue;
          if (!inZone(r, c, rows, cols, layer.zone, buf[r][c])) continue;
          if (hash2(r, c, frame + seed) < effDensity) {
            paintCell(buf[r][c], pickGlyph(layer, r, c, frame, 0), pickColor(layer, r, c, rows, cols, p, frame), layer);
          }
        }
      }
      return;
    }

    // 8. STROBE BLOCKS
    if (motion === "strobe_blocks") {
      const blocks = Math.max(2, Math.round((layer.density / 100) * 10));
      for (let k = 0; k < blocks; k++) {
        const bh = Math.max(1, Math.min(rows, thick));
        const bw = Math.max(2, Math.min(cols, thick * 3));
        const r0 = hash2(k, 1, frame + seed) % Math.max(1, rows - bh + 1);
        const c0 = hash2(k, 2, frame + seed) % Math.max(1, cols - bw + 1);
        const colr = pickColor(layer, r0, c0, rows, cols, p, frame + k);
        for (let r = r0; r < Math.min(rows, r0 + bh); r++) {
          for (let c = c0; c < Math.min(cols, c0 + bw); c++) {
            if (!inZone(r, c, rows, cols, layer.zone, buf[r][c])) continue;
            paintCell(buf[r][c], pickGlyph(layer, r, c, frame, k), colr, layer);
          }
        }
      }
      return;
    }

    // 9. SCATTER / SPARKLE (default fallback)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!inZone(r, c, rows, cols, layer.zone, buf[r][c])) continue;
        if (hash2(r, c, frame + seed) < effDensity * 0.45) {
          paintCell(buf[r][c], pickGlyph(layer, r, c, frame, 0), pickColor(layer, r, c, rows, cols, p, frame), layer);
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // KEYFRAME FLIPBOOK COMPOSITOR (MODE B)
  // --------------------------------------------------------------------------
  function getKeyframeAtProgress(anim, elapsedMs, forcedIdx) {
    const frames = anim.frames || [];
    if (!frames.length) return null;
    if (typeof forcedIdx === "number" && forcedIdx >= 0) {
      return frames[forcedIdx % frames.length];
    }
    let total = 0;
    for (let i = 0; i < frames.length; i++) total += Math.max(40, frames[i].durationMs || 120);
    const t = total > 0 ? (elapsedMs % total) : 0;
    let acc = 0;
    for (let i = 0; i < frames.length; i++) {
      acc += Math.max(40, frames[i].durationMs || 120);
      if (t <= acc) return frames[i];
    }
    return frames[frames.length - 1];
  }

  function applyKeyframeToBuffer(buf, rows, cols, frameObj) {
    if (!frameObj) return;
    const fRows = frameObj.rows || rows;
    const fCols = frameObj.cols || cols;
    const offR = Math.floor((rows - fRows) / 2);
    const offC = Math.floor((cols - fCols) / 2);

    // Sparse ops format (compact)
    if (Array.isArray(frameObj.ops)) {
      for (let i = 0; i < frameObj.ops.length; i++) {
        const op = frameObj.ops[i];
        const dr = offR + op.r;
        const dc = offC + op.c;
        if (dr < 0 || dr >= rows || dc < 0 || dc >= cols) continue;
        if (op.ch != null) buf[dr][dc].ch = op.ch;
        if (op.fg != null) buf[dr][dc].fg = op.fg;
        if (op.bg !== undefined) buf[dr][dc].bg = op.bg;
      }
      return;
    }

    // Dense 2D cells format
    if (Array.isArray(frameObj.cells)) {
      for (let r = 0; r < frameObj.cells.length; r++) {
        const dr = offR + r;
        if (dr < 0 || dr >= rows) continue;
        const row = frameObj.cells[r];
        if (!Array.isArray(row)) continue;
        for (let c = 0; c < row.length; c++) {
          const dc = offC + c;
          if (dc < 0 || dc >= cols) continue;
          const cell = row[c];
          if (!cell) continue;
          const bgVis = hasVisibleBg(cell.bg);
          if ((!cell.ch || cell.ch === " ") && !bgVis) continue;
          buf[dr][dc].ch = cell.ch || " ";
          if (cell.fg) buf[dr][dc].fg = cell.fg;
          if (bgVis) buf[dr][dc].bg = cell.bg;
        }
      }
    }
  }

  function applyAnimationToBuffer(buf, rows, cols, anim, p, elapsedMs, forcedFrameIdx) {
    if (!anim) return;
    const fps = clamp(anim.fps || 10, 2, 30);
    const frame = Math.floor((elapsedMs || (p * (anim.durationMs || 900))) / Math.max(25, Math.round(1000 / fps)));

    if (anim.type === "keyframe") {
      const kf = getKeyframeAtProgress(anim, elapsedMs || (p * (anim.durationMs || 900)), forcedFrameIdx);
      applyKeyframeToBuffer(buf, rows, cols, kf);
      return;
    }

    const layers = anim.layers || [];
    for (let i = 0; i < layers.length; i++) {
      applyProceduralLayer(buf, rows, cols, layers[i], clamp(p, 0, 1), frame);
    }
  }

  // --------------------------------------------------------------------------
  // PLAYBACK TRIGGERS & SCHEDULED LOOPS
  // --------------------------------------------------------------------------
  function trigger(unitId, animOrId, opts) {
    const anim = typeof animOrId === "string" ? registry[animOrId] : normalizeAnimation(animOrId);
    if (!unitId || !anim) return false;
    const o = opts || {};
    const now = performance.now();

    let totalDur = o.durationMs || anim.durationMs || 900;
    if (anim.type === "keyframe" && anim.frames && anim.frames.length) {
      totalDur = anim.frames.reduce((sum, f) => sum + Math.max(40, f.durationMs || 120), 0);
    }

    if (!activePlays[unitId]) activePlays[unitId] = [];
    activePlays[unitId].push({
      animId: anim.id,
      anim: anim,
      startedAt: now,
      durationMs: totalDur,
      mode: o.mode || anim.mode || "oneshot"
    });

    if (anim.sfxCue && window.GameAudio && typeof window.GameAudio.playCue === "function" && o.playSfx !== false) {
      window.GameAudio.playCue(anim.sfxCue);
    }
    return true;
  }

  function stopUnit(unitId) {
    delete activePlays[unitId];
    Object.keys(loopTimers).forEach(k => {
      if (k.indexOf(unitId + ":") === 0) delete loopTimers[k];
    });
  }

  function compositeActivePlays(buf, rows, cols, unitId, now, opts) {
    const o = opts || {};

    // Direct studio preview override (supports scrubbing, pausing & stepping)
    if (o.previewAnim) {
      const anim = normalizeAnimation(o.previewAnim);
      const p = typeof o.previewProgress === "number"
        ? clamp(o.previewProgress, 0, 1)
        : ((now % Math.max(100, anim.durationMs)) / Math.max(100, anim.durationMs));
      const elapsed = typeof o.previewElapsedMs === "number" ? o.previewElapsedMs : (p * anim.durationMs);
      applyAnimationToBuffer(buf, rows, cols, anim, p, elapsed, o.previewFrameIdx);
    }

    // Stacked preview animations (used by Animation Gallery stacker)
    if (Array.isArray(o.extraCustomAnims)) {
      for (let i = 0; i < o.extraCustomAnims.length; i++) {
        const raw = o.extraCustomAnims[i];
        const anim = typeof raw === "string" ? registry[raw] : normalizeAnimation(raw);
        if (!anim) continue;
        const dur = Math.max(150, anim.durationMs || 900);
        const p = (now % dur) / dur;
        applyAnimationToBuffer(buf, rows, cols, anim, p, now % dur);
      }
    }

    // Live triggered animations on unitId
    const plays = activePlays[unitId];
    if (!plays || !plays.length) return;

    const kept = [];
    for (let i = 0; i < plays.length; i++) {
      const item = plays[i];
      const elapsed = now - item.startedAt;
      if (item.mode === "continuous") {
        const p = (elapsed % item.durationMs) / Math.max(1, item.durationMs);
        applyAnimationToBuffer(buf, rows, cols, item.anim, p, elapsed);
        kept.push(item);
      } else if (item.mode === "loop") {
        const key = unitId + ":" + item.animId;
        let slot = loopTimers[key];
        if (!slot) {
          slot = { nextStart: item.startedAt, endAt: item.startedAt + item.durationMs };
          loopTimers[key] = slot;
        }
        if (now > slot.endAt) {
          const minW = item.anim.loopMinMs || 4000;
          const maxW = item.anim.loopMaxMs || 7000;
          const wait = minW + Math.floor(Math.random() * Math.max(1, maxW - minW));
          slot.nextStart = now + wait;
          slot.endAt = slot.nextStart + item.durationMs;
        }
        if (now >= slot.nextStart && now <= slot.endAt) {
          const p = (now - slot.nextStart) / Math.max(1, item.durationMs);
          applyAnimationToBuffer(buf, rows, cols, item.anim, p, now - slot.nextStart);
        }
        kept.push(item);
      } else {
        // oneshot
        if (elapsed >= 0 && elapsed <= item.durationMs) {
          const p = elapsed / Math.max(1, item.durationMs);
          applyAnimationToBuffer(buf, rows, cols, item.anim, p, elapsed);
          kept.push(item);
        }
      }
    }
    activePlays[unitId] = kept;
  }

  // --------------------------------------------------------------------------
  // BAKE PROCEDURAL -> EDITABLE KEYFRAMES (MODE A -> MODE B BRIDGE)
  // --------------------------------------------------------------------------
  function bakeProceduralToFrames(animDef, baseGrid, frameCount, overlayOnly) {
    const anim = normalizeAnimation(animDef);
    if (!anim) return [];
    const count = clamp(frameCount || 8, 2, 32);
    const cols = (baseGrid && baseGrid.cols) || 80;
    const rows = (baseGrid && baseGrid.rows) || 22;
    const durPerFrame = Math.max(50, Math.round((anim.durationMs || 900) / count));
    const baked = [];

    for (let f = 0; f < count; f++) {
      const p = count === 1 ? 0.5 : f / (count - 1);
      const buf = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
          const src = (baseGrid && baseGrid.cells && baseGrid.cells[r] && baseGrid.cells[r][c])
            ? baseGrid.cells[r][c]
            : { ch: " ", fg: "#E2E8F0", bg: null };
          row.push({ ch: src.ch || " ", baseCh: src.ch || " ", fg: src.fg || "#E2E8F0", bg: src.bg || null });
        }
        buf.push(row);
      }

      applyAnimationToBuffer(buf, rows, cols, anim, p, f * durPerFrame);

      const ops = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const out = buf[r][c];
          const src = (baseGrid && baseGrid.cells && baseGrid.cells[r] && baseGrid.cells[r][c])
            ? baseGrid.cells[r][c]
            : { ch: " ", fg: "#E2E8F0", bg: null };
          const changed = out.ch !== (src.ch || " ") || out.fg !== (src.fg || "#E2E8F0") || (out.bg || null) !== (src.bg || null);
          if (overlayOnly ? changed : (out.ch !== " " || hasVisibleBg(out.bg))) {
            ops.push({ r: r, c: c, ch: out.ch, fg: out.fg, bg: out.bg || null });
          }
        }
      }
      baked.push({ durationMs: durPerFrame, cols: cols, rows: rows, ops: ops });
    }
    return baked;
  }

  // --------------------------------------------------------------------------
  // LIVE BRIDGE (Studio Creator / Gallery -> Playable Game via localStorage)
  // --------------------------------------------------------------------------
  function pushToLiveBridge(slot, animDef) {
    const norm = normalizeAnimation(animDef);
    if (!norm) return false;
    try {
      const payload = {
        slot: slot || "enemy",
        anim: norm,
        triggeredAt: Date.now()
      };
      localStorage.setItem(ANIM_BRIDGE_KEY, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  function consumeLiveBridgePayload(raw) {
    if (!raw) return false;
    try {
      const payload = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!payload || !payload.anim) return false;
      const norm = register(payload.anim);
      if (!norm) return false;

      let unitId = payload.slot || "enemy";
      if (unitId === "enemy" && window.state && Array.isArray(window.state.enemies)) {
        const target = window.state.enemies[window.state.targetIdx] || window.state.enemies[0];
        if (target) unitId = "enemy-" + target.id;
      }
      trigger(unitId, norm.id, { playSfx: true });
      if (typeof window.logMsg === "function") {
        window.logMsg(">> ANIM BRIDGE: Playing " + norm.name + " on [" + unitId + "]");
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  window.addEventListener("storage", function (e) {
    if (e.key === ANIM_BRIDGE_KEY && e.newValue) {
      consumeLiveBridgePayload(e.newValue);
    }
  });

  // --------------------------------------------------------------------------
  // COMPOSITOR HOOK: Wires CellShaders + ActionOverlays + AnimPlayer cleanly
  // into SpriteAnim.composeFrame for BOTH Game and Studio!
  // --------------------------------------------------------------------------
  function installSpriteAnimHook() {
    if (!window.SpriteAnim || typeof window.SpriteAnim.composeFrame !== "function") return false;
    if (window.SpriteAnim._animPlayerWrapped) return true;

    const origCompose = window.SpriteAnim.composeFrame;
    window.SpriteAnim.composeFrame = function (grid, opts) {
      const o = opts || {};
      const now = o.now || performance.now();
      const unitId = o.unitId || "unit";
      const result = origCompose(grid, o);
      const buf = result && result.buf ? result.buf : null;
      if (!buf || !grid) return result;

      // 1. Apply Weathering / Camo Shaders (CellShaders) passed via o.shaders
      if (Array.isArray(o.shaders) && o.shaders.length && window.CellShaders && typeof window.CellShaders.applyWeathering === "function") {
        const step = Math.floor(now / 140);
        for (let i = 0; i < o.shaders.length; i++) {
          const sh = o.shaders[i];
          if (!sh || !sh.mode || sh.mode === "none") continue;
          const seed = sh.seed || (window.CellShaders.stringSeed ? window.CellShaders.stringSeed(unitId) : 42);
          const drift = sh.animated ? { x: step % 32, y: (step >> 1) % 16, seedOffset: step % 5 } : null;
          window.CellShaders.applyWeathering(buf, grid.rows, grid.cols, sh.mode, sh.intensity == null ? 0.65 : sh.intensity, seed, drift);
        }
      }

      // 2. Composite 22x16 & 80x22 Action Overlays (ActionOverlays)
      if (window.ActionOverlays && typeof window.ActionOverlays.compositeOntoBuffer === "function") {
        window.ActionOverlays.compositeOntoBuffer(buf, grid.rows, grid.cols, unitId, now);
      }

      // 3. Composite AnimPlayer custom procedural / keyframe animations
      compositeActivePlays(buf, grid.rows, grid.cols, unitId, now, o);

      return result;
    };

    window.SpriteAnim._animPlayerWrapped = true;
    return true;
  }

  // Install hook immediately (and retry on DOMContentLoaded if script order varies)
  installSpriteAnimHook();
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      installSpriteAnimHook();
      // Auto-load custom_anims.json using relative path detection (game root vs /studio/)
      const inStudio = typeof location !== "undefined" && /\/studio(\/|$)/i.test(location.pathname || "");
      loadBank(inStudio ? "../data/custom_anims.json" : "./data/custom_anims.json");
    });
  }

  return {
    ANIM_BRIDGE_KEY: ANIM_BRIDGE_KEY,
    normalizeAnimation: normalizeAnimation,
    normalizeLayer: normalizeLayer,
    cloneAnim: cloneAnim,
    register: register,
    registerBank: registerBank,
    unregister: unregister,
    get: get,
    list: list,
    loadBank: loadBank,
    trigger: trigger,
    stopUnit: stopUnit,
    applyAnimationToBuffer: applyAnimationToBuffer,
    bakeProceduralToFrames: bakeProceduralToFrames,
    pushToLiveBridge: pushToLiveBridge,
    consumeLiveBridgePayload: consumeLiveBridgePayload,
    installSpriteAnimHook: installSpriteAnimHook
  };
})();