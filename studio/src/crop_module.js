// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — CROP & TRIM MODULE
// Manages the dedicated bottom-left Crop & Trim viewport: zoom (50%-400% + Fit),
// cached preview rendering, 8 handles (corners + single-axis N/S/W/E edges),
// Trim Alpha, Trim Edge BG, Match Slot Aspect, and Auto Corner Chroma-Key.
// Depends on: data/palettes_core.js, src/state.js
// ============================================================================
window.NCS_CROP = (() => {
  const P = window.NCS_PALETTES;
  const { $, state, clamp, showToast } = window.NCS_STATE;

  let _onChange = null;
  let _cachedDataUrl = '';
  let _baseFitScale = 1;

  /**
   * Invoke the registered change callback (typically updates placement + renders).
   */
  function notifyChange(refitPlacement = true) {
    if (typeof _onChange === 'function') {
      _onChange(refitPlacement);
    }
  }

  /**
   * Ensure `state.crop` stays strictly within the current `sourceCanvas` bounds.
   */
  function clampCrop() {
    const sw = Math.max(1, state.sourceCanvas.width);
    const sh = Math.max(1, state.sourceCanvas.height);
    let x = Math.round(clamp(state.crop.x, 0, Math.max(0, sw - 1)));
    let y = Math.round(clamp(state.crop.y, 0, Math.max(0, sh - 1)));
    let w = Math.round(clamp(state.crop.w, 1, sw - x));
    let h = Math.round(clamp(state.crop.h, 1, sh - y));
    state.crop = { x, y, w, h };
  }

  /**
   * Re-encode the source image preview URL only when a new image is loaded
   * (keeps interactive crop handle dragging at 60fps).
   */
  function refreshSourceImage() {
    const img = $('cropPreviewImg');
    if (!img) return;

    if (!state.hasImage || state.sourceCanvas.width <= 0 || state.sourceCanvas.height <= 0) {
      _cachedDataUrl = '';
      img.removeAttribute('src');
      img.style.width = '180px';
      img.style.height = '120px';
      updateUI();
      return;
    }

    try {
      _cachedDataUrl = state.sourceCanvas.toDataURL('image/png');
      img.src = _cachedDataUrl;
    } catch (err) {
      console.warn('refreshSourceImage failed:', err);
    }
    computeBaseFitScale();
    updateUI();
  }

  /**
   * Calculate the base scale where 100% zoom fits cleanly inside `#cropViewport`.
   */
  function computeBaseFitScale() {
    const vp = $('cropViewport');
    const sw = Math.max(1, state.sourceCanvas.width);
    const sh = Math.max(1, state.sourceCanvas.height);
    const availW = Math.max(140, (vp ? vp.clientWidth : 340) - 28);
    const availH = Math.max(110, (vp ? vp.clientHeight : 210) - 28);
    _baseFitScale = Math.min(availW / sw, availH / sh);
    if (!Number.isFinite(_baseFitScale) || _baseFitScale <= 0) _baseFitScale = 1;
  }

  /**
   * Sync the preview image size, crop rectangle overlay, and numeric X/Y/W/H & zoom inputs.
   */
  function updateUI() {
    clampCrop();
    const img = $('cropPreviewImg');
    const box = $('cropBox');
    const sw = Math.max(1, state.sourceCanvas.width);
    const sh = Math.max(1, state.sourceCanvas.height);

    if ($('cropX')) $('cropX').value = state.crop.x;
    if ($('cropY')) $('cropY').value = state.crop.y;
    if ($('cropW')) $('cropW').value = state.crop.w;
    if ($('cropH')) $('cropH').value = state.crop.h;
    if ($('cropZoomSlider')) $('cropZoomSlider').value = state.cropZoom;
    if ($('cropZoomNum')) $('cropZoomNum').value = state.cropZoom;

    if (img && state.hasImage) {
      computeBaseFitScale();
      const zoomFactor = clamp(state.cropZoom, 50, 400) / 100;
      const dispW = Math.max(24, Math.round(sw * _baseFitScale * zoomFactor));
      const dispH = Math.max(24, Math.round(sh * _baseFitScale * zoomFactor));
      img.style.width = `${dispW}px`;
      img.style.height = `${dispH}px`;
    }

    if (box) {
      box.style.display = state.hasImage ? 'block' : 'none';
      box.style.left = `${(state.crop.x / sw) * 100}%`;
      box.style.top = `${(state.crop.y / sh) * 100}%`;
      box.style.width = `${(state.crop.w / sw) * 100}%`;
      box.style.height = `${(state.crop.h / sh) * 100}%`;
    }
  }

  /**
   * Set Crop viewport zoom percentage (50% - 400%).
   */
  function setZoom(pct) {
    state.cropZoom = Math.round(clamp(pct, 50, 400));
    updateUI();
  }

  /**
   * Reset Crop viewport zoom back to 100% Fit and center scrollbars.
   */
  function fitZoom() {
    state.cropZoom = 100;
    updateUI();
    const vp = $('cropViewport');
    if (vp) {
      vp.scrollLeft = 0;
      vp.scrollTop = 0;
    }
  }

  /**
   * Reset crop rectangle to the entire source image.
   */
  function resetToFull(silent = false) {
    state.crop = {
      x: 0,
      y: 0,
      w: Math.max(1, state.sourceCanvas.width),
      h: Math.max(1, state.sourceCanvas.height)
    };
    updateUI();
    if (!silent) {
      notifyChange(true);
      showToast('Crop reset to full image');
    }
  }

  /**
   * Read manual X / Y / W / H numeric inputs and update the crop box.
   */
  function applyManualInputs() {
    state.crop = {
      x: parseInt($('cropX')?.value, 10) || 0,
      y: parseInt($('cropY')?.value, 10) || 0,
      w: parseInt($('cropW')?.value, 10) || 1,
      h: parseInt($('cropH')?.value, 10) || 1
    };
    updateUI();
    notifyChange(true);
  }

  /**
   * Test whether a pixel (r, g, b, a) should be treated as transparent
   * (honoring both alpha channel and active Chroma-Key BG removal).
   */
  function isTransparentPixel(r, g, b, a, chromaRgb, tolSq) {
    if (a <= 15) return true;
    if (!chromaRgb) return false;
    const dr = r - chromaRgb[0];
    const dg = g - chromaRgb[1];
    const db = b - chromaRgb[2];
    return (dr * dr + dg * dg + db * db) <= tolSq;
  }

  /**
   * Strip transparent outer margins (also respects active Remove BG chroma key).
   */
  function trimTransparent() {
    if (!state.hasImage) {
      showToast('Load or paste an image first');
      return;
    }
    try {
      const w = state.sourceCanvas.width;
      const h = state.sourceCanvas.height;
      const d = state.sourceCanvas.getContext('2d').getImageData(0, 0, w, h).data;
      const chromaRgb = state.chromaEnable ? P.hexToRgb(state.chromaColor || '#000000') : null;
      const tol = clamp(state.chromaTol, 0, 255);
      const tolSq = tol * tol * 3;

      let minX = w, minY = h, maxX = -1, maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (!isTransparentPixel(d[i], d[i + 1], d[i + 2], d[i + 3], chromaRgb, tolSq)) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX < minX || maxY < minY) {
        showToast('No visible pixels found to trim');
        return;
      }

      state.crop = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
      updateUI();
      notifyChange(true);
      showToast(`Trimmed Alpha → ${state.crop.w}×${state.crop.h}`);
    } catch (err) {
      console.error('trimTransparent error:', err);
      showToast('Trim Alpha failed');
    }
  }

  /**
   * Sample the dominant corner pixel of the source image.
   */
  function getDominantCornerColor() {
    const w = state.sourceCanvas.width;
    const h = state.sourceCanvas.height;
    const ctx = state.sourceCanvas.getContext('2d');
    const pts = [
      [0, 0],
      [Math.max(0, w - 1), 0],
      [0, Math.max(0, h - 1)],
      [Math.max(0, w - 1), Math.max(0, h - 1)]
    ];

    const samples = pts.map(([x, y]) => {
      const px = ctx.getImageData(x, y, 1, 1).data;
      return [px[0], px[1], px[2], px[3]];
    });

    // Pick the corner color that matches the most other corners (falls back to top-left)
    let best = samples[0];
    let bestCount = -1;
    for (let i = 0; i < samples.length; i++) {
      let count = 0;
      for (let j = 0; j < samples.length; j++) {
        const dist = Math.abs(samples[i][0] - samples[j][0])
          + Math.abs(samples[i][1] - samples[j][1])
          + Math.abs(samples[i][2] - samples[j][2]);
        if (dist < 24) count++;
      }
      if (count > bestCount) {
        bestCount = count;
        best = samples[i];
      }
    }
    return best;
  }

  /**
   * Auto-trim solid colored outer borders (ideal for JPGs or non-transparent PNGs).
   */
  function trimSolidEdge() {
    if (!state.hasImage) {
      showToast('Load or paste an image first');
      return;
    }
    try {
      const w = state.sourceCanvas.width;
      const h = state.sourceCanvas.height;
      const d = state.sourceCanvas.getContext('2d').getImageData(0, 0, w, h).data;
      const [br, bg, bb, ba] = getDominantCornerColor();
      const tol = Math.max(18, clamp(state.chromaTol, 0, 150));
      const tolSq = tol * tol * 3;

      let minX = w, minY = h, maxX = -1, maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (d[i + 3] <= 15) continue;
          if (ba <= 15) {
            // Corner is transparent; treat any opaque pixel as foreground
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
            continue;
          }
          const dr = d[i] - br;
          const dg = d[i + 1] - bg;
          const db = d[i + 2] - bb;
          if ((dr * dr + dg * dg + db * db) > tolSq) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX < minX || maxY < minY) {
        showToast('Could not detect distinct edge border');
        return;
      }

      state.crop = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
      updateUI();
      notifyChange(true);
      showToast(`Trimmed Edge BG → ${state.crop.w}×${state.crop.h}`);
    } catch (err) {
      console.error('trimSolidEdge error:', err);
      showToast('Trim Edge BG failed');
    }
  }

  /**
   * Snap the current crop box (centered on its current midpoint) to match the
   * visual aspect ratio of the active `cols x rows` canvas slot.
   */
  function matchCanvasAspect() {
    if (!state.hasImage) {
      showToast('Load or paste an image first');
      return;
    }
    const sw = Math.max(1, state.sourceCanvas.width);
    const sh = Math.max(1, state.sourceCanvas.height);
    const targetAspect = state.cols / Math.max(1, state.rows / Math.max(0.1, state.charAspect));

    const cx = state.crop.x + state.crop.w * 0.5;
    const cy = state.crop.y + state.crop.h * 0.5;
    let nw = state.crop.w;
    let nh = state.crop.h;

    if (nw / Math.max(1, nh) > targetAspect) {
      nw = Math.round(nh * targetAspect);
    } else {
      nh = Math.round(nw / targetAspect);
    }

    nw = clamp(nw, 4, sw);
    nh = clamp(nh, 4, sh);
    const nx = Math.round(clamp(cx - nw * 0.5, 0, sw - nw));
    const ny = Math.round(clamp(cy - nh * 0.5, 0, sh - nh));

    state.crop = { x: nx, y: ny, w: nw, h: nh };
    updateUI();
    notifyChange(true);
    showToast(`Crop matched to ${state.cols}×${state.rows} ratio`);
  }

  /**
   * Auto-sample the dominant corner pixel as the Chroma-Key background color
   * and turn Remove BG ON.
   */
  function sampleCornerChroma() {
    if (!state.hasImage) {
      showToast('Load or paste an image first');
      return;
    }
    try {
      const [r, g, b, a] = getDominantCornerColor();
      if (a <= 15) {
        showToast('Corner is already transparent');
        return;
      }
      const hex = P.rgbToHex(r, g, b);
      state.chromaColor = hex;
      state.chromaEnable = true;
      if ($('chromaColorPicker')) $('chromaColorPicker').value = hex;
      if ($('chromaEnableChk')) $('chromaEnableChk').checked = true;
      notifyChange(false);
      showToast(`Chroma BG set to ${hex}`);
    } catch (err) {
      console.error('sampleCornerChroma error:', err);
      showToast('Corner sample failed');
    }
  }

  /**
   * Initialize drag listeners for the crop box (move + 4 corner + 4 single-axis handles)
   * and mouse-wheel zoom inside `#cropViewport`.
   */
  function init(onChangeCallback) {
    _onChange = onChangeCallback;
    const box = $('cropBox');
    const stage = $('cropStage');
    const vp = $('cropViewport');
    if (!box || !stage) return;

    let dragging = false;
    let handle = 'move';
    let startX = 0;
    let startY = 0;
    let startCrop = null;

    const onDown = e => {
      if (!state.hasImage) return;
      dragging = true;
      handle = (e.target && e.target.dataset && e.target.dataset.handle) ? e.target.dataset.handle : 'move';
      const pt = e.touches ? e.touches[0] : e;
      startX = pt.clientX;
      startY = pt.clientY;
      startCrop = { ...state.crop };
      e.preventDefault();
      e.stopPropagation();
    };

    const onMove = e => {
      if (!dragging) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const pt = e.touches ? e.touches[0] : e;
      const sw = state.sourceCanvas.width;
      const sh = state.sourceCanvas.height;
      const dx = ((pt.clientX - startX) / rect.width) * sw;
      const dy = ((pt.clientY - startY) / rect.height) * sh;

      const minSize = Math.min(8, sw, sh);

      if (handle === 'move') {
        state.crop.x = Math.round(clamp(startCrop.x + dx, 0, sw - startCrop.w));
        state.crop.y = Math.round(clamp(startCrop.y + dy, 0, sh - startCrop.h));
      } else {
        let x = startCrop.x;
        let y = startCrop.y;
        let w = startCrop.w;
        let h = startCrop.h;

        // Horizontal-axis edges & corners
        if (handle.includes('e')) {
          w = Math.round(clamp(startCrop.w + dx, minSize, sw - x));
        }
        if (handle.includes('w')) {
          const nx = Math.round(clamp(startCrop.x + dx, 0, startCrop.x + startCrop.w - minSize));
          w = startCrop.w + (startCrop.x - nx);
          x = nx;
        }

        // Vertical-axis edges & corners
        if (handle.includes('s')) {
          h = Math.round(clamp(startCrop.h + dy, minSize, sh - y));
        }
        if (handle.includes('n')) {
          const ny = Math.round(clamp(startCrop.y + dy, 0, startCrop.y + startCrop.h - minSize));
          h = startCrop.h + (startCrop.y - ny);
          y = ny;
        }

        state.crop = { x, y, w, h };
      }

      updateUI();
      notifyChange(true);
    };

    const onUp = () => {
      dragging = false;
    };

    box.addEventListener('mousedown', onDown);
    box.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);

    // Ctrl+Wheel quick zoom inside the Crop Viewport
    if (vp) {
      vp.addEventListener('wheel', e => {
        if (!e.ctrlKey && !e.shiftKey) return;
        e.preventDefault();
        const step = e.deltaY < 0 ? 20 : -20;
        setZoom(state.cropZoom + step);
      }, { passive: false });
    }

    window.addEventListener('resize', () => {
      if (state.hasImage) updateUI();
    });
  }

  return {
    init,
    refreshSourceImage,
    updateUI,
    setZoom,
    fitZoom,
    resetToFull,
    applyManualInputs,
    trimTransparent,
    trimSolidEdge,
    matchCanvasAspect,
    sampleCornerChroma
  };
})();