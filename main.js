// Rüesteli – pixel art game starter.
// The game draws into a small low-res buffer (W x H) which is scaled up by
// whole-number factors so every pixel stays crisp.

import { input } from './input.js';

export const W = 320;
export const H = 180;

const screen = document.getElementById('screen');
const sctx = screen.getContext('2d');

const buffer = document.createElement('canvas');
buffer.width = W;
buffer.height = H;
const ctx = buffer.getContext('2d');

function resize() {
  const scale = Math.max(1, Math.floor(Math.min(innerWidth / W, innerHeight / H)));
  screen.width = W * scale;
  screen.height = H * scale;
  sctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);
resize();

// --- placeholder scene: a little sprite you can walk around ---------------

const player = { x: W / 2 - 4, y: H / 2 - 4, speed: 60 };

const SPRITE = [
  '..oooo..',
  '.oyyyyo.',
  'oyykykyo',
  'oyyyyyyo',
  'oyrrrryo',
  '.oyyyyo.',
  '..o..o..',
  '.oo..oo.',
];
const PALETTE = { o: '#2b1d14', y: '#f2c14e', k: '#14101c', r: '#d9573b' };

function drawSprite(rows, x, y) {
  x = Math.round(x);
  y = Math.round(y);
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < rows[j].length; i++) {
      const c = PALETTE[rows[j][i]];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(x + i, y + j, 1, 1);
    }
  }
}

function update(dt) {
  player.x += input.dx * player.speed * dt;
  player.y += input.dy * player.speed * dt;
  player.x = Math.max(0, Math.min(W - 8, player.x));
  player.y = Math.max(0, Math.min(H - 8, player.y));
}

function draw() {
  ctx.fillStyle = '#3a6b35';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#4e8a45';
  for (let y = 0; y < H; y += 16)
    for (let x = (y / 16) % 2 ? 8 : 0; x < W; x += 16) ctx.fillRect(x, y, 2, 1);

  drawSprite(SPRITE, player.x, player.y);

  sctx.drawImage(buffer, 0, 0, screen.width, screen.height);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
