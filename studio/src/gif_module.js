// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — ANIMATED GIF ENGINE
// File 1 of 6: studio/src/gif_module.js
//
// Provides zero-dependency animated GIF import, playback, per-frame editing,
// and 1-click Animation Creator (Mode B Keyframe) export:
//  1. Decodes animated GIFs via native `ImageDecoder` API (Chrome/Edge/Android)
//     with a full pure-JS GIF87a/89a + LZW + disposal-method fallback decoder.
//  2. Manages Play/Pause, Prev/Next step, Scrubber, Speed (0.25x-2x),
//     per-frame Include/Skip toggles, and non-destructive per-frame Paint edits.
//  3. Keeps live playback smooth by drawing frames directly onto
//     `state.sourceCanvas` without expensive thumbnail re-encoding on every tick.
//  4. Exports rendered ASCII/Half-Block frames directly into Animation Creator
//     (Mode B Keyframes) via `sendToAnimCreator()`.
// Depends on: src/state.js
// ============================================================================
window.NCS_GIF = (() => {
  const { $, state, clamp, sanitizeName, showToast } = window.NCS_STATE;

  const MAX_GIF_FRAMES = 180;
  const MIN_DELAY_MS = 20;
  const DEFAULT_DELAY_MS = 100;

  // Internal runtime GIF session state
  const gif = {
    active: false,
    filename: '',
    width: 0,
    height: 0,
    frames: [],       // [{ canvas, delayMs, enabled: true, paintOverrides: {} }]
    currentIndex: 0,
    playing: false,
    speed: 1.0,
    timerId: null
  };

  let _onFrameApplied = null;

  // --------------------------------------------------------------------------
  // FORMAT DETECTION (MAGIC BYTES + MIME / EXTENSION)
  // --------------------------------------------------------------------------

  /**
   * Check whether a Uint8Array begins with GIF87a or GIF89a magic bytes.
   */
  function hasGifHeader(bytes) {
    if (!bytes || bytes.length < 6) return false;
    return (
      bytes[0] === 0x47 && // G
      bytes[1] === 0x49 && // I
      bytes[2] === 0x46 && // F
      bytes[3] === 0x38 && // 8
      (bytes[4] === 0x37 || bytes[4] === 0x39) && // 7 or 9
      bytes[5] === 0x61    // a
    );
  }

  /**
   * Fast synchronous check for GIF MIME type or `.gif` extension.
   */
  function isLikelyGifFile(file) {
    if (!file) return false;
    const type = String(file.type || '').toLowerCase();
    const name = String(file.name || '').toLowerCase();
    return type === 'image/gif' || name.endsWith('.gif');
  }

  // --------------------------------------------------------------------------
  // DECODER PATH 1: NATIVE BROWSER `ImageDecoder` API
  // --------------------------------------------------------------------------
  async function decodeWithImageDecoder(arrayBuffer) {
    if (typeof window.ImageDecoder !== 'function') {
      throw new Error('ImageDecoder unavailable');
    }
    if (typeof window.ImageDecoder.isTypeSupported === 'function') {
      const supported = await window.ImageDecoder.isTypeSupported('image/gif');
      if (!supported) throw new Error('GIF ImageDecoder unsupported');
    }

    const decoder = new window.ImageDecoder({
      data: arrayBuffer.slice(0),
      type: 'image/gif'
    });

    try {
      await decoder.tracks.ready;
      const track = decoder.tracks.selectedTrack;
      const total = Math.min(MAX_GIF_FRAMES, Math.max(1, (track && track.frameCount) || 1));
      const frames = [];
      let gifW = 0;
      let gifH = 0;

      for (let i = 0; i < total; i++) {
        const res = await decoder.decode({ frameIndex: i, completeFramesOnly: true });
        const vFrame = res.image;
        try {
          const w = vFrame.displayWidth || vFrame.codedWidth || 1;
          const h = vFrame.displayHeight || vFrame.codedHeight || 1;
          if (!gifW) { gifW = w; gifH = h; }

          const canvas = document.createElement('canvas');
          canvas.width = gifW;
          canvas.height = gifH;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, gifW, gifH);
          ctx.drawImage(vFrame, 0, 0, gifW, gifH);

          // VideoFrame.duration is in microseconds; 0/missing defaults to 100ms
          const rawMs = vFrame.duration ? Math.round(vFrame.duration / 1000) : DEFAULT_DELAY_MS;
          const delayMs = rawMs < MIN_DELAY_MS ? DEFAULT_DELAY_MS : rawMs;

          frames.push({
            canvas,
            delayMs,
            enabled: true,
            paintOverrides: {}
          });
        } finally {
          if (vFrame && typeof vFrame.close === 'function') vFrame.close();
        }
      }

      return { width: gifW, height: gifH, frames };
    } finally {
      if (decoder && typeof decoder.close === 'function') decoder.close();
    }
  }

  // --------------------------------------------------------------------------
  // DECODER PATH 2: PURE-JS GIF87a / GIF89a + LZW FALLBACK DECODER
  // Handles Global/Local Color Tables, transparency, interlacing, and
  // disposal methods 0, 1, 2 (Restore to BG), and 3 (Restore to Previous).
  // --------------------------------------------------------------------------
  function decodeLzw(minCodeSize, data, expectedPixels) {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;

    const prefix = new Int32Array(4096);
    const suffix = new Uint8Array(4096);
    const stack = new Uint8Array(4096);
    const out = new Uint8Array(expectedPixels);

    for (let i = 0; i < clearCode; i++) {
      prefix[i] = -1;
      suffix[i] = i;
    }

    let bitPos = 0;
    const totalBits = data.length * 8;

    function readCode(bits) {
      if (bitPos + bits > totalBits) return eoiCode;
      let val = 0;
      for (let b = 0; b < bits; b++) {
        const idx = bitPos + b;
        if ((data[idx >> 3] >> (idx & 7)) & 1) {
          val |= (1 << b);
        }
      }
      bitPos += bits;
      return val;
    }

    let outPos = 0;
    let prevCode = -1;
    let firstChar = 0;

    while (outPos < expectedPixels) {
      const code = readCode(codeSize);
      if (code === eoiCode) break;

      if (code === clearCode) {
        codeSize = minCodeSize + 1;
        nextCode = eoiCode + 1;
        prevCode = -1;
        continue;
      }

      let inCode = code;
      let stackPtr = 0;

      if (code >= nextCode) {
        if (prevCode === -1) break;
        stack[stackPtr++] = firstChar;
        inCode = prevCode;
      }

      while (inCode >= clearCode && stackPtr < 4096) {
        stack[stackPtr++] = suffix[inCode];
        inCode = prefix[inCode];
      }

      firstChar = suffix[inCode] & 0xFF;
      stack[stackPtr++] = firstChar;

      if (prevCode !== -1 && nextCode < 4096) {
        prefix[nextCode] = prevCode;
        suffix[nextCode] = firstChar;
        nextCode++;
        if (nextCode === (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
      }

      prevCode = code;

      while (stackPtr > 0 && outPos < expectedPixels) {
        out[outPos++] = stack[--stackPtr];
      }
    }

    return out;
  }

  function decodeWithPureJs(bytes) {
    if (!hasGifHeader(bytes)) throw new Error('Invalid GIF header');

    let pos = 6;
    const readU16 = () => {
      const v = bytes[pos] | (bytes[pos + 1] << 8);
      pos += 2;
      return v;
    };

    const readColorTable = count => {
      const tbl = new Uint8Array(count * 3);
      for (let i = 0; i < count * 3 && pos < bytes.length; i++) {
        tbl[i] = bytes[pos++];
      }
      return tbl;
    };

    const readSubBlocks = () => {
      const chunks = [];
      let totalLen = 0;
      while (pos < bytes.length) {
        const size = bytes[pos++];
        if (size === 0) break;
        const end = Math.min(bytes.length, pos + size);
        chunks.push(bytes.subarray(pos, end));
        totalLen += (end - pos);
        pos = end;
      }
      const merged = new Uint8Array(totalLen);
      let off = 0;
      for (let i = 0; i < chunks.length; i++) {
        merged.set(chunks[i], off);
        off += chunks[i].length;
      }
      return merged;
    };

    const gifW = Math.max(1, readU16());
    const gifH = Math.max(1, readU16());
    const packed = bytes[pos++];
    pos += 2; // bgColorIdx + pixelAspectRatio

    const hasGct = (packed & 0x80) !== 0;
    const gctSize = hasGct ? (1 << ((packed & 0x07) + 1)) : 0;
    const gct = hasGct ? readColorTable(gctSize) : null;

    // Persistent compositing canvas implementing GIF frame disposal
    const compCanvas = document.createElement('canvas');
    compCanvas.width = gifW;
    compCanvas.height = gifH;
    const compCtx = compCanvas.getContext('2d', { willReadFrequently: true });

    let disposal = 0;
    let hasTransparency = false;
    let transparentIdx = -1;
    let delayCs = 10;

    const frames = [];

    while (pos < bytes.length && frames.length < MAX_GIF_FRAMES) {
      const intro = bytes[pos++];
      if (intro === 0x3B) break; // GIF Trailer

      if (intro === 0x21) {
        // Extension block
        const label = bytes[pos++];
        if (label === 0xF9) {
          // Graphic Control Extension
          const blockSize = bytes[pos++];
          if (blockSize >= 4) {
            const gcePacked = bytes[pos++];
            disposal = (gcePacked >> 2) & 0x07;
            hasTransparency = (gcePacked & 0x01) !== 0;
            delayCs = readU16();
            transparentIdx = bytes[pos++];
            if (blockSize > 4) pos += (blockSize - 4);
          }
          if (bytes[pos] === 0) pos++;
        } else {
          readSubBlocks();
        }
        continue;
      }

      if (intro === 0x2C) {
        // Image Descriptor
        const left = readU16();
        const top = readU16();
        const fw = Math.max(1, readU16());
        const fh = Math.max(1, readU16());
        const imgPacked = bytes[pos++];

        const hasLct = (imgPacked & 0x80) !== 0;
        const interlaced = (imgPacked & 0x40) !== 0;
        const lctSize = hasLct ? (1 << ((imgPacked & 0x07) + 1)) : 0;
        const colorTable = hasLct ? readColorTable(lctSize) : gct;

        const minCodeSize = bytes[pos++];
        const compressed = readSubBlocks();
        const indices = decodeLzw(minCodeSize, compressed, fw * fh);

        // Snapshot prior state if disposal === 3 (Restore to Previous)
        let prevSnapshot = null;
        if (disposal === 3) {
          prevSnapshot = compCtx.getImageData(0, 0, gifW, gifH);
        }

        // Paint decoded indices onto patch ImageData
        const patch = compCtx.getImageData(left, top, fw, fh);
        const pd = patch.data;

        const writeRow = (srcRowIdx, dstY) => {
          const srcBase = srcRowIdx * fw;
          const dstBase = dstY * fw * 4;
          for (let x = 0; x < fw; x++) {
            const cIdx = indices[srcBase + x];
            if (hasTransparency && cIdx === transparentIdx) continue;
            if (!colorTable) continue;
            const ci = cIdx * 3;
            const di = dstBase + x * 4;
            pd[di]     = colorTable[ci]     || 0;
            pd[di + 1] = colorTable[ci + 1] || 0;
            pd[di + 2] = colorTable[ci + 2] || 0;
            pd[di + 3] = 255;
          }
        };

        if (!interlaced) {
          for (let y = 0; y < fh; y++) writeRow(y, y);
        } else {
          const passes = [
            [0, 8],
            [4, 8],
            [2, 4],
            [1, 2]
          ];
          let srcRow = 0;
          for (let pi = 0; pi < passes.length; pi++) {
            for (let y = passes[pi][0]; y < fh; y += passes[pi][1]) {
              writeRow(srcRow++, y);
            }
          }
        }

        compCtx.putImageData(patch, left, top);

        // Capture composited frame into its own offscreen canvas
        const frameCanvas = document.createElement('canvas');
        frameCanvas.width = gifW;
        frameCanvas.height = gifH;
        frameCanvas.getContext('2d').drawImage(compCanvas, 0, 0);

        const rawMs = delayCs * 10;
        const delayMs = rawMs < MIN_DELAY_MS ? DEFAULT_DELAY_MS : rawMs;
        frames.push({
          canvas: frameCanvas,
          delayMs,
          enabled: true,
          paintOverrides: {}
        });

        // Apply post-frame disposal
        if (disposal === 2) {
          compCtx.clearRect(left, top, fw, fh);
        } else if (disposal === 3 && prevSnapshot) {
          compCtx.putImageData(prevSnapshot, 0, 0);
        }

        // Reset GCE defaults for next frame
        disposal = 0;
        hasTransparency = false;
        transparentIdx = -1;
        delayCs = 10;
      }
    }

    if (!frames.length) throw new Error('No GIF frames decoded');
    return { width: gifW, height: gifH, frames };
  }

  /**
   * Decode an animated GIF File/Blob into `{ width, height, frames }`.
   */
  async function decodeGifBlob(file) {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    if (!hasGifHeader(bytes)) return null;

    try {
      return await decodeWithImageDecoder(arrayBuffer);
    } catch (_) {
      return decodeWithPureJs(bytes);
    }
  }

  // --------------------------------------------------------------------------
  // PLAYBACK LOOP & FRAME SYNCHRONIZATION
  // --------------------------------------------------------------------------
  function stopTimer() {
    if (gif.timerId) {
      clearTimeout(gif.timerId);
      gif.timerId = null;
    }
  }

  function getEnabledIndices() {
    const out = [];
    for (let i = 0; i < gif.frames.length; i++) {
      if (gif.frames[i] && gif.frames[i].enabled !== false) out.push(i);
    }
    return out;
  }

  function drawFrameToSourceCanvas(idx) {
    const frame = gif.frames[idx];
    if (!frame || !frame.canvas) return false;
    if (state.sourceCanvas.width !== gif.width || state.sourceCanvas.height !== gif.height) {
      state.sourceCanvas.width = gif.width;
      state.sourceCanvas.height = gif.height;
    }
    const ctx = state.sourceCanvas.getContext('2d');
    ctx.clearRect(0, 0, gif.width, gif.height);
    ctx.drawImage(frame.canvas, 0, 0);
    state.hasImage = true;
    return true;
  }

  /**
   * Activate frame `idx` onto `state.sourceCanvas`, trigger main render, and
   * update the GIF transport UI. `refreshThumbs` is false during continuous
   * playback so Crop/Placement modules don't re-encode dataURLs every tick.
   */
  function goToFrame(idx, opts = {}) {
    if (!gif.active || !gif.frames.length) return;
    const total = gif.frames.length;
    gif.currentIndex = ((idx % total) + total) % total;

    drawFrameToSourceCanvas(gif.currentIndex);
    updateBarUI();

    if (opts.refreshThumbs) {
      if (window.NCS_CROP && typeof window.NCS_CROP.refreshSourceImage === 'function') {
        window.NCS_CROP.refreshSourceImage();
      }
      if (window.NCS_PLACEMENT && typeof window.NCS_PLACEMENT.refreshPreviewThumb === 'function') {
        window.NCS_PLACEMENT.refreshPreviewThumb(true);
      }
    }

    if (typeof _onFrameApplied === 'function') {
      _onFrameApplied(gif.currentIndex, !!opts.fromPlayback);
    } else if (window.NCS_RENDERER && typeof window.NCS_RENDERER.render === 'function') {
      window.NCS_RENDERER.render();
    }
  }

  function scheduleNextTick() {
    stopTimer();
    if (!gif.active || !gif.playing || gif.frames.length <= 1) return;

    const curFrame = gif.frames[gif.currentIndex] || gif.frames[0];
    const baseDelay = Math.max(MIN_DELAY_MS, (curFrame && curFrame.delayMs) || DEFAULT_DELAY_MS);
    const waitMs = Math.max(16, Math.round(baseDelay / Math.max(0.25, gif.speed)));

    gif.timerId = setTimeout(() => {
      if (!gif.active || !gif.playing) return;

      // Pause automatically if user switched away from Art Studio tab
      if (window.NCS_TABS && typeof window.NCS_TABS.getActiveTab === 'function' && window.NCS_TABS.getActiveTab() !== 'art') {
        scheduleNextTick();
        return;
      }

      const enabled = getEnabledIndices();
      if (!enabled.length) {
        setPlaying(false);
        return;
      }
      const curPos = enabled.indexOf(gif.currentIndex);
      const nextIdx = curPos >= 0 ? enabled[(curPos + 1) % enabled.length] : enabled[0];
      goToFrame(nextIdx, { fromPlayback: true, refreshThumbs: false });
      scheduleNextTick();
    }, waitMs);
  }

  function setPlaying(val) {
    if (!gif.active) {
      gif.playing = false;
      stopTimer();
      return;
    }
    gif.playing = !!val;
    if (gif.playing) {
      scheduleNextTick();
    } else {
      stopTimer();
      // Sync Crop & Placement thumbnails once when pausing
      if (window.NCS_CROP) window.NCS_CROP.refreshSourceImage();
      if (window.NCS_PLACEMENT) window.NCS_PLACEMENT.refreshPreviewThumb(true);
    }
    updateBarUI();
  }

  function stepFrame(delta) {
    if (!gif.active || !gif.frames.length) return;
    setPlaying(false);
    goToFrame(gif.currentIndex + delta, { refreshThumbs: true });
  }

  function setSpeed(mult) {
    gif.speed = clamp(Number(mult) || 1.0, 0.25, 2.5);
    if (gif.playing) scheduleNextTick();
    updateBarUI();
  }

  function toggleCurrentFrameEnabled(flag) {
    const frame = gif.frames[gif.currentIndex];
    if (!frame) return;
    const enabledCount = getEnabledIndices().length;
    if (!flag && enabledCount <= 1) {
      showToast('At least 1 GIF frame must remain enabled');
      updateBarUI();
      return;
    }
    frame.enabled = !!flag;
    updateBarUI();
    if (window.NCS_EXPORT && typeof window.NCS_EXPORT.updateExportPreviewUI === 'function') {
      window.NCS_EXPORT.updateExportPreviewUI();
    }
  }

  // --------------------------------------------------------------------------
  // PER-FRAME PAINT OVERRIDES (NON-DESTRUCTIVE OVER GLOBAL TONE/COLOR EDITS)
  // --------------------------------------------------------------------------
  function getActiveFramePaintCount() {
    const frame = gif.frames[gif.currentIndex];
    if (!frame || !frame.paintOverrides) return 0;
    return Object.keys(frame.paintOverrides).length;
  }

  function recordCellPaint(r, c, cell) {
    if (!gif.active || !gif.frames[gif.currentIndex]) return;
    const frame = gif.frames[gif.currentIndex];
    if (!frame.paintOverrides) frame.paintOverrides = {};
    frame.paintOverrides[`${r},${c}`] = {
      ch: cell.ch || ' ',
      fg: cell.fg || '#E2E8F0',
      bg: cell.bg || null
    };
    updateBarUI();
  }

  /**
   * Recompute active frame's sparse paint overrides by diffing `paintedGrid`
   * against a clean procedural render of the active frame (used by Fill/Undo/Redo).
   */
  function syncActiveFrameOverridesFromGrid(paintedGrid) {
    if (!gif.active || !gif.frames[gif.currentIndex] || !paintedGrid) return;
    if (!window.NCS_RENDERER || typeof window.NCS_RENDERER.computeGridForCurrentSource !== 'function') return;

    const cleanGrid = window.NCS_RENDERER.computeGridForCurrentSource(false);
    const overrides = {};
    for (let r = 0; r < paintedGrid.length; r++) {
      const pRow = paintedGrid[r] || [];
      const cRow = cleanGrid[r] || [];
      for (let c = 0; c < pRow.length; c++) {
        const pc = pRow[c];
        const cc = cRow[c];
        if (!pc) continue;
        const diff = !cc || pc.ch !== cc.ch || pc.fg !== cc.fg || (pc.bg || null) !== (cc.bg || null);
        if (diff) {
          overrides[`${r},${c}`] = { ch: pc.ch || ' ', fg: pc.fg || '#E2E8F0', bg: pc.bg || null };
        }
      }
    }
    gif.frames[gif.currentIndex].paintOverrides = overrides;
    updateBarUI();
  }

  function applyPaintOverridesForIndex(grid, frameIdx) {
    if (!gif.active || !gif.frames[frameIdx] || !Array.isArray(grid)) return grid;
    const overrides = gif.frames[frameIdx].paintOverrides;
    if (!overrides) return grid;
    const keys = Object.keys(overrides);
    for (let i = 0; i < keys.length; i++) {
      const parts = keys[i].split(',');
      const r = parseInt(parts[0], 10);
      const c = parseInt(parts[1], 10);
      if (grid[r] && grid[r][c]) {
        const ov = overrides[keys[i]];
        grid[r][c] = { ch: ov.ch || ' ', fg: ov.fg || '#E2E8F0', bg: ov.bg || null };
      }
    }
    return grid;
  }

  function applyActiveFramePaintOverrides(grid) {
    return applyPaintOverridesForIndex(grid, gif.currentIndex);
  }

  function copyPaintToAllFrames() {
    if (!gif.active || !gif.frames[gif.currentIndex]) return;
    const src = gif.frames[gif.currentIndex].paintOverrides || {};
    const keys = Object.keys(src);
    if (!keys.length) {
      showToast('No paint edits on this frame to copy');
      return;
    }
    for (let i = 0; i < gif.frames.length; i++) {
      gif.frames[i].paintOverrides = JSON.parse(JSON.stringify(src));
    }
    showToast(`Copied ${keys.length} painted cell${keys.length === 1 ? '' : 's'} to all ${gif.frames.length} frames`);
  }

  function clearActiveFramePaint() {
    if (!gif.active || !gif.frames[gif.currentIndex]) return;
    gif.frames[gif.currentIndex].paintOverrides = {};
    updateBarUI();
    if (window.NCS_RENDERER) window.NCS_RENDERER.render();
    showToast(`Cleared paint edits on Frame ${gif.currentIndex + 1}`);
  }

  // --------------------------------------------------------------------------
  // PUBLIC LOAD, CLEAR & FLATTEN API
  // --------------------------------------------------------------------------

  /**
   * Load an animated GIF file. Returns `true` if decoded as multi-frame (>1 frame),
   * or `false` if it's not a GIF or only has 1 static frame (caller loads statically).
   */
  async function tryLoadGifFile(file) {
    if (!file) return false;
    try {
      const decoded = await decodeGifBlob(file);
      if (!decoded || !decoded.frames || decoded.frames.length <= 1) {
        clear(true);
        return false;
      }

      stopTimer();
      gif.active = true;
      gif.filename = file.name || 'animated.gif';
      gif.width = decoded.width;
      gif.height = decoded.height;
      gif.frames = decoded.frames;
      gif.currentIndex = 0;
      gif.playing = !state.paintMode;
      gif.speed = 1.0;

      const cleanTitle = sanitizeName((file.name || 'gif_asset').replace(/\.[^.]+$/, ''));
      state.assetName = cleanTitle;
      if ($('assetNameInput')) $('assetNameInput').value = cleanTitle;

      drawFrameToSourceCanvas(0);

      if (window.NCS_CROP) {
        window.NCS_CROP.resetToFull(true);
        window.NCS_CROP.refreshSourceImage();
      }
      if (state.canvasPreset === 'custom' && state.lockAspect) {
        const imgAspect = state.crop.h / Math.max(1, state.crop.w);
        state.rows = Math.round(clamp(state.cols * imgAspect * state.charAspect, 4, 120));
        if ($('rowsSlider')) $('rowsSlider').value = state.rows;
        if ($('rowsNum')) $('rowsNum').value = state.rows;
      }
      if (window.NCS_PLACEMENT) {
        window.NCS_PLACEMENT.centerFit(true);
        window.NCS_PLACEMENT.refreshPreviewThumb(true);
      }
      if (window.NCS_COLOR) {
        window.NCS_COLOR.extractPalette(true);
      }
      if (window.NCS_STATE && typeof window.NCS_STATE.clearHistory === 'function') {
        window.NCS_STATE.clearHistory();
      }

      updateBarUI();
      if (window.NCS_RENDERER) window.NCS_RENDERER.render();
      if (gif.playing) scheduleNextTick();

      showToast(`Loaded GIF: ${gif.frames.length} frames (${gif.width}×${gif.height})`, 2600);
      return true;
    } catch (err) {
      console.error('NCS_GIF.tryLoadGifFile error:', err);
      clear(true);
      return false;
    }
  }

  /**
   * Clear active GIF session (called when loading a static image or flattening).
   */
  function clear(silent = false) {
    stopTimer();
    gif.active = false;
    gif.filename = '';
    gif.width = 0;
    gif.height = 0;
    gif.frames = [];
    gif.currentIndex = 0;
    gif.playing = false;
    updateBarUI();
    if (!silent && window.NCS_EXPORT) {
      window.NCS_EXPORT.updateExportPreviewUI();
    }
  }

  /**
   * Flatten GIF down to the currently displayed frame as a normal static image.
   */
  function flattenCurrentFrame() {
    if (!gif.active) return;
    const keptIdx = gif.currentIndex + 1;
    drawFrameToSourceCanvas(gif.currentIndex);
    clear(false);
    if (window.NCS_CROP) window.NCS_CROP.refreshSourceImage();
    if (window.NCS_PLACEMENT) window.NCS_PLACEMENT.refreshPreviewThumb(true);
    if (window.NCS_RENDERER) window.NCS_RENDERER.render();
    showToast(`Flattened to static Frame #${keptIdx}`);
  }

  // --------------------------------------------------------------------------
  // RENDER ANY FRAME INDEX TO A CLEAN GRID (SHARED BY BATCH JSON & CREATOR)
  // --------------------------------------------------------------------------
  function renderFrameIndexToGrid(frameIdx) {
    if (!gif.active || !gif.frames[frameIdx]) return null;
    if (!window.NCS_RENDERER || typeof window.NCS_RENDERER.computeGridForCurrentSource !== 'function') {
      return null;
    }
    drawFrameToSourceCanvas(frameIdx);
    const grid = window.NCS_RENDERER.computeGridForCurrentSource(false);
    applyPaintOverridesForIndex(grid, frameIdx);
    return grid;
  }

  // --------------------------------------------------------------------------
  // 1-CLICK BRIDGE: SEND GIF -> ANIMATION CREATOR (MODE B KEYFRAMES)
  // --------------------------------------------------------------------------
  function sendToAnimCreator() {
    if (!gif.active || !gif.frames.length) {
      showToast('Load an animated GIF first');
      return;
    }
    if (!window.NCS_ANIM_CREATOR || typeof window.NCS_ANIM_CREATOR.loadBlueprint !== 'function') {
      showToast('Animation Creator module not loaded');
      return;
    }

    const enabledIndices = getEnabledIndices();
    if (!enabledIndices.length) {
      showToast('No enabled GIF frames to send');
      return;
    }

    const wasPlaying = gif.playing;
    const savedIndex = gif.currentIndex;
    setPlaying(false);

    try {
      const kfFrames = [];
      let totalDuration = 0;

      for (let k = 0; k < enabledIndices.length; k++) {
        const fi = enabledIndices[k];
        const srcFrame = gif.frames[fi];
        const grid = renderFrameIndexToGrid(fi);
        if (!grid) continue;

        const ops = [];
        for (let r = 0; r < grid.length; r++) {
          const row = grid[r];
          for (let c = 0; c < row.length; c++) {
            const cell = row[c];
            const hasBg = !!(cell.bg && cell.bg !== 'transparent' && cell.bg !== 'rgba(0, 0, 0, 0)');
            if ((cell.ch && cell.ch !== ' ') || hasBg) {
              ops.push({ r, c, ch: cell.ch || ' ', fg: cell.fg || '#E2E8F0', bg: hasBg ? cell.bg : null });
            }
          }
        }

        const dur = clamp(Math.round((srcFrame.delayMs || DEFAULT_DELAY_MS) / Math.max(0.25, gif.speed)), 40, 4000);
        totalDuration += dur;
        kfFrames.push({
          durationMs: dur,
          cols: state.cols,
          rows: state.rows,
          ops
        });
      }

      // Restore Art Studio canvas back to user's original frame
      goToFrame(savedIndex, { refreshThumbs: false });

      if (!kfFrames.length) {
        showToast('Failed to render GIF frames');
        return;
      }

      const rawName = ($('assetNameInput') ? $('assetNameInput').value : state.assetName) || 'gif_anim';
      const niceName = rawName.replace(/[_-]+/g, ' ').replace(/\b\w/g, m => m.toUpperCase());
      const nextCode = (window.NCS_ANIM_CATALOG && window.NCS_ANIM_CATALOG.getNextCustomAnmCode)
        ? window.NCS_ANIM_CATALOG.getNextCustomAnmCode()
        : 'ANM-069';

      const dimKey = `${state.cols}x${state.rows}`;
      const targetSlot = ['80x22', '80x12', '80x14', '22x16'].includes(dimKey) ? dimKey : '80x22';

      const blueprint = {
        id: sanitizeName(`${nextCode}_${rawName}`),
        anmCode: nextCode,
        name: `${niceName} (GIF)`,
        category: 'Custom',
        status: 'Prototype',
        target: targetSlot,
        type: 'keyframe',
        mode: 'continuous',
        durationMs: totalDuration,
        loopMinMs: 4000,
        loopMaxMs: 7000,
        fps: clamp(Math.round((kfFrames.length * 1000) / Math.max(100, totalDuration)), 2, 30),
        sfxCue: '',
        screenShake: false,
        screenFlash: false,
        notes: `Imported ${kfFrames.length} frames from ${gif.filename} (${state.cols}×${state.rows}).`,
        layers: [],
        frames: kfFrames
      };

      window.NCS_ANIM_CREATOR.loadBlueprint(blueprint);
      if (window.NCS_TABS && typeof window.NCS_TABS.switchTab === 'function') {
        window.NCS_TABS.switchTab('creator');
      }
      showToast(`Sent ${kfFrames.length} GIF frames → Animation Creator!`, 2600);
    } catch (err) {
      console.error('sendToAnimCreator error:', err);
      goToFrame(savedIndex, { refreshThumbs: false });
      if (wasPlaying) setPlaying(true);
      showToast('Failed to send GIF to Creator');
    }
  }

  // --------------------------------------------------------------------------
  // UI BAR UPDATES & EVENT WIRING
  // --------------------------------------------------------------------------
  function updateBarUI() {
    const bar = $('gifTransportBar');
    if (!bar) return;

    bar.classList.toggle('hidden', !gif.active);
    if (!gif.active) return;

    const total = gif.frames.length;
    const enabledCount = getEnabledIndices().length;
    const curFrame = gif.frames[gif.currentIndex] || { delayMs: DEFAULT_DELAY_MS, enabled: true };
    const padLen = total >= 100 ? 3 : 2;
    const curNum = String(gif.currentIndex + 1).padStart(padLen, '0');
    const totNum = String(total).padStart(padLen, '0');

    const playBtn = $('gifPlayPauseBtn');
    if (playBtn) {
      playBtn.textContent = gif.playing ? '⏸ Pause' : '▶ Play';
      playBtn.className = gif.playing
        ? 'px-2 py-0.5 text-[10px] font-bold rounded bg-[#00F0FF] text-[#090A0F] transition'
        : 'px-2 py-0.5 text-[10px] font-bold rounded bg-[#FCEE0A] text-[#090A0F] transition';
    }

    if ($('gifFrameBadge')) {
      $('gifFrameBadge').textContent = `F ${curNum}/${totNum}`;
    }
    if ($('gifDelayBadge')) {
      $('gifDelayBadge').textContent = `${curFrame.delayMs}ms · ${enabledCount} ON`;
    }
    const scrub = $('gifScrubSlider');
    if (scrub) {
      scrub.min = '0';
      scrub.max = String(Math.max(0, total - 1));
      scrub.value = String(gif.currentIndex);
    }
    if ($('gifSpeedSelect')) {
      $('gifSpeedSelect').value = String(gif.speed);
    }
    if ($('gifIncludeFrameChk')) {
      $('gifIncludeFrameChk').checked = curFrame.enabled !== false;
    }

    const paintCnt = getActiveFramePaintCount();
    const paintTools = $('gifFramePaintActions');
    if (paintTools) {
      paintTools.classList.toggle('hidden', paintCnt === 0);
    }
    if ($('gifPaintCountBadge')) {
      $('gifPaintCountBadge').textContent = `${paintCnt}p`;
    }
  }

  function init(onFrameApplied) {
    _onFrameApplied = onFrameApplied || null;

    $('gifPlayPauseBtn')?.addEventListener('click', () => setPlaying(!gif.playing));
    $('gifPrevBtn')?.addEventListener('click', () => stepFrame(-1));
    $('gifNextBtn')?.addEventListener('click', () => stepFrame(1));
    $('gifScrubSlider')?.addEventListener('input', e => {
      setPlaying(false);
      goToFrame(parseInt(e.target.value, 10) || 0, { refreshThumbs: true });
    });
    $('gifSpeedSelect')?.addEventListener('change', e => setSpeed(parseFloat(e.target.value) || 1));
    $('gifIncludeFrameChk')?.addEventListener('change', e => toggleCurrentFrameEnabled(e.target.checked));
    $('gifCopyPaintAllBtn')?.addEventListener('click', copyPaintToAllFrames);
    $('gifClearPaintBtn')?.addEventListener('click', clearActiveFramePaint);
    $('gifSendCreatorBtn')?.addEventListener('click', sendToAnimCreator);
    $('gifFlattenBtn')?.addEventListener('click', flattenCurrentFrame);

    updateBarUI();
  }

  return {
    init,
    isLikelyGifFile,
    hasGifHeader,
    tryLoadGifFile,
    clear,
    flattenCurrentFrame,
    isAnimated: () => gif.active && gif.frames.length > 1,
    getFrameCount: () => gif.frames.length,
    getEnabledFrameIndices: getEnabledIndices,
    getCurrentIndex: () => gif.currentIndex,
    isPlaying: () => gif.playing,
    getFrames: () => gif.frames,
    setPlaying,
    stepFrame,
    goToFrame,
    setSpeed,
    recordCellPaint,
    syncActiveFrameOverridesFromGrid,
    applyActiveFramePaintOverrides,
    applyPaintOverridesForIndex,
    renderFrameIndexToGrid,
    sendToAnimCreator,
    updateBarUI
  };
})();