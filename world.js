// The Grey Coast: one open map (plus the crypt, tucked away in the void to the east).

import { canvas, hash, vnoise, rgb } from './art.js';

export const TS = 16, COLS = 124, ROWS = 80, MW = 96;
export const GRASS = 0, DIRT = 1, SAND = 2, SEA = 3, BOG = 4, DEEP = 5, FEN = 6, STONE = 7, PLANK = 8, VOID = 9, FOREST = 10, CRYPT = 11;

const tiles = new Uint8Array(COLS * ROWS).fill(VOID);
const solidM = new Uint8Array(COLS * ROWS);
const reserved = new Uint8Array(COLS * ROWS);
const idx = (x, y) => y * COLS + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const tileAt = (x, y) => (inb(x, y) ? tiles[idx(x, y)] : VOID);
export function solid(x, y) {
  if (!inb(x, y)) return true;
  const t = tiles[idx(x, y)];
  return solidM[idx(x, y)] === 1 || t === SEA || t === DEEP || t === VOID;
}
export const setSolid = (x, y, v) => { solidM[idx(x, y)] = v ? 1 : 0; };
const setT = (x, y, t) => { if (inb(x, y)) tiles[idx(x, y)] = t; };
const reserve = (x, y) => { if (inb(x, y)) reserved[idx(x, y)] = 1; };

export const props = [];   // static scenery: { k, x, y }  (y = base line for sorting)
export const lights = [];
// round obstacles (trunks, boulders): you slide around these instead of bumping into a whole tile
export const rounds = new Map();   // tile index -> [{ x, y, r }]
const ROUND = { pine0: 3.5, pine1: 3.5, oak: 4.5, dead: 3.5, rock: 4.5, bigrock: 7 };
const round = (k, tx, ty, j) => {
  const p = prop(k, tx, ty, { ...j, solid: false }), c = { x: p.x, y: p.y - 3, r: ROUND[k] };
  const key = Math.floor(c.x / TS) + Math.floor(c.y / TS) * COLS;
  if (!rounds.has(key)) rounds.set(key, []);
  rounds.get(key).push(c);
};
export const roundsNear = (x, y) => { const out = [], tx = Math.floor(x / TS), ty = Math.floor(y / TS);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const l = rounds.get(tx + i + (ty + j) * COLS); if (l) out.push(...l); }
  return out; };  // static lights: { x, y, r, cold?, night? }
const prop = (k, tx, ty, o = {}) => {
  const p = { k, x: tx * TS + 8 + (o.dx || 0), y: ty * TS + 15 + (o.dy || 0), ...o };
  props.push(p);
  if (o.solid !== false) { setSolid(Math.floor(tx), Math.floor(ty), 1); }
  reserve(Math.floor(tx), Math.floor(ty));
  return p;
};

// named places (tile coordinates)
export const PL = {
  start: [9, 66], wreckChest: [8, 68], garrick: [19, 63], fireG: [17, 62],
  brann: [32, 51], osric: [43, 46], hedda: [39, 47], tobin: [45, 53], vfire: [43, 53],
  mirna: [61, 24], mfire: [58, 24], varga: [24, 14], sentry: [24, 21], bfire: [24, 16], bChest: [28, 16],
  chapel: [74, 70], door: [74, 63], hatch: [79, 63], breach: [46, 58],
  cryptIn: [110, 41], sarc: [110, 32], wight: [110, 35], cryptChest: [119, 40],
  stash: [45, 10], islet: [86, 64],
};
export const VILLAGE = { x0: 34, y0: 42, x1: 52, y1: 58 };
export const GATES = [[34, 49], [34, 50], [52, 49], [52, 50]];
export const STATUES = [
  { kind: 'maiden', t: [78, 67], b: [77, 68] }, { kind: 'knight', t: [70, 73], b: [71, 72] },
  { kind: 'king', t: [78, 73], b: [77, 72] }, { kind: 'fool', t: [70, 67], b: [71, 68] },
];
export const FLOWERS = [[56, 73], [83, 75], [66, 77]];
export const CR = { x0: 100, y0: 30, x1: 121, y1: 43 };

// ---------------------------------------------------------------- terrain
for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < MW; tx++) {
  const n = vnoise(tx / 9, ty / 9, 1), n2 = vnoise(tx / 4, ty / 4, 2);
  let t = GRASS;
  if (ty < 36 + n * 7) t = FOREST;
  if (tx > 29 + n2 * 3 && ty > 59 + n * 5) {
    const m = vnoise(tx / 5, ty / 5, 3) + (n2 - 0.5) * 0.15;
    t = m > 0.64 ? DEEP : m > 0.45 ? BOG : FEN;
  }
  if (tx < 3.5 + n * 3) t = SEA; else if (tx < 6.5 + n * 3) t = SAND;
  setT(tx, ty, t);
}

function line(a, b, fn) {
  const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2 + 1;
  for (let i = 0; i <= n; i++) fn(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n));
}
function road(pts, w = 0, wade = false) {
  for (let i = 0; i < pts.length - 1; i++) line(pts[i], pts[i + 1], (x, y) => {
    for (let ox = 0; ox <= w; ox++) for (let oy = 0; oy <= w; oy++) {
      const t = tileAt(x + ox, y + oy);
      if (t === VOID || t === STONE) continue;
      if (t === BOG || t === DEEP) setT(x + ox, y + oy, wade ? BOG : PLANK);
      else if (!wade) setT(x + ox, y + oy, DIRT);
      reserve(x + ox, y + oy);
    }
  });
}
function clearing(cx, cy, r, type) {
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const d = Math.hypot(x - cx, y - cy) + (hash(x, y, 9) - 0.5) * 1.2;
    if (d > r) continue;
    reserve(x, y);
    if (type !== undefined) setT(x, y, type);
  }
}

// roads and trails
road([[9, 66], [14, 65], [20, 64], [27, 54], [33, 50]], 1);
road([[27, 54], [26, 42], [24, 30], [24, 21]]);
road([[53, 50], [60, 47], [61, 36], [60, 26]]);
road([[61, 36], [52, 20], [45, 11]]);
road([[60, 47], [63, 58], [62, 66]]);
road([[46, 59], [50, 63], [58, 67], [62, 66], [68, 70]]);
road([[79, 69], [86, 64]]);
road([[58, 67], [56, 73]], 0, true); road([[74, 76], [83, 75]], 0, true); road([[62, 66], [66, 77]], 0, true);

// hunter's camp and the wreck
clearing(18, 62, 3);
prop('tent', 20, 60, { dx: 4 }); prop('wreck', 6, 69, { solid: false, dx: 8 });
setSolid(6, 69, 1); setSolid(7, 69, 1);
prop('sign', 28, 55); prop('grave1', 11, 64);

// ---------------------------------------------------------------- Mournstead
const V = VILLAGE;
for (let y = V.y0; y <= V.y1; y++) for (let x = V.x0; x <= V.x1; x++) {
  reserve(x, y);
  const edge = x === V.x0 || x === V.x1 || y === V.y0 || y === V.y1;
  setT(x, y, !edge && (y === 49 || y === 50 || Math.hypot(x - 43, y - 51) < 3.4 + hash(x, y, 4)) ? DIRT : GRASS);
  if (!edge) continue;
  if (GATES.some(([gx, gy]) => gx === x && gy === y)) { setT(x, y, DIRT); setSolid(x, y, 1); continue; }
  if (x === PL.breach[0] && y === PL.breach[1]) { props.push({ k: 'thicket', x: x * TS + 8, y: y * TS + 20 }); continue; }
  prop('pal', x, y);
}
for (const [gx, gy] of [[34, 48], [34, 51], [52, 48], [52, 51]]) {
  const out = gx === 34 ? -1 : 1;
  props.push({ k: 'torch', x: (gx + out) * TS + 8, y: gy * TS + 14 });
  lights.push({ x: (gx + out) * TS + 8, y: gy * TS, r: 40 });
}
function building(k, tx, ty, w, h, sw, sh) {
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) setSolid(x, y, 1);
  const p = { k, x: (tx + w / 2) * TS, y: (ty + h) * TS - 2 };
  props.push(p);
  lights.push({ x: p.x + sw / 2 - 12, y: p.y - 11, r: 22, night: true, win: { x: p.x + sw / 2 - 15, y: p.y - 14 } });
}
building('hall', 41, 43, 4, 2, 66, 54);
building('hut', 36, 44, 3, 2, 46, 44); building('hut', 47, 44, 3, 2, 46, 44);
building('hut', 36, 54, 3, 2, 46, 44); building('hut', 48, 54, 3, 2, 46, 44);
prop('anvil', 40, 47, { dy: -3 }); prop('well', 40, 53); prop('crate', 49, 47); prop('crate', 37, 51, { dy: -4 });

// ---------------------------------------------------------------- the witch, the crows
clearing(60, 23, 4, GRASS);
(() => { for (let y = 20; y < 22; y++) for (let x = 59; x < 62; x++) setSolid(x, y, 1); props.push({ k: 'hut', x: 60.5 * TS, y: 22 * TS - 2 }); lights.push({ x: 60.5 * TS + 11, y: 22 * TS - 13, r: 22, night: true, win: { x: 60.5 * TS + 8, y: 22 * TS - 16 } }); })();
prop('cauldron', 58, 24, { dy: -8 });
clearing(24, 15, 6, GRASS);
for (let y = 13; y <= 18; y++) for (let x = 21; x <= 27; x++) if (Math.hypot(x - 24, y - 16) < 3.2) setT(x, y, DIRT);
prop('tent', 20, 12); prop('tent', 28, 12); prop('tent', 20, 18); prop('crate', 27, 18); prop('crate', 21, 15, { dy: -5 });
clearing(45, 10, 2, FOREST);

// ---------------------------------------------------------------- chapel of Saint Ysolde
const [CX, CY] = PL.chapel;
for (let y = CY - 9; y <= CY + 7; y++) for (let x = CX - 8; x <= CX + 8; x++) {
  const d = Math.hypot(x - CX, (y - CY) * 1.05);
  if (d < 6.3 || (x >= 71 && x <= 77 && y >= 62 && y <= 66)) { setT(x, y, STONE); reserve(x, y); }
  else if (d < 8) { if (tileAt(x, y) === DEEP || tileAt(x, y) === BOG) setT(x, y, FEN); reserve(x, y); }
}
for (let x = 71; x <= 77; x++) if (x !== 72 && x !== 74) prop(x === 76 ? 'wallBroken' : 'wall', x, 62);
for (const [x, y, k] of [[71, 63, 'wall'], [71, 64, 'wall'], [71, 65, 'wallBroken'], [77, 63, 'wall'], [77, 64, 'wallBroken']]) prop(k, x, y);
prop('belfry', 72, 62, { dx: 2 }); setSolid(73, 62, 1);
setSolid(74, 62, 1); setSolid(74, 63, 1);
for (const s of STATUES) { setSolid(s.t[0], s.t[1], 1); setSolid(s.b[0], s.b[1], 1); }
[[68, 70, 0], [80, 70, 1], [73, 75, 1], [75, 75, 0], [69, 65, 0], [80, 66, 1], [67, 73, 1], [81, 73, 0], [70, 76, 0], [78, 76, 1]].forEach(([x, y, v]) => prop('grave' + v, x, y));
clearing(86, 64, 2, FEN);
for (const [x, y] of FLOWERS) clearing(x, y, 1.5, FEN);

// ---------------------------------------------------------------- crypt of the Sworn
for (let y = CR.y0; y <= CR.y1; y++) for (let x = CR.x0; x <= CR.x1; x++) {
  const edge = x === CR.x0 || x === CR.x1 || y === CR.y0 || y === CR.y1;
  setT(x, y, edge ? VOID : CRYPT); reserve(x, y);
}
for (let x = CR.x0 + 1; x < CR.x1; x++) props.push({ k: 'wall', x: x * TS + 8, y: CR.y0 * TS + 17 });
for (const [x, y] of [[104, 35], [116, 35], [104, 39], [116, 39]]) prop('pillar', x, y);
prop('sarcophagus', 110, 32, { dx: 8 }); setSolid(111, 32, 1);
for (const [x, y] of [[107, 33], [114, 33], [103, 41], [118, 37]]) {
  prop('brazier', x, y); lights.push({ x: x * TS + 8, y: y * TS + 4, r: 46, cold: true, flame: true });
}

// ---------------------------------------------------------------- scatter the wilds
for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < MW; tx++) {
  const t = tileAt(tx, ty), r = hash(tx, ty, 7), j = { dx: Math.round((hash(tx, ty, 8) - 0.5) * 6), dy: Math.round((hash(tx, ty, 9) - 0.5) * 4) };
  if (tx < 2 || ty < 2 || tx > MW - 3 || ty > ROWS - 3) {
    setSolid(tx, ty, 1);
    if (t === FOREST || t === GRASS) props.push({ k: r < 0.5 ? 'pine0' : 'pine1', x: tx * TS + 8 + j.dx, y: ty * TS + 15 });
    else if (t === FEN || t === SAND) props.push({ k: 'bigrock', x: tx * TS + 8, y: ty * TS + 15 });
    continue;
  }
  if (reserved[idx(tx, ty)] || solidM[idx(tx, ty)]) continue;
  if (t === FOREST) {
    if (r < 0.2) round(r < 0.1 ? 'pine0' : 'pine1', tx, ty, j);
    else if (r < 0.24) round('oak', tx, ty, j);
    else if (r < 0.26) round('rock', tx, ty, j);
    else if (r < 0.33) props.push({ k: 'bush', x: tx * TS + 8 + j.dx, y: ty * TS + 13 });
  } else if (t === GRASS) {
    if (r < 0.025) round('oak', tx, ty, j);
    else if (r < 0.045) round('pine1', tx, ty, j);
    else if (r < 0.06) round(r < 0.05 ? 'bigrock' : 'rock', tx, ty, j);
    else if (r < 0.09) props.push({ k: 'bush', x: tx * TS + 8 + j.dx, y: ty * TS + 13 });
  } else if (t === FEN) {
    if (r < 0.05) round('dead', tx, ty, j);
    else if (r < 0.07) round('rock', tx, ty, j);
    else if (r < 0.2) props.push({ k: 'reeds', x: tx * TS + 8 + j.dx, y: ty * TS + 14 });
  } else if (t === BOG) {
    if (r < 0.03) round('dead', tx, ty, j);
    else if (r < 0.22) props.push({ k: 'reeds', x: tx * TS + 8 + j.dx, y: ty * TS + 14 });
  } else if (t === SAND && r < 0.04) round('rock', tx, ty, j);
}

export const herbs = [];
for (let ty = 3; ty < ROWS - 3; ty++) for (let tx = 8; tx < MW - 3; tx++) {
  const t = tileAt(tx, ty);
  if ((t === GRASS || t === FOREST || t === FEN) && !reserved[idx(tx, ty)] && !solidM[idx(tx, ty)] && hash(tx, ty, 55) < 0.012) herbs.push([tx, ty]);
}

// [kind, tx, ty, id?]  -- ids mark unique foes that stay dead
export const spawns = [
  ['wolf', 25, 41], ['wolf', 28, 39], ['wolf', 13, 46], ['wolf', 40, 30], ['wolf', 42, 32], ['wolf', 38, 28],
  ['wolf', 55, 30], ['wolf', 57, 33], ['wolf', 70, 28], ['wolf', 72, 31], ['wolf', 68, 26], ['wolf', 50, 17], ['wolf', 47, 14],
  ['wolf', 80, 44], ['wolf', 83, 46],
  ['drowned', 53, 66], ['drowned', 57, 70], ['drowned', 64, 72], ['drowned', 68, 62], ['drowned', 84, 70],
  ['drowned', 85, 65, 'halvard'], ['drowned', 60, 76], ['drowned', 77, 78], ['drowned', 82, 76],
  ['skeleton', 67, 71, null, 'night'], ['skeleton', 81, 71, null, 'night'], ['skeleton', 74, 76, null, 'night'],
  ['bandit', 24, 21, 'sentry'], ['bandit', 21, 16, 'crow1'], ['bandit', 27, 15, 'crow2'], ['bandit', 22, 19, 'crow3'],
  ['archer', 27, 12, 'crow4'], ['varga', 24, 14, 'varga'],
  ['skeleton', 105, 37, 'cs1'], ['skeleton', 115, 37, 'cs2'], ['wight', 110, 35, 'wight'],
];

export function zoneOf(px) {
  return px >= CR.x0 * TS
    ? { id: 'crypt', x: CR.x0 * TS, y: CR.y0 * TS, w: (CR.x1 - CR.x0 + 1) * TS, h: (CR.y1 - CR.y0 + 1) * TS }
    : { id: 'main', x: 0, y: 0, w: MW * TS, h: ROWS * TS };
}
export function regionAt(px, py) {
  const tx = px / TS, ty = py / TS;
  if (px >= CR.x0 * TS) return 'crypt';
  if (tx > V.x0 && tx < V.x1 + 1 && ty > V.y0 && ty < V.y1 + 1) return 'village';
  if (Math.hypot(tx - CX, ty - CY) < 9.5) return 'chapel';
  if (Math.hypot(tx - 24, ty - 15) < 8) return 'roost';
  const t = tileAt(Math.floor(tx), Math.floor(ty));
  if (t === FEN || t === BOG || t === DEEP || t === PLANK) return 'fen';
  if (t === FOREST) return 'wood';
  if (tx < 13) return 'shore';
  return 'heath';
}

// ---------------------------------------------------------------- ground painting
export function buildGround() {
  const WW = COLS * TS, WH = ROWS * TS;
  const c = canvas(WW, WH), x = c.getContext('2d');
  const img = x.createImageData(WW, WH), d = img.data;
  const PALS = {
    [GRASS]: ['#46603c', '#3f573a', '#527044', '#374d34'], [FOREST]: ['#2f3d2c', '#293527', '#374733', '#232d22'],
    [FEN]: ['#43503a', '#3a4636', '#4f5c40', '#333d30'], [DIRT]: ['#5e4d3c', '#54443a', '#6b5846', '#4a3c32'],
    [SAND]: ['#857a62', '#7a705a', '#91866c', '#6e6452'], [SEA]: ['#1f3644', '#1b303d', '#25404f', '#182a36'],
    [BOG]: ['#35453a', '#2f3e36', '#42543f', '#283530'], [DEEP]: ['#1c2a2e', '#18252a', '#223236', '#152024'],
    [PLANK]: ['#35453a', '#2f3e36', '#42543f', '#283530'], [STONE]: ['#55575e', '#4d4f56', '#606269', '#44464d'],
    [CRYPT]: ['#3a3b44', '#34353e', '#42434c', '#2c2d35'], [VOID]: ['#07060a', '#07060a', '#07060a', '#07060a'],
  };
  for (const k in PALS) PALS[k] = PALS[k].map(rgb);
  const natural = (t) => t !== STONE && t !== PLANK && t !== VOID && t !== CRYPT;
  for (let py = 0; py < WH; py++) for (let px = 0; px < WW; px++) {
    let t = tileAt(px >> 4, py >> 4);
    if (natural(t)) {
      const jx = (vnoise(px * 0.13, py * 0.13, 40) - 0.5) * 9, jy = (vnoise(px * 0.13, py * 0.13, 41) - 0.5) * 9;
      const t2 = tileAt((px + jx) >> 4, (py + jy) >> 4);
      if (natural(t2)) t = t2;
    }
    const pal = PALS[t], r = hash(px, py);
    let col;
    if (t === SEA || t === DEEP || t === BOG || t === PLANK) {
      const s = hash(px >> 2, py, 3);
      col = s < 0.08 ? pal[2] : r < 0.1 ? pal[1] : hash(px >> 3, py >> 1, 5) < 0.2 ? pal[3] : pal[0];
    } else {
      const patch = vnoise(px / 11, py / 11, 6);
      col = r < 0.08 ? pal[3] : r > 0.94 ? pal[2] : patch < 0.4 ? pal[1] : pal[0];
    }
    const i = (py * WW + px) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);

  const p = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const t = tileAt(tx, ty), bx = tx * TS, by = ty * TS, h1 = hash(tx, ty, 30), h2 = hash(tx, ty, 31), h3 = hash(tx, ty, 32);
    const a = bx + 2 + Math.floor(h2 * 12), b = by + 3 + Math.floor(h3 * 11);
    if (t === GRASS || t === FOREST || t === FEN) {
      const dk = t === GRASS ? '#2f4430' : t === FOREST ? '#1e281e' : '#2c362a';
      if (h1 < 0.55) { p(a - 1, b - 1, 1, 1, dk); p(a, b, 1, 1, dk); p(a + 1, b - 1, 1, 1, dk); }
      if (t === GRASS && h1 > 0.93) { p(a, b + 1, 1, 2, '#3a5a3a'); p(a - 1, b, 3, 1, '#8a84a8'); p(a, b - 1, 1, 3, '#8a84a8'); }
      if (t === FOREST && h1 > 0.88) { p(a, b, 2, 1, '#6a4a3a'); p(a, b - 1, 2, 1, '#8a5a44'); p(a, b + 1, 1, 1, '#c8c0a8'); }
      if (t === FEN && h1 > 0.85) { p(a, b, 3, 1, '#28302a'); p(a + 1, b + 1, 2, 1, '#28302a'); }
    } else if (t === DIRT) {
      for (let k = 0; k < 3; k++) {
        const u = bx + 2 + Math.floor(hash(tx, ty, 60 + k) * 12), v = by + 2 + Math.floor(hash(tx, ty, 65 + k) * 12);
        p(u, v, 2, 1, '#74624e'); p(u, v + 1, 2, 1, '#44372e');
      }
    } else if (t === PLANK) {
      for (let k = 0; k < 4; k++) {
        const o = Math.round((hash(tx, ty, 70 + k) - 0.5) * 2);
        if (hash(tx, ty, 75 + k) < 0.08) continue;
        p(bx + o, by + k * 4, 16, 3, k % 2 ? '#5a4634' : '#64503c'); p(bx + o, by + k * 4 + 3, 16, 1, '#2a201c');
        p(bx + o + 1, by + k * 4, 1, 1, '#8a7860'); p(bx + o + 14, by + k * 4 + 1, 1, 1, '#2a201c');
      }
    } else if (t === STONE || t === CRYPT) {
      const dk = t === STONE ? '#3a3c43' : '#24252c';
      p(bx, by, 16, 1, dk); p(bx, by + 8, 16, 1, dk); p(bx + 4, by, 1, 8, dk); p(bx + 12, by + 8, 1, 8, dk);
      if (h1 < 0.3) { p(a, b, 3, 1, dk); p(a + 2, b + 1, 2, 1, dk); }
      if (t === STONE && h1 > 0.75) p(a, b, 3, 2, '#44563e');
    } else if (t === SAND && h1 < 0.3) p(a, b, 2, 1, '#5e5648');
  }
  return c;
}
