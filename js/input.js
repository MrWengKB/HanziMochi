(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  function createInputController(canvas, options) {
    const keys = new Set();
    let pointerDown = false;
    let activePointerId = null;
    let pointerScreenX = 0;
    let pointerScreenY = 0;
    let tapTargetWorld = null; // For click/tap-to-move-ahead
    let tapRipple = null;      // Visual feedback { x, y, life }

    const getCamera = options.getCamera;
    const getState = options.getState;
    const onConfirmRecruit = options.onConfirmRecruit;

    function screenToWorld(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const cam = getCamera();
      return {
        sx: sx,
        sy: sy,
        wx: sx + cam.x,
        wy: sy + cam.y
      };
    }

    function onKeyDown(e) {
      // Ignore keyboard controls if typing in select/input or when modal open
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const state = getState();
      if (!state || state.paused || state.stageCleared) return;

      const code = e.code;
      if (
        code === 'ArrowUp' || code === 'ArrowDown' ||
        code === 'ArrowLeft' || code === 'ArrowRight' ||
        code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD'
      ) {
        e.preventDefault();
        keys.add(code);
        tapTargetWorld = null;
      } else if (code === 'Space' || code === 'Enter') {
        if (state.nearbyWild) {
          e.preventDefault();
          onConfirmRecruit();
        }
      }
    }

    function onKeyUp(e) {
      keys.delete(e.code);
    }

    function onBlur() {
      keys.clear();
      pointerDown = false;
      activePointerId = null;
      tapTargetWorld = null;
    }

    function onPointerDown(e) {
      const state = getState();
      if (!state || state.paused || state.stageCleared) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

      e.preventDefault();
      const pt = screenToWorld(e.clientX, e.clientY);

      // Check if player tapped directly on the currently previewed nearby wild mochi -> confirm recruit!
      if (state.nearbyWild && !state.nearbyWild.recruited) {
        const distToWild = Math.hypot(pt.wx - state.nearbyWild.x, pt.wy - state.nearbyWild.y);
        if (distToWild <= HM.Data.CONFIG.WILD_RADIUS + 18) {
          onConfirmRecruit();
          return;
        }
      }

      pointerDown = true;
      activePointerId = e.pointerId;
      pointerScreenX = pt.sx;
      pointerScreenY = pt.sy;
      tapTargetWorld = { x: pt.wx, y: pt.wy };
      tapRipple = { x: pt.wx, y: pt.wy, life: 1.0 };

      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    }

    function onPointerMove(e) {
      if (!pointerDown || e.pointerId !== activePointerId) return;
      const pt = screenToWorld(e.clientX, e.clientY);
      pointerScreenX = pt.sx;
      pointerScreenY = pt.sy;
      tapTargetWorld = { x: pt.wx, y: pt.wy };
    }

    function onPointerUp(e) {
      if (e.pointerId !== activePointerId) return;
      pointerDown = false;
      activePointerId = null;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}
    }

    global.addEventListener('keydown', onKeyDown);
    global.addEventListener('keyup', onKeyUp);
    global.addEventListener('blur', onBlur);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    /**
     * Compute normalized movement vector { vx, vy } for current frame.
     */
    function getMoveVector(state, dt) {
      if (tapRipple) {
        tapRipple.life = Math.max(0, tapRipple.life - dt * 2.2);
        if (tapRipple.life <= 0) tapRipple = null;
      }

      let kx = 0;
      let ky = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) kx -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) kx += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) ky -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) ky += 1;

      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        return { vx: kx / len, vy: ky / len, activeTarget: null };
      }

      if (pointerDown) {
        const cam = getCamera();
        const wx = pointerScreenX + cam.x;
        const wy = pointerScreenY + cam.y;
        const dx = wx - state.player.x;
        const dy = wy - state.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          tapTargetWorld = { x: wx, y: wy };
          return { vx: dx / dist, vy: dy / dist, activeTarget: tapTargetWorld };
        }
        return { vx: 0, vy: 0, activeTarget: null };
      }

      if (tapTargetWorld) {
        const dx = tapTargetWorld.x - state.player.x;
        const dy = tapTargetWorld.y - state.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          return { vx: dx / dist, vy: dy / dist, activeTarget: tapTargetWorld };
        }
        tapTargetWorld = null;
      }

      return { vx: 0, vy: 0, activeTarget: null };
    }

    function clearTarget() {
      tapTargetWorld = null;
      pointerDown = false;
      activePointerId = null;
    }

    function getPointerVisual() {
      return {
        target: tapTargetWorld,
        ripple: tapRipple,
        holding: pointerDown
      };
    }

    function destroy() {
      global.removeEventListener('keydown', onKeyDown);
      global.removeEventListener('keyup', onKeyUp);
      global.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    }

    return {
      getMoveVector: getMoveVector,
      clearTarget: clearTarget,
      getPointerVisual: getPointerVisual,
      destroy: destroy
    };
  }

  HM.Input = {
    createInputController: createInputController
  };
})(window);
