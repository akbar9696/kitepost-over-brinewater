// Keyboard and mouse: arrows or A/D turn, arrows climb and sink,
// W/S throttle, SHIFT boost, SPACE drop, P pause, R restart, M mute.
// Hold the mouse and drag to steer; the wheel works the throttle.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = {
    turn: 0, pitch: 0, mouseTurn: 0, mousePitch: 0,
    throttleUp: false, throttleDown: false, boost: false,
  };
  let dragging = false;
  let dragX = 0;
  let dragY = 0;

  function refresh() {
    input.turn = (keys.has('arrowright') || keys.has('d') ? 1 : 0)
      - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
    input.pitch = (keys.has('arrowup') ? 1 : 0) - (keys.has('arrowdown') ? 1 : 0);
    input.throttleUp = keys.has('w');
    input.throttleDown = keys.has('s');
    input.boost = keys.has('shift');
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    refresh();
    if (key === ' ' || key === 'spacebar') hooks.onDrop();
    if (key === 'enter') hooks.onConfirm();
    if (key === 'p' || key === 'escape') hooks.onPause();
    if (key === 'r') hooks.onRestart();
    if (key === 'm') hooks.onMute();
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    refresh();
  });

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    dragX = event.clientX;
    dragY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    hooks.onConfirm();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    input.mouseTurn = Math.max(-1, Math.min(1, (event.clientX - dragX) / 130));
    input.mousePitch = Math.max(-1, Math.min(1, (dragY - event.clientY) / 130));
  });

  function release() {
    dragging = false;
    input.mouseTurn = 0;
    input.mousePitch = 0;
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    hooks.onWheel(event.deltaY < 0 ? 0.06 : -0.06);
  }, { passive: false });

  return input;
}
