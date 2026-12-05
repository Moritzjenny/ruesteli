// All pixel art is generated in code at start-up: sprites, tiles, crops, icons.

import { drawText } from './font.js';

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function hash(x, y, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function sprite(rows, pal) {
  const c = canvas(rows[0].length, rows.length), x = c.getContext('2d');
  rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) {
      const col = pal[r[i]];
      if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); }
    }
  });
  return c;
}

export function flipX(src) {
  const c = canvas(src.width, src.height), x = c.getContext('2d');
  x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
  return c;
}

function outlined(c, color) {
  const x = c.getContext('2d'), w = c.width, h = c.height;
  const d = x.getImageData(0, 0, w, h).data;
  const a = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0;
  x.fillStyle = color;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
    if (!a(i, j) && (a(i - 1, j) || a(i + 1, j) || a(i, j - 1) || a(i, j + 1))) x.fillRect(i, j, 1, 1);
  return c;
}

const pen = (x, dy = 0) => (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b + dy, w, h); };

export const INK = '#3b2b2a';

// ---------------------------------------------------------------- player
const PPAL = {
  O: INK, h: '#f0cf7a', H: '#c8553d', n: '#7a4a2a', s: '#f6c99a', k: INK, c: '#f2a08e',
  r: '#d8584a', B: '#3d5d8a', b: '#5a7fb5', d: '#6b4630',
};
const HAT = ['............', '...OOOOOO...', '..OhhhhhhO..', '.OHHHHHHHHO.', 'OhhhhhhhhhhO'];
const DOWN = [...HAT,
  '.OOnssssnOO.', '..OskssksO..', '..OcsssscO..', '...OssssO...',
  '..OrBrrBrO..', '.OrrbbbbrrO.', '.OsObbbbOsO.', '..ObbbbbbO..'];
const UP = [...HAT,
  '.OOnnnnnnOO.', '..OnnnnnnO..', '..OnnnnnnO..', '...OssssO...',
  '..OrBrrBrO..', '.OrrBrrBrrO.', '.OsObbbbOsO.', '..ObbbbbbO..'];
const SIDE = [...HAT,
  '.OOnnsssOO..', '..OnnssksO..', '..OnnsscsO..', '...OssssO...',
  '...OrBrrO...', '...OrbbsO...', '...ObbbbO...', '...ObbbbO...'];
const LEGS_FB = [
  ['..ObbOObbO..', '..OddOOddO..', '...OO..OO...'],
  ['..ObbOOddO..', '..OddO.OO...', '...OO.......'],
  ['..OddOObbO..', '...OO.OddO..', '.......OO...'],
];
const LEGS_SIDE = [
  ['...ObbbbO...', '...OddddO...', '...OOOOOO...'],
  ['..ObbOObbO..', '.OddO..OddO.', '.OO......OO.'],
];
const pframes = (top, legs) => legs.map((l) => sprite([...top, ...l], PPAL));
const right = pframes(SIDE, LEGS_SIDE);
export const player = {
  down: pframes(DOWN, LEGS_FB),
  up: pframes(UP, LEGS_FB),
  right,
  left: right.map(flipX),
};

// ---------------------------------------------------------------- cat (Mochi)
function makeCat(pose, f) {
  const c = canvas(18, 13), x = c.getContext('2d'), p = pen(x, 1);
  const o = '#e8994f', d = '#c7763a', w = '#f6eadb', k = INK, pk = '#f09a9a';
  if (pose === 'walk') {
    p(1, 1, 1, 2, d); p(2, 2, 1, 3, o); p(3, 4, 1, 1, o);
    p(3, 4, 9, 4, o); p(5, 4, 1, 2, d); p(7, 4, 1, 2, d); p(9, 4, 1, 2, d); p(4, 7, 7, 1, w);
    const legs = f ? [5, 6, 10, 11] : [4, 7, 9, 12];
    legs.forEach((lx, i) => p(lx, 8, 1, 2, i % 2 ? d : o));
    p(11, 1, 5, 5, o); p(11, 0, 1, 1, o); p(15, 0, 1, 1, o);
    p(14, 4, 2, 2, w); p(16, 4, 1, 1, pk); p(14, 2, 1, 2, k);
  } else if (pose === 'sit') {
    p(2, 9, 5, 1, o); p(1, 8, 1, 1, d);
    p(5, 4, 6, 6, o); p(4, 7, 4, 3, o); p(6, 5, 1, 1, d); p(6, 7, 1, 1, d);
    p(9, 5, 2, 5, w); p(9, 9, 3, 1, w);
    p(9, 0, 5, 5, o); p(9, -1, 1, 1, o); p(13, -1, 1, 1, o);
    p(12, 3, 2, 2, w); p(14, 3, 1, 1, pk); p(12, 1, 1, 2, k);
  } else {
    p(3, 5, 11, 5, o); p(5, 5, 1, 2, d); p(7, 5, 1, 2, d); p(9, 5, 1, 2, d);
    p(3, 9, 10, 1, d);
    p(10, 3, 5, 5, o); p(10, 2, 1, 1, o); p(14, 2, 1, 1, o);
    p(11, 5, 2, 1, k); p(13, 6, 2, 1, w);
  }
  return outlined(c, INK);
}
const catR = { walk: [makeCat('walk', 0), makeCat('walk', 1)], sit: makeCat('sit'), sleep: makeCat('sleep') };
export const cat = {
  r: catR,
  l: { walk: catR.walk.map(flipX), sit: flipX(catR.sit), sleep: flipX(catR.sleep) },
};

// ---------------------------------------------------------------- trees & bushes
function blob(x, circ, pal, seed, w, h) {
  const ins = (i, j) => circ.some(([a, b, r]) => (i + 0.5 - a) ** 2 + (j + 0.5 - b) ** 2 < r * r);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!ins(i, j)) continue;
    let col;
    if (!ins(i - 1, j) || !ins(i + 1, j) || !ins(i, j - 1) || !ins(i, j + 1)) col = pal.o;
    else {
      const L = ((i - 9) * 0.8 + (j - 6)) / 26 + (hash(i, j, seed) - 0.5) * 0.28;
      col = L < 0.22 ? pal.h : L < 0.5 ? pal.l : L < 0.8 ? pal.m : pal.d;
    }
    x.fillStyle = col; x.fillRect(i, j, 1, 1);
  }
}

const LEAF = [
  { o: '#2c4f2f', d: '#3f7a3e', m: '#5a9a48', l: '#78b65a', h: '#a2d277' },
  { o: '#24493b', d: '#2f6b52', m: '#448a64', l: '#5fa877', h: '#86c48f' },
];

function makeTree(v) {
  const c = canvas(32, 46), x = c.getContext('2d'), p = pen(x);
  p(13, 28, 6, 15, '#7a5236'); p(16, 28, 3, 15, '#5e3d28'); p(11, 41, 10, 2, '#7a5236');
  p(12, 30, 1, 12, INK); p(19, 30, 1, 12, INK); p(10, 43, 12, 1, INK); p(14, 34, 1, 3, '#9b6a43');
  blob(x, [[16, 13, 12], [7.5, 21, 7.5], [24.5, 21, 7.5], [16, 24, 9.5]], LEAF[v === 1 ? 1 : 0], v + 3, 32, 36);
  if (v === 2) for (const [a, b] of [[9, 18], [20, 11], [24, 21], [14, 25], [17, 17], [11, 9]]) {
    p(a, b, 2, 2, '#d9463b'); p(a, b, 1, 1, '#f5a08a');
  }
  return c;
}
export const trees = [makeTree(0), makeTree(1), makeTree(2)];

function makeBush(v) {
  const c = canvas(18, 15), x = c.getContext('2d'), p = pen(x);
  blob(x, [[5, 9, 5], [12.5, 9, 5], [9, 6, 5.5]], LEAF[0], 7 + v, 18, 15);
  const fl = ['#f7f3e8', '#f19bb0', '#f6d55c'][v % 3];
  for (const [a, b] of [[5, 6], [11, 4], [13, 9], [7, 10]]) p(a, b, 1, 1, fl);
  return c;
}
export const bushes = [makeBush(0), makeBush(1), makeBush(2)];

// ---------------------------------------------------------------- house
export const HOUSE_WINDOWS = [{ x: 14, y: 53, w: 11, h: 9 }, { x: 56, y: 53, w: 11, h: 9 }];
export const HOUSE_CHIMNEY = { x: 61, y: 2 };
export const HOUSE_LANTERN = { x: 50, y: 60 };

function makeHouse() {
  const c = canvas(80, 80), x = c.getContext('2d'), p = pen(x);
  // chimney
  p(55, 1, 12, 27, INK); p(56, 2, 10, 26, '#8a7d77'); p(56, 2, 10, 2, '#6b605c');
  for (let j = 6; j < 28; j += 4) for (let i = 56 + ((j / 4) % 2) * 2; i < 66; i += 5) p(i, j, 3, 1, '#a09390');
  // walls
  p(6, 40, 68, 40, INK); p(7, 41, 66, 39, '#f3e3c3');
  for (let y = 45; y < 76; y += 5) p(7, y, 66, 1, '#e2cca3');
  p(7, 76, 66, 4, '#a89a8c'); p(7, 76, 66, 1, '#8f8276');
  // roof
  for (let i = 0; i <= 33; i++) {
    const y = 11 + i, l = Math.round(14 - (i / 33) * 14), r = Math.round(66 + (i / 33) * 14);
    const row = Math.floor(i / 4);
    p(l, y, r - l, 1, row % 2 ? '#b85a42' : '#c8664b');
    if (i % 4 === 3) for (let s = l + (row % 2) * 3; s < r; s += 6) p(s, y, 1, 1, '#8f3f2e');
    p(l, y, 1, 1, INK); p(r - 1, y, 1, 1, INK);
  }
  p(14, 10, 52, 1, INK); p(15, 11, 50, 1, '#e0876a');
  p(0, 44, 80, 1, INK); p(7, 45, 66, 2, '#d4bf98');
  // door
  p(33, 53, 14, 27, INK); p(34, 54, 12, 26, '#9b6a43'); p(34, 54, 12, 2, '#83573a');
  p(38, 56, 1, 24, '#83573a'); p(42, 56, 1, 24, '#83573a'); p(43, 67, 1, 1, '#f0cf7a');
  p(30, 78, 20, 2, '#a89a8c');
  // windows + flower boxes
  for (const wdw of HOUSE_WINDOWS) {
    p(wdw.x - 2, wdw.y - 2, wdw.w + 4, wdw.h + 4, INK); p(wdw.x - 1, wdw.y - 1, wdw.w + 2, wdw.h + 2, '#7a5236');
    p(wdw.x, wdw.y, wdw.w, wdw.h, '#a7d8e8');
    p(wdw.x + 1, wdw.y + 1, 2, 1, '#e8f6fb'); p(wdw.x + 1, wdw.y + 2, 1, 1, '#e8f6fb');
    p(wdw.x + 5, wdw.y, 1, wdw.h, '#7a5236'); p(wdw.x, wdw.y + 4, wdw.w, 1, '#7a5236');
    p(wdw.x - 2, wdw.y + wdw.h + 2, wdw.w + 4, 3, '#8b5a3c'); p(wdw.x - 2, wdw.y + wdw.h + 4, wdw.w + 4, 1, INK);
    for (let i = 0; i < wdw.w + 4; i += 2) {
      p(wdw.x - 2 + i, wdw.y + wdw.h + 1, 1, 1, ['#e0574b', '#f19bb0', '#f6d55c'][(i / 2) % 3]);
      p(wdw.x - 1 + i, wdw.y + wdw.h + 1, 1, 1, '#5fae4f');
    }
  }
  // lantern
  p(HOUSE_LANTERN.x - 1, HOUSE_LANTERN.y - 2, 3, 5, INK); p(HOUSE_LANTERN.x, HOUSE_LANTERN.y - 1, 1, 3, '#f6c945');
  return c;
}
export const house = makeHouse();

// ---------------------------------------------------------------- shipping bin
function makeBin(open) {
  const c = canvas(18, 20), x = c.getContext('2d'), p = pen(x);
  p(1, 7, 16, 13, INK); p(2, 8, 14, 11, '#b07a45');
  p(2, 12, 14, 1, '#8b5a30'); p(2, 16, 14, 1, '#8b5a30'); p(5, 8, 1, 11, '#9a6838'); p(12, 8, 1, 11, '#9a6838');
  if (!open) { p(0, 5, 18, 4, INK); p(1, 6, 16, 2, '#c99560'); }
  else { p(1, 0, 16, 5, INK); p(2, 1, 14, 3, '#c99560'); p(2, 8, 14, 2, '#4a3020'); }
  return c;
}
export const bin = [makeBin(false), makeBin(true)];

// ---------------------------------------------------------------- icons
const I = {
  turnip: sprite(['..g.g...', '...gG...', '..pppp..', '.pwwwwp.', '.wwwwww.', '.wwwwww.', '..wwww..', '...ww...'],
    { g: '#5fae4f', G: '#3f8a3e', w: '#f4efe6', p: '#a65fb5' }),
  carrot: sprite(['.....g.g', '.....gg.', '....oo..', '...oodo.', '..ooo...', '.odo....', '.oo.....', 'o.......'],
    { g: '#5fae4f', o: '#f08a3a', d: '#c9622a' }),
  strawberry: sprite(['..gggg..', '.g.gg.g.', '.rrrrrr.', 'rryrryrr', 'rrrrrrrr', '.rryrrr.', '..rrrr..', '...rr...'],
    { g: '#5fae4f', r: '#e0443e', y: '#f6e08a' }),
  pumpkin: sprite(['...s....', '...ss...', '.odoodo.', 'oodoodoo', 'oodoodoo', 'oodoodoo', '.odoodo.', '........'],
    { s: '#6b8a3a', o: '#e8892e', d: '#c06a20' }),
  coin: sprite(['..ddd..', '.dyyyd.', 'dyywyyd', 'dywyyyd', 'dyyyyyd', '.dyyyd.', '..ddd..'],
    { d: '#b8862a', y: '#f6c945', w: '#fff3b0' }),
  can: sprite(['..ddd....', '.d...d...', 'dbbbbbd..', 'dbwbbbdd.', 'dbbbbbd.d', 'dbbbbbd..', 'dbbbbbd..', '.ddddd...'],
    { d: '#3d5d8a', b: '#7fa3c4', w: '#c8dcee' }),
  basket: sprite(['..dddd..', '.d....d.', 'dddddddd', 'dbabbabd', 'dbbabbbd', '.dbbabd.', '.dddddd.'],
    { d: '#6b4630', b: '#c08a50', a: '#a8743f' }),
  heart: sprite(['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#e8506a' }),
  sun: sprite(['....y....', '.y.....y.', '...ooo...', '..oyyyo..', 'y.oyyyo.y', '..oyyyo..', '...ooo...', '.y.....y.', '....y....'],
    { y: '#f6c945', o: '#f2a33a' }),
  rain: sprite(['.........', '...www...', '.wwwwwww.', 'wwwwwwwww', 'ggggggggg', '.........', '.b..b..b.', 'b..b..b..', '.........'],
    { w: '#e8eef4', g: '#b9c6d3', b: '#6fa8dc' }),
  moon: sprite(['..yyy....', '.yyy.....', 'yyy......', 'yyy......', 'yyy......', 'yyyy.....', '.yyyyy...', '..yyyy...'],
    { y: '#f3e6a0' }),
  lock: sprite(['.ddd.', 'd...d', 'ddddd', 'dyyyd', 'dyyyd', 'ddddd'], { d: '#7a6450', y: '#c9b38f' }),
};
export const icon = I;

export const CROP_COLORS = { turnip: '#a65fb5', carrot: '#f08a3a', strawberry: '#e0443e', pumpkin: '#e8892e' };
function makeSeed(type) {
  const c = canvas(8, 9), x = c.getContext('2d'), p = pen(x);
  p(0, 1, 8, 8, '#7a5236'); p(1, 2, 6, 6, '#ead9b0'); p(1, 2, 6, 1, '#d4bf8c'); p(2, 0, 4, 2, '#7a5236');
  p(3, 4, 2, 2, CROP_COLORS[type]); p(2, 5, 1, 1, CROP_COLORS[type]); p(5, 4, 1, 1, CROP_COLORS[type]);
  return c;
}
export const seedIcon = Object.fromEntries(Object.keys(CROP_COLORS).map((k) => [k, makeSeed(k)]));

// ---------------------------------------------------------------- seed stand
export const STALL_LANTERN = { x: 46, y: 19 };
function makeKeeper() {
  const c = canvas(18, 22), x = c.getContext('2d'), p = pen(x);
  p(3, 2, 12, 5, '#b5523b'); p(3, 6, 2, 8, '#b5523b'); p(13, 6, 2, 8, '#b5523b');
  p(5, 4, 8, 9, '#f6c99a'); p(5, 4, 8, 2, '#b5523b');
  p(6, 8, 1, 2, INK); p(11, 8, 1, 2, INK); p(5, 10, 1, 1, '#f2a08e'); p(12, 10, 1, 1, '#f2a08e'); p(8, 11, 2, 1, '#c8553d');
  p(2, 13, 14, 9, '#7fae6a'); p(5, 15, 8, 7, '#f6ead2'); p(2, 13, 2, 4, '#f6c99a'); p(14, 13, 2, 4, '#f6c99a');
  return outlined(c, INK);
}
function makeStall() {
  const c = canvas(50, 50), x = c.getContext('2d'), p = pen(x);
  p(3, 10, 3, 40, '#7a5236'); p(5, 10, 1, 40, '#5e3d28');
  p(44, 10, 3, 40, '#7a5236'); p(46, 10, 1, 40, '#5e3d28');
  x.drawImage(makeKeeper(), 16, 12);
  p(0, 2, 50, 2, INK); p(0, 4, 50, 1, '#8f3f2e');
  for (let s = 0; s < 9; s++) {
    const col = s % 2 ? '#f6ead2' : '#d9584a', cx = s * 6 + 3;
    p(s * 6, 5, 6, 9, col);
    p(cx - 2, 14, 5, 1, col); p(cx - 1, 15, 3, 1, col); p(cx - 1, 16, 3, 1, INK);
    p(cx - 3, 15, 1, 1, INK); p(cx + 2, 15, 1, 1, INK);
  }
  p(STALL_LANTERN.x - 1, STALL_LANTERN.y - 2, 3, 5, INK); p(STALL_LANTERN.x, STALL_LANTERN.y - 1, 1, 3, '#f6c945');
  p(0, 31, 50, 19, INK); p(1, 34, 48, 16, '#b07a45'); p(0, 31, 50, 3, '#c99560'); p(0, 34, 50, 1, INK);
  p(1, 41, 48, 1, '#8b5a30'); p(1, 46, 48, 1, '#8b5a30');
  x.drawImage(I.pumpkin, 3, 24); x.drawImage(I.turnip, 12, 24); x.drawImage(I.carrot, 31, 24); x.drawImage(I.strawberry, 39, 24);
  p(14, 36, 22, 10, INK); p(15, 37, 20, 8, '#f6ead2');
  drawText(x, 'SEEDS', 25, 39, '#7a3b2e', { align: 'center' });
  return c;
}
export const stall = makeStall();

// ---------------------------------------------------------------- soil
function makeSoil(wet) {
  const c = canvas(16, 16), x = c.getContext('2d'), p = pen(x);
  const base = wet ? '#6b4430' : '#a46d46', dark = wet ? '#553422' : '#8a5838', light = wet ? '#7d5039' : '#b8825a';
  p(1, 1, 14, 14, base); p(0, 2, 16, 12, base); p(2, 0, 12, 16, base);
  for (const r of [2, 6, 10]) { p(2, r, 12, 1, light); p(2, r + 2, 12, 1, dark); }
  for (let i = 0; i < 10; i++) {
    const a = Math.floor(hash(i, 1, wet ? 9 : 8) * 14) + 1, b = Math.floor(hash(i, 2, wet ? 9 : 8) * 14) + 1;
    p(a, b, 1, 1, dark);
  }
  if (wet) for (const [a, b] of [[4, 3], [10, 7], [6, 11]]) p(a, b, 2, 1, '#8a6048');
  return c;
}
export const soil = { dry: makeSoil(false), wet: makeSoil(true) };

// ---------------------------------------------------------------- crops (drawn live, they sway)
export function drawCrop(ctx, type, stage, x, y, t, seed) {
  const sw = Math.round(Math.sin(t * 1.6 + seed) * 0.6);
  const p = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  const g = '#5fae4f', G = '#3f8a3e', L = '#8fd16a';
  if (stage === 0) {
    for (const [a, b] of [[5, 9], [8, 7], [10, 10], [7, 12]]) p(a, b, 1, 1, '#4a2f20');
    return;
  }
  if (stage === 1) { p(7, 8, 1, 4, G); p(5 + sw, 7, 2, 2, g); p(8 + sw, 6, 2, 2, L); return; }
  const ripe = stage === 3;
  if (type === 'turnip') {
    if (!ripe) { p(7, 6, 2, 6, G); p(4 + sw, 5, 3, 4, g); p(9 + sw, 4, 3, 5, g); p(6 + sw, 3, 2, 3, L); }
    else {
      p(3 + sw, 2, 3, 7, g); p(10 + sw, 1, 3, 8, g); p(7 + sw, 0, 2, 9, L); p(6, 4, 1, 5, G); p(9, 4, 1, 5, G);
      p(5, 9, 6, 5, '#f4efe6'); p(4, 10, 8, 3, '#f4efe6'); p(5, 9, 6, 2, '#a65fb5');
      p(4, 10, 1, 1, '#a65fb5'); p(11, 10, 1, 1, '#a65fb5'); p(6, 14, 4, 1, '#e0d8cc'); p(6, 11, 1, 1, '#fff');
    }
  } else if (type === 'carrot') {
    if (!ripe) { p(7, 4, 1, 8, G); p(5 + sw, 3, 1, 6, g); p(9 + sw, 2, 1, 7, g); p(4 + sw, 5, 1, 1, L); p(10 + sw, 4, 1, 1, L); }
    else {
      p(7 + sw, 0, 1, 11, G); p(5 + sw, 1, 1, 9, g); p(9 + sw, 0, 1, 10, g);
      p(4 + sw, 2, 1, 2, L); p(10 + sw, 3, 1, 2, L); p(6 + sw, 1, 1, 1, L); p(3 + sw, 4, 1, 1, g); p(11 + sw, 5, 1, 1, g);
      p(5, 10, 6, 3, '#f08a3a'); p(6, 13, 4, 1, '#d96f2a'); p(6, 10, 1, 1, '#f7b26a'); p(5, 12, 6, 1, '#e07a30');
    }
  } else if (type === 'strawberry') {
    p(4, 6, 8, 6, G); p(5 + sw, 5, 6, 2, g); p(3, 8, 10, 3, g); p(6, 7, 2, 2, L);
    if (ripe) {
      p(2, 6, 12, 6, g); p(4, 4, 8, 2, g); p(5, 7, 2, 2, L); p(10, 5, 1, 1, L); p(7, 3, 1, 1, '#f7f3e8');
      for (const [a, b] of [[3, 9], [9, 7], [6, 11], [11, 10]]) {
        p(a, b, 2, 2, '#e0443e'); p(a, b + 2, 1, 1, '#b02c2e'); p(a + 1, b, 1, 1, '#f6e08a');
      }
    }
  } else if (type === 'pumpkin') {
    if (!ripe) { p(2, 10, 12, 1, G); p(3 + sw, 7, 4, 3, g); p(9 + sw, 6, 4, 4, g); p(7, 8, 2, 2, L); }
    else {
      p(0 + sw, 6, 4, 3, g); p(1, 7, 1, 1, L);
      p(7, 3, 2, 3, '#7a5a2a');
      p(3, 6, 10, 8, '#e8892e'); p(2, 7, 12, 6, '#e8892e');
      p(5, 6, 1, 8, '#c96a1f'); p(10, 6, 1, 8, '#c96a1f'); p(7, 7, 2, 6, '#f2a54a');
      p(3, 8, 1, 2, '#f7c27a'); p(3, 13, 10, 1, '#b85d1a');
    }
  }
  if (ripe && Math.sin(t * 2.2 + seed * 7) > 0.9) {
    p(13, 1, 1, 3, '#fff8d0'); p(12, 2, 3, 1, '#fff8d0');
  }
}
