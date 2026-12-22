// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — ANIMATION EXPORTERS
// File 8 of 10: studio/src/anim_exporters.js
//
// Provides all 6 export & integration pipelines for the [Animation Creator]
// and [Animation Gallery] tabs:
//  1. exportSingleJson(anim)         — Standalone .json animation recipe
//  2. exportCustomBankJson(anim)     — Merged data/custom_anims.json bank
//  3. copyGameJsSnippet(anim)        — Paste-ready AnimPlayer JS snippet
//  4. copyCpMdsTsvRow(anim)          — 12-column (A:L) CP - MDS Sheet TSV row
//  5. pushToLiveGame(anim)           — localStorage Live Bridge to open game tab
//  6. exportSpriteSheetPng(anim, bg) — Crisp multi-frame PNG contact sheet
//
// Depends on: src/anim_player.js, src/state.js
// ============================================================================
window.NCS_ANIM_EXPORT = (() => {
  const { showToast, sanitizeName, copyText, downloadFile } = window.NCS_STATE || {
    showToast: () => {},
    sanitizeName: s => String(s || 'anim').toLowerCase().replace(/[^a-z0-9]+/g, '_'),
    copyText: () => {},
    downloadFile: () => {}
  };

  // --------------------------------------------------------------------------
  // INTERNAL HELPERS
  // --------------------------------------------------------------------------
  function normalize(animDef) {
    if (!animDef) return null;
    if (window.AnimPlayer && typeof window.AnimPlayer.normalizeAnimation === 'function') {
      return window.AnimPlayer.normalizeAnimation(animDef);
    }
    return JSON.parse(JSON.stringify(animDef));
  }

  function buildFileBaseName(anim) {
    const code = sanitizeName(anim.anmCode || 'anm_custom');
    const name = sanitizeName(anim.name || anim.id || 'animation');
    const typeTag = anim.type === 'keyframe' ? 'kf' : 'proc';
    const target = sanitizeName(anim.target || '80x22');
    return [code, name, typeTag, target].filter(Boolean).join('_').replace(/\./g, '-');
  }

  function resolveLiveSlot(target) {
    const t = String(target || '80x22').toLowerCase();
    if (t === '80x12') return 'header';
    if (t === '22x16') return 'player-v';
    if (t === '80x14') return 'hub-header';
    return 'enemy';
  }

  function parseTargetDims(target) {
    const m = /^(\d+)x(\d+)$/i.exec(String(target || '80x22'));
    if (m) {
      return {
        cols: Math.max(8, Math.min(120, parseInt(m[1], 10))),
        rows: Math.max(4, Math.min(60, parseInt(m[2], 10)))
      };
    }
    return { cols: 80, rows: 22 };
  }

  function collectPaletteHexes(anim) {
    const set = new Set();
    if (anim.type === 'procedural' && Array.isArray(anim.layers)) {
      anim.layers.forEach(l => {
        if (l.enabled === false) return;
        (l.colors || []).forEach(hex => {
          if (hex) set.add(String(hex).toUpperCase());
        });
      });
    } else if (anim.type === 'keyframe' && Array.isArray(anim.frames)) {
      anim.frames.forEach(f => {
        (f.ops || []).forEach(op => {
          if (op.fg) set.add(String(op.fg).toUpperCase());
          if (set.size >= 6) return;
        });
      });
    }
    return Array.from(set).slice(0, 6);
  }

  function collectGlyphSummary(anim) {
    if (anim.type === 'keyframe') {
      const fCount = Array.isArray(anim.frames) ? anim.frames.length : 0;
      const chars = new Set();
      (anim.frames || []).forEach(f => {
        (f.ops || []).forEach(op => {
          if (op.ch && op.ch !== ' ' && chars.size < 10) chars.add(op.ch);
        });
      });
      const sample = Array.from(chars).join(' ');
      return `(${fCount} Keyframes${sample ? ': ' + sample : ''})`;
    }
    const active = (anim.layers || []).filter(l => l.enabled !== false);
    const glyphs = active.map(l => l.tintOnly ? '(Tint)' : (l.glyphs || '')).filter(Boolean).join(' / ');
    return glyphs || '(Procedural Shader)';
  }

  function buildChoreographySummary(anim) {
    if (anim.type === 'keyframe') {
      const n = (anim.frames || []).length;
      return `Keyframe flipbook (${n} frames, ${anim.durationMs}ms total)`;
    }
    const active = (anim.layers || []).filter(l => l.enabled !== false);
    if (!active.length) return 'Procedural animation';
    return active.map(l => `${l.motion}[${l.zone}]`).join(' + ');
  }

  function cleanTsvField(val) {
    return String(val == null ? '' : val).replace(/[\t\r\n]+/g, ' ').trim();
  }

  // --------------------------------------------------------------------------
  // 1. STANDALONE .JSON ANIMATION RECIPE
  // --------------------------------------------------------------------------
  function exportSingleJson(animDef) {
    const anim = normalize(animDef);
    if (!anim) {
      showToast('Nothing to export');
      return;
    }
    try {
      const filename = `${buildFileBaseName(anim)}.json`;
      const payload = JSON.stringify(anim, null, 2);
      downloadFile(payload, filename, 'application/json;charset=utf-8');
      showToast(`Exported ${filename}`);
    } catch (err) {
      console.error('exportSingleJson error:', err);
      showToast('JSON export failed');
    }
  }

  // --------------------------------------------------------------------------
  // 2. MERGED `data/custom_anims.json` BANK FILE
  // --------------------------------------------------------------------------
  function exportCustomBankJson(currentAnimDef) {
    try {
      if (currentAnimDef && window.AnimPlayer) {
        window.AnimPlayer.register(currentAnimDef);
      }
      const list = (window.AnimPlayer && typeof window.AnimPlayer.list === 'function')
        ? window.AnimPlayer.list()
        : (currentAnimDef ? [normalize(currentAnimDef)] : []);

      const today = new Date().toISOString().slice(0, 10);
      const bank = {
        version: 1,
        updatedAt: today,
        animations: list
      };
      downloadFile(JSON.stringify(bank, null, 2), 'custom_anims.json', 'application/json;charset=utf-8');
      showToast(`Exported custom_anims.json (${list.length} anim${list.length === 1 ? '' : 's'})`);
    } catch (err) {
      console.error('exportCustomBankJson error:', err);
      showToast('Bank export failed');
    }
  }

  // --------------------------------------------------------------------------
  // 3. PASTE-READY GAME JS SNIPPET
  // --------------------------------------------------------------------------
  function buildGameJsSnippet(animDef) {
    const anim = normalize(animDef);
    if (!anim) return '';
    const slot = resolveLiveSlot(anim.target);
    const jsonBlock = JSON.stringify(anim, null, 2);

    return [
      `// Night City Slay Custom Animation: ${anim.anmCode} — ${anim.name}`,
      `// Mode: ${anim.type.toUpperCase()} | Target: ${anim.target} | Duration: ${anim.durationMs}ms`,
      `if (window.AnimPlayer) {`,
      `  window.AnimPlayer.register(${jsonBlock.replace(/\n/g, '\n  ')});`,
      `}`,
      `// Trigger in engine.js / fx_lab.js:`,
      `// window.AnimPlayer.trigger(${slot === 'enemy' ? '"enemy-" + target.id' : JSON.stringify(slot)}, ${JSON.stringify(anim.id)}, { playSfx: true });`
    ].join('\n');
  }

  function copyGameJsSnippet(animDef) {
    const snippet = buildGameJsSnippet(animDef);
    if (!snippet) {
      showToast('Nothing to copy');
      return;
    }
    copyText(snippet, 'Copied Game JS snippet');
  }

  // --------------------------------------------------------------------------
  // 4. CP - MDS SPREADSHEET ROW (12-COLUMN A:L TSV)
  // --------------------------------------------------------------------------
  function buildCpMdsTsvRow(animDef) {
    const anim = normalize(animDef);
    if (!anim) return '';

    const modeLabel = anim.type === 'keyframe'
      ? `Keyframe (${(anim.frames || []).length}f)`
      : (anim.mode === 'loop'
        ? `Loop (${Math.round((anim.loopMinMs || 4000) / 1000)}-${Math.round((anim.loopMaxMs || 7000) / 1000)}s)`
        : (anim.mode === 'continuous' ? 'Continuous' : `One-Shot (${anim.durationMs}ms)`));

    const paletteStr = collectPaletteHexes(anim).join(', ');
    const triggerSummary = buildChoreographySummary(anim);
    const notesParts = [anim.notes || ''];
    if (anim.sfxCue) notesParts.push(`SFX: ${anim.sfxCue}`);
    if (anim.screenShake) notesParts.push('Shake');
    if (anim.screenFlash) notesParts.push('CritFlash');

    const row = [
      anim.anmCode || 'ANM-CUSTOM',       // A: ANM ID
      anim.name || anim.id,               // B: Name
      anim.category || 'Custom',          // C: Category
      anim.status || 'Prototype',         // D: Status
      modeLabel,                          // E: Mode / Cadence
      anim.target || '80x22',             // F: Target Slot
      triggerSummary,                     // G: Trigger / Choreography
      collectGlyphSummary(anim),          // H: Glyphs
      paletteStr,                         // I: Palette
      'data/custom_anims.json',           // J: File
      'Med',                              // K: Priority
      notesParts.filter(Boolean).join(' | ') // L: Notes
    ];

    return row.map(cleanTsvField).join('\t');
  }

  function copyCpMdsTsvRow(animDef) {
    const tsv = buildCpMdsTsvRow(animDef);
    if (!tsv) {
      showToast('Nothing to copy');
      return;
    }
    copyText(tsv, 'Copied CP - MDS row (Columns A:L)');
  }

  // --------------------------------------------------------------------------
  // 5. LIVE GAME BRIDGE PUSH (`ncs_anim_live_bridge`)
  // --------------------------------------------------------------------------
  function pushToLiveGame(animDef, explicitSlot) {
    const anim = normalize(animDef);
    if (!anim || !window.AnimPlayer) {
      showToast('AnimPlayer not available');
      return false;
    }
    window.AnimPlayer.register(anim);
    const slot = explicitSlot || resolveLiveSlot(anim.target);
    const ok = window.AnimPlayer.pushToLiveBridge(slot, anim);
    if (ok) {
      showToast(`Pushed ${anim.anmCode} to Live Game [${slot.toUpperCase()}]!`, 2600);
    } else {
      showToast('Live Bridge blocked by browser storage');
    }
    return ok;
  }

  // --------------------------------------------------------------------------
  // 6. MULTI-FRAME CONTACT SPRITE SHEET (.PNG)
  // --------------------------------------------------------------------------
  function cloneBaseCells(baseGrid, cols, rows) {
    const buf = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const src = (baseGrid && baseGrid.cells && baseGrid.cells[r] && baseGrid.cells[r][c])
          ? baseGrid.cells[r][c]
          : { ch: ' ', fg: '#E2E8F0', bg: null };
        row.push({
          ch: src.ch || ' ',
          baseCh: src.ch || ' ',
          fg: src.fg || '#E2E8F0',
          bg: src.bg || null
        });
      }
      buf.push(row);
    }
    return buf;
  }

  function drawCellsOntoCtx(ctx, buf, rows, cols, offX, offY, cellW, cellH) {
    ctx.fillStyle = '#090A0F';
    ctx.fillRect(offX, offY, cols * cellW, rows * cellH);
    ctx.font = `bold ${Math.max(7, cellH)}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    for (let r = 0; r < rows; r++) {
      const row = buf[r];
      for (let c = 0; c < cols; c++) {
        const cell = row[c];
        const x = offX + c * cellW;
        const y = offY + r * cellH;
        if (cell.bg && cell.bg !== 'transparent' && cell.bg !== 'rgba(0, 0, 0, 0)') {
          ctx.fillStyle = cell.bg;
          ctx.fillRect(x, y, cellW, cellH);
        }
        const ch = cell.ch || ' ';
        const fg = cell.fg || '#E2E8F0';
        if (ch === '▀') {
          ctx.fillStyle = fg;
          ctx.fillRect(x, y, cellW, Math.ceil(cellH / 2));
        } else if (ch === '▄') {
          ctx.fillStyle = fg;
          ctx.fillRect(x, y + Math.floor(cellH / 2), cellW, Math.ceil(cellH / 2));
        } else if (ch === '█') {
          ctx.fillStyle = fg;
          ctx.fillRect(x, y, cellW, cellH);
        } else if (ch !== ' ') {
          ctx.fillStyle = fg;
          ctx.fillText(ch, x, y);
        }
      }
    }
  }

  function exportSpriteSheetPng(animDef, baseGrid) {
    const anim = normalize(animDef);
    if (!anim || !window.AnimPlayer) {
      showToast('Nothing to render for PNG sheet');
      return;
    }

    try {
      const targetDims = parseTargetDims(anim.target);
      const cols = (baseGrid && baseGrid.cols) ? baseGrid.cols : targetDims.cols;
      const rows = (baseGrid && baseGrid.rows) ? baseGrid.rows : targetDims.rows;

      const isKf = anim.type === 'keyframe' && Array.isArray(anim.frames) && anim.frames.length > 0;
      const totalFrames = isKf ? Math.min(24, anim.frames.length) : 8;

      const cellW = cols <= 30 ? 8 : 5;
      const cellH = Math.round(cellW * 1.9);
      const tileW = cols * cellW;
      const tileH = rows * cellH;

      const pad = 10;
      const labelH = 16;
      const hdrH = 26;
      const sheetCols = Math.min(4, totalFrames);
      const sheetRows = Math.ceil(totalFrames / sheetCols);

      const canvas = document.createElement('canvas');
      canvas.width = pad + sheetCols * (tileW + pad);
      canvas.height = hdrH + pad + sheetRows * (tileH + labelH + pad);
      const ctx = canvas.getContext('2d');

      // Background & Header Bar
      ctx.fillStyle = '#05060B';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#0D1018';
      ctx.fillRect(0, 0, canvas.width, hdrH);
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, hdrH - 0.5);
      ctx.lineTo(canvas.width, hdrH - 0.5);
      ctx.stroke();

      ctx.fillStyle = '#FCEE0A';
      ctx.font = 'bold 11px ui-monospace, Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `NCS//ANIM SHEET · ${anim.anmCode} ${anim.name} (${cols}x${rows} · ${totalFrames} FRAMES · ${anim.durationMs}ms)`,
        pad,
        hdrH / 2
      );

      let accMs = 0;
      for (let i = 0; i < totalFrames; i++) {
        const sc = i % sheetCols;
        const sr = Math.floor(i / sheetCols);
        const tx = pad + sc * (tileW + pad);
        const ty = hdrH + pad + sr * (tileH + labelH + pad);

        const buf = cloneBaseCells(baseGrid, cols, rows);
        let stampMs = 0;

        if (isKf) {
          stampMs = accMs;
          accMs += Math.max(40, anim.frames[i].durationMs || 120);
          window.AnimPlayer.applyAnimationToBuffer(buf, rows, cols, anim, i / Math.max(1, totalFrames - 1), stampMs, i);
        } else {
          const p = totalFrames === 1 ? 0.5 : i / (totalFrames - 1);
          stampMs = Math.round(p * anim.durationMs);
          window.AnimPlayer.applyAnimationToBuffer(buf, rows, cols, anim, p, stampMs);
        }

        // Frame border & label
        ctx.fillStyle = '#10131C';
        ctx.fillRect(tx - 1, ty - 1, tileW + 2, labelH + tileH + 2);
        ctx.strokeStyle = '#1F2638';
        ctx.strokeRect(tx - 0.5, ty - 0.5, tileW + 1, labelH + tileH + 1);

        ctx.fillStyle = '#00F0FF';
        ctx.font = 'bold 10px ui-monospace, Consolas, monospace';
        ctx.textBaseline = 'top';
        ctx.fillText(`#${i + 1} · ${stampMs}ms`, tx + 4, ty + 3);

        drawCellsOntoCtx(ctx, buf, rows, cols, tx, ty + labelH, cellW, cellH);
      }

      canvas.toBlob(blob => {
        if (!blob) {
          showToast('PNG sheet encoding failed');
          return;
        }
        const filename = `${buildFileBaseName(anim)}_sheet.png`;
        downloadFile(blob, filename, 'image/png');
        showToast(`Exported ${filename}`);
      }, 'image/png');
    } catch (err) {
      console.error('exportSpriteSheetPng error:', err);
      showToast('Sprite sheet PNG failed');
    }
  }

  return {
    buildFileBaseName,
    buildGameJsSnippet,
    buildCpMdsTsvRow,
    exportSingleJson,
    exportCustomBankJson,
    copyGameJsSnippet,
    copyCpMdsTsvRow,
    pushToLiveGame,
    exportSpriteSheetPng
  };
})();