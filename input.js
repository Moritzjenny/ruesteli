// Keyboard (arrows / WASD) input, normalised to a direction vector.

const down = new Set();
const KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
};

addEventListener('keydown', (e) => { down.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', (e) => down.delete(e.code));
addEventListener('blur', () => down.clear());

const held = (name) => KEYS[name].some((k) => down.has(k));

export const input = {
  get dx() { return (held('right') ? 1 : 0) - (held('left') ? 1 : 0); },
  get dy() { return (held('down') ? 1 : 0) - (held('up') ? 1 : 0); },
};
