// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — ANIMATION GALLERY TAB
// File 6 of 10: studio/src/anim_gallery.js
//
// Powers the [Animation Gallery] tab inside studio/index.html:
//  - Displays all 68+ CP - MDS animations (ANM-001..ANM-068) + custom bank
//  - Clickable KPI status tiles, search box, Category / Status / Target filters
//  - One-click Google Sheets `Animations.csv` importer (RFC-4180 safe)
//  - Real game-engine preview via NCS_ANIM_STAGE (SpriteCanvas + SpriteAnim +
//    CellShaders + ActionOverlays + AnimPlayer + optional GameAudio SFX)
//  - Multi-Layer Stacker (stack Statuses + Weathering Shaders + Custom Anims)
//  - ANM-064 / ANM-065 Action Sprite Transform Tester (0/90/180/270 + Flip H/V)
//  - One-click "Clone / Build in Creator", "Test in Live Game" & "Copy TSV"
// Depends on: data/anim_catalog.js, src/anim_stage.js, src/state.js
// ============================================================================
window.NCS_ANIM_GALLERY = (() => {
  const CATALOG = window.NCS_ANIM_CATALOG;
  const STAGE = window.NCS_ANIM_STAGE;
  const { showToast, copyText } = window.NCS_STATE || { showToast: () => {}, copyText: () => {} };

  let rootEl = null;
  let stageCtrl = null;
  let mounted = false;
  let initialized = false;

  const filters = {
    search: '',
    status: 'ALL',
    category: 'ALL',
    target: 'ALL'
  };

  let selectedId = 'ANM-001';
  let autoMatchTarget = true;

  // --------------------------------------------------------------------------
  // SAFE HTML & STATUS HELPERS
  // --------------------------------------------------------------------------
  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function statusBadgeClass(status) {
    const s = String(status || '').toLowerCase();
    if (s.includes('impl') || s === 'done' || s === 'live') return 'anm-status-implemented';
    if (s.includes('proto')) return 'anm-status-prototype';
    if (s.includes('req') || s.includes('tun')) return 'anm-status-requested';
    if (s.includes('miss')) return 'anm-status-missing';
    if (s.includes('pot')) return 'anm-status-potential';
    return 'anm-status-custom';
  }

  function buildTsvRow(item) {
    if (!item) return '';
    const pal = Array.isArray(item.palette) ? item.palette.join(', ') : '';
    const cols = [
      item.id || '',
      item.name || '',
      item.category || '',
      item.status || '',
      item.mode || '',
      item.target || '',
      item.trigger || '',
      item.glyphs || '',
      pal,
      item.file || '',
      item.priority || 'Med',
      item.notes || ''
    ];
    return cols.map(v => String(v).replace(/[\t\r\n]+/g, ' ').trim()).join('\t');
  }

  // --------------------------------------------------------------------------
  // DOM SHELL BUILDER (Self-contained inside #tabPanelGallery)
  // --------------------------------------------------------------------------
  function buildMarkup() {
    return `
      <div class="anim-workspace-shell">
        <!-- LEFT RAIL: KPI Strip, CSV Sync, Filters & Catalog Cards -->
        <aside class="anim-rail">
          <div class="anim-card">
            <div class="anim-card-hdr">
              <span class="text-[#00FF9D]">CP - MDS ANIMATION REGISTRY</span>
              <span id="galCsvBadge" class="anm-badge anm-target-pill">BUILT-IN 68</span>
            </div>

            <!-- Clickable KPI Status Strip -->
            <div id="galKpiGrid" class="anm-kpi-grid"></div>

            <!-- CSV Importer + Custom Bank Refresh -->
            <div class="grid grid-cols-2 gap-1.5 pt-1">
              <label class="anim-btn cyan text-center cursor-pointer" title="Import Animations.csv exported from CP - MDS Google Sheet">
                Import Animations.csv
                <input id="galCsvInput" type="file" accept=".csv,text/csv" class="hidden" />
              </label>
              <button id="galRefreshBtn" type="button" class="anim-btn" title="Refresh custom_anims.json &amp; Studio canvas">Sync Bank</button>
            </div>
          </div>

          <!-- Search & Multi-Filters -->
          <div class="anim-card">
            <input id="galSearchInput" type="text" class="anim-input" placeholder="Search ANM-###, name, glyph, notes..." />
            <div class="grid grid-cols-3 gap-1.5">
              <select id="galStatusFilter" class="anim-select">
                <option value="ALL">Status: All</option>
                <option value="Implemented">Implemented</option>
                <option value="Prototype">Prototype</option>
                <option value="Requested">Requested</option>
                <option value="Missing">Missing</option>
                <option value="Potential">Potential</option>
                <option value="Custom">Custom</option>
              </select>
              <select id="galCategoryFilter" class="anim-select">
                <option value="ALL">Cat: All</option>
              </select>
              <select id="galTargetFilter" class="anim-select">
                <option value="ALL">Slot: All</option>
                <option value="80x22">80×22</option>
                <option value="80x12">80×12</option>
                <option value="80x14">80×14</option>
                <option value="22x16">22×16</option>
                <option value="HUD">HUD</option>
              </select>
            </div>
            <div class="flex items-center justify-between text-[9px] text-[#8492AE]">
              <span id="galCountLabel">Showing 0 animations</span>
              <button id="galClearFiltersBtn" type="button" class="text-[#00F0FF] hover:underline">Reset Filters</button>
            </div>
          </div>

          <!-- Scrollable Catalog Cards -->
          <div id="galList" class="anm-list flex-1 min-h-[260px]"></div>
        </aside>

        <!-- RIGHT COLUMN: Live Pixel 11 XL Stage, Transport, Inspector, Stacker & Overlay Tester -->
        <section class="anim-stage-col">
          <!-- Transport & Backdrop Controls -->
          <div class="anim-transport-bar">
            <div class="flex flex-wrap items-center gap-1.5">
              <button id="galPlayPauseBtn" type="button" class="anim-btn cyan">⏸ Pause</button>
              <button id="galStepPrevBtn" type="button" class="anim-btn" title="Step Back 1 Frame">⏮</button>
              <button id="galStepNextBtn" type="button" class="anim-btn" title="Step Forward 1 Frame">⏭</button>
              <button id="galTriggerBtn" type="button" class="anim-btn primary">▶ Trigger Burst</button>
              <select id="galSpeedSelect" class="anim-select" style="width:auto;">
                <option value="0.25">0.25×</option>
                <option value="0.5">0.5×</option>
                <option value="1" selected>1.0×</option>
                <option value="2">2.0×</option>
              </select>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <select id="galBackdropSelect" class="anim-select" style="width:205px;" title="Backdrop sprite asset"></select>
              <label class="anim-btn cursor-pointer" title="Load a local .json / .html / .txt sprite onto stage">
                +Sprite
                <input id="galLocalSpriteInput" type="file" accept=".json,.html,.txt" class="hidden" />
              </label>
              <label class="flex items-center gap-1 text-[10px] text-[#8492AE] cursor-pointer" title="Auto-switch backdrop to match selected animation target slot">
                <input id="galAutoMatchChk" type="checkbox" checked class="accent-[#00FF9D]" /> Auto Slot
              </label>
              <button id="galP11Btn" type="button" class="anim-btn is-toggled">P11 XL</button>
              <button id="galCrtBtn" type="button" class="anim-btn is-toggled">CRT</button>
              <button id="galAudioBtn" type="button" class="anim-btn is-toggled">SFX:ON</button>
            </div>
          </div>

          <!-- Real Game-Engine Preview Stage -->
          <div class="anim-stage-viewport">
            <div id="galStageFrame" class="anim-stage-frame is-p11 is-crt">
              <div id="galCanvasWrap" class="anim-canvas-wrap">
                <div id="galCalloutOverlay" class="anim-callout-overlay"></div>
                <canvas id="galStageCanvas" class="anim-stage-canvas"></canvas>
              </div>
              <div id="galHudStrip" class="anim-hud-preview-strip"></div>
            </div>
          </div>

          <!-- Timeline Scrubber -->
          <div class="anim-scrub-bar">
            <span class="font-bold text-[#00F0FF]">TIMELINE</span>
            <input id="galScrubSlider" type="range" min="0" max="1000" value="0" />
            <span id="galScrubReadout" style="min-width:96px;text-align:right;">0ms (0%)</span>
          </div>

          <!-- Selected Animation Details & Actions -->
          <div class="p-2.5 flex flex-col gap-2.5">
            <div id="galDetailCard" class="anim-card"></div>

            <!-- 2-Column Interactive Test Bench: Multi-Layer Stacker | Action Overlay Transform Tester -->
            <div class="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
              <!-- Panel A: Multi-Layer Stacker -->
              <div class="anim-card">
                <div class="anim-card-hdr">
                  <span class="text-[#00F0FF]">MULTI-LAYER STACKER</span>
                  <div class="flex gap-1">
                    <button id="galStackPresetBtn" type="button" class="anim-btn primary" style="padding:2px 6px;">Burn+Shock+Bleed</button>
                    <button id="galStackClearBtn" type="button" class="anim-btn danger" style="padding:2px 6px;">Clear</button>
                  </div>
                </div>

                <div class="grid grid-cols-3 gap-1.5">
                  <div class="flex gap-1">
                    <select id="galStackStatusSel" class="anim-select">
                      <option value="BURN">BURN</option>
                      <option value="OVERHEAT">OVERHEAT</option>
                      <option value="SHOCK">SHOCK</option>
                      <option value="BLEED">BLEED</option>
                      <option value="BLIND">BLIND</option>
                      <option value="CONTAGION">CONTAGION</option>
                      <option value="MALFUNCTION">MALFUNCTION</option>
                      <option value="GLITCH">GLITCH</option>
                    </select>
                    <button id="galAddStatusBtn" type="button" class="anim-btn cyan" title="Add status to stack">+</button>
                  </div>

                  <div class="flex gap-1">
                    <select id="galStackShaderSel" class="anim-select">
                      <option value="grunge">Grunge (Static)</option>
                      <option value="wear">Scratched Wear</option>
                      <option value="rust">Rust (Anim)</option>
                      <option value="digicamo">Digi Camo</option>
                      <option value="urbancamo">Urban Camo</option>
                    </select>
                    <button id="galAddShaderBtn" type="button" class="anim-btn cyan" title="Add weathering shader">+</button>
                  </div>

                  <div class="flex gap-1">
                    <select id="galStackCustomSel" class="anim-select"></select>
                    <button id="galAddCustomBtn" type="button" class="anim-btn cyan" title="Stack custom animation">+</button>
                  </div>
                </div>

                <div id="galStackChips" class="anm-stack-chips">
                  <span class="text-[9px] text-[#8492AE]">No stacked layers — add statuses, shaders, or custom anims above to test combined readability.</span>
                </div>
              </div>

              <!-- Panel B: ANM-064 / ANM-065 Action Sprite & Enemy/Belt Trigger Bench -->
              <div class="anim-card">
                <div class="anim-card-hdr">
                  <span class="text-[#FCEE0A]">ACTION OVERLAY (ANM-064/065) &amp; TELEGRAPH TESTER</span>
                  <span class="text-[9px] text-[#8492AE]">0.5s Real Engine</span>
                </div>

                <div class="grid grid-cols-4 gap-1.5 text-[9px]">
                  <label class="anim-label">Rot (90°)
                    <select id="galActRotSel" class="anim-select">
                      <option value="auto" selected>Auto</option>
                      <option value="0">0°</option>
                      <option value="1">90°</option>
                      <option value="2">180°</option>
                      <option value="3">270°</option>
                    </select>
                  </label>
                  <label class="anim-label">Flip H
                    <select id="galActFlipHSel" class="anim-select">
                      <option value="auto" selected>Auto</option>
                      <option value="true">Mirror H</option>
                      <option value="false">Normal</option>
                    </select>
                  </label>
                  <label class="anim-label">Flip V
                    <select id="galActFlipVSel" class="anim-select">
                      <option value="auto" selected>Auto</option>
                      <option value="true">Mirror V</option>
                      <option value="false">Normal</option>
                    </select>
                  </label>
                  <label class="anim-label">Weather
                    <select id="galActWeatherSel" class="anim-select">
                      <option value="auto" selected>Random</option>
                      <option value="none">Clean</option>
                      <option value="grunge">Grunge</option>
                      <option value="wear">Wear</option>
                      <option value="rust">Rust</option>
                    </select>
                  </label>
                </div>

                <div class="flex flex-wrap gap-1 pt-0.5">
                  <button type="button" data-gal-overlay="bullet" class="anim-btn">Bullet</button>
                  <button type="button" data-gal-overlay="blood" class="anim-btn danger">Blood</button>
                  <button type="button" data-gal-overlay="impact" class="anim-btn primary">Impact</button>
                  <button type="button" data-gal-overlay="shock" class="anim-btn cyan">Shock (3-6)</button>
                  <button type="button" data-gal-overlay="explode" class="anim-btn danger">Explode</button>
                  <button type="button" data-gal-overlay="special" data-gal-var="0" class="anim-btn primary">Comic 01</button>
                  <button type="button" data-gal-overlay="special" data-gal-var="1" class="anim-btn primary">Comic 02</button>
                </div>

                <div class="flex flex-wrap gap-1 pt-1 border-t border-[#1F2638]">
                  <span class="text-[9px] text-[#8492AE] self-center mr-1">ANM-049/068:</span>
                  <button type="button" data-gal-pat="item_heal" class="anim-btn green">Belt Heal</button>
                  <button type="button" data-gal-pat="item_boost" class="anim-btn primary">Belt Boost</button>
                  <button type="button" data-gal-pat="item_ram" class="anim-btn cyan">Belt RAM</button>
                  <button type="button" data-gal-pat="enemy_armor" class="anim-btn">+Armor</button>
                  <button type="button" data-gal-pat="enemy_heal" class="anim-btn green">+Heal</button>
                  <button type="button" data-gal-pat="enemy_buff" class="anim-btn primary">▲Buff</button>
                  <button type="button" data-gal-pat="enemy_daemon" class="anim-btn danger">Daemon</button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // RENDERING: KPI STRIP, FILTERS, LIST, DETAILS & STACK CHIPS
  // --------------------------------------------------------------------------
  function q(id) {
    return rootEl ? rootEl.querySelector('#' + id) : document.getElementById(id);
  }

  function renderKpis() {
    const kpiEl = q('galKpiGrid');
    if (!kpiEl) return;
    const stats = CATALOG.getStats();

    const tiles = [
      { key: 'ALL',         label: 'Total',       val: stats.total,       color: '#FFFFFF' },
      { key: 'Implemented', label: 'Implemented', val: stats.implemented, color: '#00FF9D' },
      { key: 'Prototype',   label: 'Prototype',   val: stats.prototype + stats.custom, color: '#00F0FF' },
      { key: 'Requested',   label: 'Requested',   val: stats.requested,   color: '#FCEE0A' },
      { key: 'Missing',     label: 'Missing',     val: stats.missing,     color: '#FF0055' },
      { key: 'Potential',   label: 'Potential',   val: stats.potential,   color: '#C084FC' }
    ];

    kpiEl.innerHTML = tiles.map(t => {
      const active = filters.status === t.key ? ' is-active' : '';
      return `
        <button type="button" class="anm-kpi-tile${active}" data-kpi-status="${t.key}">
          <span class="anm-kpi-val" style="color:${t.color};">${t.val}</span>
          <span class="anm-kpi-lbl">${t.label}</span>
        </button>
      `;
    }).join('');

    kpiEl.querySelectorAll('[data-kpi-status]').forEach(btn => {
      btn.addEventListener('click', () => {
        filters.status = btn.getAttribute('data-kpi-status') || 'ALL';
        const sel = q('galStatusFilter');
        if (sel) sel.value = filters.status;
        renderCatalogList();
        renderKpis();
      });
    });

    const csvInfo = CATALOG.getCsvSourceInfo();
    const badge = q('galCsvBadge');
    if (badge) {
      badge.textContent = csvInfo.loaded
        ? ('CSV SYNC: ' + csvInfo.rowCount)
        : ('BUILT-IN ' + stats.total);
      badge.className = csvInfo.loaded
        ? 'anm-badge anm-status-implemented'
        : 'anm-badge anm-target-pill';
    }
  }

  function populateCategoryAndCustomSelects() {
    const catSel = q('galCategoryFilter');
    if (catSel) {
      const cur = filters.category;
      const cats = CATALOG.getCategories();
      catSel.innerHTML = '<option value="ALL">Cat: All</option>' +
        cats.map(c => `<option value="${escHtml(c)}"${c === cur ? ' selected' : ''}>${escHtml(c)}</option>`).join('');
    }

    const customSel = q('galStackCustomSel');
    if (customSel) {
      const list = (window.AnimPlayer && window.AnimPlayer.list) ? window.AnimPlayer.list() : [];
      if (!list.length) {
        customSel.innerHTML = '<option value="">No Custom Anims</option>';
      } else {
        customSel.innerHTML = list.map(a =>
          `<option value="${escHtml(a.id)}">${escHtml(a.anmCode || 'CUST')}: ${escHtml(a.name)}</option>`
        ).join('');
      }
    }
  }

  function renderCatalogList() {
    const listEl = q('galList');
    const countEl = q('galCountLabel');
    if (!listEl) return;

    const items = CATALOG.filterItems(filters);
    if (countEl) countEl.textContent = `Showing ${items.length} of ${CATALOG.getAllItems().length} animations`;

    if (!items.length) {
      listEl.innerHTML = '<div class="text-[10px] text-[#8492AE] p-3 text-center border border-dashed border-[#252C40] rounded">No animations match your current filters.</div>';
      return;
    }

    listEl.innerHTML = items.map(item => {
      const isSel = item.id === selectedId;
      const swatches = (item.palette || []).slice(0, 4).map(hex =>
        `<span class="anm-swatch-dot" style="background:${escHtml(hex)};" title="${escHtml(hex)}"></span>`
      ).join('');
      return `
        <div class="anm-item-card${isSel ? ' is-selected' : ''}" data-anm-id="${escHtml(item.id)}">
          <div class="anm-item-top">
            <span class="anm-item-id">${escHtml(item.id)}</span>
            <div class="flex items-center gap-1">
              <span class="anm-badge anm-target-pill">${escHtml(item.target)}</span>
              <span class="anm-badge ${statusBadgeClass(item.status)}">${escHtml(item.status)}</span>
            </div>
          </div>
          <div class="anm-item-name">${escHtml(item.name)}</div>
          <div class="anm-item-meta">
            <span>${escHtml(item.category)} · ${escHtml(item.mode)}</span>
            <span class="anm-swatch-row">${swatches}</span>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-anm-id]').forEach(card => {
      card.addEventListener('click', () => {
        selectAnimation(card.getAttribute('data-anm-id'), true);
      });
    });
  }

  function renderDetailCard(item) {
    const card = q('galDetailCard');
    if (!card) return;
    if (!item) {
      card.innerHTML = '<div class="text-[10px] text-[#8492AE]">Select an animation on the left to inspect its CP - MDS metadata and test live playback.</div>';
      return;
    }

    const isUnbuilt = item.playback && item.playback.kind === 'unbuilt';
    const swatches = (item.palette || []).map(hex =>
      `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#090A0F] border border-[#252C40] text-[9px]"><span class="anm-swatch-dot" style="background:${escHtml(hex)};"></span>${escHtml(hex)}</span>`
    ).join('');

    card.innerHTML = `
      <div class="anim-card-hdr">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[#FCEE0A]">${escHtml(item.id)}</span>
          <span class="text-white">${escHtml(item.name)}</span>
          <span class="anm-badge ${statusBadgeClass(item.status)}">${escHtml(item.status)}</span>
          <span class="anm-badge anm-target-pill">${escHtml(item.target)}</span>
        </div>
        <div class="flex flex-wrap gap-1">
          <button id="galCloneCreatorBtn" type="button" class="anim-btn primary">${isUnbuilt ? '⚡ Build in Creator' : '✎ Clone to Creator'}</button>
          <button id="galSendGameBtn" type="button" class="anim-btn cyan">Test in Game</button>
          <button id="galCopyTsvBtn" type="button" class="anim-btn">Copy Sheet TSV</button>
          ${item.sfxCue ? `<button id="galPlaySfxBtn" type="button" class="anim-btn green">♪ ${escHtml(item.sfxCue.replace(/^sfx_/, ''))}</button>` : ''}
        </div>
      </div>

      ${isUnbuilt ? `<div class="text-[10px] px-2 py-1 rounded bg-[#FF00551A] border border-[#FF005555] text-[#FF88AA]">
        Not yet implemented in the game engine — click <strong>⚡ Build in Creator</strong> to author &amp; export this spec visually!
      </div>` : ''}

      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
        <div><span class="text-[#8492AE]">Category:</span> <span class="text-white">${escHtml(item.category)}</span></div>
        <div><span class="text-[#8492AE]">Mode / Cadence:</span> <span class="text-[#00F0FF]">${escHtml(item.mode)}</span></div>
        <div><span class="text-[#8492AE]">Trigger:</span> <span class="text-white">${escHtml(item.trigger || '-')}</span></div>
        <div><span class="text-[#8492AE]">Engine File:</span> <span class="text-[#00FF9D]">${escHtml(item.file || '-')}</span></div>
        <div><span class="text-[#8492AE]">Glyphs:</span> <span class="text-[#FCEE0A] font-bold">${escHtml(item.glyphs || '-')}</span></div>
        <div><span class="text-[#8492AE]">Priority / SFX:</span> <span class="text-white">${escHtml(item.priority || 'Med')} · ${escHtml(item.sfxCue || 'None')}</span></div>
      </div>

      <div class="text-[10px] text-[#CBD5E1]"><span class="text-[#8492AE]">Notes:</span> ${escHtml(item.notes || '-')}</div>
      <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span class="text-[9px] text-[#8492AE] uppercase">Palette:</span>
        ${swatches || '<span class="text-[9px] text-[#8492AE]">Default</span>'}
      </div>
    `;

    const cloneBtn = q('galCloneCreatorBtn');
    if (cloneBtn) {
      cloneBtn.addEventListener('click', () => {
        const bp = CATALOG.toCreatorBlueprint(item);
        if (window.NCS_ANIM_CREATOR && typeof window.NCS_ANIM_CREATOR.loadBlueprint === 'function') {
          window.NCS_ANIM_CREATOR.loadBlueprint(bp);
        }
        if (window.NCS_TABS && typeof window.NCS_TABS.switchTab === 'function') {
          window.NCS_TABS.switchTab('creator');
        }
        showToast('Loaded ' + item.id + ' into Animation Creator');
      });
    }

    const sendBtn = q('galSendGameBtn');
    if (sendBtn) {
      sendBtn.addEventListener('click', () => {
        if (!window.AnimPlayer) {
          showToast('AnimPlayer not loaded');
          return;
        }
        const bp = CATALOG.toCreatorBlueprint(item);
        const slot = item.target === '80x12' ? 'header' : (item.target === '22x16' ? 'player-v' : 'enemy');
        if (window.AnimPlayer.pushToLiveBridge(slot, bp)) {
          showToast(`Sent ${item.id} to Live Game [${slot.toUpperCase()}]!`);
        } else {
          showToast('Live Bridge storage blocked');
        }
      });
    }

    const copyBtn = q('galCopyTsvBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        copyText(buildTsvRow(item), 'Copied CP - MDS row (TSV)');
      });
    }

    const sfxBtn = q('galPlaySfxBtn');
    if (sfxBtn && item.sfxCue) {
      sfxBtn.addEventListener('click', () => STAGE.playSfx(item.sfxCue));
    }
  }

  function renderStackChips() {
    const el = q('galStackChips');
    if (!el || !stageCtrl) return;

    const chips = [];
    stageCtrl.stackedStatuses.forEach(sk => {
      chips.push({ kind: 'status', val: sk, label: 'STATUS: ' + sk });
    });
    stageCtrl.stackedShaders.forEach((sh, idx) => {
      chips.push({ kind: 'shader', val: String(idx), label: 'SHADER: ' + sh.mode.toUpperCase() + (sh.animated ? ' (ANIM)' : '') });
    });
    stageCtrl.stackedCustomIds.forEach(cid => {
      const def = window.AnimPlayer ? window.AnimPlayer.get(cid) : null;
      chips.push({ kind: 'custom', val: cid, label: 'ANIM: ' + (def ? def.name : cid) });
    });

    if (!chips.length) {
      el.innerHTML = '<span class="text-[9px] text-[#8492AE]">No stacked layers — add statuses, shaders, or custom anims above to test combined readability.</span>';
      return;
    }

    el.innerHTML = chips.map(ch =>
      `<span class="anm-stack-chip">${escHtml(ch.label)} <button type="button" data-rm-kind="${ch.kind}" data-rm-val="${escHtml(ch.val)}" title="Remove">✕</button></span>`
    ).join('');

    el.querySelectorAll('[data-rm-kind]').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = btn.getAttribute('data-rm-kind');
        const v = btn.getAttribute('data-rm-val');
        if (k === 'status') {
          stageCtrl.stackedStatuses = stageCtrl.stackedStatuses.filter(s => s !== v);
        } else if (k === 'shader') {
          stageCtrl.stackedShaders.splice(parseInt(v, 10), 1);
        } else if (k === 'custom') {
          stageCtrl.stackedCustomIds = stageCtrl.stackedCustomIds.filter(id => id !== v);
        }
        renderStackChips();
        stageCtrl.renderNow();
      });
    });
  }

  // --------------------------------------------------------------------------
  // SELECTION & STAGE SYNC
  // --------------------------------------------------------------------------
  async function selectAnimation(anmId, playAudio = false) {
    const item = CATALOG.getById(anmId) || CATALOG.getAllItems()[0];
    if (!item) return;
    selectedId = item.id;

    // Highlight active card
    if (rootEl) {
      rootEl.querySelectorAll('.anm-item-card').forEach(el => {
        el.classList.toggle('is-selected', el.getAttribute('data-anm-id') === selectedId);
      });
    }

    renderDetailCard(item);

    if (stageCtrl) {
      if (autoMatchTarget) {
        const bestBackdrop = STAGE.pickDefaultBackdropIdForTarget(item.target);
        if (bestBackdrop && bestBackdrop !== stageCtrl.backdropId) {
          const sel = q('galBackdropSelect');
          if (sel) sel.value = bestBackdrop;
          await stageCtrl.setBackdrop(bestBackdrop);
        }
      }
      stageCtrl.setGalleryItem(item, true);
      if (playAudio && item.sfxCue) STAGE.playSfx(item.sfxCue);
      syncPlayPauseBtn();
    }
  }

  function syncPlayPauseBtn() {
    const btn = q('galPlayPauseBtn');
    if (!btn || !stageCtrl) return;
    btn.textContent = stageCtrl.playing ? '⏸ Pause' : '▶ Play';
    btn.className = stageCtrl.playing ? 'anim-btn cyan' : 'anim-btn primary';
  }

  // --------------------------------------------------------------------------
  // EVENT WIRING
  // --------------------------------------------------------------------------
  function bindEvents() {
    // CSV Importer
    q('galCsvInput')?.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const res = CATALOG.importCsvText(String(ev.target.result || ''), file.name);
        if (res.ok) {
          populateCategoryAndCustomSelects();
          renderKpis();
          renderCatalogList();
          renderDetailCard(CATALOG.getById(selectedId));
          showToast(`Synced ${file.name}: ${res.updated} updated, ${res.added} new`);
        } else {
          showToast(res.error || 'CSV import failed');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Sync Custom Bank & Studio Canvas
    q('galRefreshBtn')?.addEventListener('click', async () => {
      if (window.AnimPlayer) await window.AnimPlayer.loadBank('../data/custom_anims.json');
      populateCategoryAndCustomSelects();
      renderKpis();
      renderCatalogList();
      if (stageCtrl && stageCtrl.backdropId === '__studio_canvas__') {
        await stageCtrl.setBackdrop('__studio_canvas__');
      }
      showToast('Gallery synced with custom_anims.json & Studio');
    });

    // Filters
    q('galSearchInput')?.addEventListener('input', e => {
      filters.search = e.target.value || '';
      renderCatalogList();
    });
    q('galStatusFilter')?.addEventListener('change', e => {
      filters.status = e.target.value;
      renderKpis();
      renderCatalogList();
    });
    q('galCategoryFilter')?.addEventListener('change', e => {
      filters.category = e.target.value;
      renderCatalogList();
    });
    q('galTargetFilter')?.addEventListener('change', e => {
      filters.target = e.target.value;
      renderCatalogList();
    });
    q('galClearFiltersBtn')?.addEventListener('click', () => {
      filters.search = '';
      filters.status = 'ALL';
      filters.category = 'ALL';
      filters.target = 'ALL';
      if (q('galSearchInput')) q('galSearchInput').value = '';
      if (q('galStatusFilter')) q('galStatusFilter').value = 'ALL';
      if (q('galCategoryFilter')) q('galCategoryFilter').value = 'ALL';
      if (q('galTargetFilter')) q('galTargetFilter').value = 'ALL';
      renderKpis();
      renderCatalogList();
    });

    // Transport Controls
    q('galPlayPauseBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.setPlaying(!stageCtrl.playing);
      syncPlayPauseBtn();
    });
    q('galStepPrevBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.stepFrame(-1);
      syncPlayPauseBtn();
    });
    q('galStepNextBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.stepFrame(1);
      syncPlayPauseBtn();
    });
    q('galTriggerBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.triggerCurrentBurst(true);
      syncPlayPauseBtn();
    });
    q('galSpeedSelect')?.addEventListener('change', e => {
      if (stageCtrl) stageCtrl.setSpeed(parseFloat(e.target.value) || 1);
    });
    q('galScrubSlider')?.addEventListener('input', e => {
      if (!stageCtrl) return;
      const norm = (parseInt(e.target.value, 10) || 0) / 1000;
      stageCtrl.scrubTo(norm);
      syncPlayPauseBtn();
    });

    // Backdrop & Frame Controls
    q('galBackdropSelect')?.addEventListener('change', async e => {
      if (stageCtrl) await stageCtrl.setBackdrop(e.target.value);
    });
    q('galAutoMatchChk')?.addEventListener('change', e => {
      autoMatchTarget = e.target.checked;
    });
    q('galLocalSpriteInput')?.addEventListener('change', async e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const res = await STAGE.registerLocalBackdropFile(file);
        STAGE.populateBackdropSelect(q('galBackdropSelect'), res.id);
        autoMatchTarget = false;
        if (q('galAutoMatchChk')) q('galAutoMatchChk').checked = false;
        if (stageCtrl) await stageCtrl.setBackdrop(res.id);
      } catch (_) {}
      e.target.value = '';
    });

    q('galP11Btn')?.addEventListener('click', e => {
      if (!stageCtrl) return;
      stageCtrl.setFrameStyle(!stageCtrl.p11Mode, stageCtrl.crtMode);
      e.target.classList.toggle('is-toggled', stageCtrl.p11Mode);
    });
    q('galCrtBtn')?.addEventListener('click', e => {
      if (!stageCtrl) return;
      stageCtrl.setFrameStyle(stageCtrl.p11Mode, !stageCtrl.crtMode);
      e.target.classList.toggle('is-toggled', stageCtrl.crtMode);
    });
    q('galAudioBtn')?.addEventListener('click', e => {
      const next = !STAGE.isAudioEnabled();
      STAGE.setAudioEnabled(next);
      e.target.textContent = next ? 'SFX:ON' : 'SFX:OFF';
      e.target.classList.toggle('is-toggled', next);
    });

    // Multi-Layer Stacker
    q('galAddStatusBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      const val = q('galStackStatusSel')?.value;
      if (val && !stageCtrl.stackedStatuses.includes(val)) {
        stageCtrl.stackedStatuses.push(val);
        if (window.SpriteAnim && window.STATUS_EFFECTS && window.STATUS_EFFECTS[val]) {
          window.SpriteAnim.triggerCast(stageCtrl.unitId, window.STATUS_EFFECTS[val].pattern, { duration: 1000 });
        }
        renderStackChips();
        stageCtrl.renderNow();
      }
    });
    q('galAddShaderBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      const mode = q('galStackShaderSel')?.value;
      if (!mode) return;
      const animated = mode !== 'grunge' && mode !== 'wear';
      stageCtrl.stackedShaders = stageCtrl.stackedShaders.filter(s => s.mode !== mode);
      stageCtrl.stackedShaders.push({ mode, intensity: 0.72, animated, seed: 42 });
      renderStackChips();
      stageCtrl.renderNow();
    });
    q('galAddCustomBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      const cid = q('galStackCustomSel')?.value;
      if (cid && !stageCtrl.stackedCustomIds.includes(cid)) {
        stageCtrl.stackedCustomIds.push(cid);
        renderStackChips();
        stageCtrl.renderNow();
      }
    });
    q('galStackPresetBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.stackedStatuses = ['BURN', 'SHOCK', 'BLEED'];
      if (window.SpriteAnim) {
        ['burn', 'shock', 'bleed'].forEach(p => window.SpriteAnim.triggerCast(stageCtrl.unitId, p, { duration: 1100 }));
      }
      renderStackChips();
      stageCtrl.renderNow();
      showToast('Stacked: BURN + SHOCK + BLEED');
    });
    q('galStackClearBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.stackedStatuses = [];
      stageCtrl.stackedShaders = [];
      stageCtrl.stackedCustomIds = [];
      if (window.SpriteAnim) window.SpriteAnim.clearUnit(stageCtrl.unitId);
      renderStackChips();
      stageCtrl.renderNow();
    });

    // Action Overlay Transform Controls (ANM-064 / ANM-065)
    const syncActionTransform = () => {
      if (!stageCtrl) return;
      stageCtrl.actionTransform = {
        rot90: q('galActRotSel')?.value || 'auto',
        flipH: q('galActFlipHSel')?.value || 'auto',
        flipV: q('galActFlipVSel')?.value || 'auto',
        weather: q('galActWeatherSel')?.value || 'auto'
      };
    };
    ['galActRotSel', 'galActFlipHSel', 'galActFlipVSel', 'galActWeatherSel'].forEach(id => {
      q(id)?.addEventListener('change', syncActionTransform);
    });

    rootEl.querySelectorAll('[data-gal-overlay]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!stageCtrl) return;
        syncActionTransform();
        const cat = btn.getAttribute('data-gal-overlay');
        const varRaw = btn.getAttribute('data-gal-var');
        const varIdx = (varRaw !== null && varRaw !== '') ? parseInt(varRaw, 10) : undefined;
        stageCtrl.triggerActionOverlay(cat, varIdx);
        STAGE.playSfx(cat === 'shock' ? 'sfx_short_circuit' : (cat === 'special' ? 'sfx_crit_hit' : 'sfx_pistol_shot'));
      });
    });

    rootEl.querySelectorAll('[data-gal-pat]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!stageCtrl || !window.SpriteAnim) return;
        const pat = btn.getAttribute('data-gal-pat');
        window.SpriteAnim.triggerCast(stageCtrl.unitId, pat, { duration: 950, cryptic: pat === 'enemy_daemon' });
        STAGE.playSfx(pat.startsWith('item_') ? 'sfx_item_heal' : 'sfx_enemy_armor_up');
      });
    });
  }

  // --------------------------------------------------------------------------
  // LIFECYCLE: MOUNT / ACTIVATE / DEACTIVATE / REFRESH
  // --------------------------------------------------------------------------
  async function mount(containerEl) {
    rootEl = typeof containerEl === 'string' ? document.getElementById(containerEl) : containerEl;
    if (!rootEl || mounted) return;

    rootEl.innerHTML = buildMarkup();
    mounted = true;

    stageCtrl = STAGE.createStageController({
      unitId: 'studio-gallery',
      canvasEl: q('galStageCanvas'),
      wrapEl: q('galCanvasWrap'),
      frameEl: q('galStageFrame'),
      calloutEl: q('galCalloutOverlay'),
      hudStripEl: q('galHudStrip'),
      onTickUI: ctrl => {
        const slider = q('galScrubSlider');
        const readout = q('galScrubReadout');
        if (slider && ctrl.playing) {
          slider.value = String(Math.round(ctrl.progress * 1000));
        }
        if (readout) {
          readout.textContent = `${Math.round(ctrl.elapsedMs)}ms (${Math.round(ctrl.progress * 100)}%)`;
        }
      }
    });

    bindEvents();

    await STAGE.ensureManifestLoaded();
    if (window.AnimPlayer && window.AnimPlayer.list().length === 0) {
      await window.AnimPlayer.loadBank('../data/custom_anims.json');
    }

    const defaultId = STAGE.pickDefaultBackdropIdForTarget('80x22');
    STAGE.populateBackdropSelect(q('galBackdropSelect'), defaultId);
    await stageCtrl.setBackdrop(defaultId);

    populateCategoryAndCustomSelects();
    renderKpis();
    renderCatalogList();
    renderStackChips();
    await selectAnimation(selectedId, false);
    initialized = true;
  }

  function refresh() {
    if (!mounted) return;
    populateCategoryAndCustomSelects();
    renderKpis();
    renderCatalogList();
    renderDetailCard(CATALOG.getById(selectedId));
    if (stageCtrl && stageCtrl.backdropId === '__studio_canvas__') {
      stageCtrl.setBackdrop('__studio_canvas__');
    }
  }

  async function activate() {
    if (!mounted) {
      const container = document.getElementById('tabPanelGallery');
      if (container) await mount(container);
    } else if (initialized) {
      refresh();
    }
    if (stageCtrl) stageCtrl.start();
  }

  function deactivate() {
    if (stageCtrl) stageCtrl.stop();
  }

  return {
    mount,
    activate,
    deactivate,
    refresh,
    selectAnimation
  };
})();