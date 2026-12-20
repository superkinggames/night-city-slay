// ============================================================================
// NIGHT CITY // ASCII & HALF-BLOCK STUDIO V2 — CANVAS PLACEMENT MODULE
// Manages the bottom-right Canvas Placement & Transform stage: drag-to-move,
// proportional corner resize handles, Rotate (-90°/+90° & free angle),
// Flip H / Flip V, Center Fit, Fit Width, Fit Height, Fill Canvas, and the
// shared drawPlacedImageToContext() transform helper used by renderer.js.
// Depends on: src/state.js
// ============================================================================
window.NCS_PLACEMENT = (() => {
  const { $, state, clamp, showToast } = window.NCS_STATE;

  let _onChange = null;
  let _lastThumbKey = '';
  let _cachedThumbUrl = '';

  /**
   * Notify the main renderer when placement or transforms change.
   */
  function notifyChange() {
    if (typeof _onChange === 'function') {
      _onChange();
    }
  }

  /**
   * Compute the visual aspect ratio (width / height) of the target ASCII canvas.
   */
  function getCanvasVisualAspect() {
    const cw = Math.max(1, Number(state.cols) || 80);
    const ch = Math.max(1, (Number(state.rows) || 22) / Math.max(0.1, Number(state.charAspect) || 0.5));
    return cw / ch;
  }

  /**
   * Compute the cropped image aspect ratio (width / height).
   */
  function getCropAspect() {
    const w = Math.max(1, state.crop ? state.crop.w : state.sourceCanvas.width);
    const h = Math.max(1, state.crop ? state.crop.h : state.sourceCanvas.height);
    return w / h;
  }

  /**
   * Rebuild the lightweight cropped thumbnail for `#placementImgPreview` only
   * when the source image or crop coordinates actually change.
   */
  function refreshPreviewThumb(force = false) {
    const img = $('placementImgPreview');
    if (!img) return;

    if (!state.hasImage || state.sourceCanvas.width <= 0 || state.crop.w <= 0 || state.crop.h <= 0) {
      _lastThumbKey = '';
      _cachedThumbUrl = '';
      img.removeAttribute('src');
      return;
    }

    const key = `${state.sourceCanvas.width}x${state.sourceCanvas.height}:${state.crop.x},${state.crop.y},${state.crop.w},${state.crop.h}`;
    if (!force && key === _lastThumbKey && _cachedThumbUrl) {
      if (img.src !== _cachedThumbUrl) img.src = _cachedThumbUrl;
      return;
    }

    try {
      const tmp = document.createElement('canvas');
      const tw = Math.min(220, Math.max(1, Math.round(state.crop.w)));
      const th = Math.max(1, Math.round(tw * (state.crop.h / Math.max(1, state.crop.w))));
      tmp.width = tw;
      tmp.height = th;
      tmp.getContext('2d').drawImage(
        state.sourceCanvas,
        state.crop.x, state.crop.y, state.crop.w, state.crop.h,
        0, 0, tw, th
      );
      _cachedThumbUrl = tmp.toDataURL('image/png');
      _lastThumbKey = key;
      img.src = _cachedThumbUrl;
    } catch (err) {
      console.warn('refreshPreviewThumb failed:', err);
    }
  }

  /**
   * Sync `#placementStage`, `#placementBox`, transform preview, angle inputs,
   * and Flip H / Flip V button highlight states.
   */
  function updateUI(forceThumb = false) {
    const stage = $('placementStage');
    const box = $('placementBox');
    const img = $('placementImgPreview');

    if ($('placementAngleSlider')) $('placementAngleSlider').value = state.placementAngle;
    if ($('placementAngleNum')) $('placementAngleNum').value = state.placementAngle;

    const flipHBtn = $('flipHBtn');
    if (flipHBtn) {
      flipHBtn.classList.toggle('border-[#00F0FF]', !!state.flipH);
      flipHBtn.classList.toggle('text-[#00F0FF]', !!state.flipH);
      flipHBtn.classList.toggle('bg-[#00F0FF22]', !!state.flipH);
    }
    const flipVBtn = $('flipVBtn');
    if (flipVBtn) {
      flipVBtn.classList.toggle('border-[#00F0FF]', !!state.flipV);
      flipVBtn.classList.toggle('text-[#00F0FF]', !!state.flipV);
      flipVBtn.classList.toggle('bg-[#00F0FF22]', !!state.flipV);
    }

    if (!stage || !box) return;

    // Keep stage aspect visual proportional to the target canvas within the dock height
    const stageW = stage.clientWidth || 300;
    const canvasAspect = getCanvasVisualAspect();
    const desiredH = Math.round(stageW / Math.max(0.2, canvasAspect));
    stage.style.height = `${clamp(desiredH, 110, 210)}px`;

    box.style.display = state.hasImage ? 'block' : 'none';
    box.style.left = `${state.placement.x * 100}%`;
    box.style.top = `${state.placement.y * 100}%`;
    box.style.width = `${state.placement.w * 100}%`;
    box.style.height = `${state.placement.h * 100}%`;

    if (img) {
      refreshPreviewThumb(forceThumb);
      const sx = state.flipH ? -1 : 1;
      const sy = state.flipV ? -1 : 1;
      const deg = Number(state.placementAngle) || 0;
      img.style.transform = `rotate(${deg}deg) scale(${sx}, ${sy})`;
    }
  }

  // --------------------------------------------------------------------------
  // FIT & ALIGNMENT PRESETS
  // --------------------------------------------------------------------------

  /**
   * Maintain cropped image aspect ratio and center it inside the current canvas slot.
   */
  function centerFit(silent = true) {
    const canvasAspect = getCanvasVisualAspect();
    const imgAspect = getCropAspect();

    let w = 1;
    let h = 1;
    if (imgAspect > canvasAspect) {
      w = 1;
      h = canvasAspect / imgAspect;
    } else {
      h = 1;
      w = imgAspect / canvasAspect;
    }

    state.placement = {
      x: (1 - w) * 0.5,
      y: (1 - h) * 0.5,
      w,
      h
    };
    updateUI();
    if (!silent) {
      notifyChange();
      showToast('Centered & fitted to canvas');
    }
  }

  /**
   * Fit image to 100% canvas width while preserving aspect ratio, centered vertically.
   */
  function fitWidth() {
    const canvasAspect = getCanvasVisualAspect();
    const imgAspect = getCropAspect();
    const w = 1;
    const h = canvasAspect / Math.max(0.05, imgAspect);
    state.placement = { x: 0, y: (1 - h) * 0.5, w, h };
    updateUI();
    notifyChange();
    showToast('Fitted to canvas width');
  }

  /**
   * Fit image to 100% canvas height while preserving aspect ratio, centered horizontally.
   */
  function fitHeight() {
    const canvasAspect = getCanvasVisualAspect();
    const imgAspect = getCropAspect();
    const h = 1;
    const w = imgAspect / Math.max(0.05, canvasAspect);
    state.placement = { x: (1 - w) * 0.5, y: 0, w, h };
    updateUI();
    notifyChange();
    showToast('Fitted to canvas height');
  }

  /**
   * Stretch image to fill 100% of the canvas width and height.
   */
  function fillCanvas() {
    state.placement = { x: 0, y: 0, w: 1, h: 1 };
    updateUI();
    notifyChange();
    showToast('Filled entire canvas');
  }

  // --------------------------------------------------------------------------
  // ROTATE & FLIP TRANSFORMS
  // --------------------------------------------------------------------------

  /**
   * Normalize angle cleanly into [-180, 180].
   */
  function normalizeAngle(deg) {
    let a = Math.round(Number(deg) || 0);
    while (a > 180) a -= 360;
    while (a < -180) a += 360;
    return a;
  }

  function setAngle(deg) {
    state.placementAngle = clamp(Math.round(Number(deg) || 0), -180, 180);
    updateUI();
    notifyChange();
  }

  function rotateBy(deltaDeg) {
    state.placementAngle = normalizeAngle((Number(state.placementAngle) || 0) + deltaDeg);
    updateUI();
    notifyChange();
    showToast(`Rotated → ${state.placementAngle}°`);
  }

  function resetAngle() {
    state.placementAngle = 0;
    updateUI();
    notifyChange();
    showToast('Angle reset to 0°');
  }

  function toggleFlipH() {
    state.flipH = !state.flipH;
    updateUI();
    notifyChange();
    showToast(`Flip Horizontal: ${state.flipH ? 'ON' : 'OFF'}`);
  }

  function toggleFlipV() {
    state.flipV = !state.flipV;
    updateUI();
    notifyChange();
    showToast(`Flip Vertical: ${state.flipV ? 'ON' : 'OFF'}`);
  }

  // --------------------------------------------------------------------------
  // SHARED CANVAS DRAW HELPER (USED BY src/renderer.js)
  // --------------------------------------------------------------------------

  /**
   * Draw the cropped source image onto an offscreen sampling context `(targetW x targetH)`
   * applying placement box, center-anchored rotation, Flip H/V, and Tone Mirror.
   */
  function drawPlacedImageToContext(ctx, targetW, targetH) {
    if (!ctx || !state.hasImage || state.sourceCanvas.width <= 0) return;

    const dx = state.placement.x * targetW;
    const dy = state.placement.y * targetH;
    const dw = state.placement.w * targetW;
    const dh = state.placement.h * targetH;
    const cx = dx + dw * 0.5;
    const cy = dy + dh * 0.5;

    ctx.save();
    try {
      // Optional global horizontal mirror from Tone & Dithering
      if (state.mirror) {
        ctx.translate(targetW, 0);
        ctx.scale(-1, 1);
      }

      ctx.translate(cx, cy);
      if (state.placementAngle) {
        ctx.rotate((state.placementAngle * Math.PI) / 180);
      }
      ctx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);

      ctx.drawImage(
        state.sourceCanvas,
        state.crop.x, state.crop.y, state.crop.w, state.crop.h,
        -dw * 0.5, -dh * 0.5, dw, dh
      );
    } finally {
      ctx.restore();
    }
  }

  // --------------------------------------------------------------------------
  // KEYBOARD NUDGE & PROPORTIONAL SCALE CONTROLS
  function getPanBounds(boxW, boxH) {
    const w = Math.max(0.06, Number(boxW) || 0.5);
    const h = Math.max(0.06, Number(boxH) || 0.5);
    const marginX = Math.max(0.95, w * 0.85);
    const marginY = Math.max(0.95, h * 0.85);
    return {
      minX: -marginX,
      maxX: 1 + marginX - w,
      minY: -marginY,
      maxY: 1 + marginY - h
    };
  }


  // --------------------------------------------------------------------------

  /**
   * Nudge placed image by `(dxCols, dyRows)` in grid cells (default 1 cell),
   * or fractional deltas if `opts.fractional` is true.
   */
  function nudgeBy(dxCols = 0, dyRows = 0, silent = false) {
    if (!state.hasImage) return;
    const cols = Math.max(1, Number(state.cols) || 80);
    const rows = Math.max(1, Number(state.rows) || 22);
    const dx = dxCols / cols;
    const dy = dyRows / rows;
    const w = state.placement.w || 0.5;
    const h = state.placement.h || 0.5;

    const bounds = getPanBounds(w, h);
    state.placement.x = clamp(state.placement.x + dx, bounds.minX, bounds.maxX);
    state.placement.y = clamp(state.placement.y + dy, bounds.minY, bounds.maxY);

    updateUI(false);
    notifyChange();
    if (!silent) {
      showToast(`Moved (${dxCols >= 0 ? '+' : ''}${dxCols}c, ${dyRows >= 0 ? '+' : ''}${dyRows}r)`);
    }
  }

  /**
   * Scale the placed image proportionally around its center point.
   */
  function scaleBy(factor = 1.1, silent = false) {
    if (!state.hasImage) return;
    const f = clamp(Number(factor) || 1, 0.25, 4);
    const oldW = Math.max(0.06, state.placement.w || 0.5);
    const oldH = Math.max(0.06, state.placement.h || 0.5);
    const cx = state.placement.x + oldW * 0.5;
    const cy = state.placement.y + oldH * 0.5;

    const newW = clamp(oldW * f, 0.08, 2.5);
    const ratio = newW / oldW;
    const newH = clamp(oldH * ratio, 0.08, 2.5);

    state.placement = {
      x: cx - newW * 0.5,
      y: cy - newH * 0.5,
      w: newW,
      h: newH
    };

    updateUI(false);
    notifyChange();
    if (!silent) {
      showToast(`Placement scale: ${Math.round(newW * 100)}%`);
    }
  }

  function scaleUp(stepPct = 10) {
    scaleBy(1 + (Number(stepPct) || 10) / 100, false);
  }

  function scaleDown(stepPct = 10) {
    scaleBy(Math.max(0.25, 1 - (Number(stepPct) || 10) / 100), false);
  }

  // --------------------------------------------------------------------------
  // INTERACTIVE DRAG-TO-MOVE & CORNER RESIZE HANDLES
  // --------------------------------------------------------------------------

  function init(onChangeCallback) {
    _onChange = onChangeCallback;
    const stage = $('placementStage');
    const box = $('placementBox');
    if (!stage || !box) return;

    let dragging = false;
    let handle = 'move';
    let startX = 0;
    let startY = 0;
    let startP = null;

    const onDown = e => {
      if (!state.hasImage) return;
      dragging = true;
      handle = (e.target && e.target.dataset && e.target.dataset.phandle) ? e.target.dataset.phandle : 'move';
      const pt = e.touches ? e.touches[0] : e;
      startX = pt.clientX;
      startY = pt.clientY;
      startP = { ...state.placement };
      e.preventDefault();
      e.stopPropagation();
    };

    const onMove = e => {
      if (!dragging) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const pt = e.touches ? e.touches[0] : e;
      const dx = (pt.clientX - startX) / rect.width;
      const dy = (pt.clientY - startY) / rect.height;

      if (handle === 'move') {
        const bounds = getPanBounds(startP.w, startP.h);
        state.placement.x = clamp(startP.x + dx, bounds.minX, bounds.maxX);
        state.placement.y = clamp(startP.y + dy, bounds.minY, bounds.maxY);
      } else {
        // Proportional corner scaling anchored to the opposite corner
        let x = startP.x;
        let y = startP.y;
        let w = startP.w;
        let h = startP.h;
        const aspect = startP.w / Math.max(0.01, startP.h);

        if (handle.includes('e')) {
          w = Math.max(0.06, startP.w + dx);
        } else if (handle.includes('w')) {
          const nw = Math.max(0.06, startP.w - dx);
          x = startP.x + (startP.w - nw);
          w = nw;
        }

        h = w / aspect;
        if (handle.includes('n')) {
          y = startP.y + (startP.h - h);
        }

        state.placement = { x, y, w, h };
      }

      updateUI(false);
      notifyChange();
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

    window.addEventListener('resize', () => {
      if (state.hasImage) updateUI(false);
    });
  }

  return {
    init,
    updateUI,
    refreshPreviewThumb,
    centerFit,
    fitWidth,
    fitHeight,
    fillCanvas,
    setAngle,
    rotateBy,
    resetAngle,
    toggleFlipH,
    toggleFlipV,
    nudgeBy,
    scaleBy,
    scaleUp,
    scaleDown,
    drawPlacedImageToContext
  };
})();