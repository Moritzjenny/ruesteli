// Keyboard + touch buttons, mapped to logical actions.

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'act', KeyZ: 'act', Enter: 'act', KeyE: 'act',
  KeyQ: 'alt', KeyX: 'alt', Tab: 'alt', Escape: 'back',
  Digit1: 's1', Digit2: 's2', Digit3: 's3', Digit4: 's4',
  KeyM: 'mute', KeyN: 'new',
};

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
  if (!a) return;
  e.preventDefault();
  if (e.repeat) return;
  press(a);
});
addEventListener('keyup', (e) => { const a = KEYMAP[e.code]; if (a) release(a); });
addEventListener('blur', () => held.clear());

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

document.getElementById('screen').addEventListener('pointerdown', () => {
  hits.add('tap');
  gestureCbs.forEach((f) => f());
});

export const input = {
  held: (a) => held.has(a),
  hit: (a) => hits.has(a),
  get dx() { return (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); },
  get dy() { return (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0); },
  endFrame() { hits.clear(); },
  onGesture(f) { gestureCbs.push(f); },
};
