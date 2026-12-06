// Keyboard, gamepad and touch buttons, mapped to logical actions. No mouse needed.

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'act', KeyJ: 'act', Enter: 'act',
  KeyE: 'use', KeyF: 'use',
  KeyK: 'roll', ShiftLeft: 'roll', ShiftRight: 'roll',
  KeyL: 'block', KeyC: 'block',
  KeyQ: 'potion', KeyH: 'potion',
  Tab: 'menu', KeyI: 'menu',
  Escape: 'back', Backspace: 'back',
  KeyM: 'mute', KeyN: 'new', KeyV: 'voice', KeyR: 'skill', KeyT: 'skill',
};
const PADMAP = { 0: 'act', 1: 'roll', 2: 'use', 3: 'potion', 4: 'skill', 5: 'block', 6: 'block', 7: 'act', 8: 'back', 9: 'menu', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

const held = new Map(); // action -> number of sources holding it
const hits = new Set();
const gestureCbs = [];

function press(a) {
  if (!held.get(a)) hits.add(a);
  held.set(a, (held.get(a) || 0) + 1);
  gestureCbs.forEach((f) => f());
}
function release(a) {
  const n = (held.get(a) || 0) - 1;
  if (n <= 0) held.delete(a); else held.set(a, n);
}

addEventListener('keydown', (e) => {
  const a = KEYMAP[e.code];
  if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  if (e.repeat) return;
  press(a);
});
addEventListener('keyup', (e) => { const a = KEYMAP[e.code]; if (a) release(a); });
addEventListener('blur', () => { held.clear(); padDown.clear(); });

for (const el of document.querySelectorAll('[data-k]')) {
  const a = el.dataset.k;
  let on = false;
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (on) return;
    on = true; el.classList.add('on'); press(a);
  });
  const up = () => { if (!on) return; on = false; el.classList.remove('on'); release(a); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
}
document.getElementById('screen').addEventListener('pointerdown', () => { hits.add('tap'); gestureCbs.forEach((f) => f()); });

const padDown = new Set();
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const now = new Set();
  for (const p of pads) {
    if (!p) continue;
    p.buttons.forEach((b, i) => { if (b.pressed && PADMAP[i]) now.add(PADMAP[i]); });
    if (p.axes[0] < -0.45) now.add('left'); if (p.axes[0] > 0.45) now.add('right');
    if (p.axes[1] < -0.45) now.add('up'); if (p.axes[1] > 0.45) now.add('down');
  }
  for (const a of now) if (!padDown.has(a)) { padDown.add(a); press(a); }
  for (const a of [...padDown]) if (!now.has(a)) { padDown.delete(a); release(a); }
}

export const input = {
  held: (a) => held.has(a),
  hit: (a) => hits.has(a),
  get dx() { return (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); },
  get dy() { return (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0); },
  poll: pollPad,
  endFrame() { hits.clear(); },
  onGesture(f) { gestureCbs.push(f); },
};
