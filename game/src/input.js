// Keyboard and mouse input. Movement is screen-relative: W walks toward
// the top of the screen, whatever compass direction that is on the island.

export const keys = new Set();
export const pressed = new Set();
export const mouse = { x: 0, y: 0, down: false, clicked: false };

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', () => { mouse.down = true; mouse.clicked = true; });
  window.addEventListener('mouseup', () => { mouse.down = false; });
}

export const wasPressed = (k) => pressed.has(k);
export function endFrameInput() { pressed.clear(); mouse.clicked = false; }

// Screen-relative wish direction in world space (isometric axes).
export function moveWish() {
  let sx = 0, sy = 0;
  if (keys.has('w') || keys.has('arrowup')) sy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) sy += 1;
  if (keys.has('a') || keys.has('arrowleft')) sx -= 1;
  if (keys.has('d') || keys.has('arrowright')) sx += 1;
  if (sx === 0 && sy === 0) return null;
  // Invert the iso projection: screen (sx, sy) -> world (wx, wy).
  // screenX = (wx - wy) * 0.74, screenY = (wx + wy) * 0.37
  const wx = sx / (2 * 0.74) + sy / (2 * 0.37);
  const wy = -sx / (2 * 0.74) + sy / (2 * 0.37);
  const len = Math.hypot(wx, wy);
  return { x: wx / len, y: wy / len, screenX: sx, screenY: sy };
}

export const sprintHeld = () => keys.has('shift');
