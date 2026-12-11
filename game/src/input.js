// Keyboard and mouse: movement, tool selection, clicks on tiles and buttons.
// The handler reports intent; main.js decides what the game does with it.
import { FIELD, TOOL_ORDER } from './config.js';

export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, down: false },
    pressed: new Set(),
  };
}

export function attachInput(input, canvas, onKey) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!event.repeat) {
      input.pressed.add(event.key.toLowerCase());
      if (onKey) onKey(event.key.toLowerCase());
    }
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

export function tileUnderMouse(input) {
  const { x, y } = input.mouse;
  const col = Math.floor((x - FIELD.x) / FIELD.tile);
  const row = Math.floor((y - FIELD.y) / FIELD.tile);
  if (col < 0 || col >= FIELD.cols || row < 0 || row >= FIELD.rows) return null;
  return { col, row };
}

/** Movement vector from held keys, -1..1 on each axis. */
export function moveVector(input) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) dx -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) dx += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) dy -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) dy += 1;
  return { dx, dy };
}

export function cycleTool(state, direction) {
  const index = TOOL_ORDER.indexOf(state.tool);
  state.tool = TOOL_ORDER[(index + direction + TOOL_ORDER.length) % TOOL_ORDER.length];
}

export function selectToolByKey(state, key) {
  const found = TOOL_ORDER.find((tool, i) => String(i + 1) === key);
  if (found) state.tool = found;
}
