// All pixel art is generated in code at start-up: characters, monsters, props, icons.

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

export function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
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

export const INK = '#17121a';

function outlined(c, color = INK) {
  const x = c.getContext('2d'), w = c.width, h = c.height;
  const d = x.getImageData(0, 0, w, h).data;
  const a = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0;
  x.fillStyle = color;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
    if (!a(i, j) && (a(i - 1, j) || a(i + 1, j) || a(i, j - 1) || a(i, j + 1))) x.fillRect(i, j, 1, 1);
  return c;
}

// flat-colour silhouette of a sprite (hit flashes, attack telegraphs)
const tintCache = new Map();
export function tinted(src, color = '#ffffff') {
  let m = tintCache.get(src);
  if (!m) tintCache.set(src, (m = {}));
  if (m[color]) return m[color];
  const c = canvas(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return (m[color] = c);
}

const pen = (x, dy = 0) => (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b + dy, w, h); };

// ---------------------------------------------------------------- people
const CAPS = {
  hair: ['............', '............', '...OOOOOO...', '..OnnnnnnO..', '..OnnnnnnO..'],
  hood: ['............', '....OOOO....', '...OnnnnO...', '..OnnnnnnO..', '..OnnnnnnO..'],
  helm: ['............', '....OOOO....', '...OmmmmO...', '..OmmmmmmO..', '..OMMMMMMO..'],
};
const FACE = {
  down: ['..OnssssnO..', '..OskssksO..', '..OssssssO..', '...OssssO...'],
  up: ['..OnnnnnnO..', '..OnnnnnnO..', '..OnnnnnnO..', '...OssssO...'],
  side: ['..OnnsssO...', '..OnnsskO...', '..OnnsssO...', '...OsssO....'],
};
const BODY = {
  down: ['..OtTttTtO..', '.OttttttttO.', '.OsOttttOsO.', '..OllllllO..'],
  up: ['..OttttttO..', '.OttttttttO.', '.OsOttttOsO.', '..OllllllO..'],
  side: ['...OtTttO...', '...OtttsO...', '...OttttO...', '...OllllO...'],
};
const LEGS_FB = [
  ['..OllOOllO..', '..OddOOddO..', '...OO..OO...'],
  ['..OllOOddO..', '..OddO.OO...', '...OO.......'],
  ['..OddOOllO..', '...OO.OddO..', '.......OO...'],
];
const LEGS_SIDE = [
  ['...OllllO...', '...OddddO...', '...OOOOOO...'],
  ['..OllOOllO..', '.OddO..OddO.', '.OO......OO.'],
];
const ROBE_FB = [
  ['..OllllllO..', '..OllllllO..', '..OOOOOOOO..'],
  ['..OllllllO..', '.OllllllllO.', '.OOOOOOOOOO.'],
  ['..OllllllO..', '..OllllllO..', '..OOOOOOOO..'],
];
const ROBE_SIDE = [
  ['...OllllO...', '...OllllO...', '...OOOOOO...'],
  ['...OllllO...', '..OllllllO..', '..OOOOOOOO..'],
];

export function human(L) {
  const bare = L.head === 'bald' || L.head === 'skull';
  const pal = {
    O: INK, n: L.head === 'helm' ? (L.metal || '#8a8f98') : bare ? L.skin : L.hair, s: L.skin, k: L.eye || INK,
    t: L.tunic, T: L.trim || L.tunic, l: L.robe ? L.tunic : L.legs, d: L.boots || '#2e2420',
    m: L.metal || '#8a8f98', M: '#5d626c',
  };
  const cap = CAPS[L.head === 'hood' ? 'hood' : L.head === 'helm' ? 'helm' : 'hair'];
  const fd = [...FACE.down], fs = [...FACE.side];
  if (L.head === 'skull') { fd[1] = '..OkksskkO..'; fs[1] = '..OnnskkO...'; }
  const mk = (f, b, legs) => legs.map((l) => sprite([...cap, ...f, ...b, ...l], pal));
  const right = mk(fs, BODY.side, L.robe ? ROBE_SIDE : LEGS_SIDE);
  return {
    down: mk(fd, BODY.down, L.robe ? ROBE_FB : LEGS_FB),
    up: mk(FACE.up, BODY.up, L.robe ? ROBE_FB : LEGS_FB),
    right, left: right.map(flipX),
  };
}

export const LOOKS = {
  rags: { head: 'hair', hair: '#4a3a2c', skin: '#d0a07a', tunic: '#6b5d4a', trim: '#574a3a', legs: '#453c36', boots: '#3a2c24' },
  leather: { head: 'hair', hair: '#4a3a2c', skin: '#d0a07a', tunic: '#7a5230', trim: '#5a3a22', legs: '#3d3530', boots: '#2e2420' },
  chain: { head: 'hair', hair: '#4a3a2c', skin: '#d0a07a', tunic: '#8a8f98', trim: '#6a2a2a', legs: '#3d3d46', boots: '#2e2420' },
  garrick: { head: 'hood', hair: '#3f5238', skin: '#c89a78', tunic: '#4f5f3e', trim: '#3a4630', legs: '#4a3f33', boots: '#2e2420' },
  brann: { head: 'helm', skin: '#c89a78', tunic: '#6a2a2a', trim: '#8a8f98', legs: '#3d3d46', boots: '#2a2226' },
  osric: { head: 'hair', hair: '#b8b4ac', skin: '#d8b090', tunic: '#4a3458', trim: '#b8962e', robe: true },
  hedda: { head: 'hair', hair: '#9a4a2a', skin: '#d0a07a', tunic: '#5a4a3e', trim: '#3a2c24', legs: '#3d3530', boots: '#2e2420' },
  tobin: { head: 'hair', hair: '#6a5a44', skin: '#d8a888', tunic: '#5d5a52', trim: '#4a4640', legs: '#3d3a36', boots: '#2e2420' },
  mirna: { head: 'hood', hair: '#3a2a44', skin: '#c8a890', tunic: '#3a2a44', trim: '#5a8a5a', robe: true },
  varga: { head: 'hood', hair: '#1e1a22', skin: '#b88a6a', tunic: '#5a1e22', trim: '#1e1a22', legs: '#2a2630', boots: '#1e1a1e' },
  bandit: { head: 'hood', hair: '#4a3a2e', skin: '#b88a6a', tunic: '#4a4238', trim: '#33302a', legs: '#33302c', boots: '#221c1c' },
  archer: { head: 'hood', hair: '#3a4634', skin: '#b88a6a', tunic: '#3f4a38', trim: '#2c3428', legs: '#33302c', boots: '#221c1c' },
  woman: { head: 'hair', hair: '#7a6a3a', skin: '#d8a888', tunic: '#5a4a5a', trim: '#8a7a6a', robe: true },
  man: { head: 'hair', hair: '#3a3030', skin: '#c89a78', tunic: '#5a5040', trim: '#4a4034', legs: '#3d3530', boots: '#2e2420' },
  drowned: { head: 'bald', skin: '#6f8f7a', eye: '#0c1410', tunic: '#34463c', trim: '#26342c', legs: '#2c3a34', boots: '#55705f' },
  skeleton: { head: 'skull', skin: '#d4cdb8', eye: '#0c0a10', tunic: '#b8b09a', trim: '#2a2630', legs: '#b8b09a', boots: '#d4cdb8' },
};

// ---------------------------------------------------------------- beasts
function makeWolf(f) {
  const c = canvas(23, 14), x = c.getContext('2d'), p = pen(x, 1);
  const fur = '#4d4d5a', dark = '#34343f', light = '#6e6e7a';
  p(1, 3, 3, 2, fur); p(0, 2, 2, 1, dark);
  p(4, 4, 11, 5, fur); p(4, 4, 11, 1, dark); p(6, 8, 7, 1, light);
  p(14, 2, 5, 5, fur); p(18, 4, 3, 2, fur); p(20, 4, 1, 1, INK); p(18, 6, 2, 1, light);
  p(14, 0, 2, 2, fur); p(17, 1, 1, 1, dark); p(17, 3, 1, 1, '#e8d060');
  if (f === 2) { p(1, 8, 4, 1, fur); p(15, 8, 5, 1, fur); p(5, 9, 2, 1, dark); p(13, 9, 2, 1, dark); }
  else (f ? [4, 8, 11, 15] : [5, 7, 12, 14]).forEach((lx, i) => p(lx, 9, 1, 3, i % 2 ? dark : fur));
  return outlined(c);
}
const wolfR = [makeWolf(0), makeWolf(1), makeWolf(2)];
export const wolf = { r: wolfR, l: wolfR.map(flipX) };

function makeWight() {
  const c = canvas(24, 33), x = c.getContext('2d'), p = pen(x, 1);
  for (let y = 8; y < 31; y++) {
    const hw = Math.round(4 + (y - 8) * 0.3);
    for (let i = 12 - hw; i < 12 + hw; i++) {
      if (y > 27 && hash(i, y, 3) < 0.45) continue;
      p(i, y, 1, 1, i === 12 - hw ? '#2f4350' : i % 4 === 0 ? '#121c22' : '#1b2830');
    }
  }
  p(5, 9, 4, 3, '#4a5560'); p(15, 9, 4, 3, '#4a5560'); p(5, 9, 4, 1, '#6a7682'); p(15, 9, 4, 1, '#6a7682');
  p(8, 2, 8, 8, '#1b2830'); p(9, 1, 6, 1, '#1b2830'); p(10, 4, 4, 5, '#050709');
  p(8, 1, 8, 1, '#8a6a2a'); p(8, 0, 1, 1, '#a8853a'); p(11, 0, 2, 1, '#a8853a'); p(15, 0, 1, 1, '#a8853a');
  p(10, 6, 1, 1, '#9ff4ff'); p(13, 6, 1, 1, '#9ff4ff');
  p(4, 16, 2, 2, '#cfc8b4'); p(18, 16, 2, 2, '#cfc8b4');
  return outlined(c);
}
export const wight = makeWight();

// ---------------------------------------------------------------- trees & rocks
function blob(x, circ, pal, seed, w, h) {
  const ins = (i, j) => circ.some(([a, b, r]) => (i + 0.5 - a) ** 2 + (j + 0.5 - b) ** 2 < r * r);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!ins(i, j)) continue;
    let col;
    if (!ins(i - 1, j) || !ins(i + 1, j) || !ins(i, j - 1) || !ins(i, j + 1)) col = pal.o;
    else {
      const L = ((i - w * 0.28) * 0.8 + (j - h * 0.16)) / (h * 0.72) + (hash(i, j, seed) - 0.5) * 0.28;
      col = L < 0.22 ? pal.h : L < 0.5 ? pal.l : L < 0.8 ? pal.m : pal.d;
    }
    x.fillStyle = col; x.fillRect(i, j, 1, 1);
  }
}
function makePine(v) {
  const c = canvas(26, 46), x = c.getContext('2d'), p = pen(x);
  p(11, 36, 4, 9, '#3a2a22'); p(13, 36, 2, 9, '#2a1e1a'); p(10, 44, 6, 1, INK);
  const pal = v ? ['#101c18', '#1b3226', '#24412f', '#30523a'] : ['#0f1a17', '#172b22', '#20392b', '#2b4a35'];
  for (let y = 1; y < 38; y++) {
    const tier = Math.floor((y - 1) / 9), ty = (y - 1) % 9;
    const hw = Math.min(12, 2 + ty * 0.95 + tier * 2.2), l = Math.ceil(13 - hw), r = Math.floor(13 + hw);
    for (let i = l; i < r; i++) {
      const edge = i === l || i === r - 1 || ty === 8, k = (i - 13) / hw;
      let col = edge ? pal[0] : k < -0.3 ? pal[3] : k < 0.25 ? pal[2] : pal[1];
      if (!edge && hash(i, y, v + 11) < 0.18) col = pal[1];
      p(i, y, 1, 1, col);
    }
  }
  return c;
}
function makeOak() {
  const c = canvas(32, 46), x = c.getContext('2d'), p = pen(x);
  p(13, 28, 6, 15, '#3f2f26'); p(16, 28, 3, 15, '#2c201c'); p(11, 41, 10, 2, '#3f2f26'); p(10, 43, 12, 1, INK);
  blob(x, [[16, 13, 12], [7.5, 21, 7.5], [24.5, 21, 7.5], [16, 24, 9.5]],
    { o: '#111b17', d: '#1c3025', m: '#28442f', l: '#36573a', h: '#4b6e45' }, 5, 32, 36);
  return c;
}
function makeDeadTree() {
  const c = canvas(26, 40), x = c.getContext('2d'), p = pen(x, 1);
  const a = '#4a423c', b = '#322c2a';
  p(11, 14, 4, 24, a); p(13, 14, 2, 24, b); p(9, 36, 8, 2, a);
  for (let i = 0; i < 7; i++) { p(10 - i, 18 - i, 2, 1, a); p(14 + i, 15 - i, 2, 1, b); }
  for (let i = 0; i < 4; i++) { p(5 - i, 10 - i, 1, 2, a); p(20 + i, 7 - i, 1, 2, b); p(18 + i, 12 + i, 1, 1, b); }
  for (let i = 0; i < 9; i++) p(12 + (i > 4 ? 1 : 0) - (i > 7 ? 2 : 0), 13 - i, 2, 1, a);
  p(9, 5, 2, 1, a); p(14, 2, 3, 1, b);
  return outlined(c, '#120e12');
}
function makeRock(big) {
  const w = big ? 22 : 14, h = big ? 16 : 10, c = canvas(w, h), x = c.getContext('2d');
  blob(x, big ? [[8, 9, 6.5], [14, 8, 7]] : [[5, 6, 4], [9, 5, 4.5]],
    { o: INK, d: '#3c3e46', m: '#52545c', l: '#6a6c74', h: '#85878e' }, 9, w, h);
  return c;
}
function makeBush(w, h, circ) {
  const c = canvas(w, h), x = c.getContext('2d');
  blob(x, circ, { o: '#111b17', d: '#1c3025', m: '#284230', l: '#35553a', h: '#46683f' }, 13, w, h);
  return c;
}
function makeReeds() {
  const c = canvas(12, 16), x = c.getContext('2d'), p = pen(x);
  [[1, 6], [3, 2], [5, 5], [7, 1], [9, 4], [10, 8]].forEach(([i, t], k) => {
    p(i, t, 1, 16 - t, k % 2 ? '#56663e' : '#6c7648');
    if (k % 2) p(i, t, 1, 3, '#4a3426');
  });
  return c;
}

// ---------------------------------------------------------------- buildings
function makePalisade(gate) {
  const c = canvas(16, 30), x = c.getContext('2d'), p = pen(x);
  for (let s = 0; s < 4; s++) {
    const sx = s * 4, o = gate ? 2 : Math.floor(hash(s, 3, 17) * 3);
    p(sx, 4 + o, 4, 26 - o, gate ? '#4a3a30' : '#584232'); p(sx, 5 + o, 1, 24 - o, gate ? '#5c4a3c' : '#6c5440');
    p(sx + 3, 5 + o, 1, 24 - o, '#33251e');
    if (!gate) { p(sx + 1, 2 + o, 2, 2, '#584232'); p(sx + 1, 1 + o, 1, 1, '#6c5440'); }
  }
  if (gate) { p(0, 9, 16, 2, '#2e2e36'); p(0, 22, 16, 2, '#2e2e36'); p(3, 9, 1, 2, '#6a6a74'); p(11, 22, 1, 2, '#6a6a74'); p(0, 6, 16, 1, INK); }
  else p(0, 15, 16, 1, '#7a6a48');
  p(0, 29, 16, 1, INK);
  return c;
}
export function hutInfo(w, h) { return { door: { x: w / 2 - 4, y: h - 13 }, win: { x: w - 15, y: h - 14, w: 6, h: 5 } }; }
function makeHut(w, h) {
  const c = canvas(w, h), x = c.getContext('2d'), p = pen(x);
  const rh = Math.round(h * 0.56), info = hutInfo(w, h);
  p(3, rh - 4, w - 6, h - rh + 4, INK); p(4, rh - 3, w - 8, h - rh + 2, '#6a5d4c');
  for (let i = 4; i < w - 4; i += 9) p(i, rh - 3, 2, h - rh + 2, '#33271f');
  p(4, rh + 6, w - 8, 1, '#33271f'); p(4, h - 3, w - 8, 2, '#3c3a40');
  for (let i = 0; i < 30; i++) p(5 + Math.floor(hash(i, 1, w) * (w - 10)), rh - 2 + Math.floor(hash(i, 2, w) * (h - rh - 2)), 1, 1, '#5c5042');
  p(info.door.x - 1, info.door.y - 1, 10, 14, INK); p(info.door.x, info.door.y, 8, 13, '#2a1e1a'); p(info.door.x + 6, info.door.y + 6, 1, 1, '#8a7a4a');
  p(info.win.x - 1, info.win.y - 1, 8, 7, INK); p(info.win.x, info.win.y, 6, 5, '#1a1420');
  for (let y = 0; y < rh; y++) {
    const l = Math.round((1 - y / rh) * w * 0.2), r = w - l;
    for (let i = l; i < r; i++) {
      const n = hash(i, y, w + 3);
      p(i, y, 1, 1, i === l || i === r - 1 || y === 0 ? INK : y >= rh - 2 ? '#342c1c' : n < 0.25 ? '#463c24' : (y >> 1) % 2 ? '#5a4d2e' : '#655735');
    }
  }
  return c;
}
function makeTent() {
  const c = canvas(32, 26), x = c.getContext('2d'), p = pen(x, 1);
  for (let y = 0; y < 23; y++) {
    const hw = Math.round(y * 0.62 + 1);
    for (let i = 16 - hw; i < 16 + hw; i++) p(i, y, 1, 1, i < 14 ? '#665b4c' : i < 18 ? '#574d42' : '#443c36');
  }
  for (let y = 10; y < 23; y++) { const hw = Math.round((y - 10) * 0.3 + 1); p(16 - hw, y, hw * 2, 1, '#120e12'); }
  p(15, -1, 2, 2, '#3a2a22');
  return outlined(c);
}
function makeWall(v) {
  const c = canvas(16, 26), x = c.getContext('2d'), p = pen(x);
  const top = v ? 9 : 2;
  p(0, top, 16, 26 - top, '#4a4c54');
  for (let y = top + 1; y < 26; y += 5) { p(0, y + 4, 16, 1, '#2c2d34'); for (let i = ((y - top) / 5 % 2) * 4; i < 16; i += 8) p(i, y, 1, 4, '#2c2d34'); }
  for (let i = 0; i < 16; i++) if (hash(i, v, 23) < 0.5) p(i, top, 1, 1 + Math.floor(hash(i, v, 24) * 3), 'rgba(0,0,0,0)');
  p(0, top, 16, 1, '#6c6e76'); p(2, top + 3, 3, 1, '#3f5a3e'); p(10, top + 12, 4, 1, '#3f5a3e'); p(0, 25, 16, 1, INK);
  if (v) { x.clearRect(0, top, 3, 3); x.clearRect(11, top, 5, 2); }
  return c;
}

// ---------------------------------------------------------------- fire
function makeFlame(f, pal) {
  const c = canvas(10, 13), x = c.getContext('2d'), p = pen(x);
  const prof = [2, 4, 6, 8, 9, 9, 8, 6, 4, 2];
  for (let i = 0; i < 10; i++) {
    const hgt = Math.max(1, prof[i] + Math.round((hash(i, f, 31) - 0.5) * 5));
    p(i, 13 - hgt, 1, hgt, pal[0]);
    if (hgt > 4) p(i, 13 - Math.round(hgt * 0.6), 1, Math.round(hgt * 0.6), pal[1]);
    if (hgt > 7 && i > 2 && i < 7) p(i, 13 - Math.round(hgt * 0.3), 1, Math.round(hgt * 0.3), pal[2]);
  }
  return c;
}
export const flame = [0, 1, 2, 3].map((f) => makeFlame(f, ['#c8451c', '#f29b2c', '#ffe07a']));
export const coldFlame = [0, 1, 2, 3].map((f) => makeFlame(f, ['#1f5f80', '#5fc8e0', '#d8faff']));

function make(w, h, fn, out = true, dy = 0) {
  const c = canvas(w, h), x = c.getContext('2d');
  fn(pen(x, dy), x);
  return out ? outlined(c) : c;
}
const ST = '#7d7f86', STD = '#55575e', STL = '#a3a5ab', MOSS = '#4d6b4a';
function makeStatue(kind) {
  return make(14, 27, (p) => {
    p(1, 20, 12, 5, STD); p(0, 23, 14, 3, ST); p(1, 20, 12, 1, STL);
    p(4, 8, 6, 12, ST); p(3, 12, 8, 8, ST); p(8, 8, 2, 12, STD); p(5, 3, 4, 5, ST); p(8, 3, 1, 5, STD);
    if (kind === 'maiden') { p(4, 2, 6, 2, STD); p(3, 4, 1, 6, STD); p(10, 4, 1, 6, STD); p(4, 5, 6, 3, STL); p(6, 8, 1, 7, MOSS); p(8, 9, 1, 4, MOSS); }
    if (kind === 'knight') { p(4, 2, 6, 3, STD); p(5, 5, 4, 1, INK); p(1, 10, 6, 9, STL); p(2, 11, 4, 7, ST); p(4, 11, 1, 7, STD); p(2, 14, 4, 1, STD); }
    if (kind === 'king') { p(4, 2, 6, 1, STL); p(4, 0, 1, 2, STL); p(6, -1, 2, 3, STL); p(9, 0, 1, 2, STL); p(4, 13, 6, 4, STD); p(4, 13, 6, 1, STL); p(6, 15, 2, 1, '#8a6a2a'); }
    if (kind === 'fool') { p(3, 0, 2, 4, STD); p(9, 0, 2, 4, STD); p(2, -1, 1, 2, STD); p(11, -1, 1, 2, STD); p(5, 2, 4, 1, STD); p(6, 6, 2, 1, INK); p(5, 5, 1, 1, INK); p(8, 5, 1, 1, INK); }
    p(2, 21, 2, 1, MOSS); p(9, 22, 3, 1, MOSS);
  }, true, 1);
}
export const statue = { maiden: makeStatue('maiden'), knight: makeStatue('knight'), king: makeStatue('king'), fool: makeStatue('fool') };

// ---------------------------------------------------------------- props
export const prop = {
  pine0: makePine(0), pine1: makePine(1), oak: makeOak(), dead: makeDeadTree(),
  rock: makeRock(false), bigrock: makeRock(true),
  bush: makeBush(16, 12, [[5, 7, 4.5], [11, 7, 4.5], [8, 5, 5]]),
  thicket: makeBush(26, 20, [[7, 12, 7], [18, 12, 7], [13, 8, 8]]),
  reeds: makeReeds(),
  pal: makePalisade(false), gate: makePalisade(true),
  hut: makeHut(46, 44), hall: makeHut(66, 54), tent: makeTent(),
  wall: makeWall(0), wallBroken: makeWall(1),
  logs: make(14, 7, (p) => { p(1, 3, 12, 3, '#3a2a20'); p(3, 1, 3, 5, '#4a3628'); p(8, 1, 3, 5, '#33251e'); p(0, 5, 2, 2, '#55575e'); p(12, 5, 2, 2, '#55575e'); p(5, 6, 4, 1, '#55575e'); }, true),
  brazier: make(10, 13, (p) => { p(1, 2, 8, 3, '#3a3a44'); p(1, 2, 8, 1, '#5a5a66'); p(2, 5, 1, 7, '#2a2a32'); p(7, 5, 1, 7, '#2a2a32'); p(4, 5, 2, 5, '#2a2a32'); p(3, 1, 4, 1, '#1a1418'); }, true, 1),
  torch: make(4, 17, (p) => { p(1, 4, 2, 13, '#4a3628'); p(0, 2, 4, 3, '#2a2a32'); }, true),
  grave0: make(10, 13, (p) => { p(1, 2, 8, 10, ST); p(2, 1, 6, 1, ST); p(7, 2, 2, 10, STD); p(3, 4, 4, 1, STD); p(3, 6, 3, 1, STD); p(1, 10, 3, 1, MOSS); }, true, 1),
  grave1: make(10, 14, (p) => { p(4, 0, 3, 13, ST); p(1, 3, 9, 3, ST); p(6, 0, 1, 13, STD); p(4, 11, 3, 1, MOSS); }, true, 1),
  chest: make(14, 12, (p) => { p(0, 3, 14, 8, '#5a4030'); p(0, 3, 14, 3, '#6e5038'); p(0, 6, 14, 1, INK); p(6, 5, 2, 3, '#b8962e'); p(0, 3, 1, 8, '#2e2e36'); p(13, 3, 1, 8, '#2e2e36'); }, true, 1),
  chestOpen: make(14, 14, (p) => { p(0, 6, 14, 7, '#5a4030'); p(0, 0, 14, 4, '#6e5038'); p(1, 4, 12, 2, '#1a1418'); p(0, 6, 1, 7, '#2e2e36'); p(13, 6, 1, 7, '#2e2e36'); }, true, 1),
  crate: make(12, 12, (p) => { p(0, 0, 12, 11, '#5a4634'); p(0, 0, 12, 1, '#6e5840'); p(0, 5, 12, 1, '#3a2c22'); p(5, 0, 1, 11, '#3a2c22'); }, true, 1),
  well: make(20, 22, (p) => { p(1, 12, 18, 9, STD); p(1, 12, 18, 2, ST); p(3, 14, 14, 2, '#0e1418'); p(2, 0, 2, 13, '#4a3628'); p(16, 0, 2, 13, '#4a3628'); p(0, 0, 20, 3, '#5a4d2e'); p(9, 3, 1, 6, '#8a7a5a'); for (let i = 3; i < 18; i += 5) p(i, 16, 1, 5, '#3c3e46'); }, true, 1),
  anvil: make(12, 10, (p) => { p(0, 0, 12, 3, '#3a3a44'); p(0, 0, 12, 1, '#6a6a74'); p(3, 3, 6, 3, '#2a2a32'); p(2, 6, 8, 3, '#3a3a44'); }, true, 1),
  cauldron: make(12, 12, (p) => { p(1, 2, 10, 8, '#22222a'); p(0, 2, 12, 2, '#33333c'); p(2, 3, 8, 1, '#5a8a4a'); p(1, 10, 2, 1, '#22222a'); p(9, 10, 2, 1, '#22222a'); }, true, 1),
  sign: make(14, 18, (p) => { p(6, 4, 2, 13, '#4a3628'); p(0, 1, 14, 6, '#6a5840'); p(0, 1, 14, 1, '#7c6a4e'); p(2, 3, 9, 1, '#2a1e1a'); p(2, 5, 6, 1, '#2a1e1a'); }, true, 1),
  wreck: make(40, 22, (p) => { p(2, 14, 36, 6, '#3a2e28'); p(2, 14, 36, 1, '#4e4038'); for (let i = 5; i < 36; i += 6) { p(i, 4 + (i % 4), 2, 11 - (i % 4), '#4a3c32'); p(i + 1, 5 + (i % 4), 1, 10 - (i % 4), '#2e241f'); } p(0, 18, 40, 2, '#2e241f'); p(28, 0, 2, 15, '#4a3c32'); p(30, 1, 6, 5, '#8a8272'); }, true, 1),
  cryptDoor: make(22, 30, (p) => { p(0, 2, 22, 27, STD); p(2, 0, 18, 3, ST); p(0, 2, 22, 2, STL); p(4, 7, 14, 22, '#3a3c44'); p(5, 8, 12, 21, '#4a4c54'); p(10, 10, 2, 14, '#2c2d34'); p(7, 14, 8, 2, '#2c2d34'); p(1, 12, 2, 1, MOSS); p(19, 20, 2, 1, MOSS); }, true, 1),
  cryptOpen: make(22, 30, (p) => { p(0, 2, 22, 27, STD); p(2, 0, 18, 3, ST); p(0, 2, 22, 2, STL); p(4, 7, 14, 22, '#050408'); p(4, 26, 14, 1, '#1a1a22'); p(5, 23, 12, 1, '#111118'); }, true, 1),
  hatch: make(16, 10, (p) => { p(0, 0, 16, 9, '#2e2e36'); p(1, 1, 14, 7, '#44444e'); p(1, 4, 14, 1, '#2e2e36'); p(7, 1, 1, 7, '#2e2e36'); p(12, 3, 2, 2, '#8a7a4a'); }, true, 1),
  sarcophagus: make(30, 18, (p) => { p(0, 4, 30, 13, STD); p(1, 0, 28, 6, ST); p(1, 0, 28, 1, STL); p(6, 2, 18, 2, STD); p(13, 1, 4, 4, STD); p(2, 8, 26, 1, '#3c3e46'); p(4, 11, 3, 1, MOSS); }, true, 1),
  pillar: make(12, 32, (p) => { p(1, 0, 10, 3, STL); p(2, 3, 8, 25, ST); p(7, 3, 3, 25, STD); p(0, 28, 12, 3, STD); p(3, 9, 2, 1, STD); p(4, 18, 2, 1, STD); }, true, 1),
  stairs: make(16, 14, (p) => { p(0, 0, 16, 13, '#050408'); for (let i = 0; i < 4; i++) p(i * 2, 10 - i * 3, 16 - i * 4, 3, i % 2 ? '#3c3e46' : '#55575e'); }, true, 1),
  belfry: make(22, 46, (p) => {
    p(1, 12, 20, 33, '#4a4c54'); p(15, 12, 6, 33, '#3a3c44'); p(1, 12, 20, 1, '#6c6e76');
    for (let y = 16; y < 45; y += 5) p(1, y, 20, 1, '#2c2d34');
    p(5, 16, 12, 12, '#0a080e'); p(8, 18, 6, 6, '#8a6a2a'); p(9, 17, 4, 1, '#8a6a2a'); p(7, 23, 8, 1, '#a8853a'); p(10, 24, 2, 2, '#4a3a1a');
    p(0, 4, 4, 9, '#4a4c54'); p(18, 7, 4, 6, '#4a4c54'); p(8, 9, 3, 4, '#4a4c54'); p(3, 30, 3, 1, MOSS); p(12, 38, 4, 1, MOSS);
  }, true, 1),
  herb: make(8, 8, (p) => { p(3, 3, 1, 4, '#4a7a3a'); p(1, 2, 2, 2, '#5c9a48'); p(5, 1, 2, 2, '#5c9a48'); p(4, 4, 2, 1, '#5c9a48'); p(3, 0, 1, 1, '#d8c860'); }, true, 1),
  flowerShut: make(8, 10, (p) => { p(3, 3, 1, 6, '#3a5a4a'); p(3, 1, 2, 3, '#5a6a8a'); p(1, 6, 2, 1, '#3a5a4a'); p(5, 5, 2, 1, '#3a5a4a'); }, true, 1),
  flowerOpen: make(8, 10, (p) => { p(3, 4, 1, 5, '#3a5a4a'); p(2, 0, 3, 4, '#bfe6ff'); p(1, 1, 5, 2, '#bfe6ff'); p(3, 1, 1, 2, '#ffffff'); p(1, 6, 2, 1, '#3a5a4a'); p(5, 5, 2, 1, '#3a5a4a'); }, true, 1),
};

// ---------------------------------------------------------------- icons
export const icon = {
  gold: sprite(['..ddd..', '.dyyyd.', 'dyywyyd', 'dywyyyd', 'dyyyyyd', '.dyyyd.', '..ddd..'], { d: '#8a6a2a', y: '#d8b040', w: '#fff0a0' }),
  herb: sprite(['...g....', '..gg.g..', '.ggg.gg.', '.gg.ggg.', '..g.gg..', '...gg...', '...b....', '...b....'], { g: '#5c9a48', b: '#4a3628' }),
  potion: sprite(['...ww...', '...cc...', '..c..c..', '.crrrrc.', '.crRrrc.', '.crrrrc.', '..cccc..'], { w: '#8a7a5a', c: '#9fb7c4', r: '#b8323a', R: '#e86a70' }),
  pelt: sprite(['.b....b.', 'bbbbbbbb', '.bBBBBb.', '.bBBBBb.', '.bBBBBb.', 'bbbbbbbb', '.b....b.'], { b: '#4d4d5a', B: '#6e6e7a' }),
  weapon: sprite(['......ss', '.....ss.', '....ss..', '.g.ss...', '..gs....', '.hgg....', 'h..g....'], { s: '#cfd6dc', g: '#8a7a4a', h: '#5a4030' }),
  armor: sprite(['.aa..aa.', 'aaaaaaaa', 'aaAAAAaa', '.aAAAAa.', '.aAAAAa.', '.aAAAAa.', '.aaaaaa.'], { a: '#6a5040', A: '#8a6a50' }),
  key: sprite(['..yy....', '.y..y...', '.y..y...', '..yy....', '...y....', '...yy...', '...y....', '...yy...'], { y: '#b8a060' }),
  ring: sprite(['...cc...', '..yyyy..', '.y....y.', '.y....y.', '.y....y.', '..yyyy..'], { y: '#d8b040', c: '#9ff4ff' }),
  flower: sprite(['...w....', '..www...', '.wwyww..', '..www...', '...w.g..', '...gg...', '...g....'], { w: '#bfe6ff', y: '#ffffff', g: '#3a5a4a' }),
  crate: sprite(['bbbbbbbb', 'bBBdBBBb', 'bBBdBBBb', 'bddddddb', 'bBBdBBBb', 'bBBdBBBb', 'bbbbbbbb'], { b: '#3a2c22', B: '#6e5840', d: '#4a3a2c' }),
  scroll: sprite(['.pppppp.', 'p.pppp.p', '.pkkkkp.', '.pppppp.', '.pkkkpp.', '.pppppp.', 'p.pppp.p'], { p: '#c8b890', k: '#4a3a2c' }),
};
