// Bramble's Great Escape — keyboard and mouse input.
// Up / W: lane up. Down / S: lane down. Space or mouse click: jump.
// Shift or C: slide under a flying carving knife. Enter starts,
// P pauses, M mutes, R restarts.

export function createInput() {
  return {
    up: false,
    down: false,
    jump: false,
    slide: false,
    start: false,
    pause: false,
    mute: false,
    restart: false,
    click: null, // { x, y } in canvas pixels, consumed by the game loop
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  ShiftLeft: 'slide',
  ShiftRight: 'slide',
  KeyC: 'slide',
  Enter: 'start',
  KeyP: 'pause',
  KeyM: 'mute',
  KeyR: 'restart',
};

/** Attach listeners; returns a detach function. */
export function attachInput(canvas, input) {
  const onKeyDown = (event) => {
    const field = KEYMAP[event.code];
    if (!field) return;
    event.preventDefault();
    if (event.repeat) return;
    input[field] = true;
  };
  const onKeyUp = (event) => {
    const field = KEYMAP[event.code];
    if (!field) return;
    input[field] = false;
  };
  const onPointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.click = { x, y };
    input.jump = true;
    window.setTimeout(() => {
      input.jump = false;
    }, 120);
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointerdown', onPointer);
  };
}

/** Edge-triggered actions, consumed once per frame. */
export function takeAction(input, field) {
  const value = input[field];
  input[field] = false;
  return value;
}

/** Movement state, read fresh each frame for the world step. */
export function readMove(input) {
  return {
    up: input.up,
    down: input.down,
    jump: input.jump,
    slide: input.slide,
  };
}
