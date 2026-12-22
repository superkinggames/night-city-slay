// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — SHARED ANIMATION PREVIEW STAGE
// File 5 of 10: studio/src/anim_stage.js
//
// Shared runtime stage powering BOTH [Animation Gallery] and [Animation Creator]:
//  - Loads real sprites, headers, hubs, portraits & 22x16/80x22 action overlays
//    from ../data/manifest.json with graceful offline fallback grids
//  - Supports live "Current Art Studio Canvas" as a backdrop on either tab
//  - Supports loading any local .json / .html / .txt sprite file onto the stage
//  - Drives SpriteCanvas + SpriteAnim + CellShaders + ActionOverlays + AnimPlayer
//    with virtual-clock speed control (0.25x / 0.5x / 1x / 2x), Play/Pause,
//    single-frame Step, Scrub slider, Callout VFX bursts, and optional GameAudio
// ============================================================================
window.NCS_ANIM_STAGE = (() => {
  const { showToast } = window.NCS_STATE || { showToast: () => {} };

  let manifest = null;
  let manifestPromise = null;
  let audioEnabled = true;

  const rawAssetCache = {};   // filename -> raw text
  const gridCache = {};       // key -> { cols, rows, cells }
  const backdropCatalog = []; // [{ id, label, group, target, filename, fallbackText }]
  const customLocalBackdrops = {}; // id -> { label, grid, target }
  const activeStages = new Set();

  // --------------------------------------------------------------------------
  // PROCEDURAL OFFLINE FALLBACK GRIDS (Never blank even on file://)
  // --------------------------------------------------------------------------
  function buildFallbackGrid(cols, rows, title, accentHex) {
    const cCount = Math.max(10, cols || 80);
    const rCount = Math.max(6, rows || 22);
    const accent = accentHex || '#00F0FF';
    const cells = [];

    for (let r = 0; r < rCount; r++) {
      const row = [];
      for (let c = 0; c < cCount; c++) {
        let ch = ' ';
        let fg = '#2A3550';
        let bg = null;

        if (r === 0 && c === 0) { ch = '╔'; fg = accent; }
        else if (r === 0 && c === cCount - 1) { ch = '╗'; fg = accent; }
        else if (r === rCount - 1 && c === 0) { ch = '╚'; fg = accent; }
        else if (r === rCount - 1 && c === cCount - 1) { ch = '╝'; fg = accent; }
        else if (r === 0 || r === rCount - 1) { ch = '═'; fg = accent; }
        else if (c === 0 || c === cCount - 1) { ch = '║'; fg = accent; }
        else {
          // Stylized neon silhouette inside the frame so opaque_only effects look great offline
          const nx = (c - cCount / 2) / (cCount * 0.32);
          const ny = (r - rCount / 2) / (rCount * 0.36);
          const dist = Math.hypot(nx, ny);
          if (dist < 0.92) {
            const band = (r % 3 === 0) ? '#FCEE0A' : (r % 3 === 1 ? '#00F0FF' : '#FF0055');
            ch = dist < 0.45 ? '█' : (dist < 0.72 ? '▓' : '▒');
            fg = band;
            if (dist < 0.6) bg = '#121828';
          }
        }
        row.push({ ch, fg, bg });
      }
      cells.push(row);
    }

    // Stamp centered title label
    const label = ' ' + String(title || 'NIGHT CITY').toUpperCase().slice(0, cCount - 4) + ' ';
    const midR = Math.floor(rCount / 2);
    const startC = Math.max(1, Math.floor((cCount - label.length) / 2));
    for (let i = 0; i < label.length; i++) {
      if (startC + i < cCount - 1) {
        cells[midR][startC + i] = { ch: label[i], fg: '#FFFFFF', bg: '#090A0F' };
      }
    }

    return { cols: cCount, rows: rCount, cells };
  }

  function getFallbackForTarget(target) {
    if (target === '80x12') return buildFallbackGrid(80, 12, 'NIGHT CITY SLAY // HEADER 80x12', '#FCEE0A');
    if (target === '80x14') return buildFallbackGrid(80, 14, 'WATSON HUB LOCATION // 80x14', '#00FF9D');
    if (target === '22x16') return buildFallbackGrid(22, 16, 'RUNNER V', '#FCEE0A');
    return buildFallbackGrid(80, 22, 'MILITECH UNIT // 80x22', '#FF0055');
  }

  // --------------------------------------------------------------------------
  // MANIFEST & ASSET LOADING (Shared across Gallery & Creator)
  // --------------------------------------------------------------------------
  async function fetchRawAsset(filename) {
    if (!filename) return null;
    if (rawAssetCache[filename]) return rawAssetCache[filename];
    try {
      const url = '../assets/' + encodeURIComponent(filename);
      const res = await fetch(url);
      if (!res.ok) return null;
      const text = await res.text();
      rawAssetCache[filename] = text;
      return text;
    } catch (_) {
      return null;
    }
  }

  async function loadAssetGrid(filename, fallbackTarget, fallbackTitle) {
    if (!filename) return getFallbackForTarget(fallbackTarget);
    if (gridCache[filename]) return gridCache[filename];

    const raw = await fetchRawAsset(filename);
    if (raw && window.SpriteCanvas && typeof window.SpriteCanvas.parseHtmlToGrid === 'function') {
      const parsed = window.SpriteCanvas.parseHtmlToGrid(raw, fallbackTitle || filename);
      if (parsed && parsed.cells && parsed.cells.length) {
        gridCache[filename] = parsed;
        return parsed;
      }
    }
    return getFallbackForTarget(fallbackTarget);
  }

  function buildBackdropCatalogFromManifest(m) {
    backdropCatalog.length = 0;

    // Special live option: use whatever is currently painted in the Art Studio tab
    backdropCatalog.push({
      id: '__studio_canvas__',
      label: '[Studio Tab] Current Art Canvas',
      group: 'Studio',
      target: '80x22',
      filename: null
    });

    if (m && m.portraits) {
      Object.keys(m.portraits).forEach(fac => {
        const list = m.portraits[fac];
        if (!Array.isArray(list)) return;
        list.forEach((fn, idx) => {
          backdropCatalog.push({
            id: 'portrait:' + fn,
            label: fac + ' Portrait #' + (idx + 1) + ' (80x22)',
            group: 'Unit Portraits (80x22)',
            target: '80x22',
            filename: fn
          });
        });
      });
    }

    if (m && m.enemies) {
      Object.keys(m.enemies).forEach(fac => {
        const tiers = m.enemies[fac] || {};
        ['NORM', 'ELITE', 'BOSS'].forEach(tier => {
          const entry = tiers[tier];
          if (!entry) return;
          const fn = Array.isArray(entry) ? entry[0] : entry;
          backdropCatalog.push({
            id: 'logo:' + fac + ':' + tier,
            label: fac + ' ' + tier + ' Logo (80x22)',
            group: 'Faction Logos (80x22)',
            target: '80x22',
            filename: fn
          });
        });
      });
    }

    if (m && m.ui) {
      if (m.ui.v_avatar) {
        backdropCatalog.push({
          id: 'ui:v_avatar',
          label: 'Runner V Emblem (22x16)',
          group: 'Runner & UI',
          target: '22x16',
          filename: m.ui.v_avatar
        });
      }
      if (m.ui.header) {
        backdropCatalog.push({
          id: 'ui:header',
          label: 'Top Header — Night City Slay (80x12)',
          group: 'Headers & Banners (80x12)',
          target: '80x12',
          filename: m.ui.header
        });
      }
      if (m.ui.victory) {
        backdropCatalog.push({
          id: 'ui:victory',
          label: 'Victory Banner (80x12)',
          group: 'Headers & Banners (80x12)',
          target: '80x12',
          filename: m.ui.victory
        });
      }
      if (m.ui.defeat) {
        backdropCatalog.push({
          id: 'ui:defeat',
          label: 'Defeat Bloody Banner (80x12)',
          group: 'Headers & Banners (80x12)',
          target: '80x12',
          filename: m.ui.defeat
        });
      }
    }

    if (m && m.districts) {
      Object.keys(m.districts).forEach(dName => {
        backdropCatalog.push({
          id: 'district:' + dName,
          label: 'District: ' + dName + ' (80x12)',
          group: 'Headers & Banners (80x12)',
          target: '80x12',
          filename: m.districts[dName]
        });
      });
    }

    if (m && m.hubs) {
      Object.keys(m.hubs).forEach(hName => {
        const h = m.hubs[hName];
        if (h && h.header) {
          backdropCatalog.push({
            id: 'hub_hdr:' + hName,
            label: hName + ' Header (80x14)',
            group: 'Hubs (80x14 & 80x22)',
            target: '80x14',
            filename: h.header
          });
        }
        if (h && h.sprite) {
          backdropCatalog.push({
            id: 'hub_spr:' + hName,
            label: hName + ' Scene (80x22)',
            group: 'Hubs (80x14 & 80x22)',
            target: '80x22',
            filename: h.sprite
          });
        }
      });
    }

    // Offline synthetic defaults if manifest failed to load
    if (backdropCatalog.length <= 1) {
      backdropCatalog.push(
        { id: 'fallback:80x22', label: 'Synthetic Unit Sprite (80x22)', group: 'Offline Fallbacks', target: '80x22', filename: null },
        { id: 'fallback:80x12', label: 'Synthetic Header Banner (80x12)', group: 'Offline Fallbacks', target: '80x12', filename: null },
        { id: 'fallback:80x14', label: 'Synthetic Hub Location (80x14)', group: 'Offline Fallbacks', target: '80x14', filename: null },
        { id: 'fallback:22x16', label: 'Synthetic V Emblem (22x16)', group: 'Offline Fallbacks', target: '22x16', filename: null }
      );
    }
  }

  async function preloadActionOverlays(m) {
    if (!m || !m.actions || !window.ActionOverlays || !window.SpriteCanvas) return;
    window.ActionOverlays.setCategories(m.actions);

    const files = [];
    Object.keys(m.actions).forEach(cat => {
      const list = m.actions[cat];
      if (Array.isArray(list)) list.forEach(f => files.push(f));
      else if (list) files.push(list);
    });

    await Promise.all(files.map(async fn => {
      const raw = await fetchRawAsset(fn);
      if (raw) {
        const grid = window.SpriteCanvas.parseHtmlToGrid(raw, 'FX');
        window.ActionOverlays.registerGrid(fn, grid);
      }
    }));
  }

  function ensureManifestLoaded() {
    if (manifestPromise) return manifestPromise;
    manifestPromise = (async () => {
      try {
        const res = await fetch('../data/manifest.json');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        manifest = await res.json();
        buildBackdropCatalogFromManifest(manifest);
        // Kick off action overlay preload in background so ANM-064/065 work right away
        preloadActionOverlays(manifest).catch(() => {});
      } catch (_) {
        manifest = null;
        buildBackdropCatalogFromManifest(null);
      }
      return manifest;
    })();
    return manifestPromise;
  }

  function getBackdropCatalog() {
    return backdropCatalog.slice();
  }

  function getStudioCurrentGrid() {
    const st = window.NCS_STATE && window.NCS_STATE.state;
    if (st && Array.isArray(st.grid) && st.grid.length && st.grid[0] && st.grid[0].length) {
      return {
        cols: st.grid[0].length,
        rows: st.grid.length,
        cells: st.grid.map(row => row.map(c => ({ ch: c.ch || ' ', fg: c.fg || '#E2E8F0', bg: c.bg || null })))
      };
    }
    return getFallbackForTarget('80x22');
  }

  function pickDefaultBackdropIdForTarget(target) {
    const t = target === 'HUD' ? '80x22' : (target || '80x22');
    if (t === '22x16') {
      const v = backdropCatalog.find(b => b.id === 'ui:v_avatar' || b.target === '22x16');
      if (v) return v.id;
    }
    if (t === '80x12') {
      const h = backdropCatalog.find(b => b.id === 'ui:header' || b.target === '80x12');
      if (h) return h.id;
    }
    if (t === '80x14') {
      const hub = backdropCatalog.find(b => b.target === '80x14');
      if (hub) return hub.id;
    }
    const unit = backdropCatalog.find(b => b.group === 'Unit Portraits (80x22)') ||
      backdropCatalog.find(b => b.target === '80x22' && b.id !== '__studio_canvas__');
    return unit ? unit.id : '__studio_canvas__';
  }

  async function resolveBackdropGrid(backdropId) {
    if (backdropId === '__studio_canvas__') {
      return getStudioCurrentGrid();
    }
    if (customLocalBackdrops[backdropId]) {
      return customLocalBackdrops[backdropId].grid;
    }
    const entry = backdropCatalog.find(b => b.id === backdropId);
    if (!entry) return getFallbackForTarget('80x22');
    if (!entry.filename) return getFallbackForTarget(entry.target);
    return await loadAssetGrid(entry.filename, entry.target, entry.label);
  }

  function registerLocalBackdropFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) { reject(new Error('No file')); return; }
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const text = String(e.target.result || '');
          let grid = null;
          if (window.SpriteCanvas && typeof window.SpriteCanvas.parseHtmlToGrid === 'function') {
            grid = window.SpriteCanvas.parseHtmlToGrid(text, file.name);
          }
          if (!grid || !grid.cells || !grid.cells.length) {
            throw new Error('Could not parse sprite grid');
          }
          const id = 'local:' + file.name + ':' + Date.now();
          const target = grid.cols + 'x' + grid.rows;
          customLocalBackdrops[id] = { label: '[Local] ' + file.name + ' (' + target + ')', grid, target };
          backdropCatalog.unshift({
            id,
            label: customLocalBackdrops[id].label,
            group: 'Local Uploads',
            target,
            filename: null
          });
          showToast('Loaded sprite backdrop: ' + file.name + ' (' + target + ')');
          resolve({ id, grid, target });
        } catch (err) {
          showToast('Failed to parse sprite file');
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Read error'));
      reader.readAsText(file);
    });
  }

  function populateBackdropSelect(selectEl, selectedId) {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    const groups = new Map();

    backdropCatalog.forEach(item => {
      const gName = item.group || 'Assets';
      if (!groups.has(gName)) groups.set(gName, []);
      groups.get(gName).push(item);
    });

    groups.forEach((items, gName) => {
      const og = document.createElement('optgroup');
      og.label = gName;
      items.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = item.label;
        if (item.id === selectedId) opt.selected = true;
        og.appendChild(opt);
      });
      selectEl.appendChild(og);
    });
  }

  // --------------------------------------------------------------------------
  // AUDIO PREVIEW SYNC (Optional GameAudio bridge)
  // --------------------------------------------------------------------------
  function setAudioEnabled(val) {
    audioEnabled = !!val;
  }

  function isAudioEnabled() {
    return audioEnabled;
  }

  function listSfxCues() {
    if (window.GameAudio && typeof window.GameAudio.listCues === 'function') {
      return window.GameAudio.listCues();
    }
    return [
      'sfx_pistol_shot', 'sfx_crit_hit', 'sfx_smg_burst', 'sfx_block_up',
      'sfx_hit_v', 'sfx_short_circuit', 'sfx_shock_arc', 'sfx_overheat',
      'sfx_burn_dot', 'sfx_bleed_dot', 'sfx_contagion', 'sfx_ping',
      'sfx_malfunction', 'sfx_relic_glitch', 'sfx_victory', 'sfx_flatline',
      'sfx_item_heal', 'sfx_item_boost', 'sfx_enemy_armor_up', 'sfx_enemy_buff',
      'sfx_ui_select', 'sfx_ui_tick'
    ];
  }

  function playSfx(cueId) {
    if (!audioEnabled || !cueId) return;
    try {
      if (window.GameAudio) {
        if (typeof window.GameAudio.playCue === 'function') {
          window.GameAudio.playCue(cueId);
        } else if (typeof window.GameAudio.playEvent === 'function') {
          window.GameAudio.playEvent(cueId.replace(/^sfx_/, ''));
        }
      }
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // REUSABLE STAGE CONTROLLER FACTORY
  // --------------------------------------------------------------------------
  function createStageController(cfg) {
    const c = cfg || {};
    const unitId = c.unitId || ('stage-' + Math.random().toString(36).slice(2, 7));

    const ctrl = {
      unitId,
      canvasEl: c.canvasEl || null,
      wrapEl: c.wrapEl || null,
      frameEl: c.frameEl || null,
      calloutEl: c.calloutEl || null,
      hudStripEl: c.hudStripEl || null,
      onTickUI: typeof c.onTickUI === 'function' ? c.onTickUI : null,

      backdropId: '__studio_canvas__',
      baseGrid: getFallbackForTarget('80x22'),
      altLogoGrid: null,

      // Playback state
      active: false,
      playing: true,
      speed: 1.0,
      p11Mode: true,
      crtMode: true,
      progress: 0,
      durationMs: 1000,
      forcedFrameIdx: null,

      // Virtual clock anchor so 0.25x / 0.5x / 2x & Pause work smoothly
      anchorReal: performance.now(),
      anchorVirt: performance.now(),
      elapsedMs: 0,

      // Active content descriptor (Gallery item OR Creator anim)
      mode: 'gallery', // 'gallery' | 'creator'
      galleryItem: null,
      creatorAnim: null,

      // Gallery Multi-Layer Stacker state
      stackedStatuses: [],    // e.g. ['BURN', 'SHOCK']
      stackedShaders: [],     // e.g. [{ mode: 'rust', intensity: 0.72, animated: true }]
      stackedCustomIds: [],   // e.g. ['anm047_armor_shatter']
      actionTransform: { rot90: 'auto', flipH: 'auto', flipV: 'auto', weather: 'auto' },

      _rafId: null,
      _lastDrawReal: 0
    };

    function getVirtualNow(realNow) {
      const r = realNow || performance.now();
      if (!ctrl.playing) return ctrl.anchorVirt;
      return ctrl.anchorVirt + (r - ctrl.anchorReal) * ctrl.speed;
    }

    function syncClockToReal() {
      const r = performance.now();
      ctrl.anchorReal = r;
      ctrl.anchorVirt = r;
    }

    function setPlaying(val) {
      const r = performance.now();
      const curVirt = getVirtualNow(r);
      ctrl.playing = !!val;
      ctrl.anchorReal = r;
      ctrl.anchorVirt = curVirt;
      if (ctrl.playing) ctrl.forcedFrameIdx = null;
      renderNow();
    }

    function setSpeed(mult) {
      const r = performance.now();
      const curVirt = getVirtualNow(r);
      ctrl.speed = Math.max(0.25, Math.min(2.0, Number(mult) || 1.0));
      ctrl.anchorReal = r;
      ctrl.anchorVirt = curVirt;
    }

    function scrubTo(normProgress) {
      const p = Math.max(0, Math.min(1, Number(normProgress) || 0));
      ctrl.playing = false;
      ctrl.progress = p;
      ctrl.elapsedMs = p * Math.max(100, ctrl.durationMs);
      ctrl.forcedFrameIdx = null;
      ctrl.anchorReal = performance.now();
      ctrl.anchorVirt = ctrl.anchorReal + ctrl.elapsedMs;
      renderNow();
    }

    function stepFrame(deltaFrames) {
      ctrl.playing = false;
      const fps = (ctrl.mode === 'creator' && ctrl.creatorAnim && ctrl.creatorAnim.fps) ? ctrl.creatorAnim.fps : 10;
      const stepMs = Math.round(1000 / Math.max(2, fps));
      const total = Math.max(100, ctrl.durationMs);

      if (ctrl.mode === 'creator' && ctrl.creatorAnim && ctrl.creatorAnim.type === 'keyframe' && ctrl.creatorAnim.frames.length) {
        const len = ctrl.creatorAnim.frames.length;
        const cur = typeof ctrl.forcedFrameIdx === 'number' ? ctrl.forcedFrameIdx : 0;
        ctrl.forcedFrameIdx = (cur + deltaFrames + len) % len;
        ctrl.progress = len > 1 ? ctrl.forcedFrameIdx / (len - 1) : 0;
      } else {
        ctrl.elapsedMs = (ctrl.elapsedMs + deltaFrames * stepMs + total) % total;
        ctrl.progress = ctrl.elapsedMs / total;
        ctrl.anchorReal = performance.now();
        ctrl.anchorVirt = ctrl.anchorReal + ctrl.elapsedMs;
      }
      renderNow();
    }

    function setFrameStyle(p11, crt) {
      ctrl.p11Mode = !!p11;
      ctrl.crtMode = !!crt;
      if (ctrl.frameEl) {
        ctrl.frameEl.classList.toggle('is-p11', ctrl.p11Mode);
        ctrl.frameEl.classList.toggle('is-crt', ctrl.crtMode);
      }
      renderNow();
    }

    async function setBackdrop(backdropId) {
      ctrl.backdropId = backdropId || '__studio_canvas__';
      ctrl.baseGrid = await resolveBackdropGrid(ctrl.backdropId);

      // Prepare a faction logo grid for ANM-067 logo flash preview
      const logoEntry = backdropCatalog.find(b => b.group === 'Faction Logos (80x22)');
      if (logoEntry && logoEntry.filename) {
        ctrl.altLogoGrid = await loadAssetGrid(logoEntry.filename, '80x22', logoEntry.label);
      } else {
        ctrl.altLogoGrid = buildFallbackGrid(80, 22, 'FACTION CREST // 80x22', '#FCEE0A');
      }
      renderNow();
      return ctrl.baseGrid;
    }

    function fireCallout(vfxKey, shake, critFlash) {
      const reg = window.VFX_REGISTRY || {};
      const fx = reg[vfxKey] || { color: '#FCEE0A', lines: ['[===>] >> HIT!'] };
      if (ctrl.calloutEl) {
        ctrl.calloutEl.style.color = fx.color;
        ctrl.calloutEl.style.textShadow = '0 0 10px ' + fx.color + ', 0 0 2px #000';
        ctrl.calloutEl.textContent = (fx.lines || []).join('\n');
        ctrl.calloutEl.classList.remove('go');
        void ctrl.calloutEl.offsetWidth;
        ctrl.calloutEl.classList.add('go');
      }
      if (ctrl.wrapEl && (shake || critFlash)) {
        ctrl.wrapEl.classList.remove('fx-shake', 'crit-flash');
        void ctrl.wrapEl.offsetWidth;
        if (shake) ctrl.wrapEl.classList.add('fx-shake');
        if (critFlash) ctrl.wrapEl.classList.add('crit-flash');
      }
    }

    function triggerActionOverlay(category, variantIndex) {
      if (!window.ActionOverlays) return;
      const opts = { duration: 550 };
      const t = ctrl.actionTransform || {};
      if (t.rot90 !== 'auto' && t.rot90 !== '') opts.rot90 = parseInt(t.rot90, 10) || 0;
      if (t.flipH === 'true') opts.flipH = true;
      else if (t.flipH === 'false') opts.flipH = false;
      if (t.flipV === 'true') opts.flipV = true;
      else if (t.flipV === 'false') opts.flipV = false;
      if (t.weather && t.weather !== 'auto') opts.weather = t.weather;
      if (typeof variantIndex === 'number') opts.variantIndex = variantIndex;
      window.ActionOverlays.trigger(ctrl.unitId, category, opts);
    }

    function triggerCurrentBurst(playAudio = true) {
      syncClockToReal();
      ctrl.elapsedMs = 0;
      ctrl.progress = 0;
      ctrl.playing = true;
      ctrl.forcedFrameIdx = null;

      if (window.SpriteAnim) window.SpriteAnim.clearUnit(ctrl.unitId);
      if (window.ActionOverlays) window.ActionOverlays.clearUnit(ctrl.unitId);
      if (window.AnimPlayer) window.AnimPlayer.stopUnit(ctrl.unitId);

      if (ctrl.mode === 'creator' && ctrl.creatorAnim) {
        const anim = ctrl.creatorAnim;
        ctrl.durationMs = anim.type === 'keyframe' && anim.frames && anim.frames.length
          ? anim.frames.reduce((s, f) => s + Math.max(40, f.durationMs || 120), 0)
          : Math.max(200, anim.durationMs || 900);
        if (anim.screenShake || anim.screenFlash) {
          fireCallout(anim.screenFlash ? 'crit' : 'slash', anim.screenShake, anim.screenFlash);
        }
        if (playAudio && anim.sfxCue) playSfx(anim.sfxCue);
        renderNow();
        return;
      }

      const item = ctrl.galleryItem;
      if (!item) return;
      const pb = item.playback || {};
      ctrl.durationMs = Math.max(300, pb.durationMs || 950);

      if (pb.kind === 'status' || pb.kind === 'pattern') {
        if (window.SpriteAnim && pb.pattern) {
          window.SpriteAnim.triggerCast(ctrl.unitId, pb.pattern, {
            duration: ctrl.durationMs,
            cryptic: pb.cryptic !== false
          });
        }
      } else if (pb.kind === 'stack' && Array.isArray(pb.patterns)) {
        if (window.SpriteAnim) {
          pb.patterns.forEach(pat => {
            window.SpriteAnim.triggerCast(ctrl.unitId, pat, { duration: ctrl.durationMs, cryptic: true });
          });
        }
      } else if (pb.kind === 'header_tear') {
        if (window.SpriteAnim) window.SpriteAnim.triggerHeaderTear(ctrl.unitId, ctrl.durationMs);
      } else if (pb.kind === 'overlay') {
        triggerActionOverlay(pb.category || 'impact', pb.variantIndex);
      } else if (pb.kind === 'callout') {
        fireCallout(pb.vfxKey || 'slash', !!pb.shake, !!pb.critFlash);
      } else if (pb.kind === 'custom' && pb.customId && window.AnimPlayer) {
        window.AnimPlayer.trigger(ctrl.unitId, pb.customId, { playSfx: false });
      }

      if (playAudio && item.sfxCue) playSfx(item.sfxCue);
      renderNow();
    }

    function setGalleryItem(item, autoTrigger = true) {
      ctrl.mode = 'gallery';
      ctrl.galleryItem = item || null;
      if (autoTrigger) triggerCurrentBurst(false);
      else renderNow();
    }

    function setCreatorAnim(animDef) {
      ctrl.mode = 'creator';
      ctrl.creatorAnim = animDef || null;
      if (animDef) {
        ctrl.durationMs = animDef.type === 'keyframe' && animDef.frames && animDef.frames.length
          ? animDef.frames.reduce((s, f) => s + Math.max(40, f.durationMs || 120), 0)
          : Math.max(200, animDef.durationMs || 900);
      }
      renderNow();
    }

    function updateHudPreviewStrip(now) {
      if (!ctrl.hudStripEl) return;
      if (ctrl.mode === 'creator' && ctrl.creatorAnim) {
        const a = ctrl.creatorAnim;
        const pct = Math.round(ctrl.progress * 100);
        const fInfo = a.type === 'keyframe'
          ? ('FRAMES: ' + (a.frames ? a.frames.length : 0))
          : ('LAYERS: ' + (a.layers ? a.layers.filter(l => l.enabled !== false).length : 0));
        ctrl.hudStripEl.innerHTML =
          '<span class="text-[#FCEE0A] font-bold">[' + (a.anmCode || 'CUSTOM') + '] ' + (a.name || 'Untitled') + '</span>' +
          '<span class="text-[#00F0FF]">' + fInfo + ' · ' + ctrl.durationMs + 'ms · ' + pct + '%</span>';
        return;
      }

      const item = ctrl.galleryItem;
      if (!item) {
        ctrl.hudStripEl.innerHTML = '<span class="text-[#8492AE]">Select an animation from the catalog to preview</span>';
        return;
      }

      const pb = item.playback || {};
      let badgeHtml = '';
      if (pb.kind === 'hud_frames') {
        const frames = pb.customFrames || ['[🔥..]', '[🔥🔥.]', '[BURN]', '[ / ]', '[ ⚡ ]', '[SHOCK]'];
        const f = frames[Math.floor(now / 260) % frames.length];
        badgeHtml = '<span class="anm-badge anm-status-implemented">' + f + '</span>';
      } else if (pb.kind === 'status' && window.STATUS_EFFECTS && window.STATUS_EFFECTS[pb.statusKey]) {
        const stMeta = window.STATUS_EFFECTS[pb.statusKey];
        const cycle = (stMeta.frames || []).concat([stMeta.hud]);
        const f = cycle[Math.floor(now / 300) % cycle.length];
        badgeHtml = '<span class="anm-badge" style="color:' + stMeta.color + ';border-color:' + stMeta.color + ';">' + f + '</span>';
      } else {
        badgeHtml = '<span class="anm-badge anm-target-pill">' + (item.mode || 'Live') + '</span>';
      }

      ctrl.hudStripEl.innerHTML =
        '<span class="text-[#FCEE0A] font-bold">' + item.id + ' · ' + item.name + '</span>' +
        '<div class="flex items-center gap-1.5">' + badgeHtml +
        '<span class="text-[#8492AE]">' + ctrl.baseGrid.cols + '×' + ctrl.baseGrid.rows + '</span></div>';
    }

    function renderNow(realNow) {
      if (!ctrl.canvasEl || !window.SpriteCanvas || !ctrl.baseGrid) return;

      const rNow = realNow || performance.now();
      const vNow = getVirtualNow(rNow);

      // Update virtual progress tracker
      if (ctrl.playing) {
        const dur = Math.max(150, ctrl.durationMs || 1000);
        ctrl.elapsedMs = (vNow - ctrl.anchorVirt + dur * 100) % dur;
        ctrl.progress = ctrl.elapsedMs / dur;
      }

      // Compute clean integer cell scaling for Pixel 11 XL (420px inner) or wide stage
      const maxWidth = ctrl.p11Mode ? 420 : 640;
      const cellW = Math.max(3, Math.min(12, Math.floor(maxWidth / Math.max(1, ctrl.baseGrid.cols))));
      const cellH = Math.max(6, Math.round(cellW * 1.92));

      const opts = {
        now: vNow,
        unitId: ctrl.unitId,
        cellW,
        cellH,
        status: {},
        shaders: ctrl.stackedShaders.slice(),
        extraCustomAnims: ctrl.stackedCustomIds.slice()
      };

      ctrl.stackedStatuses.forEach(sk => { opts.status[sk] = 2; });

      let gridToDraw = ctrl.baseGrid;

      if (ctrl.mode === 'creator' && ctrl.creatorAnim) {
        opts.previewAnim = ctrl.creatorAnim;
        opts.previewProgress = ctrl.progress;
        opts.previewElapsedMs = ctrl.elapsedMs;
        if (typeof ctrl.forcedFrameIdx === 'number') {
          opts.previewFrameIdx = ctrl.forcedFrameIdx;
        }
      } else if (ctrl.galleryItem) {
        const pb = ctrl.galleryItem.playback || {};
        if (pb.kind === 'status' && pb.statusKey) {
          opts.status[pb.statusKey] = 2;
        } else if (pb.kind === 'shader') {
          opts.shaders.push({
            mode: pb.shaderMode || 'wear',
            intensity: pb.intensity == null ? 0.72 : pb.intensity,
            animated: !!pb.animated,
            seed: 42
          });
        } else if (pb.kind === 'header_tear') {
          opts.headerGlitchTear = true;
        } else if (pb.kind === 'victory') {
          opts.victorySparkle = true;
        } else if (pb.kind === 'dead') {
          opts.isDead = true;
        } else if (pb.kind === 'flatline') {
          opts.flatlineTint = true;
          opts.headerGlitchTear = true;
        } else if (pb.kind === 'boot_dissolve') {
          opts.bootDissolve = ctrl.progress;
        } else if (pb.kind === 'logo_flash') {
          if (ctrl.progress < 0.45 && ctrl.altLogoGrid) {
            gridToDraw = ctrl.altLogoGrid;
          }
        } else if (pb.kind === 'custom' && pb.customId && window.AnimPlayer) {
          const customDef = window.AnimPlayer.get(pb.customId);
          if (customDef) {
            opts.previewAnim = customDef;
            opts.previewProgress = ctrl.progress;
            opts.previewElapsedMs = ctrl.elapsedMs;
          }
        }
      }

      try {
        window.SpriteCanvas.draw(ctrl.canvasEl, gridToDraw, opts);
      } catch (err) {
        console.error('NCS_ANIM_STAGE draw error:', err);
      }

      updateHudPreviewStrip(vNow);
      if (ctrl.onTickUI) ctrl.onTickUI(ctrl);
    }

    function loop(ts) {
      if (!ctrl.active) {
        ctrl._rafId = null;
        return;
      }
      if (ts - ctrl._lastDrawReal >= 55) { // ~18fps crisp retro cadence
        ctrl._lastDrawReal = ts;
        renderNow(ts);
      }
      ctrl._rafId = requestAnimationFrame(loop);
    }

    function start() {
      ctrl.active = true;
      activeStages.add(ctrl);
      if (!ctrl._rafId) {
        ctrl._lastDrawReal = 0;
        ctrl._rafId = requestAnimationFrame(loop);
      }
      renderNow();
    }

    function stop() {
      ctrl.active = false;
      activeStages.delete(ctrl);
      if (ctrl._rafId) {
        cancelAnimationFrame(ctrl._rafId);
        ctrl._rafId = null;
      }
    }

    // Public controller handle
    ctrl.setPlaying = setPlaying;
    ctrl.setSpeed = setSpeed;
    ctrl.scrubTo = scrubTo;
    ctrl.stepFrame = stepFrame;
    ctrl.setFrameStyle = setFrameStyle;
    ctrl.setBackdrop = setBackdrop;
    ctrl.fireCallout = fireCallout;
    ctrl.triggerActionOverlay = triggerActionOverlay;
    ctrl.triggerCurrentBurst = triggerCurrentBurst;
    ctrl.setGalleryItem = setGalleryItem;
    ctrl.setCreatorAnim = setCreatorAnim;
    ctrl.renderNow = renderNow;
    ctrl.start = start;
    ctrl.stop = stop;

    return ctrl;
  }

  return {
    ensureManifestLoaded,
    getBackdropCatalog,
    getStudioCurrentGrid,
    pickDefaultBackdropIdForTarget,
    resolveBackdropGrid,
    registerLocalBackdropFile,
    populateBackdropSelect,
    setAudioEnabled,
    isAudioEnabled,
    listSfxCues,
    playSfx,
    createStageController
  };
})();