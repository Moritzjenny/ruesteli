// The Grey Coast: one open map (plus the crypt, tucked away in the void to the east).

import { canvas, hash, vnoise, rgb } from './art.js';

export const TS = 16, COLS = 124, ROWS = 80, MW = 96;
export const GRASS = 0, DIRT = 1, SAND = 2, SEA = 3, BOG = 4, DEEP = 5, FEN = 6, STONE = 7, PLANK = 8, VOID = 9, FOREST = 10, CRYPT = 11, FLOOR = 12;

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
const radiusOf = (k) => (k.startsWith('bigrock') ? 7 : k.startsWith('pine') || k.startsWith('dead') || k === 'hanged' || k.startsWith('stump') ? 3.5 : 4.5);
const round = (k, tx, ty, j) => {
  const p = prop(k, tx, ty, { ...j, solid: false }), c = { x: p.x, y: p.y - 3, r: radiusOf(k) };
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
// a clipped rectangle with a yard behind the hall and a burial plot to the south
const VB = [[40, 39, 46, 41], [37, 59, 43, 61]];
export const inVillage = (x, y) => {
  if (VB.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)) return true;
  if (x < V.x0 || x > V.x1 || y < V.y0 || y > V.y1) return false;
  return Math.min(x - V.x0, V.x1 - x) + Math.min(y - V.y0, V.y1 - y) >= 3;
};
for (let y = V.y0 - 4; y <= V.y1 + 4; y++) for (let x = V.x0; x <= V.x1; x++) {
  if (!inVillage(x, y)) continue;
  reserve(x, y);
  let edge = false;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!inVillage(x + dx, y + dy)) edge = true;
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
prop('cauldron', 58, 24, { dy: -8 }); prop('rack', 21, 63); PL.rack = [21, 63]; PL.cauldron = [56.4, 24.4]; PL.anvil = [40, 47];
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

// ---------------------------------------------------------------- behind the doors
// Every house in Mournstead belongs to someone. The rooms sit out in the void, like the crypt.
export const HOUSES = {};
function house(id, name, owner, ox, oy, w, h, out, extras = []) {
  const H = { id, name, owner, x0: ox, y0: oy, w, h, out, spots: {} };
  HOUSES[id] = H;
  for (let y = oy; y < oy + h; y++) for (let x = ox; x < ox + w; x++) {
    const edge = x === ox || x === ox + w - 1 || y === oy || y === oy + h - 1;
    setT(x, y, edge ? VOID : FLOOR); reserve(x, y);
  }
  const big = w > 9, L = (lx, ly) => [ox + lx, oy + ly];
  for (let x = ox + 1; x < ox + w - 1; x++) props.push({ k: (x - ox) % 4 === 2 ? 'iwallwin' : 'iwall', x: x * TS + 8, y: (oy + 1) * TS });
  const put = (k, lx, ly, o = {}) => prop(k, ox + lx, oy + ly, o);
  const hx = big ? 5 : 4, dx = big ? 5 : 4;
  put('ibed', 1, 2, { dy: -3 }); setSolid(ox + 1, oy + 1, 1);
  put('hearth', hx, 1, { dy: -6 }); PL['hf_' + id] = L(hx, 1);
  put('ishelf', big ? 8 : 6, 1, { dy: -2 });
  put('itable', big ? 7 : 6, 4, { dx: big ? 8 : 0, dy: -2 }); if (big) setSolid(ox + 8, oy + 4, 1);
  put('istool', big ? 6 : 5, 4, { solid: false, dy: -4, dx: 3 });
  PL['hc_' + id] = L(big ? 10 : 1, big ? 5 : 4);
  props.push({ k: 'imat', x: (ox + dx) * TS + 8, y: (oy + h - 2) * TS + 13 });
  H.in = L(dx, h - 2);
  H.spots = { bed: L(2, 1), bedAt: L(1, 1), hearth: L(hx, 2), table: L(big ? 6 : 5, 4), mid: L(big ? 4 : 3, 3) };
  if (!big) { put('ibed', 7, 2, { dy: -3 }); setSolid(ox + 7, oy + 1, 1); H.spots.bed2 = L(6, 2); H.spots.bed2At = L(7, 1); }
  for (const [k, lx, ly, o] of extras) put(k, lx, ly, o || {});
}
house('hall', 'The Elder\'s Hall', 'osric', 97, 62, 12, 8, [43, 45], [['barrel', 10, 1, { dy: -2 }], ['barrel', 10, 2, { dy: -2 }], ['banner', 3, 1, { solid: false, dy: -6 }], ['irack', 2, 6, { dy: -1 }], ['crate', 1, 5, { dy: -2 }]]);
house('hedda', 'Hedda\'s House', 'hedda', 97, 46, 9, 7, [37, 46], [['irack', 3, 1, { dy: -2 }], ['anvil', 2, 4, { dy: -3 }], ['crate', 7, 5, { dy: -2 }]]);
house('marta', 'Marta\'s House', 'marta', 106, 46, 9, 7, [48, 46], [['barrel', 3, 1, { dy: -2 }], ['barrel', 2, 5, { dy: -2 }], ['cauldron', 5, 2, { solid: false, dy: -12, dx: -8 }], ['idried', 5, 1, { solid: false, dy: -14 }]]);
house('bera', 'Old Bera\'s House', 'bera', 115, 46, 9, 7, [37, 56], [['iloom', 3, 1, { dy: -2 }], ['hay', 7, 5, { dy: -2 }], ['coop', 2, 5, { dy: -2 }]]);
house('tobin', 'The Gravedigger\'s House', 'tobin', 97, 54, 9, 7, [49, 56], [['ibottles', 3, 3, { solid: false }], ['ibottles', 2, 5, { solid: false, dx: 4 }], ['bones', 5, 5, { solid: false }], ['grave1', 3, 1, { dy: -2 }], ['barrel', 7, 5, { dy: -2 }]]);
house('mirna', 'Mirna\'s Hut', 'mirna', 106, 54, 9, 7, [60, 22], [['idried', 3, 1, { solid: false, dy: -14 }], ['idried', 5, 1, { solid: false, dy: -14, dx: 4 }], ['skullpike', 3, 1, { dy: -2 }], ['shroom', 2, 5, { solid: false }], ['shroom', 6, 5, { solid: false }], ['cauldron', 5, 3, { dy: -4 }]]);
const SP = (id, k) => [id, ...HOUSES[id].spots[k]];
// daily routines: [from hour, where ('out' or a house), tile x, tile y, what, bed tile?]
export const ROUTINES = {
  osric: [[6, ...SP('hall', 'hearth'), 'stand'], [8, 'out', ...PL.osric, 'stand'], [12, ...SP('hall', 'table'), 'stand'], [14, 'out', ...PL.osric, 'stand'], [19, ...SP('hall', 'hearth'), 'stand'], [21, ...SP('hall', 'bed'), 'sleep', HOUSES.hall.spots.bedAt]],
  hedda: [[5, 'out', ...PL.hedda, 'stand'], [12, ...SP('hedda', 'table'), 'stand'], [13, 'out', ...PL.hedda, 'stand'], [20, ...SP('hedda', 'hearth'), 'stand'], [22, ...SP('hedda', 'bed'), 'sleep', HOUSES.hedda.spots.bedAt]],
  marta: [[6, 'out', 45, 48, 'stand'], [14, ...SP('marta', 'hearth'), 'stand'], [15, 'out', 45, 48, 'stand'], [20, ...SP('marta', 'table'), 'stand'], [22, ...SP('marta', 'bed'), 'sleep', HOUSES.marta.spots.bedAt]],
  woman: [[7, 'out', 38, 52, 'walk'], [12, ...SP('marta', 'mid'), 'stand'], [13, 'out', 38, 52, 'walk'], [19, 'out', 42, 54, 'stand'], [21, ...SP('marta', 'bed2'), 'sleep', HOUSES.marta.spots.bed2At]],
  bera: [[6, 'out', 37, 48, 'walk'], [12, ...SP('bera', 'table'), 'stand'], [14, 'out', 37, 48, 'walk'], [18, ...SP('bera', 'hearth'), 'stand'], [20, ...SP('bera', 'bed'), 'sleep', HOUSES.bera.spots.bedAt]],
  wat: [[2, ...SP('bera', 'bed2'), 'sleep', HOUSES.bera.spots.bed2At], [9, 'out', 36, 49, 'walk'], [13, ...SP('bera', 'mid'), 'stand'], [14, 'out', 36, 49, 'walk'], [21, 'out', 34, 51, 'stand']],
  tobin: [[2, ...SP('tobin', 'bed'), 'sleep', HOUSES.tobin.spots.bedAt], [10, 'out', ...PL.tobin, 'stand'], [14, ...SP('tobin', 'table'), 'stand'], [15, 'out', ...PL.tobin, 'stand']],
  mirna: [[5, 'out', ...PL.mirna, 'stand'], [13, ...SP('mirna', 'hearth'), 'stand'], [14, 'out', ...PL.mirna, 'stand'], [22, ...SP('mirna', 'bed'), 'sleep', HOUSES.mirna.spots.bedAt]],
};
const houseAt = (px, py) => { for (const id in HOUSES) { const H = HOUSES[id]; if (px >= H.x0 * TS && px < (H.x0 + H.w) * TS && py >= H.y0 * TS && py < (H.y0 + H.h) * TS) return H; } return null; };

// ---------------------------------------------------------------- Mournstead, lived in
const deco = (k, tx, ty, o = {}) => { props.push({ k, x: tx * TS + 8 + (o.dx || 0), y: ty * TS + 15 + (o.dy || 0) }); reserve(Math.floor(tx), Math.floor(ty)); };
prop('stall', 45, 47, { dx: 8 }); setSolid(46, 47, 1); prop('barrel', 44, 47, { dy: -2 }); prop('barrel', 47, 47, { dx: 3 }); prop('barrel', 47, 46, { dx: -3, dy: 2 });
prop('cart', 40, 56, { dx: 8 }); setSolid(41, 56, 1); prop('hay', 39, 57, { dx: -4, dy: -2 }); prop('hay', 51, 53, { dx: -4 });
prop('board', 36, 48, { dy: -2 }); prop('shrine', 44, 56); prop('coop', 50, 57, { dy: -3 });
deco('banner', 35, 48, { dx: 5 }); deco('banner', 35, 51, { dx: 5 }); deco('banner', 51, 48, { dx: -5 }); deco('banner', 51, 51, { dx: -5 });
deco('laundry', 39, 45, { dx: 8, dy: -4 }); deco('laundry', 46, 45, { dx: -6, dy: -2 }); deco('log', 46, 52); deco('stump', 41, 52, { dx: 6 });
prop('barrel', 35, 43, { dx: 2 }); prop('crate', 51, 43); prop('barrel', 50, 43, { dy: 3 }); prop('crate', 35, 57); prop('barrel', 42, 46, { dx: -6, dy: -6 });
for (const [tx, ty] of [[42, 48], [47, 52], [38, 49]]) { props.push({ k: 'torch', x: tx * TS + 8, y: ty * TS + 6 }); lights.push({ x: tx * TS + 8, y: ty * TS - 8, r: 34 }); }
prop('hay', 42, 40, { dy: -2 }); prop('barrel', 45, 40, { dy: -2 }); prop('coop', 44, 40, { dy: -2 });
prop('grave0', 39, 60); prop('grave1', 41, 60); deco('bones', 40, 60);
export const HENS = [[49, 56], [48, 57], [50, 55], [37, 56]];
export const WALKS = {
  bera: [[37, 48], [40, 51], [44, 51], [46, 49], [41, 48]],
  wat: [[36, 49], [50, 49], [50, 50], [36, 50]],
  woman: [[38, 52], [39, 54], [42, 55], [39, 54], [37, 50]],
};
Object.assign(PL, { marta: [45, 48], ysra: [42, 57], ansa: [45, 55], board: [36, 49], bera: [37, 48], wat: [36, 49] });

// ---------------------------------------------------------------- a harder country: gallows, ambushes, lairs
prop('gibbet', 31, 52, { dy: -2 }); deco('bones', 31, 53); prop('gibbet', 55, 48);
prop('cart', 57, 43); setSolid(58, 43, 1); deco('blood', 59, 44); deco('bones', 56, 44); deco('crate', 60, 43, { dy: -3 });
prop('skullpike', 23, 23, { solid: false }); prop('skullpike', 25, 23, { solid: false }); prop('skullpike', 22, 24, { solid: false, dy: 3 });
prop('hanged', 64, 60); prop('hanged', 30, 46, { dx: 4 }); deco('carcass', 26, 40); deco('blood', 27, 40); deco('bones', 41, 31); deco('carcass', 56, 31); deco('blood', 13, 47);
// the Ox's toll camp, in the west wood
road([[26, 42], [20, 37], [14, 33]]);
clearing(14, 32, 3.2, GRASS); prop('tent', 12, 30); prop('skullpike', 16, 34, { solid: false }); prop('skullpike', 12, 34, { solid: false }); deco('bones', 15, 31); deco('blood', 13, 33); prop('crate', 16, 30); prop('barrel', 11, 32);
lights.push({ x: 14 * TS + 8, y: 32 * TS, r: 44 }); props.push({ k: 'wrackfire', x: 14 * TS + 8, y: 32 * TS + 10 }); props.push({ k: 'torch', x: 14 * TS + 8, y: 32 * TS + 9 });
// Greymaw's den, far north-east
clearing(80, 13, 3.5, FOREST); deco('carcass', 79, 12); deco('bones', 81, 14); deco('bones', 78, 14, { dx: 4 }); deco('blood', 80, 12); deco('blood', 82, 13); prop('bigrock', 82, 11); prop('bigrock', 78, 11, { dx: -4 });
// Old Nettle's hollow, deep in the fen
road([[86, 64], [88, 68], [89, 72]], 0, true);
clearing(89, 72, 2.6, FEN); prop('cauldron', 90, 71, { dy: -6 }); prop('skullpike', 87, 73, { solid: false }); prop('skullpike', 91, 73, { solid: false }); prop('hanged', 88, 70); deco('bones', 90, 73);
lights.push({ x: 90 * TS + 8, y: 71 * TS, r: 30, cold: true });
Object.assign(PL, { ox: [14, 32], greymaw: [80, 13], nettle: [89, 72], ambush: [58, 44] });

// ---------------------------------------------------------------- the jetty, and Gallows Rock out to sea (chapter two)
let jx = 3; while (tileAt(jx, 58) !== SAND && jx < 20) jx++;
for (let x = jx - 4; x < jx; x++) { setT(x, 58, PLANK); reserve(x, 58); }
clearing(jx + 1, 58, 2.2);
props.push({ k: 'boat', x: (jx - 3) * TS, y: 59 * TS + 12 }); deco('net', jx + 2, 59); prop('barrel', jx + 2, 57); prop('crate', jx + 3, 57, { dx: -2, dy: 3 });
Object.assign(PL, { jetty: [jx - 3, 58], corm: [jx + 1, 58] });
export const ROCK = { x0: 99, y0: 1, x1: 122, y1: 27 };
for (let y = ROCK.y0; y <= ROCK.y1; y++) for (let x = ROCK.x0; x <= ROCK.x1; x++) {
  const d = Math.hypot((x - 110.5) / 9.2, (y - 14.5) / 11.5) + (vnoise(x / 3, y / 3, 21) - 0.5) * 0.3;
  const edge = x <= ROCK.x0 + 1 || x >= ROCK.x1 - 1 || y <= ROCK.y0 + 1 || y >= ROCK.y1 - 1;
  let t = SEA;
  if (!edge) { if (d < 0.64) t = GRASS; else if (d < 0.9) t = SAND; }
  if (!edge && Math.hypot(x - 110, (y - 6.5) * 1.1) < 4.6) t = STONE;
  if (x >= 108 && x <= 112 && y >= 20 && y <= 24) t = SAND;
  setT(x, y, t); reserve(x, y);
  const r = hash(x, y, 7), j = { dx: Math.round((hash(x, y, 8) - 0.5) * 6) };
  const clear = (Math.abs(x - 110) < 5 && y > 11 && y < 20) || Math.abs(x - 110) < 2 || t === STONE;
  if (t === SEA && !edge && r < 0.035) props.push({ k: r < 0.015 ? 'bigrock' : 'rock', x: x * TS + 8, y: y * TS + 13 });
  if (t === SEA || clear) continue;
  if (r < 0.06) round(r < 0.02 ? 'bigrock' : 'rock', x, y, j);
  else if (r < 0.09) round('dead', x, y, j);
  else if (r < 0.14) props.push({ k: r < 0.11 ? 'bones' : t === GRASS ? 'bush' : 'log', x: x * TS + 8, y: y * TS + 13 });
}
for (let y = 4; y <= 5; y++) for (let x = 109; x <= 111; x++) setSolid(x, y, 1);
props.push({ k: 'lighthouse', x: 110.5 * TS, y: 6 * TS - 2 });
lights.push({ x: 110.5 * TS, y: 6 * TS - 80, r: 80, beacon: true }, { x: 110.5 * TS, y: 6 * TS - 10, r: 26, beacon: true });
prop('tent', 106, 13); prop('tent', 114, 13); prop('tent', 106, 18, { dx: -4 }); prop('crate', 113, 17); prop('barrel', 114, 17, { dx: -2 }); prop('barrel', 107, 15); prop('crate', 108, 13, { dy: -4 });
deco('net', 112, 13); deco('net', 105, 16, { dx: 4 }); deco('bones', 111, 18); deco('log', 109, 17, { dx: 6 }); deco('log', 111, 15);
prop('skullpike', 107, 20, { solid: false }); prop('skullpike', 113, 20, { solid: false }); prop('gibbet', 115, 19);
props.push({ k: 'boat', x: 110 * TS + 8, y: 25 * TS + 6 });
Object.assign(PL, { rockLand: [110, 23], rockBoat: [110, 24], lookout: [110, 21], rfire: [110, 16], cage: [104, 15], rchest: [116, 15], carrow: [110, 9], lamp: [110, 6], lintel: [108, 6], bosun: [112, 15] });
setSolid(104, 15, 1); setSolid(110, 16, 0);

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
  const r2 = hash(tx, ty, 12), pick = (list) => list[Math.floor(r2 * list.length)];
  const lone = (k) => props.push({ k, x: tx * TS + 8 + j.dx, y: ty * TS + 13 + j.dy });
  if (t === FOREST) {
    if (r < 0.2) round(pick(['pine0', 'pine1', 'pine2', 'pine4', 'pine5', 'pine0f', 'pine1f', 'pine2f', 'pine4f', 'pine3']), tx, ty, j);
    else if (r < 0.24) round(pick(['oak', 'oak2', 'oakf', 'oak1', 'dead', 'deadf']), tx, ty, j);
    else if (r < 0.26) round(pick(['rock', 'rockf', 'bigrock']), tx, ty, j);
    else if (r < 0.31) lone('bush');
    else if (r < 0.38) lone('fern');
    else if (r < 0.395) round(pick(['stump', 'stumpf']), tx, ty, j);
    else if (r < 0.41) lone(pick(['log', 'logf']));
    else if (r < 0.425) lone('shroom');
    else if (r < 0.43) lone('bones');
  } else if (t === GRASS) {
    if (r < 0.022) round(pick(['oak', 'oak1', 'oak1f', 'oak2', 'dead']), tx, ty, j);
    else if (r < 0.04) round(pick(['pine1', 'pine3', 'pine2', 'pine4f']), tx, ty, j);
    else if (r < 0.058) round(pick(['bigrock', 'rock', 'rock', 'rockf']), tx, ty, j);
    else if (r < 0.08) lone('bush');
    else if (r < 0.092) round(pick(['stump', 'stumpf']), tx, ty, j);
    else if (r < 0.1) lone(pick(['log', 'logf']));
    else if (r < 0.106) lone('bones');
    else if (r < 0.11) round('deadf', tx, ty, j);
  } else if (t === FEN) {
    if (r < 0.055) round(pick(['dead', 'deadf', 'dead']), tx, ty, j);
    else if (r < 0.075) round(pick(['rock', 'rockf']), tx, ty, j);
    else if (r < 0.2) props.push({ k: 'reeds', x: tx * TS + 8 + j.dx, y: ty * TS + 14 });
    else if (r < 0.215) lone('bones');
    else if (r < 0.225) lone(pick(['log', 'logf']));
  } else if (t === BOG) {
    if (r < 0.03) round(pick(['dead', 'deadf']), tx, ty, j);
    else if (r < 0.22) props.push({ k: 'reeds', x: tx * TS + 8 + j.dx, y: ty * TS + 14 });
  } else if (t === SAND) {
    if (r < 0.04) round(pick(['rock', 'rockf']), tx, ty, j);
    else if (r < 0.06) lone(pick(['bones', 'log']));
  }
}

export const herbs = [];
for (let ty = 3; ty < ROWS - 3; ty++) for (let tx = 8; tx < MW - 3; tx++) {
  const t = tileAt(tx, ty);
  if ((t === GRASS || t === FOREST || t === FEN) && !reserved[idx(tx, ty)] && !solidM[idx(tx, ty)] && hash(tx, ty, 55) < 0.012) herbs.push([tx, ty]);
}

// things to gather: bog iron in the fen and on the reef, deadfall in the woods
export const ores = [], woods = [];
for (let ty = 3; ty < ROWS - 3; ty++) for (let tx = 8; tx < MW - 3; tx++) {
  const t = tileAt(tx, ty);
  if (reserved[idx(tx, ty)] || solidM[idx(tx, ty)] || herbs.some(([x, y]) => x === tx && y === ty)) continue;
  const onRock = tx >= ROCK.x0 && ty <= ROCK.y1;
  if ((t === FEN && hash(tx, ty, 77) < 0.07) || (onRock && (t === SAND || t === GRASS) && hash(tx, ty, 77) < 0.12) || (t === GRASS && hash(tx, ty, 77) < 0.006)) ores.push([tx, ty]);
  else if (t === FOREST && hash(tx, ty, 78) < 0.014) woods.push([tx, ty]);
}
for (let ty = ROCK.y0; ty <= ROCK.y1; ty++) for (let tx = ROCK.x0; tx <= ROCK.x1; tx++) {
  const t = tileAt(tx, ty);
  if ((t === SAND || t === GRASS) && !solidM[idx(tx, ty)] && hash(tx, ty, 77) < 0.09) ores.push([tx, ty]);
}

// [kind, tx, ty, id?]  -- ids mark unique foes that stay dead
export const spawns = [
  ['wolf', 25, 41], ['wolf', 28, 39], ['wolf', 13, 46], ['wolf', 40, 30], ['wolf', 42, 32], ['wolf', 38, 28],
  ['wolf', 55, 30], ['wolf', 57, 33], ['wolf', 70, 28], ['wolf', 72, 31], ['wolf', 68, 26], ['wolf', 50, 17], ['wolf', 47, 14],
  ['wolf', 80, 44], ['wolf', 83, 46],
  ['drowned', 53, 66], ['drowned', 57, 70], ['drowned', 64, 72], ['drowned', 68, 62], ['drowned', 84, 70],
  ['drowned', 85, 65, 'halvard'], ['drowned', 60, 76], ['drowned', 77, 78], ['drowned', 82, 76],
  ['skeleton', 67, 71, null, 'night'], ['skeleton', 81, 71, null, 'night'], ['skeleton', 74, 76, null, 'night'],
  ['bandit', 24, 21, 'sentry'], ['bandit', 21, 16, 'crow1'], ['cutthroat', 27, 15, 'crow2'], ['bandit', 22, 19, 'crow3'],
  ['archer', 27, 12, 'crow4'], ['varga', 24, 14, 'varga'],
  ['bonebow', 105, 37, 'cs1'], ['knight', 115, 37, 'cs2'], ['skeleton', 107, 40, 'cs3'], ['wight', 110, 35, 'wight'],
  // boars root on the heath; spiders keep to the deep wood; the fen has its own tenants
  ['boar', 16, 48], ['boar', 62, 53], ['boar', 76, 50], ['boar', 89, 41], ['boar', 20, 44],
  ['spider', 34, 22], ['spider', 36, 24], ['spider', 50, 26], ['spider', 66, 16], ['spider', 68, 18], ['spider', 84, 22], ['spider', 12, 22], ['spider', 10, 20], ['spider', 33, 8],
  ['toad', 55, 69], ['toad', 66, 66], ['toad', 80, 78], ['toad', 88, 66], ['toad', 71, 59],
  ['wisp', 60, 72, null, 'night'], ['wisp', 78, 74, null, 'night'], ['wisp', 70, 60, null, 'night'], ['wisp', 85, 72, null, 'night'],
  ['ghoul', 72, 72, null, 'night'], ['ghoul', 58, 62, null, 'night'], ['bonebow', 76, 66, null, 'night'], ['knight', 74, 67, null, 'night'],
  ['cutthroat', 58, 45, 'cut1'], ['cutthroat', 60, 44, 'cut2'], ['poacher', 57, 41, 'cut3'],
  ['cutthroat', 26, 18, 'crow5'],
  // mini-bosses, each with a price on the head
  ['ox', 14, 32, 'ox'], ['cutthroat', 12, 33, 'oxman1'], ['poacher', 16, 31, 'oxman2'],
  ['greymaw', 80, 13, 'greymaw'], ['wolf', 78, 13], ['wolf', 82, 14], ['wolf', 80, 15],
  ['nettle', 89, 72, 'nettle'], ['toad', 87, 72], ['drowned', 91, 72],
  // Gallows Rock
  ['wrecker', 110, 21, 'lookout'], ['wrecker', 108, 15, 'wr1'], ['wrecker', 112, 17, 'wr2'], ['wrecker', 107, 17, 'wr3'], ['wrecker', 113, 11, 'wr4'], ['wrecker', 107, 11, 'wr5'],
  ['bosun', 112, 15, 'bosun'], ['carrow', 110, 9, 'carrow'],
  ['crab', 104, 22], ['crab', 116, 21], ['crab', 103, 10], ['crab', 118, 9], ['crab', 102, 17],
  ['gull', 106, 23], ['gull', 115, 8], ['gull', 102, 13], ['gull', 118, 16],
];

export function zoneOf(px, py = 0) {
  const H = px >= MW * TS ? houseAt(px, py) : null;
  if (H) return { id: 'h_' + H.id, house: H, x: H.x0 * TS, y: H.y0 * TS - 10, w: H.w * TS, h: H.h * TS + 10 };
  if (px >= ROCK.x0 * TS && py < (ROCK.y1 + 1) * TS) return { id: 'rock', x: ROCK.x0 * TS, y: ROCK.y0 * TS, w: (ROCK.x1 - ROCK.x0 + 1) * TS, h: (ROCK.y1 - ROCK.y0 + 1) * TS };
  return px >= CR.x0 * TS
    ? { id: 'crypt', x: CR.x0 * TS, y: CR.y0 * TS, w: (CR.x1 - CR.x0 + 1) * TS, h: (CR.y1 - CR.y0 + 1) * TS }
    : { id: 'main', x: 0, y: 0, w: MW * TS, h: ROWS * TS };
}
export function regionAt(px, py) {
  const tx = px / TS, ty = py / TS;
  const H = px >= MW * TS ? houseAt(px, py) : null;
  if (H) return 'h_' + H.id;
  if (px >= ROCK.x0 * TS && py < (ROCK.y1 + 1) * TS) return 'rock';
  if (px >= CR.x0 * TS) return 'crypt';
  if (inVillage(Math.floor(tx), Math.floor(ty))) return 'village';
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
    [GRASS]: ['#3d5137', '#364934', '#475e3c', '#2d3d2e'], [FOREST]: ['#2f3d2c', '#293527', '#374733', '#232d22'],
    [FEN]: ['#43503a', '#3a4636', '#4f5c40', '#333d30'], [DIRT]: ['#5e4d3c', '#54443a', '#6b5846', '#4a3c32'],
    [SAND]: ['#857a62', '#7a705a', '#91866c', '#6e6452'], [SEA]: ['#1f3644', '#1b303d', '#25404f', '#182a36'],
    [BOG]: ['#35453a', '#2f3e36', '#42543f', '#283530'], [DEEP]: ['#1c2a2e', '#18252a', '#223236', '#152024'],
    [PLANK]: ['#35453a', '#2f3e36', '#42543f', '#283530'], [STONE]: ['#55575e', '#4d4f56', '#606269', '#44464d'],
    [CRYPT]: ['#3a3b44', '#34353e', '#42434c', '#2c2d35'], [FLOOR]: ['#5a4838', '#524234', '#62503e', '#483a2e'], [VOID]: ['#07060a', '#07060a', '#07060a', '#07060a'],
  };
  for (const k in PALS) PALS[k] = PALS[k].map(rgb);
  const natural = (t) => t !== STONE && t !== PLANK && t !== VOID && t !== CRYPT && t !== FLOOR;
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
      if (t === GRASS && h1 > 0.9) { p(a, b, 1, 3, '#6a6a44'); p(a + 2, b + 1, 1, 2, '#5a5a3a'); p(a - 2, b + 1, 1, 2, '#74704a'); }
      if (t === GRASS && h1 > 0.6 && h1 < 0.66) { p(a, b, 2, 1, '#5c5e62'); p(a + 3, b + 2, 1, 1, '#4a4c50'); }
      if (t === GRASS && h2 > 0.93) { p(a - 2, b, 5, 3, '#33422f'); p(a - 1, b - 1, 3, 5, '#33422f'); }
      if (t === FOREST && h2 > 0.8) { p(a, b, 1, 1, '#4a3a22'); p(a + 3, b + 1, 1, 1, '#5a4426'); p(a - 2, b + 2, 1, 1, '#3e3220'); p(a + 1, b - 2, 1, 1, '#5a4426'); }
      if (t === FOREST && h3 > 0.9) { p(a - 3, b, 7, 1, '#1a221a'); p(a - 1, b + 1, 4, 1, '#1a221a'); }
      if (t === FEN && h2 > 0.9) { p(a - 2, b, 6, 2, '#222c2c'); p(a - 1, b - 1, 4, 4, '#222c2c'); p(a, b, 2, 1, '#3a4a4a'); }
      if (t === FOREST && h1 > 0.88) { p(a, b, 2, 1, '#6a4a3a'); p(a, b - 1, 2, 1, '#8a5a44'); p(a, b + 1, 1, 1, '#c8c0a8'); }
      if (t === FEN && h1 > 0.85) { p(a, b, 3, 1, '#28302a'); p(a + 1, b + 1, 2, 1, '#28302a'); }
    } else if (t === DIRT) {
      for (let k = 0; k < 3; k++) {
        const u = bx + 2 + Math.floor(hash(tx, ty, 60 + k) * 12), v = by + 2 + Math.floor(hash(tx, ty, 65 + k) * 12);
        p(u, v, 2, 1, '#74624e'); p(u, v + 1, 2, 1, '#44372e');
      }
      if (h1 > 0.7) { p(bx + 3, by + 5 + Math.floor(h2 * 6), 10, 1, '#3e332b'); p(bx + 5, by + 6 + Math.floor(h2 * 6), 6, 1, '#352b25'); }
      if (h3 > 0.92) { p(a, b, 4, 2, '#2e3438'); p(a + 1, b, 2, 1, '#4a545a'); }
    } else if (t === PLANK) {
      for (let k = 0; k < 4; k++) {
        const o = Math.round((hash(tx, ty, 70 + k) - 0.5) * 2);
        if (hash(tx, ty, 75 + k) < 0.08) continue;
        p(bx + o, by + k * 4, 16, 3, k % 2 ? '#5a4634' : '#64503c'); p(bx + o, by + k * 4 + 3, 16, 1, '#2a201c');
        p(bx + o + 1, by + k * 4, 1, 1, '#8a7860'); p(bx + o + 14, by + k * 4 + 1, 1, 1, '#2a201c');
      }
    } else if (t === FLOOR) {
      const dk = '#33261e';
      p(bx, by + 5, 16, 1, dk); p(bx, by + 11, 16, 1, dk); p(bx + (ty % 2 ? 4 : 11), by, 1, 5, dk); p(bx + (tx % 2 ? 9 : 2), by + 6, 1, 5, dk); p(bx + 13, by + 12, 1, 4, dk);
      if (h1 < 0.25) p(a, b, 2, 1, '#8a7a4a'); if (h2 > 0.85) p(a, b, 3, 1, '#6e5a44');
    } else if (t === STONE || t === CRYPT) {
      const dk = t === STONE ? '#3a3c43' : '#24252c';
      p(bx, by, 16, 1, dk); p(bx, by + 8, 16, 1, dk); p(bx + 4, by, 1, 8, dk); p(bx + 12, by + 8, 1, 8, dk);
      if (h1 < 0.3) { p(a, b, 3, 1, dk); p(a + 2, b + 1, 2, 1, dk); }
      if (t === STONE && h1 > 0.75) p(a, b, 3, 2, '#44563e');
    } else if (t === SAND) { if (h1 < 0.3) p(a, b, 2, 1, '#5e5648'); if (h1 > 0.9) { p(a, b, 3, 1, '#2e3a34'); p(a + 1, b + 1, 3, 1, '#3a4a40'); } if (h2 > 0.95) { p(a, b, 2, 2, '#c8c0a8'); p(a, b, 1, 1, '#8a8478'); } }
  }
  return c;
}
