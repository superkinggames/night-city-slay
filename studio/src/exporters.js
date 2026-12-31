// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — STREAMLINED GAME & PNG EXPORTER
// File 3 of 6 (Animated GIF Upgrade): studio/src/exporters.js
//
// Preserves 100% of the streamlined Night City Slay export pipeline:
//   - Native cell-grid .JSON asset (single file for static images)
//   - Option A batch .JSON export (`{name}_f01_80x22.json`, `_f02_...`) when
//     an animated GIF is active, staggered cleanly to avoid browser throttling
//   - Compatible .HTML half-block asset
//   - Crisp .PNG snapshot
//   - Live localStorage "Send to Game" bridge (`ncs_studio_live_bridge`)
//   - Live ../data/manifest.json sync & entry copier
//
// Depends on: data/presets.js, src/state.js, src/color_engine.js,
//             src/text_engine.js
// Optional:   src/gif_module.js, src/renderer.js
// ============================================================================
window.NCS_EXPORT = (() => {
  const { $, state, showToast, sanitizeName, copyText, downloadFile } = window.NCS_STATE;
  const STUDIO_BRIDGE_KEY = 'ncs_studio_live_bridge';
  const BATCH_DOWNLOAD_DELAY_MS = 180;

  let liveManifest = null;
  let isBatchExporting = false;

  // --------------------------------------------------------------------------
  // FILENAME BUILDER (DASH-SAFE + OPTION A `_f01` FRAME SUFFIX SUPPORT)
  // --------------------------------------------------------------------------

  function formatDashNum(n) {
    return String(n).replace(/\./g, '-');
  }

  function buildToneTagParts() {
    const parts = [];
    if (state.brightness !== 0) parts.push(`b${formatDashNum(state.brightness)}`);
    if (state.contrast !== 0) parts.push(`c${formatDashNum(state.contrast)}`);
    if (Math.abs(state.gamma - 1.0) > 0.01) parts.push(`g${formatDashNum(state.gamma.toFixed(1))}`);
    if (state.hue !== 0) parts.push(`h${formatDashNum(state.hue)}`);
    if (state.saturation !== 100) parts.push(`s${formatDashNum(state.saturation)}`);
    if (state.thresholdEnable) parts.push(`t${formatDashNum(state.threshold)}`);
    if (state.invert) parts.push('inv');
    if (state.dither !== 'none') {
      const abbr = window.NCS_PRESETS.DITHER_ABBR[state.dither] || state.dither;
      parts.push(`d${abbr}`);
    }
    return parts;
  }

  /**
   * Format a 1-based frame tag (`f01`..`f99`, or `f001` when total >= 100).
   */
  function formatFrameTag(frameNumber, totalFrames) {
    const padLen = totalFrames >= 100 ? 3 : 2;
    return `f${String(frameNumber).padStart(padLen, '0')}`;
  }

  /**
   * Build the dash-safe export base filename.
   * When `frameTag` is provided (Option A batch mode), inserts it directly
   * before `{cols}x{rows}` -> `{name}_{preset}_f01_80x22`.
   */
  function getExportBaseName(frameTag = '') {
    const segments = [sanitizeName($('assetNameInput') ? $('assetNameInput').value : state.assetName)];
    const sel = $('canvasPresetSelect');
    if (sel && sel.value !== 'custom') {
      const label = sel.options[sel.selectedIndex].text.replace(/\([^)]*\)/g, '');
      segments.push(sanitizeName(label));
    }
    if (state.tagTone) {
      const toneParts = buildToneTagParts();
      if (toneParts.length) segments.push(...toneParts);
    }
    if (state.tagColor) {
      const meta = window.NCS_COLOR.getStyleMeta();
      if (meta && meta.abbr) segments.push(meta.abbr);
    }
    if (state.tagText && state.textEnable) {
      const fontDef = window.NCS_TEXT.getActiveFontDef();
      if (fontDef && fontDef.name) segments.push(`f${sanitizeName(fontDef.name).replace(/_/g, '')}`);
    }
    if (frameTag) {
      segments.push(frameTag);
    }
    segments.push(`${state.cols}x${state.rows}`);
    return segments.filter(Boolean).join('_').replace(/\./g, '-');
  }

  // --------------------------------------------------------------------------
  // MANIFEST.JSON SYNC & PREVIEW UI
  // --------------------------------------------------------------------------

  function resolveBridgeSlot() {
    const tier = $('manifestTierSelect') ? $('manifestTierSelect').value : 'NORM';
    const preset = state.canvasPreset || '';
    if (tier === 'header' || preset === '80x12') return 'header';
    if (tier === 'district' || preset === '80x12_dist') return 'district';
    if (tier === 'v_avatar' || preset === '22x16') return 'v_avatar';
    if (tier === 'victory' || preset === '80x12_vic') return 'victory';
    if (tier === 'defeat' || preset === '80x12_flat') return 'defeat';
    return 'enemy';
  }

  async function loadLiveManifest() {
    try {
      const res = await fetch('../data/manifest.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      liveManifest = await res.json();
      updateExportPreviewUI();
    } catch (_) {
      liveManifest = null;
      updateExportPreviewUI();
    }
  }

  function updateManifestStatusBadge() {
    const badge = $('manifestStatusBadge');
    if (!badge) return;
    if (!liveManifest) {
      badge.textContent = 'OFFLINE';
      badge.style.color = '#8492AE';
      return;
    }
    const faction = $('manifestFactionSelect') ? $('manifestFactionSelect').value : 'Militech';
    const tier = $('manifestTierSelect') ? $('manifestTierSelect').value : 'NORM';
    let exists = false;
    if (tier === 'header' || tier === 'v_avatar' || tier === 'victory' || tier === 'defeat') {
      exists = !!(liveManifest.ui && liveManifest.ui[tier]);
    } else if (tier === 'district') {
      exists = !!(liveManifest.districts && Object.keys(liveManifest.districts).length);
    } else if (liveManifest.enemies && liveManifest.enemies[faction]) {
      exists = !!liveManifest.enemies[faction][tier];
    }
    badge.textContent = exists ? 'MAPPED' : 'MISSING';
    badge.style.color = exists ? '#00FF9D' : '#FF0055';
  }

  function buildManifestEntry() {
    const gifMod = window.NCS_GIF;
    const isGif = !!(gifMod && gifMod.isAnimated());
    const frameTag = isGif ? formatFrameTag(1, gifMod.getEnabledFrameIndices().length) : '';
    const filename = `${getExportBaseName(frameTag)}.json`;
    const faction = $('manifestFactionSelect') ? $('manifestFactionSelect').value : 'Militech';
    const tier = $('manifestTierSelect') ? $('manifestTierSelect').value : 'NORM';
    if (faction === 'UI' || tier === 'header' || tier === 'v_avatar' || tier === 'victory' || tier === 'defeat') {
      return `"${tier}": "${filename}"`;
    }
    if (tier === 'district') {
      return `"DistrictName": "${filename}"`;
    }
    return `"${faction}": { "${tier}": "${filename}" }`;
  }

  function updateExportPreviewUI() {
    const gifMod = window.NCS_GIF;
    const isGif = !!(gifMod && gifMod.isAnimated());
    const enabledCount = isGif ? gifMod.getEnabledFrameIndices().length : 0;

    if ($('exportNamePreview')) {
      if (isGif && enabledCount > 0) {
        const firstTag = formatFrameTag(1, enabledCount);
        const lastTag = formatFrameTag(enabledCount, enabledCount);
        $('exportNamePreview').textContent = `${getExportBaseName(firstTag)}  [BATCH: ${firstTag}..${lastTag} · ${enabledCount} files]`;
      } else {
        $('exportNamePreview').textContent = getExportBaseName();
      }
    }

    const jsonBtn = $('exportJsonBtn');
    if (jsonBtn && !isBatchExporting) {
      if (isGif && enabledCount > 0) {
        jsonBtn.textContent = `Game (.JSON ×${enabledCount})`;
        jsonBtn.title = `Batch-download ${enabledCount} individual Night City Slay .JSON files (${formatFrameTag(1, enabledCount)}..${formatFrameTag(enabledCount, enabledCount)})`;
      } else {
        jsonBtn.textContent = 'Game (.JSON)';
        jsonBtn.title = 'Download native Night City Slay cell-grid .JSON asset';
      }
    }

    if ($('dimBadge')) $('dimBadge').textContent = `${state.cols} × ${state.rows}`;
    if ($('manifestSnippetPreview')) $('manifestSnippetPreview').textContent = buildManifestEntry();
    updateManifestStatusBadge();

    if ($('p7MockTitle')) {
      const fac = ($('manifestFactionSelect') ? $('manifestFactionSelect').value : 'MILITECH').toUpperCase();
      const tier = ($('manifestTierSelect') ? $('manifestTierSelect').value : 'NORM').toUpperCase();
      $('p7MockTitle').textContent = `[${fac} // ${tier}] ${($('assetNameInput') ? $('assetNameInput').value : 'UNIT').toUpperCase()}`;
    }
  }

  // --------------------------------------------------------------------------
  // GRID SERIALIZERS & EXPORTERS
  // --------------------------------------------------------------------------

  function buildCleanGrid(sourceGrid) {
    const g = Array.isArray(sourceGrid) ? sourceGrid : state.grid;
    return g.map(row =>
      row.map(c => ({
        ch: c.ch || ' ',
        fg: c.fg || '#E2E8F0',
        bg: c.bg || null
      }))
    );
  }

  function buildJsonPayload(baseName, grid, extraMeta) {
    const meta = {
      name: baseName,
      cols: state.cols,
      rows: state.rows,
      mode: state.mode,
      colorStyle: state.colorStyle,
      dither: state.dither,
      palette: state.palette16
    };
    if (extraMeta && typeof extraMeta === 'object') {
      Object.assign(meta, extraMeta);
    }
    return {
      meta,
      grid: buildCleanGrid(grid)
    };
  }

  function buildHtmlContent() {
    const body = state.grid.map(row =>
      row.map(c => {
        const style = `color:${c.fg};${c.bg ? `background:${c.bg};` : ''}`;
        const esc = (c.ch || ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<span style="${style}">${esc}</span>`;
      }).join('')
    ).join('\n');
    return `<pre data-cols="${state.cols}" data-rows="${state.rows}" style="background:transparent;padding:0;line-height:1;font-family:monospace;display:inline-block;margin:0;white-space:pre;">${body}</pre>`;
  }

  /**
   * Batch-render every enabled GIF frame through the full Art Studio pipeline
   * (including per-frame Paint overrides) and download each frame as its own
   * individual Option A `.json` file (`{name}_f01_80x22.json`, `_f02_...`).
   */
  function exportGifBatchJson() {
    const gifMod = window.NCS_GIF;
    if (!gifMod || !gifMod.isAnimated()) return;
    if (isBatchExporting) {
      showToast('Batch export already in progress...');
      return;
    }

    const enabledIndices = gifMod.getEnabledFrameIndices();
    if (!enabledIndices.length) {
      showToast('No enabled GIF frames to export');
      return;
    }

    const jsonBtn = $('exportJsonBtn');
    const wasPlaying = gifMod.isPlaying();
    const savedIndex = gifMod.getCurrentIndex();
    const allFrames = gifMod.getFrames();
    const totalOut = enabledIndices.length;

    isBatchExporting = true;
    gifMod.setPlaying(false);
    if (jsonBtn) {
      jsonBtn.disabled = true;
      jsonBtn.textContent = `Rendering 0/${totalOut}...`;
    }

    const jobs = [];
    try {
      for (let i = 0; i < totalOut; i++) {
        const frameIdx = enabledIndices[i];
        const srcFrame = allFrames[frameIdx] || { delayMs: 100 };
        const renderedGrid = gifMod.renderFrameIndexToGrid(frameIdx);
        if (!renderedGrid) continue;

        const frameNum = i + 1;
        const frameTag = formatFrameTag(frameNum, totalOut);
        const baseName = getExportBaseName(frameTag);
        const payload = buildJsonPayload(baseName, renderedGrid, {
          frameNumber: frameNum,
          frameIndex: frameIdx,
          totalFrames: totalOut,
          delayMs: srcFrame.delayMs || 100
        });

        jobs.push({
          filename: `${baseName}.json`,
          content: JSON.stringify(payload)
        });
      }
    } catch (err) {
      console.error('exportGifBatchJson render error:', err);
      isBatchExporting = false;
      if (jsonBtn) jsonBtn.disabled = false;
      gifMod.goToFrame(savedIndex, { refreshThumbs: false });
      if (wasPlaying) gifMod.setPlaying(true);
      updateExportPreviewUI();
      showToast('Batch render failed — check console');
      return;
    }

    // Immediately restore the user's current frame on screen before staggering downloads
    gifMod.goToFrame(savedIndex, { refreshThumbs: false });
    if (wasPlaying) gifMod.setPlaying(true);

    if (!jobs.length) {
      isBatchExporting = false;
      if (jsonBtn) jsonBtn.disabled = false;
      updateExportPreviewUI();
      showToast('No frames available to export');
      return;
    }

    const firstTag = formatFrameTag(1, jobs.length);
    const lastTag = formatFrameTag(jobs.length, jobs.length);
    showToast(`Starting batch export: ${jobs.length} .JSON files (${firstTag}..${lastTag})`, 2600);

    // Stagger individual downloads so Chrome/Edge/Firefox allow multi-file batches cleanly
    let idx = 0;
    const downloadNext = () => {
      if (idx >= jobs.length) {
        isBatchExporting = false;
        if (jsonBtn) jsonBtn.disabled = false;
        updateExportPreviewUI();
        showToast(`Batch exported ${jobs.length} .JSON files (${firstTag}..${lastTag})!`, 3000);
        return;
      }

      const job = jobs[idx];
      if (jsonBtn) jsonBtn.textContent = `Saving ${idx + 1}/${jobs.length}...`;
      downloadFile(job.content, job.filename, 'application/json;charset=utf-8');
      idx++;
      setTimeout(downloadNext, BATCH_DOWNLOAD_DELAY_MS);
    };

    downloadNext();
  }

  /**
   * Primary `Game (.JSON)` export entrypoint:
   *  - Animated GIF active -> batch-downloads each enabled frame individually
   *  - Static image active -> downloads single `.json` file
   */
  function exportJson() {
    if (window.NCS_GIF && window.NCS_GIF.isAnimated()) {
      exportGifBatchJson();
      return;
    }
    const baseName = getExportBaseName();
    const payload = buildJsonPayload(baseName, state.grid);
    downloadFile(JSON.stringify(payload), `${baseName}.json`, 'application/json;charset=utf-8');
    showToast(`Exported Game .JSON (${state.cols}×${state.rows})`);
  }

  function exportHtml() {
    const gifMod = window.NCS_GIF;
    const tag = (gifMod && gifMod.isAnimated())
      ? formatFrameTag(gifMod.getCurrentIndex() + 1, gifMod.getFrameCount())
      : '';
    downloadFile(buildHtmlContent(), `${getExportBaseName(tag)}.html`, 'text/html;charset=utf-8');
    showToast(tag ? `Exported Frame ${tag} .HTML` : 'Exported Game .HTML');
  }

  function exportPng() {
    const gifMod = window.NCS_GIF;
    const tag = (gifMod && gifMod.isAnimated())
      ? formatFrameTag(gifMod.getCurrentIndex() + 1, gifMod.getFrameCount())
      : '';
    const cw = 8;
    const ch = 16;
    const c = document.createElement('canvas');
    c.width = state.cols * cw;
    c.height = state.rows * ch;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#090A0F';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.font = 'bold 14px ui-monospace, Consolas, monospace';
    ctx.textBaseline = 'top';

    state.grid.forEach((row, r) => {
      row.forEach((cell, col) => {
        const x = col * cw;
        const y = r * ch;
        if (cell.bg) {
          ctx.fillStyle = cell.bg;
          ctx.fillRect(x, y, cw, ch);
        }
        const g = cell.ch || ' ';
        ctx.fillStyle = cell.fg || '#E2E8F0';
        if (g === '▀') {
          ctx.fillRect(x, y, cw, Math.ceil(ch / 2));
        } else if (g === '▄') {
          ctx.fillRect(x, y + Math.floor(ch / 2), cw, Math.ceil(ch / 2));
        } else if (g === '█') {
          ctx.fillRect(x, y, cw, ch);
        } else if (g !== ' ') {
          ctx.fillText(g, x, y);
        }
      });
    });

    c.toBlob(blob => {
      if (blob) downloadFile(blob, `${getExportBaseName(tag)}.png`, 'image/png');
      showToast(tag ? `Exported Frame ${tag} .PNG` : 'Exported .PNG');
    });
  }

  function sendToLiveGame() {
    if (!state.grid || !state.grid.length) {
      showToast('Nothing on canvas to send');
      return;
    }
    const slot = resolveBridgeSlot();
    try {
      const existing = JSON.parse(localStorage.getItem(STUDIO_BRIDGE_KEY) || '{}');
      existing[slot] = {
        slot: slot,
        name: getExportBaseName(),
        cols: state.cols,
        rows: state.rows,
        grid: buildCleanGrid(),
        sentAt: Date.now()
      };
      localStorage.setItem(STUDIO_BRIDGE_KEY, JSON.stringify(existing));
      showToast(`Sent live to Game [${slot.toUpperCase()}] slot!`, 2600);
    } catch (err) {
      console.error('sendToLiveGame error:', err);
      showToast('Storage blocked or full');
    }
  }

  function copyManifestEntry() {
    copyText(buildManifestEntry(), 'Copied manifest.json entry');
  }

  return {
    getExportBaseName,
    formatFrameTag,
    buildManifestEntry,
    updateExportPreviewUI,
    loadLiveManifest,
    buildHtmlContent,
    exportJson,
    exportGifBatchJson,
    exportHtml,
    exportPng,
    sendToLiveGame,
    copyManifestEntry
  };
})();