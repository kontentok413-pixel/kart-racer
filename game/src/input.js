// Keyboard + optional mouse steering input handler.

export function createInput(canvas, callbacks) {
  const keys = new Set();
  let mouseSteerEnabled = false;
  let pointerActive = false;
  let pointerDown = false;
  let pointerX = 0.5;
  let pointerY = 0.5;
  let itemQueued = false;

  const onKeyDown = (e) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!keys.has(code)) {
      if (code === 'Space' || code === 'KeyE') itemQueued = true;
      if (code === 'KeyM') callbacks?.onMute?.();
      if (code === 'KeyP' || code === 'Escape') callbacks?.onPause?.();
      if (code === 'KeyR') callbacks?.onRestart?.();
    }
    keys.add(code);
    callbacks?.onUserGesture?.();
  };

  const onKeyUp = (e) => {
    keys.delete(e.code);
  };

  const onPointerMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerActive = true;
    pointerX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  };

  const onPointerDown = (e) => {
    if (e.button === 0 && mouseSteerEnabled) {
      pointerDown = true;
      itemQueued = true;
    }
    callbacks?.onUserGesture?.();
  };

  const onPointerUp = () => {
    pointerDown = false;
  };

  const onBlur = () => {
    keys.clear();
    pointerDown = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  function read() {
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    const drift = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyZ');

    let throttle = up ? 1 : 0;
    let brake = down ? 1 : 0;
    let steer = (right ? 1 : 0) - (left ? 1 : 0);

    if (mouseSteerEnabled && pointerActive) {
      const dx = (pointerX - 0.5) * 2;
      if (Math.abs(steer) < 0.01 && Math.abs(dx) > 0.08) {
        steer = Math.max(-1, Math.min(1, dx * 1.45));
      }
      if (!up && !down) {
        throttle = pointerY < 0.78 ? 1 : 0;
        brake = pointerY >= 0.84 ? 0.7 : 0;
      }
    }

    const useItem = itemQueued;
    itemQueued = false;

    return {
      throttle,
      brake,
      steer,
      drift: drift || (mouseSteerEnabled && pointerDown && Math.abs(steer) > 0.55),
      useItem,
    };
  }

  return {
    read,
    setMouseSteer: (v) => { mouseSteerEnabled = Boolean(v); },
    isMouseSteer: () => mouseSteerEnabled,
    destroy: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
