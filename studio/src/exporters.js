// Smart filename builder (dash-safe, no dots), NCS dual export (.txt + .html), ANSI, JSON, JS, PNG & manifest.json helper
window.NCS_EXPORT = (() => {
  const { $, state, showToast, sanitizeName, copyText, downloadFile } = window.NCS_STATE;
  const P = window.NCS_PALETTES;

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
    const segments = [sanitizeName($('assetNameInput').value)];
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
    // Guarantee zero dots before extension
    return segments.filter(Boolean).join('_').replace(/\./g, '-');
  }

  function buildManifestEntry() {
    const filename = `${getExportBaseName()}.html`;
    const faction = $('manifestFactionSelect') ? $('manifestFactionSelect').value : 'Militech';
    const tier = $('manifestTierSelect') ? $('manifestTierSelect').value : 'NORM';
    if (faction === 'UI' || tier === 'header' || tier === 'v_avatar') {
      return `"${tier}": "${filename}"`;
    }
    return `"${faction}": { "${tier}": "${filename}" }`;
  }

  function updateExportPreviewUI() {
    const name = getExportBaseName();
    if ($('exportNamePreview')) $('exportNamePreview').textContent = name;
    if ($('dimBadge')) $('dimBadge').textContent = `${state.cols} × ${state.rows}`;
    if ($('manifestSnippetPreview')) $('manifestSnippetPreview').textContent = buildManifestEntry();
    if ($('p7MockTitle')) {
      const fac = ($('manifestFactionSelect') ? $('manifestFactionSelect').value : 'MILITECH').toUpperCase();
      const tier = ($('manifestTierSelect') ? $('manifestTierSelect').value : 'NORM').toUpperCase();
      $('p7MockTitle').textContent = `[${fac} // ${tier}] ${($('assetNameInput').value || 'UNIT').toUpperCase()}`;
    }
  }

  // Strictly rectangular plain text (padded to exact cols x rows)
  function gridToPlainText() {
    return state.grid.map(row => row.map(c => c.ch || ' ').join('').padEnd(state.cols, ' ').slice(0, state.cols)).join('\n');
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

  function exportTxt() {
    downloadFile(gridToPlainText(), `${getExportBaseName()}.txt`, 'text/plain;charset=utf-8');
    showToast('Exported .TXT');
  }

  function exportHtml() {
    downloadFile(buildHtmlContent(), `${getExportBaseName()}.html`, 'text/html;charset=utf-8');
    showToast('Exported .HTML');
  }

  // NCS dual export: downloads BOTH .txt and .html cleanly
  function exportNcs() {
    const base = getExportBaseName();
    downloadFile(gridToPlainText(), `${base}.txt`, 'text/plain;charset=utf-8');
    setTimeout(() => {
      downloadFile(buildHtmlContent(), `${base}.html`, 'text/html;charset=utf-8');
      showToast(`NCS Exported: ${base}.txt + .html`);
    }, 180);
  }

  function exportAnsi() {
    const lines = state.grid.map(row => {
      let out = '';
      row.forEach(cell => {
        const [r, g, b] = P.hexToRgb(cell.fg);
        out += `\x1b[38;2;${r};${g};${b}m`;
        if (cell.bg) {
          const [br, bg, bb] = P.hexToRgb(cell.bg);
          out += `\x1b[48;2;${br};${bg};${bb}m`;
        }
        out += (cell.ch || ' ') + '\x1b[0m';
      });
      return out;
    });
    const sh = `#!/usr/bin/env bash\nprintf '%b\\n' '${lines.join('\\n').replace(/'/g, "'\\''")}'\n`;
    downloadFile(sh, `${getExportBaseName()}.sh`, 'text/x-shellscript');
    showToast('Exported ANSI .SH');
  }

  function exportJson() {
    const payload = {
      meta: {
        name: getExportBaseName(),
        cols: state.cols,
        rows: state.rows,
        mode: state.mode,
        colorStyle: state.colorStyle,
        palette: state.palette16
      },
      text: gridToPlainText(),
      grid: state.grid
    };
    downloadFile(JSON.stringify(payload, null, 2), `${getExportBaseName()}.json`, 'application/json');
    showToast('Exported .JSON');
  }

  function exportGameJs() {
    const key = getExportBaseName().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    const text = gridToPlainText().replace(/`/g, '\\`');
    const snippet = `// Night City Slay Asset: ${getExportBaseName()}\nASCII_META.${key} = { cols: ${state.cols}, rows: ${state.rows}, mode: "${state.mode}" };\nASCII_ASSETS.${key} = String.raw\`\n${text}\n\`;`;
    copyText(snippet, 'Copied Game JS Module snippet');
  }

  function exportPng() {
    const cw = 8, ch = 14;
    const c = document.createElement('canvas');
    c.width = state.cols * cw;
    c.height = state.rows * ch;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#090A0F';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.font = '13px monospace';
    ctx.textBaseline = 'top';
    state.grid.forEach((row, r) => {
      row.forEach((cell, col) => {
        if (cell.bg) {
          ctx.fillStyle = cell.bg;
          ctx.fillRect(col * cw, r * ch, cw, ch);
        }
        ctx.fillStyle = cell.fg;
        ctx.fillText(cell.ch || ' ', col * cw, r * ch);
      });
    });
    c.toBlob(blob => {
      if (blob) downloadFile(blob, `${getExportBaseName()}.png`, 'image/png');
      showToast('Exported .PNG');
    });
  }

  function copyManifestEntry() {
    copyText(buildManifestEntry(), 'Copied manifest.json entry');
  }

  return {
    getExportBaseName,
    buildManifestEntry,
    updateExportPreviewUI,
    gridToPlainText,
    buildHtmlContent,
    exportTxt,
    exportHtml,
    exportNcs,
    exportAnsi,
    exportJson,
    exportGameJs,
    exportPng,
    copyManifestEntry
  };
})();