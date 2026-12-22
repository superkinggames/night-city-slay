// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — ANIMATION CREATOR TAB
// File 7 of 10: studio/src/anim_creator.js
//
// Powers the [Animation Creator] tab inside studio/index.html:
//  - Mode A (Procedural Layer Choreographer): Stack up to 4 motion/shader
//    layers with zone masks, glyph presets, 3-stop palettes (with 1-click
//    Cyberpunk 2077 Gradient import), density, thickness, fade envelopes & seed.
//  - Mode B (Keyframe Flipbook Editor): Frame-by-frame ASCII/Half-Block editor
//    with Onion Skinning (Prev=Cyan, Next=Magenta), Paint/Erase/Pick/Fill,
//    Shift/Flip/Rotate 90° frame transforms, per-frame ms durations, and
//    Import from Studio Canvas or local .JSON/.HTML/.TXT sprites.
//  - Procedural-to-Keyframe Baker: Convert any Mode A recipe into editable
//    Mode B keyframes in one click via AnimPlayer.bakeProceduralToFrames().
//  - Live real-engine preview via NCS_ANIM_STAGE + Live Game Bridge & Exports.
// Depends on: src/anim_player.js, data/anim_catalog.js, src/anim_stage.js,
//             data/styles_gradients.js, src/state.js
// ============================================================================
window.NCS_ANIM_CREATOR = (() => {
  const CATALOG = window.NCS_ANIM_CATALOG;
  const STAGE = window.NCS_ANIM_STAGE;
  const { showToast, clamp } = window.NCS_STATE || { showToast: () => {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) };

  const MOTIONS = [
    { id: 'sweep_up',      label: 'Sweep: Bottom → Top' },
    { id: 'sweep_down',    label: 'Sweep: Top → Bottom' },
    { id: 'sweep_right',   label: 'Sweep: Left → Right' },
    { id: 'sweep_left',    label: 'Sweep: Right → Left' },
    { id: 'sweep_diag',    label: 'Sweep: Diagonal' },
    { id: 'radial_out',    label: 'Radial: Pulse Outward' },
    { id: 'radial_in',     label: 'Radial: Collapse Inward' },
    { id: 'drip',          label: 'Cascade: Falling Drips' },
    { id: 'bolt',          label: 'Electric: Jagged Bolts' },
    { id: 'perimeter',     label: 'Aura: Perimeter Border' },
    { id: 'strobe_blocks', label: 'Glitch: Strobe Blocks' },
    { id: 'scatter',       label: 'Scatter: Sparkle Field' },
    { id: 'glitch_tear',   label: 'Glitch: Row Slice Tear' },
    { id: 'weathering',    label: 'Shader: Weathering / Camo' },
    { id: 'overlay_stamp', label: 'Impact: Reticle Burst' }
  ];

  const ZONES = [
    { id: 'opaque_only', label: 'Opaque Sprite Cells Only' },
    { id: 'full',        label: 'Full Canvas' },
    { id: 'top_2_3',     label: 'Top 2/3 (Flame Zone)' },
    { id: 'bottom_1_3',  label: 'Bottom 1/3' },
    { id: 'center',      label: 'Center Box' },
    { id: 'border',      label: 'Outer Border Only' }
  ];

  const GLYPH_PRESETS = [
    { label: 'Flame',   chars: '^~*▓░' },
    { label: 'Shock',   chars: '⚡/\\|+' },
    { label: 'Sparkle', chars: '✦*+°·' },
    { label: 'Hex',     chars: '0149AEF5C' },
    { label: 'Glitch',  chars: '░▒▓§Ø╳╬' },
    { label: 'Slash',   chars: '╳/\\#▓*' },
    { label: 'Drip',    chars: '█▓▒|v.' }
  ];

  const KF_QUICK_GLYPHS = ['█', '▀', '▄', '▓', '▒', '░', '*', '+', '✦', '⚡', '/', '\\', '╳', '#'];
  const KF_QUICK_COLORS = ['#FCEE0A', '#00F0FF', '#FF0055', '#00FF9D', '#FFFFFF', '#FF6A00'];

  let rootEl = null;
  let stageCtrl = null;
  let mounted = false;
  let initialized = false;

  // Working animation state
  let anim = createDefaultAnim();

  // Keyframe editor runtime state
  const kf = {
    activeIdx: 0,
    tool: 'brush', // 'brush' | 'erase' | 'pick' | 'fill'
    glyph: '█',
    fg: '#FCEE0A',
    bg: '#090A0F',
    bgTrans: true,
    onionSkin: true,
    showBackdropRef: true,
    cellPx: 9,
    painting: false
  };

  // --------------------------------------------------------------------------
  // HELPERS & DEFAULT FACTORY
  // --------------------------------------------------------------------------
  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function q(id) {
    return rootEl ? rootEl.querySelector('#' + id) : document.getElementById(id);
  }

  function parseTargetDims(target) {
    const m = /^(\d+)x(\d+)$/i.exec(String(target || '80x22'));
    if (m) return { cols: clamp(parseInt(m[1], 10), 8, 120), rows: clamp(parseInt(m[2], 10), 4, 60) };
    return { cols: 80, rows: 22 };
  }

  function createDefaultAnim() {
    const code = (CATALOG && CATALOG.getNextCustomAnmCode) ? CATALOG.getNextCustomAnmCode() : 'ANM-069';
    return {
      id: 'custom_neon_surge',
      anmCode: code,
      name: 'Neon Surge Prototype',
      category: 'Combat VFX',
      status: 'Prototype',
      target: '80x22',
      type: 'procedural',
      mode: 'oneshot',
      durationMs: 900,
      loopMinMs: 4000,
      loopMaxMs: 7000,
      fps: 12,
      sfxCue: 'sfx_short_circuit',
      screenShake: false,
      screenFlash: false,
      notes: 'Authored in Studio V2 Animation Creator.',
      layers: [
        {
          id: 'layer_1',
          name: 'Primary Sweep',
          enabled: true,
          motion: 'sweep_up',
          zone: 'opaque_only',
          glyphs: '✦*+°·',
          tintOnly: false,
          blendBg: false,
          colors: ['#00F0FF', '#FCEE0A', '#FF0055'],
          colorMode: 'band_v',
          density: 72,
          thickness: 2,
          fadeIn: 0.08,
          fadeOut: 0.16,
          seed: 42,
          shaderMode: 'rust',
          overlayCategory: 'impact'
        }
      ],
      frames: []
    };
  }

  function ensureAtLeastOneFrame() {
    const dims = parseTargetDims(anim.target);
    if (!Array.isArray(anim.frames) || !anim.frames.length) {
      anim.frames = [{ durationMs: 140, cols: dims.cols, rows: dims.rows, ops: [] }];
    }
    // Convert any dense `cells` frame into sparse `ops` for crisp editing
    anim.frames.forEach(f => {
      if (!Array.isArray(f.ops)) {
        f.ops = [];
        if (Array.isArray(f.cells)) {
          for (let r = 0; r < f.cells.length; r++) {
            const row = f.cells[r] || [];
            for (let c = 0; c < row.length; c++) {
              const cell = row[c];
              if (cell && (cell.ch !== ' ' || cell.bg)) {
                f.ops.push({ r, c, ch: cell.ch || ' ', fg: cell.fg || '#FCEE0A', bg: cell.bg || null });
              }
            }
          }
          delete f.cells;
        }
      }
      if (!f.cols) f.cols = dims.cols;
      if (!f.rows) f.rows = dims.rows;
      if (!f.durationMs) f.durationMs = 140;
    });
    kf.activeIdx = clamp(kf.activeIdx, 0, anim.frames.length - 1);
  }

  function syncTotalKeyframeDuration() {
    if (anim.type !== 'keyframe' || !Array.isArray(anim.frames) || !anim.frames.length) return;
    anim.durationMs = anim.frames.reduce((sum, f) => sum + Math.max(40, parseInt(f.durationMs, 10) || 120), 0);
  }

  function sanitizeIdFromName(code, name) {
    return String((code || 'custom') + '_' + (name || 'anim'))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 46) || ('custom_' + Date.now());
  }

  function pushToStage(retrigger = false) {
    if (!stageCtrl) return;
    if (anim.type === 'keyframe') syncTotalKeyframeDuration();
    stageCtrl.setCreatorAnim(anim);
    if (retrigger) stageCtrl.triggerCurrentBurst(false);
    else stageCtrl.renderNow();
  }

  // --------------------------------------------------------------------------
  // SHELL MARKUP
  // --------------------------------------------------------------------------
  function buildMarkup() {
    return `
      <div class="anim-workspace-shell creator-layout">
        <!-- LEFT RAIL: Metadata, Bank Loader, Mode Switch & Bake Controls -->
        <aside class="anim-rail">
          <div class="anim-card">
            <div class="anim-card-hdr">
              <span class="text-[#FCEE0A]">ANIMATION SPEC &amp; TIMING</span>
              <button id="crNewBlankBtn" type="button" class="anim-btn" style="padding:2px 6px;">+ New</button>
            </div>

            <!-- Load existing bank item -->
            <div class="flex gap-1">
              <select id="crLoadBankSel" class="anim-select flex-1" title="Load an existing custom animation from bank"></select>
              <button id="crLoadBankBtn" type="button" class="anim-btn cyan">Load</button>
            </div>

            <div class="grid grid-cols-[95px_1fr] gap-1.5">
              <label class="anim-label">ANM Code
                <input id="crAnmCode" type="text" class="anim-input" value="ANM-069" />
              </label>
              <label class="anim-label">Animation Name
                <input id="crName" type="text" class="anim-input" value="Neon Surge Prototype" />
              </label>
            </div>

            <div class="grid grid-cols-2 gap-1.5">
              <label class="anim-label">Category
                <select id="crCategory" class="anim-select">
                  <option value="Combat VFX">Combat VFX</option>
                  <option value="Status Effects">Status Effects</option>
                  <option value="Quick Hacks">Quick Hacks</option>
                  <option value="Banners & Headers">Banners &amp; Headers</option>
                  <option value="Action Overlays">Action Overlays</option>
                  <option value="Weathering & Shaders">Weathering &amp; Shaders</option>
                  <option value="Progression & Hubs">Progression &amp; Hubs</option>
                  <option value="Belt & Enemy AI">Belt &amp; Enemy AI</option>
                  <option value="Custom">Custom</option>
                </select>
              </label>
              <label class="anim-label">Target Slot
                <select id="crTarget" class="anim-select">
                  <option value="80x22">Unit / Portrait (80×22)</option>
                  <option value="80x12">Header / Banner (80×12)</option>
                  <option value="80x14">Hub Header (80×14)</option>
                  <option value="22x16">V Emblem / Action (22×16)</option>
                </select>
              </label>
            </div>

            <div class="grid grid-cols-3 gap-1.5">
              <label class="anim-label">Playback
                <select id="crMode" class="anim-select">
                  <option value="oneshot">One-Shot</option>
                  <option value="loop">Loop (4-7s)</option>
                  <option value="continuous">Continuous</option>
                </select>
              </label>
              <label class="anim-label">Duration (ms)
                <input id="crDuration" type="number" min="100" max="10000" step="50" class="anim-input" value="900" />
              </label>
              <label class="anim-label">FPS
                <input id="crFps" type="number" min="2" max="30" class="anim-input" value="12" />
              </label>
            </div>

            <div id="crLoopRangeRow" class="grid grid-cols-2 gap-1.5 hidden">
              <label class="anim-label">Loop Min (ms)
                <input id="crLoopMin" type="number" min="500" max="20000" step="250" class="anim-input" value="4000" />
              </label>
              <label class="anim-label">Loop Max (ms)
                <input id="crLoopMax" type="number" min="500" max="30000" step="250" class="anim-input" value="7000" />
              </label>
            </div>

            <div class="flex items-end gap-1">
              <label class="anim-label flex-1">Paired 8-Bit SFX Cue
                <select id="crSfxSel" class="anim-select"></select>
              </label>
              <button id="crTestSfxBtn" type="button" class="anim-btn green" title="Audition SFX cue">♪</button>
            </div>

            <div class="flex flex-wrap items-center gap-3 text-[10px] text-[#E2E8F0]">
              <label class="flex items-center gap-1 cursor-pointer"><input id="crShakeChk" type="checkbox" class="accent-[#FF0055]" /> Screen Shake</label>
              <label class="flex items-center gap-1 cursor-pointer"><input id="crFlashChk" type="checkbox" class="accent-[#FCEE0A]" /> Crit Flash</label>
            </div>

            <label class="anim-label">CP - MDS Notes / Trigger
              <textarea id="crNotes" rows="2" class="anim-textarea" placeholder="Describe when this triggers in-game..."></textarea>
            </label>
          </div>

          <!-- CREATION MODE SWITCHER + PROCEDURAL -> KEYFRAME BAKER -->
          <div class="anim-card">
            <div class="anim-card-hdr">
              <span class="text-[#00F0FF]">AUTHORING ENGINE</span>
              <span id="crTypeBadge" class="anm-badge anm-status-prototype">PROCEDURAL</span>
            </div>

            <div class="creator-mode-switch">
              <button id="crModeProcBtn" type="button" class="creator-mode-btn is-active">Mode A: Procedural</button>
              <button id="crModeKfBtn" type="button" class="creator-mode-btn">Mode B: Keyframes</button>
            </div>

            <div id="crBakeBox" class="pt-1.5 border-t border-[#1F2638] flex flex-col gap-1.5">
              <div class="flex items-center justify-between text-[9px] text-[#8492AE]">
                <span class="font-bold text-[#FCEE0A]">BAKE PROCEDURAL → KEYFRAMES</span>
                <label class="flex items-center gap-1 cursor-pointer text-white">
                  <input id="crBakeOverlayOnlyChk" type="checkbox" checked class="accent-[#00FF9D]" /> Overlay Only
                </label>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="text-[10px] text-[#8492AE]">Frames</span>
                <input id="crBakeCount" type="number" min="2" max="24" value="8" class="anim-input" style="width:56px;text-align:right;" />
                <button id="crBakeBtn" type="button" class="anim-btn primary flex-1">⚡ Bake to Flipbook</button>
              </div>
            </div>
          </div>
        </aside>

        <!-- CENTER COLUMN: Live Stage, Scrubber, Keyframe Flipbook Dock & Export Bar -->
        <section class="anim-stage-col">
          <!-- Transport & Backdrop Controls -->
          <div class="anim-transport-bar">
            <div class="flex flex-wrap items-center gap-1.5">
              <button id="crPlayPauseBtn" type="button" class="anim-btn cyan">⏸ Pause</button>
              <button id="crStepPrevBtn" type="button" class="anim-btn" title="Step Back">⏮</button>
              <button id="crStepNextBtn" type="button" class="anim-btn" title="Step Forward">⏭</button>
              <button id="crTriggerBtn" type="button" class="anim-btn primary">▶ Test Burst</button>
              <select id="crSpeedSelect" class="anim-select" style="width:auto;">
                <option value="0.25">0.25×</option>
                <option value="0.5">0.5×</option>
                <option value="1" selected>1.0×</option>
                <option value="2">2.0×</option>
              </select>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <select id="crBackdropSelect" class="anim-select" style="width:195px;" title="Preview sprite backdrop"></select>
              <label class="anim-btn cursor-pointer" title="Load local sprite backdrop">
                +Sprite
                <input id="crLocalSpriteInput" type="file" accept=".json,.html,.txt" class="hidden" />
              </label>
              <button id="crP11Btn" type="button" class="anim-btn is-toggled">P11 XL</button>
              <button id="crCrtBtn" type="button" class="anim-btn is-toggled">CRT</button>
              <button id="crAudioBtn" type="button" class="anim-btn is-toggled">SFX:ON</button>
            </div>
          </div>

          <!-- Real-Engine Preview Canvas -->
          <div class="anim-stage-viewport">
            <div id="crStageFrame" class="anim-stage-frame is-p11 is-crt">
              <div id="crCanvasWrap" class="anim-canvas-wrap">
                <div id="crCalloutOverlay" class="anim-callout-overlay"></div>
                <canvas id="crStageCanvas" class="anim-stage-canvas"></canvas>
              </div>
              <div id="crHudStrip" class="anim-hud-preview-strip"></div>
            </div>
          </div>

          <!-- Scrubber Bar -->
          <div class="anim-scrub-bar">
            <span class="font-bold text-[#FCEE0A]">SCRUB</span>
            <input id="crScrubSlider" type="range" min="0" max="1000" value="0" />
            <span id="crScrubReadout" style="min-width:96px;text-align:right;">0ms (0%)</span>
          </div>

          <!-- MODE B: KEYFRAME FLIPBOOK EDITOR & TIMELINE (Shown when type === 'keyframe') -->
          <div id="crKeyframeDock" class="kf-editor-panel hidden">
            <div class="kf-paint-toolbar">
              <button type="button" data-kftool="brush" class="anim-btn is-toggled">Brush</button>
              <button type="button" data-kftool="erase" class="anim-btn">Erase</button>
              <button type="button" data-kftool="pick" class="anim-btn">Pick</button>
              <button type="button" data-kftool="fill" class="anim-btn">Fill</button>
              <span class="text-[#8492AE] pl-1">Glyph</span>
              <input id="kfGlyphInput" type="text" maxlength="2" value="█" class="anim-input text-center" style="width:30px;padding:2px;" />
              <div id="kfQuickGlyphs" class="flex gap-0.5"></div>
              <span class="text-[#8492AE] pl-1">FG</span>
              <input id="kfFgPicker" type="color" value="#FCEE0A" class="w-5 h-5 bg-transparent border-0 cursor-pointer" />
              <span class="text-[#8492AE]">BG</span>
              <input id="kfBgPicker" type="color" value="#090A0F" class="w-5 h-5 bg-transparent border-0 cursor-pointer" />
              <label class="flex items-center gap-0.5 text-[9px] text-[#8492AE] cursor-pointer">
                <input id="kfBgTransChk" type="checkbox" checked class="accent-[#00F0FF]" /> NoBG
              </label>
              <div id="kfQuickColors" class="flex gap-0.5"></div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <div class="flex flex-wrap items-center gap-1">
                <span class="text-[#8492AE] font-bold">FRAME SHIFT:</span>
                <button id="kfShiftLeftBtn" type="button" class="anim-btn">←</button>
                <button id="kfShiftRightBtn" type="button" class="anim-btn">→</button>
                <button id="kfShiftUpBtn" type="button" class="anim-btn">↑</button>
                <button id="kfShiftDownBtn" type="button" class="anim-btn">↓</button>
                <button id="kfFlipHBtn" type="button" class="anim-btn">⇄ Flip H</button>
                <button id="kfFlipVBtn" type="button" class="anim-btn">⇅ Flip V</button>
                <button id="kfRot90Btn" type="button" class="anim-btn">↻ 90°</button>
                <button id="kfClearFrameBtn" type="button" class="anim-btn danger">Clear Frame</button>
              </div>
              <div class="flex flex-wrap items-center gap-2 text-[#8492AE]">
                <label class="flex items-center gap-1 cursor-pointer text-[#00F0FF]">
                  <input id="kfOnionChk" type="checkbox" checked class="accent-[#00F0FF]" /> Onion Skin
                </label>
                <label class="flex items-center gap-1 cursor-pointer text-white">
                  <input id="kfRefChk" type="checkbox" checked class="accent-[#FCEE0A]" /> Ref Sprite
                </label>
                <label class="flex items-center gap-1">
                  Zoom <input id="kfZoomSlider" type="range" min="6" max="16" value="9" class="w-16" />
                </label>
              </div>
            </div>

            <!-- Interactive Onion-Skinned Cell Canvas -->
            <div class="kf-grid-viewport">
              <div id="kfCellGrid" class="kf-cell-grid"></div>
            </div>

            <!-- Horizontal Keyframe Timeline Strip -->
            <div class="flex flex-wrap items-center justify-between gap-1.5">
              <span class="text-[10px] font-bold text-[#FCEE0A]">KEYFRAME TIMELINE</span>
              <div class="flex flex-wrap gap-1">
                <button id="kfAddFrameBtn" type="button" class="anim-btn green">+ Add Frame</button>
                <button id="kfDupFrameBtn" type="button" class="anim-btn cyan">⧉ Duplicate</button>
                <button id="kfMoveLeftBtn" type="button" class="anim-btn" title="Move frame earlier">◀</button>
                <button id="kfMoveRightBtn" type="button" class="anim-btn" title="Move frame later">▶</button>
                <button id="kfDelFrameBtn" type="button" class="anim-btn danger">✕ Delete</button>
              </div>
            </div>
            <div id="kfTimelineStrip" class="kf-timeline-strip"></div>
          </div>

          <!-- CREATOR EXPORT & LIVE BRIDGE FOOTER BAR -->
          <div class="anim-export-bar mt-auto">
            <div class="flex flex-wrap items-center gap-1.5">
              <button id="crSaveBankBtn" type="button" class="anim-btn green" title="Save into live Gallery &amp; custom_anims bank">Save to Bank</button>
              <button id="crTestLiveGameBtn" type="button" class="anim-btn cyan" title="Push live to open Night City Slay tab">Test in Live Game</button>
              <label class="anim-btn cursor-pointer" title="Import an exported animation .JSON file">
                Import .JSON
                <input id="crImportJsonInput" type="file" accept=".json" class="hidden" />
              </label>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button id="crExportRecipeBtn" type="button" class="anim-btn primary">.JSON Recipe</button>
              <button id="crExportBankBtn" type="button" class="anim-btn">custom_anims.json</button>
              <button id="crCopyJsBtn" type="button" class="anim-btn">Copy Game JS</button>
              <button id="crCopyTsvBtn" type="button" class="anim-btn">Copy Sheet TSV</button>
              <button id="crExportSheetPngBtn" type="button" class="anim-btn danger">Sheet .PNG</button>
            </div>
          </div>
        </section>

        <!-- RIGHT RAIL: Mode A Procedural Layers Stack OR Mode B Keyframe Tools -->
        <aside class="anim-rail right-rail">
          <!-- Mode A Right Panel -->
          <div id="crProcRightPanel" class="flex flex-col gap-2">
            <div class="anim-card">
              <div class="anim-card-hdr">
                <span class="text-[#00F0FF]">PROCEDURAL LAYERS (<span id="crLayerCount">1</span>/4)</span>
                <button id="crAddLayerBtn" type="button" class="anim-btn primary" style="padding:2px 7px;">+ Add Layer</button>
              </div>
              <div class="text-[9px] text-[#8492AE]">
                Stack up to 4 motion, glitch, or weathering passes. Layers render top-to-bottom onto the live game engine.
              </div>
            </div>
            <div id="crLayersList" class="flex flex-col gap-2"></div>
          </div>

          <!-- Mode B Right Panel -->
          <div id="crKfRightPanel" class="hidden flex flex-col gap-2">
            <div class="anim-card">
              <div class="anim-card-hdr">
                <span class="text-[#FCEE0A]">KEYFRAME INSPECTOR</span>
                <span id="crKfDimBadge" class="anm-badge anm-target-pill">80×22</span>
              </div>
              <div id="crKfSummary" class="text-[10px] text-[#CBD5E1] flex flex-col gap-1"></div>
              <div class="grid grid-cols-1 gap-1.5 pt-1">
                <button id="kfImportStudioBtn" type="button" class="anim-btn cyan">Import Art Studio Canvas → Frame</button>
                <label class="anim-btn text-center cursor-pointer">
                  Import .JSON / .HTML File → Frame
                  <input id="kfImportFileInput" type="file" accept=".json,.html,.txt" class="hidden" />
                </label>
                <button id="kfResizeAllBtn" type="button" class="anim-btn">Resize All Frames to Target Slot</button>
              </div>
            </div>

            <div class="anim-card">
              <div class="anim-card-hdr">
                <span class="text-[#00FF9D]">QUICK FRAME STAMPERS</span>
              </div>
              <div class="text-[9px] text-[#8492AE]">Stamp starter shapes into the active keyframe using your active FG color:</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button type="button" data-kf-stamp="border" class="anim-btn">Neon Border</button>
                <button type="button" data-kf-stamp="crosshair" class="anim-btn">Crosshair</button>
                <button type="button" data-kf-stamp="scanline" class="anim-btn">Scanline Bar</button>
                <button type="button" data-kf-stamp="burst" class="anim-btn">Star Burst</button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // SYNC LEFT RAIL FORM FIELDS <-> `anim`
  // --------------------------------------------------------------------------
  function populateBankAndSfxSelects() {
    const bankSel = q('crLoadBankSel');
    if (bankSel) {
      const list = (window.AnimPlayer && window.AnimPlayer.list) ? window.AnimPlayer.list() : [];
      if (!list.length) {
        bankSel.innerHTML = '<option value="">-- Bank Empty --</option>';
      } else {
        bankSel.innerHTML = '<option value="">-- Load Saved / Prototype --</option>' +
          list.map(a => `<option value="${escHtml(a.id)}">${escHtml(a.anmCode || 'CUST')} · ${escHtml(a.name)}</option>`).join('');
      }
    }

    const sfxSel = q('crSfxSel');
    if (sfxSel) {
      const cues = STAGE.listSfxCues();
      sfxSel.innerHTML = '<option value="">(None)</option>' +
        cues.map(id => `<option value="${escHtml(id)}"${id === anim.sfxCue ? ' selected' : ''}>${escHtml(id)}</option>`).join('');
    }
  }

  function syncFormFromAnim() {
    if (!rootEl) return;
    if (q('crAnmCode')) q('crAnmCode').value = anim.anmCode || 'ANM-069';
    if (q('crName')) q('crName').value = anim.name || '';
    if (q('crCategory')) q('crCategory').value = anim.category || 'Combat VFX';
    if (q('crTarget')) q('crTarget').value = anim.target || '80x22';
    if (q('crMode')) q('crMode').value = anim.mode || 'oneshot';
    if (q('crDuration')) q('crDuration').value = anim.durationMs || 900;
    if (q('crFps')) q('crFps').value = anim.fps || 12;
    if (q('crLoopMin')) q('crLoopMin').value = anim.loopMinMs || 4000;
    if (q('crLoopMax')) q('crLoopMax').value = anim.loopMaxMs || 7000;
    if (q('crLoopRangeRow')) q('crLoopRangeRow').classList.toggle('hidden', anim.mode !== 'loop');
    if (q('crSfxSel')) q('crSfxSel').value = anim.sfxCue || '';
    if (q('crShakeChk')) q('crShakeChk').checked = !!anim.screenShake;
    if (q('crFlashChk')) q('crFlashChk').checked = !!anim.screenFlash;
    if (q('crNotes')) q('crNotes').value = anim.notes || '';

    const isKf = anim.type === 'keyframe';
    if (q('crModeProcBtn')) q('crModeProcBtn').classList.toggle('is-active', !isKf);
    if (q('crModeKfBtn')) q('crModeKfBtn').classList.toggle('is-active', isKf);
    if (q('crTypeBadge')) {
      q('crTypeBadge').textContent = isKf ? 'KEYFRAME' : 'PROCEDURAL';
      q('crTypeBadge').className = isKf ? 'anm-badge anm-status-custom' : 'anm-badge anm-status-prototype';
    }
    if (q('crBakeBox')) q('crBakeBox').classList.toggle('hidden', isKf);
    if (q('crKeyframeDock')) q('crKeyframeDock').classList.toggle('hidden', !isKf);
    if (q('crProcRightPanel')) q('crProcRightPanel').classList.toggle('hidden', isKf);
    if (q('crKfRightPanel')) q('crKfRightPanel').classList.toggle('hidden', !isKf);

    if (isKf) {
      ensureAtLeastOneFrame();
      renderKeyframeEditor();
    } else {
      renderProceduralLayers();
    }
    pushToStage(false);
  }

  // --------------------------------------------------------------------------
  // MODE A: PROCEDURAL LAYERS UI
  // --------------------------------------------------------------------------
  function buildGradientOptionsHtml() {
    const grads = (window.NCS_STYLES_GRADIENTS && window.NCS_STYLES_GRADIENTS.STYLES) || [];
    return '<option value="">Pull Cyberpunk 2077 Gradient...</option>' +
      grads.map(g => `<option value="${escHtml(g.id)}">${escHtml(g.name)}</option>`).join('');
  }

  function renderProceduralLayers() {
    const listEl = q('crLayersList');
    const cntEl = q('crLayerCount');
    if (!listEl) return;

    if (!Array.isArray(anim.layers) || !anim.layers.length) {
      anim.layers = [window.AnimPlayer ? window.AnimPlayer.normalizeLayer({}, 0) : createDefaultAnim().layers[0]];
    }
    if (cntEl) cntEl.textContent = String(anim.layers.length);
    const addBtn = q('crAddLayerBtn');
    if (addBtn) addBtn.disabled = anim.layers.length >= 4;

    const gradOpts = buildGradientOptionsHtml();

    listEl.innerHTML = anim.layers.map((layer, idx) => {
      const colors = Array.isArray(layer.colors) && layer.colors.length ? layer.colors : ['#00F0FF', '#FCEE0A', '#FF0055'];
      const c0 = colors[0] || '#00F0FF';
      const c1 = colors[1] || c0;
      const c2 = colors[2] || c1;
      const isShader = layer.motion === 'weathering';

      return `
        <div class="proc-layer-card${layer.enabled === false ? ' is-disabled' : ''}" data-layer-idx="${idx}">
          <div class="proc-layer-hdr">
            <label class="flex items-center gap-1.5 text-[10px] font-bold text-white cursor-pointer">
              <input type="checkbox" data-lfield="enabled" ${layer.enabled !== false ? 'checked' : ''} class="accent-[#00FF9D]" />
              <span class="text-[#00F0FF]">L${idx + 1}</span>
              <input type="text" data-lfield="name" value="${escHtml(layer.name || ('Layer ' + (idx + 1)))}" class="anim-input" style="width:128px;padding:2px 5px;font-size:10px;" />
            </label>
            <div class="flex gap-1">
              <button type="button" data-laction="dup" class="anim-btn" style="padding:1px 5px;" title="Duplicate layer">⧉</button>
              <button type="button" data-laction="del" class="anim-btn danger" style="padding:1px 5px;" title="Delete layer" ${anim.layers.length <= 1 ? 'disabled' : ''}>✕</button>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-1.5">
            <label class="anim-label">Motion / Emitter
              <select data-lfield="motion" class="anim-select">
                ${MOTIONS.map(m => `<option value="${m.id}"${m.id === layer.motion ? ' selected' : ''}>${escHtml(m.label)}</option>`).join('')}
              </select>
            </label>
            <label class="anim-label">Zone Mask
              <select data-lfield="zone" class="anim-select">
                ${ZONES.map(z => `<option value="${z.id}"${z.id === layer.zone ? ' selected' : ''}>${escHtml(z.label)}</option>`).join('')}
              </select>
            </label>
          </div>

          ${isShader ? `
            <label class="anim-label">Weathering Shader Mode
              <select data-lfield="shaderMode" class="anim-select">
                <option value="grunge"${layer.shaderMode === 'grunge' ? ' selected' : ''}>Grunge Noise</option>
                <option value="wear"${layer.shaderMode === 'wear' ? ' selected' : ''}>Scratched Wear</option>
                <option value="rust"${layer.shaderMode === 'rust' ? ' selected' : ''}>Rust &amp; Corrosion</option>
                <option value="digicamo"${layer.shaderMode === 'digicamo' ? ' selected' : ''}>Digital Camo</option>
                <option value="urbancamo"${layer.shaderMode === 'urbancamo' ? ' selected' : ''}>Urban Camo</option>
              </select>
            </label>
          ` : `
            <div class="flex flex-col gap-1">
              <div class="flex items-center justify-between gap-1">
                <span class="text-[9px] text-[#8492AE]">Glyph Pool</span>
                <div class="flex flex-wrap gap-1">
                  ${GLYPH_PRESETS.map(gp => `<button type="button" data-lpreset-glyphs="${escHtml(gp.chars)}" class="text-[8px] px-1 py-0.5 rounded bg-[#141926] border border-[#252C40] text-[#00F0FF] hover:border-[#FCEE0A]">${gp.label}</button>`).join('')}
                </div>
              </div>
              <div class="flex items-center gap-1.5">
                <input type="text" data-lfield="glyphs" value="${escHtml(layer.glyphs || '')}" class="anim-input flex-1" placeholder="e.g. ✦*+°·" />
                <label class="flex items-center gap-1 text-[9px] text-white cursor-pointer whitespace-nowrap" title="Keep underlying sprite characters and tint color only">
                  <input type="checkbox" data-lfield="tintOnly" ${layer.tintOnly ? 'checked' : ''} class="accent-[#FCEE0A]" /> Tint Only
                </label>
              </div>
            </div>
          `}

          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between gap-1">
              <div class="proc-color-row">
                <span class="proc-color-chip" title="Top / Stop 1"><input type="color" data-lcolor="0" value="${escHtml(c0)}" /></span>
                <span class="proc-color-chip" title="Mid / Stop 2"><input type="color" data-lcolor="1" value="${escHtml(c1)}" /></span>
                <span class="proc-color-chip" title="Bottom / Stop 3"><input type="color" data-lcolor="2" value="${escHtml(c2)}" /></span>
              </div>
              <select data-lfield="colorMode" class="anim-select" style="width:118px;">
                <option value="band_v"${layer.colorMode === 'band_v' ? ' selected' : ''}>Color: V-Bands</option>
                <option value="cycle"${layer.colorMode === 'cycle' ? ' selected' : ''}>Color: Cycle</option>
                <option value="progress"${layer.colorMode === 'progress' ? ' selected' : ''}>Color: Time</option>
                <option value="random"${layer.colorMode === 'random' ? ' selected' : ''}>Color: Random</option>
              </select>
            </div>
            <select data-lgrad-pick class="anim-select" style="font-size:10px;">${gradOpts}</select>
          </div>

          <div class="grid grid-cols-3 gap-1.5 text-[9px]">
            <label class="anim-label">Density %
              <input type="number" data-lfield="density" min="1" max="100" value="${layer.density ?? 65}" class="anim-input text-right" />
            </label>
            <label class="anim-label">Thick (1-8)
              <input type="number" data-lfield="thickness" min="1" max="8" value="${layer.thickness ?? 2}" class="anim-input text-right" />
            </label>
            <label class="anim-label">Seed
              <input type="number" data-lfield="seed" min="1" max="999" value="${layer.seed ?? 42}" class="anim-input text-right" />
            </label>
          </div>

          <div class="grid grid-cols-2 gap-1.5 text-[9px]">
            <label class="anim-label">Fade In (0-0.5)
              <input type="number" data-lfield="fadeIn" min="0" max="0.5" step="0.05" value="${layer.fadeIn ?? 0.1}" class="anim-input text-right" />
            </label>
            <label class="anim-label">Fade Out (0-0.5)
              <input type="number" data-lfield="fadeOut" min="0" max="0.5" step="0.05" value="${layer.fadeOut ?? 0.15}" class="anim-input text-right" />
            </label>
          </div>
        </div>
      `;
    }).join('');

    bindLayerCardEvents(listEl);
  }

  function bindLayerCardEvents(listEl) {
    listEl.querySelectorAll('.proc-layer-card').forEach(card => {
      const idx = parseInt(card.getAttribute('data-layer-idx'), 10);
      const layer = anim.layers[idx];
      if (!layer) return;

      card.querySelectorAll('[data-lfield]').forEach(el => {
        const field = el.getAttribute('data-lfield');
        const evt = (el.type === 'checkbox' || el.tagName === 'SELECT') ? 'change' : 'input';
        el.addEventListener(evt, () => {
          if (el.type === 'checkbox') {
            layer[field] = el.checked;
            if (field === 'enabled') card.classList.toggle('is-disabled', !layer.enabled);
          } else if (el.type === 'number') {
            const val = parseFloat(el.value);
            if (!Number.isNaN(val)) layer[field] = val;
          } else {
            layer[field] = el.value;
          }
          if (field === 'motion') renderProceduralLayers();
          pushToStage(false);
        });
      });

      card.querySelectorAll('[data-lcolor]').forEach(picker => {
        const ci = parseInt(picker.getAttribute('data-lcolor'), 10);
        picker.addEventListener('input', () => {
          if (!Array.isArray(layer.colors)) layer.colors = ['#00F0FF', '#FCEE0A', '#FF0055'];
          layer.colors[ci] = picker.value.toUpperCase();
          pushToStage(false);
        });
      });

      card.querySelectorAll('[data-lpreset-glyphs]').forEach(btn => {
        btn.addEventListener('click', () => {
          layer.glyphs = btn.getAttribute('data-lpreset-glyphs') || '✦*+°·';
          renderProceduralLayers();
          pushToStage(false);
        });
      });

      const gradSel = card.querySelector('[data-lgrad-pick]');
      if (gradSel) {
        gradSel.addEventListener('change', () => {
          const gid = gradSel.value;
          if (!gid || !window.NCS_STYLES_GRADIENTS) return;
          const g = window.NCS_STYLES_GRADIENTS.getById(gid);
          if (g && Array.isArray(g.stops) && g.stops.length) {
            const s = g.stops;
            layer.colors = [s[0], s[Math.floor(s.length / 2)] || s[0], s[s.length - 1] || s[0]];
            renderProceduralLayers();
            pushToStage(false);
            showToast('Applied gradient: ' + g.name);
          }
        });
      }

      card.querySelectorAll('[data-laction]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-laction');
          if (act === 'del' && anim.layers.length > 1) {
            anim.layers.splice(idx, 1);
            renderProceduralLayers();
            pushToStage(false);
          } else if (act === 'dup' && anim.layers.length < 4) {
            const clone = JSON.parse(JSON.stringify(layer));
            clone.id = 'layer_' + Date.now();
            clone.name = (layer.name || 'Layer') + ' Copy';
            clone.seed = ((layer.seed || 42) + 37) % 999;
            anim.layers.splice(idx + 1, 0, clone);
            renderProceduralLayers();
            pushToStage(false);
          }
        });
      });
    });
  }

  // --------------------------------------------------------------------------
  // MODE B: KEYFRAME FLIPBOOK EDITOR, ONION SKINNING & TRANSFORMS
  // --------------------------------------------------------------------------
  function buildOpMap(frame) {
    const map = new Map();
    if (frame && Array.isArray(frame.ops)) {
      for (let i = 0; i < frame.ops.length; i++) {
        const op = frame.ops[i];
        map.set(op.r + ',' + op.c, op);
      }
    }
    return map;
  }

  function setFrameCell(frame, r, c, ch, fg, bg) {
    if (!frame) return;
    if (!Array.isArray(frame.ops)) frame.ops = [];
    const idx = frame.ops.findIndex(o => o.r === r && o.c === c);
    if ((!ch || ch === ' ') && !bg) {
      if (idx !== -1) frame.ops.splice(idx, 1);
      return;
    }
    const op = { r, c, ch: ch || ' ', fg: fg || '#FCEE0A', bg: bg || null };
    if (idx !== -1) frame.ops[idx] = op;
    else frame.ops.push(op);
  }

  function applyKfToolAt(r, c) {
    ensureAtLeastOneFrame();
    const frame = anim.frames[kf.activeIdx];
    if (!frame || r < 0 || c < 0 || r >= frame.rows || c >= frame.cols) return;

    if (kf.tool === 'brush') {
      setFrameCell(frame, r, c, kf.glyph || '█', kf.fg || '#FCEE0A', kf.bgTrans ? null : kf.bg);
      renderKeyframeGrid();
      renderKeyframeTimeline();
      pushToStage(false);
      return;
    }

    if (kf.tool === 'erase') {
      setFrameCell(frame, r, c, ' ', null, null);
      renderKeyframeGrid();
      renderKeyframeTimeline();
      pushToStage(false);
      return;
    }

    if (kf.tool === 'pick') {
      const op = frame.ops.find(o => o.r === r && o.c === c);
      if (op) {
        kf.glyph = op.ch || '█';
        kf.fg = op.fg || '#FCEE0A';
        if (q('kfGlyphInput')) q('kfGlyphInput').value = kf.glyph;
        if (q('kfFgPicker')) q('kfFgPicker').value = kf.fg;
        if (op.bg) {
          kf.bg = op.bg;
          kf.bgTrans = false;
          if (q('kfBgPicker')) q('kfBgPicker').value = op.bg;
          if (q('kfBgTransChk')) q('kfBgTransChk').checked = false;
        } else {
          kf.bgTrans = true;
          if (q('kfBgTransChk')) q('kfBgTransChk').checked = true;
        }
        showToast(`Picked '${kf.glyph}' ${kf.fg}`);
      }
      return;
    }

    if (kf.tool === 'fill') {
      const map = buildOpMap(frame);
      const start = map.get(r + ',' + c);
      const targetCh = start ? start.ch : ' ';
      const targetFg = start ? start.fg : '';
      const newCh = kf.glyph || '█';
      const newFg = kf.fg || '#FCEE0A';
      const newBg = kf.bgTrans ? null : kf.bg;

      if (targetCh === newCh && targetFg === newFg && (!start || start.bg === newBg)) return;

      const stack = [[r, c]];
      const seen = new Set();
      let painted = 0;
      while (stack.length && painted < 2200) {
        const [cr, cc] = stack.pop();
        const key = cr + ',' + cc;
        if (seen.has(key) || cr < 0 || cc < 0 || cr >= frame.rows || cc >= frame.cols) continue;
        const cur = map.get(key);
        const curCh = cur ? cur.ch : ' ';
        const curFg = cur ? cur.fg : '';
        if (curCh !== targetCh || curFg !== targetFg) continue;
        seen.add(key);
        setFrameCell(frame, cr, cc, newCh, newFg, newBg);
        painted++;
        stack.push([cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]);
      }
      renderKeyframeGrid();
      renderKeyframeTimeline();
      pushToStage(false);
    }
  }

  function renderKeyframeGrid() {
    const gridEl = q('kfCellGrid');
    if (!gridEl) return;
    ensureAtLeastOneFrame();

    const frame = anim.frames[kf.activeIdx];
    const prevFrame = kf.onionSkin && kf.activeIdx > 0 ? anim.frames[kf.activeIdx - 1] : null;
    const nextFrame = kf.onionSkin && kf.activeIdx < anim.frames.length - 1 ? anim.frames[kf.activeIdx + 1] : null;

    const curMap = buildOpMap(frame);
    const prevMap = buildOpMap(prevFrame);
    const nextMap = buildOpMap(nextFrame);
    const baseGrid = (kf.showBackdropRef && stageCtrl && stageCtrl.baseGrid) ? stageCtrl.baseGrid : null;

    const px = clamp(kf.cellPx, 6, 16);
    const cw = Math.max(5, Math.round(px * 0.65));
    gridEl.style.fontSize = px + 'px';
    gridEl.style.lineHeight = px + 'px';

    const frag = document.createDocumentFragment();
    for (let r = 0; r < frame.rows; r++) {
      for (let c = 0; c < frame.cols; c++) {
        const key = r + ',' + c;
        const cur = curMap.get(key);
        const prev = prevMap.get(key);
        const next = nextMap.get(key);
        const baseCell = (baseGrid && baseGrid.cells && baseGrid.cells[r] && baseGrid.cells[r][c]) || null;

        const span = document.createElement('span');
        span.className = 'kf-cell';
        span.dataset.r = String(r);
        span.dataset.c = String(c);
        span.style.width = cw + 'px';
        span.style.height = px + 'px';

        if (cur) {
          span.textContent = cur.ch || ' ';
          span.style.color = cur.fg || '#FCEE0A';
          if (cur.bg) span.style.backgroundColor = cur.bg;
        } else if (prev) {
          span.classList.add('onion-prev');
          span.textContent = prev.ch || ' ';
          span.style.color = 'rgba(0, 240, 255, 0.48)';
        } else if (next) {
          span.classList.add('onion-next');
          span.textContent = next.ch || ' ';
          span.style.color = 'rgba(255, 0, 85, 0.42)';
        } else if (baseCell && baseCell.ch && baseCell.ch !== ' ') {
          span.classList.add('is-base-ref');
          span.textContent = baseCell.ch;
          span.style.color = baseCell.fg || '#8492AE';
        } else {
          span.textContent = ' ';
        }
        frag.appendChild(span);
      }
      if (r < frame.rows - 1) frag.appendChild(document.createTextNode('\n'));
    }

    gridEl.innerHTML = '';
    gridEl.appendChild(frag);
    updateKfInspectorSummary();
  }

  function renderKeyframeTimeline() {
    const strip = q('kfTimelineStrip');
    if (!strip) return;
    ensureAtLeastOneFrame();

    strip.innerHTML = anim.frames.map((f, idx) => {
      const active = idx === kf.activeIdx ? ' is-active' : '';
      return `
        <div class="kf-frame-card${active}" data-kf-idx="${idx}">
          <div class="kf-frame-num">
            <span>FRAME #${idx + 1}</span>
            <span class="kf-frame-ops">${(f.ops || []).length}c</span>
          </div>
          <div class="kf-frame-dur">
            <span>ms</span>
            <input type="number" data-kf-dur="${idx}" min="40" max="4000" step="20" value="${f.durationMs || 140}" />
          </div>
        </div>
      `;
    }).join('');

    strip.querySelectorAll('[data-kf-idx]').forEach(card => {
      card.addEventListener('click', e => {
        if (e.target && e.target.tagName === 'INPUT') return;
        kf.activeIdx = parseInt(card.getAttribute('data-kf-idx'), 10) || 0;
        if (stageCtrl && !stageCtrl.playing) {
          stageCtrl.forcedFrameIdx = kf.activeIdx;
          stageCtrl.renderNow();
        }
        renderKeyframeGrid();
        renderKeyframeTimeline();
      });
    });

    strip.querySelectorAll('[data-kf-dur]').forEach(inp => {
      inp.addEventListener('change', () => {
        const idx = parseInt(inp.getAttribute('data-kf-dur'), 10);
        if (anim.frames[idx]) {
          anim.frames[idx].durationMs = clamp(parseInt(inp.value, 10) || 120, 40, 4000);
          syncTotalKeyframeDuration();
          if (q('crDuration')) q('crDuration').value = anim.durationMs;
          updateKfInspectorSummary();
          pushToStage(false);
        }
      });
    });
  }

  function updateKfInspectorSummary() {
    const badge = q('crKfDimBadge');
    const sum = q('crKfSummary');
    if (!anim.frames || !anim.frames.length) return;
    const f = anim.frames[kf.activeIdx] || anim.frames[0];
    syncTotalKeyframeDuration();
    if (badge) badge.textContent = `${f.cols}×${f.rows}`;
    if (sum) {
      sum.innerHTML =
        `<div><span class="text-[#8492AE]">Active Frame:</span> <span class="text-[#FCEE0A] font-bold">#${kf.activeIdx + 1} of ${anim.frames.length}</span></div>` +
        `<div><span class="text-[#8492AE]">Total Loop:</span> <span class="text-[#00F0FF]">${anim.durationMs}ms</span></div>` +
        `<div><span class="text-[#8492AE]">Painted Cells:</span> <span class="text-[#00FF9D]">${(f.ops || []).length}</span></div>` +
        `<div class="text-[9px] text-[#8492AE] pt-1">Cyan ghost = Prev frame · Magenta ghost = Next frame</div>`;
    }
  }

  function renderKeyframeEditor() {
    renderKeyframeGrid();
    renderKeyframeTimeline();
  }

  function transformActiveFrame(kind) {
    ensureAtLeastOneFrame();
    const f = anim.frames[kf.activeIdx];
    if (!f || !f.ops.length) return;

    const nextOps = [];
    for (let i = 0; i < f.ops.length; i++) {
      const op = f.ops[i];
      let nr = op.r;
      let nc = op.c;
      if (kind === 'left') nc = (op.c - 1 + f.cols) % f.cols;
      else if (kind === 'right') nc = (op.c + 1) % f.cols;
      else if (kind === 'up') nr = (op.r - 1 + f.rows) % f.rows;
      else if (kind === 'down') nr = (op.r + 1) % f.rows;
      else if (kind === 'fliph') nc = f.cols - 1 - op.c;
      else if (kind === 'flipv') nr = f.rows - 1 - op.r;
      else if (kind === 'rot90') {
        const cr = (f.rows - 1) / 2;
        const cc = (f.cols - 1) / 2;
        nr = Math.round(cr + (op.c - cc) * 0.5);
        nc = Math.round(cc - (op.r - cr) * 2.0);
        if (nr < 0 || nr >= f.rows || nc < 0 || nc >= f.cols) continue;
      }
      nextOps.push({ r: nr, c: nc, ch: op.ch, fg: op.fg, bg: op.bg });
    }
    f.ops = nextOps;
    renderKeyframeEditor();
    pushToStage(false);
  }

  function importGridIntoActiveFrame(grid) {
    if (!grid || !Array.isArray(grid.cells)) return;
    ensureAtLeastOneFrame();
    const f = anim.frames[kf.activeIdx];
    f.cols = grid.cols || f.cols;
    f.rows = grid.rows || f.rows;
    f.ops = [];
    for (let r = 0; r < grid.cells.length; r++) {
      const row = grid.cells[r] || [];
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        if (!cell) continue;
        if ((cell.ch && cell.ch !== ' ') || cell.bg) {
          f.ops.push({ r, c, ch: cell.ch || ' ', fg: cell.fg || '#E2E8F0', bg: cell.bg || null });
        }
      }
    }
    renderKeyframeEditor();
    pushToStage(false);
    showToast(`Imported ${f.ops.length} cells into Frame #${kf.activeIdx + 1}`);
  }

  function stampQuickShape(kind) {
    ensureAtLeastOneFrame();
    const f = anim.frames[kf.activeIdx];
    const colr = kf.fg || '#FCEE0A';
    const midR = Math.floor(f.rows / 2);
    const midC = Math.floor(f.cols / 2);

    if (kind === 'border') {
      for (let c = 0; c < f.cols; c++) {
        setFrameCell(f, 0, c, c === 0 ? '╔' : (c === f.cols - 1 ? '╗' : '═'), colr, null);
        setFrameCell(f, f.rows - 1, c, c === 0 ? '╚' : (c === f.cols - 1 ? '╝' : '═'), colr, null);
      }
      for (let r = 1; r < f.rows - 1; r++) {
        setFrameCell(f, r, 0, '║', colr, null);
        setFrameCell(f, r, f.cols - 1, '║', colr, null);
      }
    } else if (kind === 'crosshair') {
      for (let c = Math.max(0, midC - 8); c <= Math.min(f.cols - 1, midC + 8); c++) {
        setFrameCell(f, midR, c, c === midC ? '╬' : '─', colr, null);
      }
      for (let r = Math.max(0, midR - 4); r <= Math.min(f.rows - 1, midR + 4); r++) {
        setFrameCell(f, r, midC, r === midR ? '╬' : '│', colr, null);
      }
    } else if (kind === 'scanline') {
      const row = (kf.activeIdx * 2) % f.rows;
      for (let c = 0; c < f.cols; c++) {
        setFrameCell(f, row, c, (c % 2 === 0) ? '═' : '─', colr, null);
      }
    } else if (kind === 'burst') {
      const pts = [[0, 0, '✦'], [-1, -2, '\\'], [-1, 2, '/'], [1, -2, '/'], [1, 2, '\\'], [0, -4, '*'], [0, 4, '*'], [-2, 0, '|'], [2, 0, '|']];
      pts.forEach(([dr, dc, ch]) => {
        const rr = midR + dr, cc = midC + dc;
        if (rr >= 0 && rr < f.rows && cc >= 0 && cc < f.cols) setFrameCell(f, rr, cc, ch, colr, null);
      });
    }
    renderKeyframeEditor();
    pushToStage(false);
  }

  // --------------------------------------------------------------------------
  // EVENT BINDINGS
  // --------------------------------------------------------------------------
  function syncPlayPauseBtn() {
    const btn = q('crPlayPauseBtn');
    if (!btn || !stageCtrl) return;
    btn.textContent = stageCtrl.playing ? '⏸ Pause' : '▶ Play';
    btn.className = stageCtrl.playing ? 'anim-btn cyan' : 'anim-btn primary';
  }

  function bindEvents() {
    // Metadata inputs
    q('crNewBlankBtn')?.addEventListener('click', () => {
      anim = createDefaultAnim();
      kf.activeIdx = 0;
      syncFormFromAnim();
      showToast('Started new blank animation');
    });

    q('crLoadBankBtn')?.addEventListener('click', () => {
      const id = q('crLoadBankSel')?.value;
      if (!id || !window.AnimPlayer) return;
      const found = window.AnimPlayer.get(id);
      if (found) {
        loadBlueprint(window.AnimPlayer.cloneAnim(found));
        showToast('Loaded ' + found.name);
      }
    });

    q('crAnmCode')?.addEventListener('input', e => {
      anim.anmCode = e.target.value.trim() || 'ANM-CUSTOM';
      anim.id = sanitizeIdFromName(anim.anmCode, anim.name);
      pushToStage(false);
    });
    q('crName')?.addEventListener('input', e => {
      anim.name = e.target.value;
      anim.id = sanitizeIdFromName(anim.anmCode, anim.name);
      pushToStage(false);
    });
    q('crCategory')?.addEventListener('change', e => { anim.category = e.target.value; });
    q('crTarget')?.addEventListener('change', async e => {
      anim.target = e.target.value;
      if (stageCtrl) {
        const bestId = STAGE.pickDefaultBackdropIdForTarget(anim.target);
        if (q('crBackdropSelect')) q('crBackdropSelect').value = bestId;
        await stageCtrl.setBackdrop(bestId);
      }
      if (anim.type === 'keyframe') renderKeyframeEditor();
    });
    q('crMode')?.addEventListener('change', e => {
      anim.mode = e.target.value;
      if (q('crLoopRangeRow')) q('crLoopRangeRow').classList.toggle('hidden', anim.mode !== 'loop');
      pushToStage(false);
    });
    q('crDuration')?.addEventListener('change', e => {
      anim.durationMs = clamp(parseInt(e.target.value, 10) || 900, 100, 10000);
      pushToStage(false);
    });
    q('crFps')?.addEventListener('change', e => {
      anim.fps = clamp(parseInt(e.target.value, 10) || 12, 2, 30);
      pushToStage(false);
    });
    q('crLoopMin')?.addEventListener('change', e => { anim.loopMinMs = clamp(parseInt(e.target.value, 10) || 4000, 500, 20000); });
    q('crLoopMax')?.addEventListener('change', e => { anim.loopMaxMs = clamp(parseInt(e.target.value, 10) || 7000, 500, 30000); });
    q('crSfxSel')?.addEventListener('change', e => { anim.sfxCue = e.target.value; });
    q('crTestSfxBtn')?.addEventListener('click', () => {
      if (anim.sfxCue) STAGE.playSfx(anim.sfxCue);
      else showToast('Select an SFX cue first');
    });
    q('crShakeChk')?.addEventListener('change', e => { anim.screenShake = e.target.checked; });
    q('crFlashChk')?.addEventListener('change', e => { anim.screenFlash = e.target.checked; });
    q('crNotes')?.addEventListener('input', e => { anim.notes = e.target.value; });

    // Mode A <-> Mode B Switcher
    q('crModeProcBtn')?.addEventListener('click', () => {
      anim.type = 'procedural';
      syncFormFromAnim();
    });
    q('crModeKfBtn')?.addEventListener('click', () => {
      anim.type = 'keyframe';
      ensureAtLeastOneFrame();
      syncFormFromAnim();
    });

    // Procedural -> Keyframe Baker
    q('crBakeBtn')?.addEventListener('click', () => {
      if (!window.AnimPlayer || !stageCtrl) return;
      const count = clamp(parseInt(q('crBakeCount')?.value, 10) || 8, 2, 24);
      const overlayOnly = !!q('crBakeOverlayOnlyChk')?.checked;
      const baked = window.AnimPlayer.bakeProceduralToFrames(anim, stageCtrl.baseGrid, count, overlayOnly);
      if (!baked.length) {
        showToast('Bake produced 0 frames');
        return;
      }
      anim.frames = baked;
      anim.type = 'keyframe';
      kf.activeIdx = 0;
      syncFormFromAnim();
      showToast(`Baked ${baked.length} editable keyframes!`);
    });

    // Add Procedural Layer
    q('crAddLayerBtn')?.addEventListener('click', () => {
      if (!Array.isArray(anim.layers)) anim.layers = [];
      if (anim.layers.length >= 4) return;
      const next = window.AnimPlayer
        ? window.AnimPlayer.normalizeLayer({ name: 'Layer ' + (anim.layers.length + 1), motion: 'scatter', seed: 42 + anim.layers.length * 31 }, anim.layers.length)
        : createDefaultAnim().layers[0];
      anim.layers.push(next);
      renderProceduralLayers();
      pushToStage(false);
    });

    // Transport Controls
    q('crPlayPauseBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.setPlaying(!stageCtrl.playing);
      syncPlayPauseBtn();
    });
    q('crStepPrevBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.stepFrame(-1);
      if (anim.type === 'keyframe' && typeof stageCtrl.forcedFrameIdx === 'number') {
        kf.activeIdx = stageCtrl.forcedFrameIdx;
        renderKeyframeEditor();
      }
      syncPlayPauseBtn();
    });
    q('crStepNextBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.stepFrame(1);
      if (anim.type === 'keyframe' && typeof stageCtrl.forcedFrameIdx === 'number') {
        kf.activeIdx = stageCtrl.forcedFrameIdx;
        renderKeyframeEditor();
      }
      syncPlayPauseBtn();
    });
    q('crTriggerBtn')?.addEventListener('click', () => {
      if (!stageCtrl) return;
      stageCtrl.triggerCurrentBurst(true);
      syncPlayPauseBtn();
    });
    q('crSpeedSelect')?.addEventListener('change', e => {
      if (stageCtrl) stageCtrl.setSpeed(parseFloat(e.target.value) || 1);
    });
    q('crScrubSlider')?.addEventListener('input', e => {
      if (!stageCtrl) return;
      stageCtrl.scrubTo((parseInt(e.target.value, 10) || 0) / 1000);
      syncPlayPauseBtn();
    });

    // Backdrop & Frame Toggles
    q('crBackdropSelect')?.addEventListener('change', async e => {
      if (stageCtrl) {
        await stageCtrl.setBackdrop(e.target.value);
        if (anim.type === 'keyframe') renderKeyframeGrid();
      }
    });
    q('crLocalSpriteInput')?.addEventListener('change', async e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const res = await STAGE.registerLocalBackdropFile(file);
        STAGE.populateBackdropSelect(q('crBackdropSelect'), res.id);
        if (stageCtrl) await stageCtrl.setBackdrop(res.id);
        if (anim.type === 'keyframe') renderKeyframeGrid();
      } catch (_) {}
      e.target.value = '';
    });
    q('crP11Btn')?.addEventListener('click', e => {
      if (!stageCtrl) return;
      stageCtrl.setFrameStyle(!stageCtrl.p11Mode, stageCtrl.crtMode);
      e.target.classList.toggle('is-toggled', stageCtrl.p11Mode);
    });
    q('crCrtBtn')?.addEventListener('click', e => {
      if (!stageCtrl) return;
      stageCtrl.setFrameStyle(stageCtrl.p11Mode, !stageCtrl.crtMode);
      e.target.classList.toggle('is-toggled', stageCtrl.crtMode);
    });
    q('crAudioBtn')?.addEventListener('click', e => {
      const next = !STAGE.isAudioEnabled();
      STAGE.setAudioEnabled(next);
      e.target.textContent = next ? 'SFX:ON' : 'SFX:OFF';
      e.target.classList.toggle('is-toggled', next);
    });

    // Keyframe Paint Toolbar & Grid Interactions
    const qgBox = q('kfQuickGlyphs');
    if (qgBox) {
      qgBox.innerHTML = KF_QUICK_GLYPHS.map(g =>
        `<button type="button" data-kfg="${escHtml(g)}" class="w-5 h-5 text-[10px] rounded bg-[#141926] border border-[#252C40] hover:border-[#00F0FF] text-white">${escHtml(g)}</button>`
      ).join('');
      qgBox.querySelectorAll('[data-kfg]').forEach(b => {
        b.addEventListener('click', () => {
          kf.glyph = b.getAttribute('data-kfg');
          if (q('kfGlyphInput')) q('kfGlyphInput').value = kf.glyph;
        });
      });
    }
    const qcBox = q('kfQuickColors');
    if (qcBox) {
      qcBox.innerHTML = KF_QUICK_COLORS.map(hex =>
        `<button type="button" data-kfc="${hex}" class="w-4 h-4 rounded border border-[#252C40]" style="background:${hex};"></button>`
      ).join('');
      qcBox.querySelectorAll('[data-kfc]').forEach(b => {
        b.addEventListener('click', () => {
          kf.fg = b.getAttribute('data-kfc');
          if (q('kfFgPicker')) q('kfFgPicker').value = kf.fg;
        });
      });
    }

    rootEl.querySelectorAll('[data-kftool]').forEach(btn => {
      btn.addEventListener('click', () => {
        kf.tool = btn.getAttribute('data-kftool');
        rootEl.querySelectorAll('[data-kftool]').forEach(b => b.classList.toggle('is-toggled', b === btn));
      });
    });

    q('kfGlyphInput')?.addEventListener('input', e => { kf.glyph = e.target.value || '█'; });
    q('kfFgPicker')?.addEventListener('input', e => { kf.fg = e.target.value; });
    q('kfBgPicker')?.addEventListener('input', e => {
      kf.bg = e.target.value;
      kf.bgTrans = false;
      if (q('kfBgTransChk')) q('kfBgTransChk').checked = false;
    });
    q('kfBgTransChk')?.addEventListener('change', e => { kf.bgTrans = e.target.checked; });
    q('kfOnionChk')?.addEventListener('change', e => { kf.onionSkin = e.target.checked; renderKeyframeGrid(); });
    q('kfRefChk')?.addEventListener('change', e => { kf.showBackdropRef = e.target.checked; renderKeyframeGrid(); });
    q('kfZoomSlider')?.addEventListener('input', e => { kf.cellPx = parseInt(e.target.value, 10) || 9; renderKeyframeGrid(); });

    // Cell grid mouse painting
    const kfGridEl = q('kfCellGrid');
    if (kfGridEl) {
      kfGridEl.addEventListener('mousedown', e => {
        const cell = e.target.closest('.kf-cell');
        if (!cell) return;
        e.preventDefault();
        kf.painting = true;
        applyKfToolAt(parseInt(cell.dataset.r, 10), parseInt(cell.dataset.c, 10));
      });
      kfGridEl.addEventListener('mousemove', e => {
        if (!kf.painting || (kf.tool !== 'brush' && kf.tool !== 'erase')) return;
        const cell = e.target.closest('.kf-cell');
        if (!cell) return;
        applyKfToolAt(parseInt(cell.dataset.r, 10), parseInt(cell.dataset.c, 10));
      });
      window.addEventListener('mouseup', () => { kf.painting = false; });
    }

    // Frame shift / mirror / rotate / clear
    q('kfShiftLeftBtn')?.addEventListener('click', () => transformActiveFrame('left'));
    q('kfShiftRightBtn')?.addEventListener('click', () => transformActiveFrame('right'));
    q('kfShiftUpBtn')?.addEventListener('click', () => transformActiveFrame('up'));
    q('kfShiftDownBtn')?.addEventListener('click', () => transformActiveFrame('down'));
    q('kfFlipHBtn')?.addEventListener('click', () => transformActiveFrame('fliph'));
    q('kfFlipVBtn')?.addEventListener('click', () => transformActiveFrame('flipv'));
    q('kfRot90Btn')?.addEventListener('click', () => transformActiveFrame('rot90'));
    q('kfClearFrameBtn')?.addEventListener('click', () => {
      ensureAtLeastOneFrame();
      anim.frames[kf.activeIdx].ops = [];
      renderKeyframeEditor();
      pushToStage(false);
    });

    // Timeline frame CRUD
    q('kfAddFrameBtn')?.addEventListener('click', () => {
      ensureAtLeastOneFrame();
      const dims = parseTargetDims(anim.target);
      anim.frames.splice(kf.activeIdx + 1, 0, { durationMs: 140, cols: dims.cols, rows: dims.rows, ops: [] });
      kf.activeIdx++;
      renderKeyframeEditor();
      pushToStage(false);
    });
    q('kfDupFrameBtn')?.addEventListener('click', () => {
      ensureAtLeastOneFrame();
      const copy = JSON.parse(JSON.stringify(anim.frames[kf.activeIdx]));
      anim.frames.splice(kf.activeIdx + 1, 0, copy);
      kf.activeIdx++;
      renderKeyframeEditor();
      pushToStage(false);
    });
    q('kfMoveLeftBtn')?.addEventListener('click', () => {
      if (kf.activeIdx <= 0) return;
      const tmp = anim.frames[kf.activeIdx - 1];
      anim.frames[kf.activeIdx - 1] = anim.frames[kf.activeIdx];
      anim.frames[kf.activeIdx] = tmp;
      kf.activeIdx--;
      renderKeyframeEditor();
      pushToStage(false);
    });
    q('kfMoveRightBtn')?.addEventListener('click', () => {
      if (kf.activeIdx >= anim.frames.length - 1) return;
      const tmp = anim.frames[kf.activeIdx + 1];
      anim.frames[kf.activeIdx + 1] = anim.frames[kf.activeIdx];
      anim.frames[kf.activeIdx] = tmp;
      kf.activeIdx++;
      renderKeyframeEditor();
      pushToStage(false);
    });
    q('kfDelFrameBtn')?.addEventListener('click', () => {
      if (anim.frames.length <= 1) {
        showToast('At least 1 frame is required');
        return;
      }
      anim.frames.splice(kf.activeIdx, 1);
      kf.activeIdx = clamp(kf.activeIdx, 0, anim.frames.length - 1);
      renderKeyframeEditor();
      pushToStage(false);
    });

    // Keyframe Right-Rail Import & Quick Stampers
    q('kfImportStudioBtn')?.addEventListener('click', () => {
      importGridIntoActiveFrame(STAGE.getStudioCurrentGrid());
    });
    q('kfImportFileInput')?.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        if (window.SpriteCanvas && typeof window.SpriteCanvas.parseHtmlToGrid === 'function') {
          const parsed = window.SpriteCanvas.parseHtmlToGrid(String(ev.target.result || ''), file.name);
          importGridIntoActiveFrame(parsed);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
    q('kfResizeAllBtn')?.addEventListener('click', () => {
      const dims = parseTargetDims(anim.target);
      ensureAtLeastOneFrame();
      anim.frames.forEach(f => {
        f.cols = dims.cols;
        f.rows = dims.rows;
        f.ops = (f.ops || []).filter(op => op.r >= 0 && op.r < dims.rows && op.c >= 0 && op.c < dims.cols);
      });
      renderKeyframeEditor();
      pushToStage(false);
      showToast(`Resized frames to ${dims.cols}×${dims.rows}`);
    });
    rootEl.querySelectorAll('[data-kf-stamp]').forEach(btn => {
      btn.addEventListener('click', () => stampQuickShape(btn.getAttribute('data-kf-stamp')));
    });

    // Export & Bridge Footer Actions (delegated to File 8: window.NCS_ANIM_EXPORT)
    q('crSaveBankBtn')?.addEventListener('click', () => {
      const normalized = getCurrentAnim();
      if (window.AnimPlayer && normalized) {
        window.AnimPlayer.register(normalized);
        populateBankAndSfxSelects();
        if (window.NCS_ANIM_GALLERY && typeof window.NCS_ANIM_GALLERY.refresh === 'function') {
          window.NCS_ANIM_GALLERY.refresh();
        }
        showToast(`Saved "${normalized.name}" to live Gallery Bank!`);
      }
    });

    q('crTestLiveGameBtn')?.addEventListener('click', () => {
      const exp = window.NCS_ANIM_EXPORT;
      const current = getCurrentAnim();
      if (exp && typeof exp.pushToLiveGame === 'function') {
        exp.pushToLiveGame(current);
      } else if (window.AnimPlayer) {
        const slot = current.target === '80x12' ? 'header' : (current.target === '22x16' ? 'player-v' : 'enemy');
        window.AnimPlayer.pushToLiveBridge(slot, current);
        showToast(`Sent to Live Game [${slot.toUpperCase()}]!`);
      }
    });

    q('crExportRecipeBtn')?.addEventListener('click', () => {
      if (window.NCS_ANIM_EXPORT) window.NCS_ANIM_EXPORT.exportSingleJson(getCurrentAnim());
    });
    q('crExportBankBtn')?.addEventListener('click', () => {
      if (window.NCS_ANIM_EXPORT) window.NCS_ANIM_EXPORT.exportCustomBankJson(getCurrentAnim());
    });
    q('crCopyJsBtn')?.addEventListener('click', () => {
      if (window.NCS_ANIM_EXPORT) window.NCS_ANIM_EXPORT.copyGameJsSnippet(getCurrentAnim());
    });
    q('crCopyTsvBtn')?.addEventListener('click', () => {
      if (window.NCS_ANIM_EXPORT) window.NCS_ANIM_EXPORT.copyCpMdsTsvRow(getCurrentAnim());
    });
    q('crExportSheetPngBtn')?.addEventListener('click', () => {
      if (window.NCS_ANIM_EXPORT) window.NCS_ANIM_EXPORT.exportSpriteSheetPng(getCurrentAnim(), stageCtrl ? stageCtrl.baseGrid : null);
    });

    q('crImportJsonInput')?.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const parsed = JSON.parse(String(ev.target.result || ''));
          loadFromJsonObject(parsed);
        } catch (_) {
          showToast('Invalid animation JSON file');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
  }

  // --------------------------------------------------------------------------
  // PUBLIC API: BLUEPRINT LOADER, JSON IMPORTER & LIFECYCLE
  // --------------------------------------------------------------------------
  function getCurrentAnim() {
    if (anim.type === 'keyframe') syncTotalKeyframeDuration();
    return window.AnimPlayer ? window.AnimPlayer.normalizeAnimation(anim) : JSON.parse(JSON.stringify(anim));
  }

  function loadBlueprint(bp) {
    if (!bp) return;
    anim = window.AnimPlayer ? window.AnimPlayer.normalizeAnimation(bp) : JSON.parse(JSON.stringify(bp));
    kf.activeIdx = 0;
    if (mounted) {
      syncFormFromAnim();
      if (stageCtrl && anim.target) {
        const bestId = STAGE.pickDefaultBackdropIdForTarget(anim.target);
        if (q('crBackdropSelect')) q('crBackdropSelect').value = bestId;
        stageCtrl.setBackdrop(bestId);
      }
    }
  }

  function loadFromJsonObject(parsed) {
    if (!parsed || typeof parsed !== 'object') {
      showToast('Invalid JSON payload');
      return;
    }
    // Supports either a single animation recipe OR a full custom_anims.json bank
    if (Array.isArray(parsed.animations) && parsed.animations.length) {
      if (window.AnimPlayer) window.AnimPlayer.registerBank(parsed);
      populateBankAndSfxSelects();
      loadBlueprint(parsed.animations[0]);
      showToast(`Imported bank (${parsed.animations.length} animations)`);
      return;
    }
    loadBlueprint(parsed);
    showToast('Imported animation: ' + (parsed.name || parsed.id || 'Custom'));
  }

  async function mount(containerEl) {
    rootEl = typeof containerEl === 'string' ? document.getElementById(containerEl) : containerEl;
    if (!rootEl || mounted) return;

    rootEl.innerHTML = buildMarkup();
    mounted = true;

    stageCtrl = STAGE.createStageController({
      unitId: 'studio-creator',
      canvasEl: q('crStageCanvas'),
      wrapEl: q('crCanvasWrap'),
      frameEl: q('crStageFrame'),
      calloutEl: q('crCalloutOverlay'),
      hudStripEl: q('crHudStrip'),
      onTickUI: ctrl => {
        const slider = q('crScrubSlider');
        const readout = q('crScrubReadout');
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

    const defaultId = STAGE.pickDefaultBackdropIdForTarget(anim.target || '80x22');
    STAGE.populateBackdropSelect(q('crBackdropSelect'), defaultId);
    await stageCtrl.setBackdrop(defaultId);

    populateBankAndSfxSelects();
    syncFormFromAnim();
    initialized = true;
  }

  async function activate() {
    if (!mounted) {
      const container = document.getElementById('tabPanelCreator');
      if (container) await mount(container);
    } else if (initialized) {
      populateBankAndSfxSelects();
      if (stageCtrl && stageCtrl.backdropId === '__studio_canvas__') {
        await stageCtrl.setBackdrop('__studio_canvas__');
      }
      pushToStage(false);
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
    loadBlueprint,
    loadFromJsonObject,
    getCurrentAnim
  };
})();