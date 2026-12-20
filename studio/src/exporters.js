// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — STREAMLINED GAME & PNG EXPORTER
// Includes ONLY what is needed for Night City Slay (.JSON native cell grid,
// .HTML compatible half-block asset, live localStorage "Send to Game" bridge,
// live ../data/manifest.json sync) + crisp .PNG export.
// ============================================================================
window.NCS_EXPORT = (() => {
  const { $, state, showToast, sanitizeName, copyText, downloadFile } = window.NCS_STATE;
  const STUDIO_BRIDGE_KEY = 'ncs_studio_live_bridge';
  let liveManifest = null;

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

  function getExportBaseName() {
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
    segments.push(`${state.cols}x${state.rows}`);
    return segments.filter(Boolean).join('_').replace(/\./g, '-');
  }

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
    const filename = `${getExportBaseName()}.json`;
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
    const name = getExportBaseName();
    if ($('exportNamePreview')) $('exportNamePreview').textContent = name;
    if ($('dimBadge')) $('dimBadge').textContent = `${state.cols} × ${state.rows}`;
    if ($('manifestSnippetPreview')) $('manifestSnippetPreview').textContent = buildManifestEntry();
    updateManifestStatusBadge();
    if ($('p7MockTitle')) {
      const fac = ($('manifestFactionSelect') ? $('manifestFactionSelect').value : 'MILITECH').toUpperCase();
      const tier = ($('manifestTierSelect') ? $('manifestTierSelect').value : 'NORM').toUpperCase();
      $('p7MockTitle').textContent = `[${fac} // ${tier}] ${($('assetNameInput') ? $('assetNameInput').value : 'UNIT').toUpperCase()}`;
    }
  }

  function buildCleanGrid() {
    return state.grid.map(row =>
      row.map(c => ({
        ch: c.ch || ' ',
        fg: c.fg || '#E2E8F0',
        bg: c.bg || null
      }))
    );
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

  function exportJson() {
    const payload = {
      meta: {
        name: getExportBaseName(),
        cols: state.cols,
        rows: state.rows,
        mode: state.mode,
        colorStyle: state.colorStyle,
        dither: state.dither,
        palette: state.palette16
      },
      grid: buildCleanGrid()
    };
    downloadFile(JSON.stringify(payload), `${getExportBaseName()}.json`, 'application/json;charset=utf-8');
    showToast(`Exported Game .JSON (${state.cols}×${state.rows})`);
  }

  function exportHtml() {
    downloadFile(buildHtmlContent(), `${getExportBaseName()}.html`, 'text/html;charset=utf-8');
    showToast('Exported Game .HTML');
  }

  function exportPng() {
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
      if (blob) downloadFile(blob, `${getExportBaseName()}.png`, 'image/png');
      showToast('Exported .PNG');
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
    buildManifestEntry,
    updateExportPreviewUI,
    loadLiveManifest,
    buildHtmlContent,
    exportJson,
    exportHtml,
    exportPng,
    sendToLiveGame,
    copyManifestEntry
  };
})();
