// The High Valley: one open map under the glacier, and - tucked away in the void to the east -
// everything that lies under a roof or under the ground.
//
//   north    the Firn (glacier), snow, the two alps, the western pass the avalanche came down
//   west     Ruesteli, a walled village in the meadows
//   centre   the Bannwald, the old forest nobody may fell
//   south    the Stillsee and the abbey of Saint Joder
//   east     the river Kalte, Kaltbruck behind its walls, the Hochstadt above it, the silver mine beyond

import { canvas, hash, vnoise, rgb } from './art.js';

export const TS = 16, COLS = 300, ROWS = 152, MW = 208;
export const GRASS = 0, DIRT = 1, SAND = 2, SEA = 3, BOG = 4, DEEP = 5, MEADOW = 6, STONE = 7, PLANK = 8, VOID = 9, FOREST = 10, CRYPT = 11, FLOOR = 12,
  SNOW = 13, ICE = 14, SCREE = 15, CLIFF = 16, COBBLE = 17, SUMMER = 18, MINE = 19;

const tiles = new Uint8Array(COLS * ROWS).fill(VOID);
const solidM = new Uint8Array(COLS * ROWS);
const reserved = new Uint8Array(COLS * ROWS);
const idx = (x, y) => y * COLS + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const tileAt = (x, y) => (inb(x, y) ? tiles[idx(x, y)] : VOID);
export function solid(x, y) {
  if (!inb(x, y)) return true;
  const t = tiles[idx(x, y)];
  return solidM[idx(x, y)] === 1 || t === SEA || t === DEEP || t === VOID || t === CLIFF;
}
export const setSolid = (x, y, v) => { solidM[idx(x, y)] = v ? 1 : 0; };
const setT = (x, y, t) => { if (inb(x, y)) tiles[idx(x, y)] = t; };
const reserve = (x, y) => { if (inb(x, y)) reserved[idx(x, y)] = 1; };

export const props = [];   // static scenery: { k, x, y }  (y = base line for sorting)
export const lights = [];  // static lights: { x, y, r, cold?, night? }
// round obstacles (trunks, boulders): you slide around these instead of bumping into a whole tile
export const rounds = new Map();   // tile index -> [{ x, y, r }]
const radiusOf = (k) => (k.startsWith('bigrock') || k === 'icerock' ? 7 : k.startsWith('pine') || k.startsWith('snowpine') || k.startsWith('dead') || k === 'hanged' || k.startsWith('stump') ? 3.5 : 4.5);
const round = (k, tx, ty, j) => {
  const p = prop(k, tx, ty, { ...j, solid: false }), c = { x: p.x, y: p.y - 3, r: radiusOf(k) };
  const key = Math.floor(c.x / TS) + Math.floor(c.y / TS) * COLS;
  if (!rounds.has(key)) rounds.set(key, []);
  rounds.get(key).push(c);
};
export const roundsNear = (x, y) => { const out = [], tx = Math.floor(x / TS), ty = Math.floor(y / TS);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const l = rounds.get(tx + i + (ty + j) * COLS); if (l) out.push(...l); }
  return out; };
const prop = (k, tx, ty, o = {}) => {
  const p = { k, x: tx * TS + 8 + (o.dx || 0), y: ty * TS + 15 + (o.dy || 0), ...o };
  props.push(p);
  if (o.solid !== false) { setSolid(Math.floor(tx), Math.floor(ty), 1); }
  reserve(Math.floor(tx), Math.floor(ty));
  return p;
};
const deco = (k, tx, ty, o = {}) => { props.push({ k, x: tx * TS + 8 + (o.dx || 0), y: ty * TS + 15 + (o.dy || 0) }); reserve(Math.floor(tx), Math.floor(ty)); };
const torch = (tx, ty, r = 34) => { props.push({ k: 'torch', x: tx * TS + 8, y: ty * TS + 6 }); lights.push({ x: tx * TS + 8, y: ty * TS - 8, r }); reserve(tx, ty); };

// named places (tile coordinates)
export const PL = {
  // the avalanche cone under the western pass
  start: [24, 52], strongbox: [20, 49], cairn: [27, 50],
  urs: [34, 58], fireU: [32, 57], rack: [36, 58],
  // the two alps
  lowhut: [41, 44], lowbell: [45, 46], fireL: [38, 47], uphut: [58, 26], fireUp: [55, 29], drift: [50, 37],
  // Ruesteli
  wendel: [28, 75], aloys: [39, 70], regula: [35, 71], anvil: [36, 71], vfire: [39, 77], vreni: [41, 72], zilla: [38, 81], board: [32, 73],
  babette: [33, 72], koebi: [32, 73], toni: [44, 79], melk: [41, 77], gritli: [34, 76], jost: [45, 75], breach: [42, 82], cage: [27, 77],
  // the Bannwald
  marei: [92, 60], mfire: [89, 61], cauldron: [88.4, 61.4], greymaw: [112, 52], hollow: [78, 92], stash: [70, 50], shrine: [84, 76], kohler: [66, 108], kfire: [64, 109],
  battle: [38, 118], hermit: [16, 104], hfire: [18, 105],
  // the river, the Devil's Bridge and the toll
  bridge: [132, 70], steer: [126, 69], tfire: [124, 67], tchest: [122, 70], ford: [124, 116],
  // the Sust, where the pack trains rest
  sust: [122, 92], madlen: [120, 93], gian: [125, 95], sfire: [123, 96], schest: [118, 90], rackS: [127, 93],
  // the abbey of Saint Joder on the Stillsee
  abbey: [96, 112], ida: [94, 113], notker: [100, 112], beat: [97, 115], afire: [93, 116], door: [96, 107], hatch: [101, 107], acauldron: [101.4, 114.4], islet: [84, 128],
  cryptIn: [224, 117], sarc: [224, 108], wight: [224, 111], cryptChest: [233, 116],
  // Kaltbruck and the Hochstadt
  tgate: [141, 100], ruodi: [139, 99], square: [160, 102], balz: [156, 98], sabine: [168, 98], dietrich: [152, 106], hans: [147, 110], tfount: [160, 104], tboard: [146, 99],
  tanvil: [151, 107], tcauldron: [169.4, 100.4], grate: [170, 116], hgate: [164, 91], hguard: [163, 93], vogt: [164, 82], elsbeth: [172, 86], niklaus: [156, 86], hfount: [164, 86], gallows: [190, 104],
  // the Knappen and the mine
  camp: [168, 46], hartmann: [166, 47], ilse: [171, 47], fridli: [164, 44], kanvil: [172, 47], kfireN: [168, 49], mouth: [172, 41],
  mineIn: [236, 33], overseer: [236, 8], mchest: [220, 16], breakin: [252, 16],
  // the Firn, and what is under it
  firngate: [104, 36], firnmouth: [104, 31], firnIn: [236, 67], maid: [249, 51], faces: [222, 53], firnDown: [236, 44],
  alpIn: [234, 99], senn: [234, 80], alpfire: [230, 90],
  tower: [150, 62], cross: [60, 74], farm: [162, 128], pit: [178, 134],
};
export const VILLAGE = { x0: 30, y0: 66, x1: 48, y1: 82 };
export const TOWN = { x0: 142, y0: 92, x1: 184, y1: 116 };
export const HOCH = { x0: 150, y0: 78, x1: 178, y1: 91 };
export const STATUES = [
  { kind: 'maiden', t: [100, 111], b: [99, 112] }, { kind: 'knight', t: [92, 117], b: [93, 116] },
  { kind: 'king', t: [100, 117], b: [99, 116] }, { kind: 'fool', t: [92, 111], b: [93, 112] },
];
export const FLOWERS = [[80, 124], [112, 126], [98, 121]];
// zones tucked into the void: [id, x0, y0, x1, y1]
export const CR = { x0: 214, y0: 106, x1: 235, y1: 119 };
const ZR = { mine: [214, 2, 258, 36], firn: [214, 40, 258, 70], alp: [214, 74, 254, 102], crypt: [CR.x0, CR.y0, CR.x1, CR.y1] };

// ---------------------------------------------------------------- terrain
const lakeD = (x, y) => Math.hypot((x - 96) / 23, (y - 132) / 10.5) + (vnoise(x / 5, y / 5, 11) - 0.5) * 0.3;
const firnD = (x, y) => Math.hypot((x - 105) / 20, (y - 21) / 13) + (vnoise(x / 4, y / 4, 12) - 0.5) * 0.22;
const upD = (x, y) => Math.hypot(x - 58, y - 27);
for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < MW; tx++) {
  const n = vnoise(tx / 9, ty / 9, 1), n2 = vnoise(tx / 4, ty / 4, 2), n3 = vnoise(tx / 7, ty / 7, 5);
  let t = GRASS;
  const wood = (tx > 56 + n * 8 && tx < 122 - n2 * 6 && ty > 42 + n2 * 5 && ty < 106 - n * 6) || (n3 > 0.64 && ty > 86 && tx < 60) || (n3 > 0.7 && tx > 140 && ty > 118);
  if (wood) t = FOREST;
  if (ty < 42 + n * 7) t = n2 < 0.36 ? MEADOW : SCREE;
  if (ty < 31 + n * 8) t = n2 > 0.66 ? SCREE : SNOW;
  // the eastern heights, where the silver is
  if (tx > 138 && ty < 76 - (tx - 138) * 0.12 + n * 6) t = ty < 30 + n * 8 ? SNOW : vnoise(tx / 6, ty / 6, 7) > 0.68 ? CLIFF : SCREE;
  if (tx > 186 && ty > 60) t = n3 > 0.5 ? FOREST : GRASS;
  // farmland below the town
  if (tx > 146 && tx < 198 && ty > 119 && ty < 144 && n3 < 0.62) t = (tx + Math.floor(ty / 4)) % 9 < 4 ? MEADOW : GRASS;
  const fd = firnD(tx, ty);
  if (fd < 1) t = ICE; else if (fd < 1.13 && Math.hypot(tx - 104, ty - 35) > 1.6) t = CLIFF;
  const ud = upD(tx, ty) + (n2 - 0.5) * 1.5;
  if (ud > 10.5 && ud < 13 && Math.hypot(tx - 50, ty - 37) > 1.6 && fd > 1.13) t = CLIFF;
  const ld = lakeD(tx, ty);
  if (ld < 1) t = SEA; else if (ld < 1.16) t = SAND;
  if (ty < 8 + n * 5 || tx < 3.5 + n * 3 || tx > 201 + n * 4 || ty > 146 + n * 3) t = CLIFF;
  setT(tx, ty, t);
}

function line(a, b, fn) {
  const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2 + 1;
  for (let i = 0; i <= n; i++) fn(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n));
}
function road(pts, w = 0, type = DIRT) {
  for (let i = 0; i < pts.length - 1; i++) line(pts[i], pts[i + 1], (x, y) => {
    for (let ox = 0; ox <= w; ox++) for (let oy = 0; oy <= w; oy++) {
      const t = tileAt(x + ox, y + oy);
      if (t === VOID || t === STONE || t === COBBLE) continue;
      if (t === SEA) setT(x + ox, y + oy, PLANK);
      else if (t === ICE || t === SNOW) setT(x + ox, y + oy, t === ICE ? ICE : SNOW);
      else setT(x + ox, y + oy, type);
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
const fill = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { setT(x, y, t); reserve(x, y); } };

// the Kalte: out from under the ice, through the gorge, past the town, into the lake
const RIVER = [[104, 37], [112, 44], [124, 52], [131, 62], [133, 78], [136, 96], [137, 108], [128, 116], [114, 122]];
for (let i = 0; i < RIVER.length - 1; i++) line(RIVER[i], RIVER[i + 1], (x, y) => { for (let ox = -1; ox <= 1; ox++) for (let oy = 0; oy <= 1; oy++) { setT(x + ox, y + oy, SEA); reserve(x + ox, y + oy); } });
for (const [x, y] of RIVER) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (tileAt(x + i, y + j) === FOREST && hash(x + i, y + j, 3) < 0.6) setT(x + i, y + j, GRASS);
// the ford below the town: cold, slow, and nobody's toll
for (let y = 114; y <= 119; y++) for (let x = 121; x <= 127; x++) if (tileAt(x, y) === SEA) setT(x, y, BOG);

// roads and trails
road([[24, 52], [28, 56], [30, 62], [29, 70], [29, 74]], 1);                          // from the avalanche down to Ruesteli
road([[30, 62], [34, 54], [38, 49], [41, 46]]);                                       // up to the lower alp
road([[43, 43], [47, 40], [50, 37], [54, 32], [57, 29]]);                             // and on, to the upper alp
road([[49, 74], [58, 75], [70, 78], [84, 78], [100, 84], [112, 90], [122, 94], [130, 99], [141, 100]], 1);   // the valley road: village - Bannwald - Sust - town
road([[84, 78], [88, 68], [91, 62]]);                                                 // to the root-wife
road([[100, 84], [98, 98], [96, 106]]);                                               // to the abbey
road([[112, 90], [118, 80], [126, 72], [130, 70], [136, 70], [142, 64], [152, 55], [162, 49], [168, 47]], 1);   // the Devil's Bridge and the mine road
road([[126, 72], [122, 62], [114, 54]]);                                              // into the black wood
road([[142, 64], [148, 62]]);                                                         // the broken tower
road([[122, 94], [124, 106], [124, 114], [126, 120], [140, 124], [160, 126]]);        // the ford and the farms
road([[29, 76], [24, 88], [18, 100], [17, 104]]);                                     // the hermit
road([[24, 88], [32, 106], [38, 116]]);                                               // the old battlefield
road([[58, 75], [62, 92], [65, 106]]);                                                // the charcoal burners
road([[104, 47], [104, 40], [104, 36]]);                                              // the last path, to the Firn
road([[92, 58], [98, 50], [104, 47]]);
road([[184, 104], [190, 104]]); road([[160, 126], [176, 132]]);
road([[84, 122], [84, 126]]);                                                         // a jetty out to the islet
// the bridges are stone
for (const [x0, x1, y] of [[129, 136, 70], [129, 136, 71], [133, 141, 100], [133, 141, 101]]) for (let x = x0; x <= x1; x++) { if (tileAt(x, y) === PLANK || tileAt(x, y) === SEA || tileAt(x, y) === DIRT) setT(x, y, STONE); reserve(x, y); }

// ---------------------------------------------------------------- where it began: the avalanche
clearing(22, 47, 5.5, SNOW);
for (const [x, y, k, o] of [[19, 45, 'bigrock'], [25, 44, 'dead'], [17, 48, 'rock'], [23, 46, 'cart', { dx: 6 }], [26, 48, 'crate'], [21, 44, 'deadf'], [18, 51, 'log', { solid: false }]]) prop(k, x, y, o || {});
deco('carcass', 22, 49); deco('bones', 25, 50, { dx: 4 }); deco('blood', 24, 47); prop('grave1', 27, 50);
// the hunter
clearing(33, 57, 3); prop('tent', 35, 55, { dx: 4 }); prop('rack', 36, 58);
// the lower alp: a hut, a fold, a bell on a post
clearing(41, 45, 7.5, MEADOW);
// the upper alp, in its ring of rock
clearing(58, 27, 8.5, MEADOW); clearing(50, 37, 2.2, SNOW);
function building(k, tx, ty, w, h, sw) {
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) { setSolid(x, y, 1); reserve(x, y); }
  const p = { k, x: (tx + w / 2) * TS, y: (ty + h) * TS - 2 };
  props.push(p);
  lights.push({ x: p.x + sw / 2 - 12, y: p.y - 11, r: 22, night: true, win: { x: p.x + sw / 2 - 15, y: p.y - 14 } });
}
building('hut', 40, 42, 3, 2, 46); prop('bellpost', 45, 46); prop('hay', 37, 43, { dy: -2 }); prop('crate', 44, 43);
for (let x = 35; x <= 39; x++) if (x !== 37) prop('fence', x, 49, { solid: true });
building('hut', 57, 24, 3, 2, 46); prop('hay', 61, 25); prop('bellpost', 54, 27); deco('bones', 60, 30); prop('bigrock', 63, 29);

// ---------------------------------------------------------------- Ruesteli
const V = VILLAGE;
const VB = [[36, 63, 42, 65], [33, 83, 39, 85]];
export const inVillage = (x, y) => {
  if (VB.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)) return true;
  if (x < V.x0 || x > V.x1 || y < V.y0 || y > V.y1) return false;
  return Math.min(x - V.x0, V.x1 - x) + Math.min(y - V.y0, V.y1 - y) >= 3;
};
// gates: every way in that has to be earned. The story says when each one opens.
export const DOORS = [
  { id: 'village', spr: 'gate', tiles: [[30, 73], [30, 74], [48, 73], [48, 74]] },
  { id: 'town', spr: 'tgate', tiles: [[142, 100], [142, 101]] },
  { id: 'hoch', spr: 'tgate', tiles: [[164, 92], [165, 92]] },
  { id: 'grate', spr: 'grate', tiles: [[170, 116]] },
  { id: 'toll', spr: 'gate', tiles: [[133, 70], [133, 71]] },
  { id: 'drift', spr: 'drift', tiles: [[49, 36], [50, 36], [51, 36], [52, 36], [49, 37], [50, 37], [51, 37], [52, 37]] },
  { id: 'firn', spr: 'icewall', tiles: [[103, 36], [104, 36], [105, 36]] },
  { id: 'breach', tiles: [[42, 82]] },
];
const isDoor = (x, y) => DOORS.some((d) => d.tiles.some(([a, b]) => a === x && b === y));
for (let y = V.y0 - 4; y <= V.y1 + 4; y++) for (let x = V.x0; x <= V.x1; x++) {
  if (!inVillage(x, y)) continue;
  reserve(x, y);
  let edge = false;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!inVillage(x + dx, y + dy)) edge = true;
  setT(x, y, !edge && (y === 73 || y === 74 || Math.hypot(x - 39, y - 75) < 3.4 + hash(x, y, 4)) ? DIRT : GRASS);
  if (!edge) continue;
  if (isDoor(x, y) && !(x === PL.breach[0] && y === PL.breach[1])) { setT(x, y, DIRT); continue; }
  if (x === PL.breach[0] && y === PL.breach[1]) { props.push({ k: 'thicket', x: x * TS + 8, y: y * TS + 20 }); continue; }
  prop('pal', x, y);
}
for (const [gx, gy] of [[30, 72], [30, 75], [48, 72], [48, 75]]) { const out = gx === 30 ? -1 : 1; torch(gx + out, gy, 40); }
building('hall', 37, 67, 4, 2, 66);
building('hut', 32, 68, 3, 2, 46); building('hut', 43, 68, 3, 2, 46);
building('hut', 32, 78, 3, 2, 46); building('hut', 44, 78, 3, 2, 46);
prop('anvil', 36, 71, { dy: -3 }); prop('well', 36, 77); prop('crate', 45, 71); prop('crate', 33, 75, { dy: -4 });
prop('stall', 41, 71, { dx: 8 }); setSolid(42, 71, 1); prop('barrel', 40, 71, { dy: -2 }); prop('barrel', 43, 71, { dx: 3 });
prop('cart', 36, 80, { dx: 8 }); setSolid(37, 80, 1); prop('hay', 35, 81, { dx: -4, dy: -2 }); prop('hay', 46, 77, { dx: -4 });
prop('board', 32, 72, { dy: -2 }); prop('shrine', 40, 80); prop('coop', 46, 81, { dy: -3 });
deco('banner', 31, 72, { dx: 5 }); deco('banner', 31, 75, { dx: 5 }); deco('banner', 47, 72, { dx: -5 }); deco('banner', 47, 75, { dx: -5 });
deco('laundry', 35, 69, { dx: 8, dy: -4 }); deco('laundry', 42, 69, { dx: -6, dy: -2 }); deco('log', 42, 76); deco('stump', 37, 76, { dx: 6 });
prop('barrel', 31, 67, { dx: 2 }); prop('crate', 47, 67); prop('barrel', 46, 67, { dy: 3 }); prop('crate', 31, 81);
for (const [tx, ty] of [[38, 72], [43, 76], [34, 73]]) torch(tx, ty);
prop('hay', 38, 64, { dy: -2 }); prop('barrel', 41, 64, { dy: -2 }); prop('coop', 40, 64, { dy: -2 });
prop('grave0', 35, 84); prop('grave1', 37, 84); deco('bones', 36, 84);
prop('cage', 27, 77, { dy: -1 });
export const HENS = [[45, 80], [44, 81], [46, 79], [33, 80], [154, 110], [156, 111], [163, 129], [165, 130]];

// ---------------------------------------------------------------- walls of stone: Kaltbruck, the Hochstadt, the abbey
function walls(x0, y0, x1, y1, gaps = [], k = 'twall') {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (x !== x0 && x !== x1 && y !== y0 && y !== y1) continue;
    if (isDoor(x, y) || gaps.some(([a, b]) => a === x && b === y)) { reserve(x, y); continue; }
    if (solidM[idx(x, y)]) continue;
    prop(hash(x, y, 66) < 0.06 ? 'wallBroken' : k, x, y);
  }
}
const T = TOWN, HQ = HOCH;
fill(T.x0, T.y0, T.x1, T.y1, COBBLE); fill(HQ.x0, HQ.y0, HQ.x1, HQ.y1, STONE);
for (let y = T.y0 + 1; y < T.y1; y++) for (let x = T.x0 + 1; x < T.x1; x++) if (vnoise(x / 5, y / 5, 31) > 0.66 && Math.abs(y - 100.5) > 2 && Math.abs(x - 164.5) > 2) setT(x, y, DIRT);
fill(158, 100, 163, 105, STONE);
walls(T.x0, T.y0, T.x1, T.y1, [[HQ.x0, 92], [HQ.x1, 92]]);
walls(HQ.x0, HQ.y0, HQ.x1, HQ.y1 + 1, []);
// rock shoulders either side of the town: the only road to the heights is the Devil's Bridge
for (const [x0, x1, y0, y1] of [[135, 149, 87, 90], [179, 207, 83, 86]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (tileAt(x, y) !== SEA) { setT(x, y, CLIFF); reserve(x, y); }
for (const [x, y] of [[142, 92], [184, 92], [142, 116], [184, 116], [150, 78], [178, 78]]) { props.push({ k: 'tower', x: x * TS + 8, y: y * TS + 17 }); }
torch(141, 99, 40); torch(141, 102, 40); torch(163, 93, 36); torch(166, 93, 36);
// the lower town: crooked, crowded, and smelling of mules
const TH = [];   // [id, tx, ty] of every door in town, filled as the houses go up
function thouse(k, tx, ty, w = 3) { building(k, tx, ty, w, 2, w === 4 ? 66 : 46); TH.push([tx + (w >> 1), ty + 2]); }
thouse('thouse', 146, 94); thouse('thouse', 151, 94); thouse('inn', 155, 95, 4); thouse('thouse', 167, 94); thouse('thouse', 172, 94); thouse('thouse', 178, 95);
thouse('thouse', 145, 104); thouse('thouse', 150, 103); thouse('thouse', 168, 104); thouse('hut', 174, 104); thouse('thouse', 179, 103);
thouse('hut', 146, 111); thouse('thouse', 152, 111); thouse('hut', 166, 111); thouse('thouse', 175, 111); thouse('hut', 180, 110);
prop('well', 160, 104, { dx: 8 }); setSolid(161, 104, 1); prop('stall', 157, 106, { dx: 8 }); setSolid(158, 106, 1); prop('stall', 162, 107, { dx: 8 }); setSolid(163, 107, 1);
prop('board', 146, 98, { dy: -2 }); prop('anvil', 151, 107, { dy: -3 }); prop('cauldron', 169, 100, { dy: -8, solid: false }); prop('cart', 148, 100, { dx: 8, dy: -8 });
for (const [x, y, k] of [[144, 97, 'barrel'], [144, 98, 'crate'], [154, 100, 'barrel'], [165, 99, 'crate'], [172, 100, 'barrel'], [182, 99, 'crate'], [181, 107, 'barrel'], [149, 109, 'hay'], [171, 108, 'crate'], [160, 113, 'barrel'], [161, 113, 'barrel'], [177, 114, 'hay'], [155, 108, 'coop'], [183, 113, 'crate']]) prop(k, x, y, { dy: -2 });
for (const [x, y] of [[153, 99], [158, 99], [167, 102], [176, 101], [147, 108], [164, 110], [173, 109], [156, 114]]) torch(x, y);
deco('laundry', 148, 96, { dx: 8 }); deco('laundry', 176, 107, { dx: 4 }); deco('banner', 143, 99, { dx: 4 }); deco('banner', 143, 102, { dx: 4 }); prop('gibbet', 190, 104);
// the Hochstadt: swept stone, tall houses, a fountain nobody drinks from
thouse('hall', 162, 79, 4); thouse('manor', 153, 80); thouse('manor', 172, 80); thouse('manor', 154, 86); thouse('manor', 173, 86);
prop('well', 164, 86, { dx: 8 }); setSolid(165, 86, 1); deco('banner', 161, 82, { dx: 4 }); deco('banner', 167, 82, { dx: -4 }); deco('banner', 163, 90, { dx: 2 }); deco('banner', 166, 90, { dx: -2 });
for (const [x, y] of [[158, 84], [170, 84], [160, 89], [169, 89]]) torch(x, y);
for (const [x, y] of [[152, 84], [176, 84], [158, 80], [170, 80]]) prop('statue0', x, y);

// the abbey: a walled yard on the lake, a chapel with its belfry, four stone mourners
const [AX, AY] = PL.abbey;
for (let y = AY - 7; y <= AY + 7; y++) for (let x = AX - 8; x <= AX + 8; x++) { if (tileAt(x, y) === SEA || tileAt(x, y) === SAND || Math.abs(x - AX) <= 7 && Math.abs(y - AY) <= 6) { setT(x, y, Math.abs(x - AX) <= 7 && Math.abs(y - AY) <= 6 ? STONE : tileAt(x, y)); } reserve(x, y); }
walls(AX - 7, AY - 6, AX + 7, AY + 6, [[AX, AY - 6], [AX + 1, AY - 6], [AX - 1, AY - 6], [AX - 7, AY + 1], [AX - 7, AY + 2]], 'wall');
for (let x = AX - 3; x <= AX + 3; x++) if (x !== AX - 2 && x !== AX) prop(x === AX + 2 ? 'wallBroken' : 'wall', x, AY - 6);
prop('belfry', AX - 2, AY - 6, { dx: 2 }); setSolid(AX - 1, AY - 6, 1); setSolid(AX, AY - 6, 1); setSolid(AX, AY - 5, 1);
for (const s of STATUES) { setSolid(s.t[0], s.t[1], 1); setSolid(s.b[0], s.b[1], 1); reserve(s.t[0], s.t[1]); reserve(s.b[0], s.b[1]); }
building('hut', 90, 107, 3, 2, 46); building('hut', 99, 107, 3, 2, 46);
prop('cauldron', 101, 114, { dy: -8, solid: false }); prop('grave0', 91, 115); prop('grave1', 91, 113); prop('shrine', 102, 116); prop('barrel', 103, 110); prop('hay', 90, 110);
for (const [x, y] of FLOWERS) clearing(x, y, 1.5, SAND);
clearing(84, 128, 2.2, SAND); road([[92, 122], [88, 126], [85, 128]], 0, SAND);

// the Sust: one long roof, a yard of mules, the only law on the road
clearing(122, 93, 6, DIRT);
building('hall', 119, 89, 4, 2, 66); prop('tent', 126, 90); prop('cart', 117, 95, { dx: 8 }); setSolid(118, 95, 1); prop('cart', 126, 97); setSolid(127, 97, 1);
prop('rack', 127, 93); for (const [x, y, k] of [[124, 91, 'barrel'], [125, 91, 'crate'], [116, 92, 'hay'], [128, 95, 'crate'], [119, 97, 'barrel']]) prop(k, x, y, { dy: -2 });
torch(121, 92, 38); torch(125, 96, 38); prop('mule', 120, 96, { solid: false }); prop('mule', 123, 98, { solid: false, dx: 4 }); prop('sign', 130, 97);

// the Knappen: a camp of stone huts at the mouth of the mountain
clearing(168, 46, 6.5, SCREE);
building('hut', 164, 42, 3, 2, 46); building('hall', 168, 41, 4, 2, 66); prop('minemouth', 173, 41, { dx: 0 }); setSolid(174, 41, 0);
prop('anvil', 172, 47, { dy: -3 }); for (const [x, y, k] of [[163, 47, 'crate'], [165, 49, 'barrel'], [171, 50, 'crate'], [174, 45, 'barrel'], [162, 45, 'log']]) prop(k, x, y, { dy: -2 });
torch(170, 44, 40); torch(175, 42, 36); prop('cart', 166, 51); setSolid(167, 51, 1);

// the toll at the Devil's Bridge
clearing(125, 68, 3.4, DIRT);
prop('tent', 123, 65); prop('tent', 127, 66, { dx: 4 }); prop('skullpike', 127, 69, { solid: false }); prop('skullpike', 127, 72, { solid: false }); prop('crate', 121, 68); prop('barrel', 122, 66);
deco('bones', 124, 71); deco('blood', 126, 70); prop('sign', 120, 73); prop('cross', 137, 69, { solid: false });
lights.push({ x: 124 * TS + 8, y: 67 * TS, r: 44 });

// the Bannwald, and the rest of a hard country
clearing(91, 61, 4, GRASS);
building('hut', 91, 57, 3, 2, 46); prop('cauldron', 88, 61, { dy: -8 }); prop('skullpike', 94, 62, { solid: false });
clearing(112, 52, 3.5, FOREST); deco('carcass', 111, 51); deco('bones', 113, 53); deco('blood', 112, 51); prop('bigrock', 114, 50); prop('bigrock', 110, 50, { dx: -4 });
clearing(78, 92, 3, FOREST); deco('bones', 77, 91); deco('bones', 80, 93); prop('hanged', 76, 90);
clearing(70, 50, 1.6, FOREST); prop('shrine', 84, 75); prop('cross', 60, 73, { solid: false }); prop('cross', 108, 87, { solid: false });
clearing(65, 108, 3.4, DIRT); prop('kiln', 67, 106); prop('kiln', 63, 106, { dx: -4 }); prop('tent', 68, 110); prop('log', 62, 110, { solid: false }); prop('crate', 66, 111);
clearing(17, 104, 2.6, GRASS); prop('tent', 15, 102); prop('shrine', 19, 102);
clearing(38, 118, 6, GRASS); for (const [x, y, v] of [[35, 115, 0], [38, 114, 1], [41, 116, 0], [36, 119, 1], [40, 120, 0], [43, 119, 1], [34, 121, 0], [38, 122, 1]]) prop('grave' + v, x, y);
deco('bones', 37, 117); deco('bones', 42, 121); prop('skullpike', 39, 117, { solid: false });
clearing(150, 61, 2.6, SCREE); prop('ruin', 150, 60); setSolid(149, 60, 1); setSolid(151, 60, 1); deco('bones', 152, 62);
// farms below the town
building('hut', 161, 126, 3, 2, 46); building('hut', 168, 130, 3, 2, 46); prop('hay', 165, 127); prop('hay', 166, 128, { dx: 4 }); prop('cart', 158, 129); setSolid(159, 129, 1); prop('well', 164, 131);
for (let x = 156; x <= 172; x += 2) if (x !== 164) prop('fence', x, 134, { solid: true });
clearing(178, 134, 2.5, DIRT); deco('bones', 177, 133); deco('bones', 179, 135); deco('carcass', 178, 134); prop('cross', 180, 132, { solid: false });
// gibbets and wayside things
prop('gibbet', 131, 97, { dy: -2 }); prop('hanged', 106, 78); deco('carcass', 72, 80); deco('blood', 73, 80); prop('sign', 57, 76); prop('sign', 113, 89); prop('sign', 31, 62);

// ---------------------------------------------------------------- under the ground
function cave(id, floor) { const [x0, y0, x1, y1] = ZR[id]; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { setT(x, y, VOID); reserve(x, y); } return (a, b, c, d, t = floor) => fill(a, b, c, d, t); }
// the silver mine: a hall, two galleries, and the place where the pick went through into something cold
let dig = cave('mine', MINE);
dig(229, 26, 243, 34); dig(235, 18, 237, 26); dig(222, 19, 250, 21); dig(216, 12, 227, 24); dig(246, 10, 256, 23, MINE); dig(250, 12, 256, 18, ICE);
dig(235, 12, 237, 19); dig(229, 3, 243, 12);
for (const [x, y] of [[231, 28], [241, 28], [218, 14], [225, 22], [231, 5], [241, 5], [248, 21]]) { prop('brazier', x, y); lights.push({ x: x * TS + 8, y: y * TS + 4, r: 46, flame: true }); }
for (const [x, y, k] of [[230, 32, 'crate'], [242, 31, 'barrel'], [217, 20, 'cart'], [224, 13, 'crate'], [247, 12, 'icerock'], [255, 20, 'icerock'], [233, 9, 'pillar'], [239, 9, 'pillar'], [220, 23, 'rock'], [249, 22, 'rock']]) prop(k, x, y);
for (let x = 230; x <= 242; x++) props.push({ k: 'wall', x: x * TS + 8, y: 2 * TS + 17 });
lights.push({ x: 253 * TS, y: 15 * TS, r: 50, cold: true });
// the Firn: ice all the way down
dig = cave('firn', ICE);
dig(229, 60, 243, 68); dig(235, 54, 237, 60); dig(218, 52, 252, 55); dig(216, 46, 228, 58); dig(244, 44, 256, 58); dig(230, 42, 242, 50); dig(235, 50, 237, 53);
for (const [x, y, k] of [[231, 62, 'icerock'], [241, 66, 'icerock'], [217, 47, 'frozen'], [221, 46, 'frozen'], [225, 47, 'frozen'], [217, 57, 'frozen'], [227, 57, 'frozen'], [246, 45, 'icerock'], [255, 57, 'icerock'], [250, 46, 'churn'], [231, 43, 'frozen'], [241, 43, 'frozen']]) prop(k, x, y);
for (const [x, y] of [[233, 61], [239, 61], [219, 50], [246, 50], [254, 50], [233, 46], [239, 46]]) lights.push({ x: x * TS + 8, y: y * TS, r: 44, cold: true });
// the Fair Alp: a summer that was never allowed to end
dig = cave('alp', SUMMER);
dig(216, 76, 252, 100);
building('hall', 232, 77, 4, 2, 66); prop('bellpost', 228, 82); prop('bellpost', 240, 82); prop('hay', 220, 80); prop('hay', 246, 84); prop('churn', 238, 80); prop('well', 224, 92);
for (let x = 218; x <= 250; x += 2) if (Math.abs(x - 234) > 3) prop('fence', x, 96, { solid: true });
for (const [x, y] of [[219, 86], [226, 78], [244, 78], [248, 92], [221, 94], [242, 90]]) round(hash(x, y, 1) < 0.5 ? 'oak' : 'oak1', x, y, {});
for (const [x, y] of [[222, 84], [230, 88], [238, 92], [246, 88], [226, 96], [243, 97]]) deco('flowers', x, y);
lights.push({ x: 234 * TS, y: 86 * TS, r: 160 }, { x: 222 * TS, y: 90 * TS, r: 120 }, { x: 246 * TS, y: 90 * TS, r: 120 });
// the crypt under the abbey
for (let y = CR.y0; y <= CR.y1; y++) for (let x = CR.x0; x <= CR.x1; x++) {
  const edge = x === CR.x0 || x === CR.x1 || y === CR.y0 || y === CR.y1;
  setT(x, y, edge ? VOID : CRYPT); reserve(x, y);
}
for (let x = CR.x0 + 1; x < CR.x1; x++) props.push({ k: 'wall', x: x * TS + 8, y: CR.y0 * TS + 17 });
for (const [x, y] of [[218, 111], [230, 111], [218, 115], [230, 115]]) prop('pillar', x, y);
prop('sarcophagus', 224, 108, { dx: 8 }); setSolid(225, 108, 1);
for (const [x, y] of [[221, 109], [228, 109], [217, 117], [232, 113]]) { prop('brazier', x, y); lights.push({ x: x * TS + 8, y: y * TS + 4, r: 46, cold: true, flame: true }); }

// ---------------------------------------------------------------- behind the doors
// The rooms sit out in the void, like the caves. Every house belongs to someone.
export const HOUSES = {};
let hn = 0;
function house(id, name, owner, w, h, out, extras = []) {
  const ox = 262 + (hn % 3) * 13, oy = 2 + Math.floor(hn / 3) * 9; hn++;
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
  H.spots = { bed: L(2, 1), bedAt: L(1, 1), hearth: L(hx, 2), table: L(big ? 6 : 5, 4), mid: L(big ? 4 : 3, 3), far: L(big ? 9 : 6, 3) };
  if (!big) { put('ibed', 7, 2, { dy: -3 }); setSolid(ox + 7, oy + 1, 1); H.spots.bed2 = L(6, 2); H.spots.bed2At = L(7, 1); }
  for (const [k, lx, ly, o] of extras) put(k, lx, ly, o || {});
}
const B = (...a) => a.map(([k, x, y, o]) => [k, x, y, { dy: -2, ...o }]);
// Ruesteli
house('hall', 'The Ammann\'s Hall', 'aloys', 12, 8, [39, 69], B(['barrel', 10, 1], ['barrel', 10, 2], ['banner', 3, 1, { solid: false, dy: -6 }], ['irack', 2, 6, { dy: -1 }], ['crate', 1, 5]));
house('regula', 'The Smithy', 'regula', 9, 7, [33, 70], B(['irack', 3, 1], ['anvil', 2, 4, { dy: -3 }], ['crate', 7, 5]));
house('vreni', 'Vreni\'s Kitchen', 'vreni', 9, 7, [44, 70], B(['barrel', 3, 1], ['barrel', 2, 5], ['cauldron', 5, 2, { solid: false, dy: -12, dx: -8 }], ['idried', 5, 1, { solid: false, dy: -14 }]));
house('babette', 'Babette\'s House', 'babette', 9, 7, [33, 80], B(['iloom', 3, 1], ['hay', 7, 5], ['coop', 2, 5]));
house('melk', 'The Sexton\'s House', 'melk', 9, 7, [45, 80], B(['ibottles', 3, 3, { solid: false, dy: 0 }], ['bones', 5, 5, { solid: false, dy: 0 }], ['grave1', 3, 1], ['barrel', 7, 5]));
// the alps and the wood
house('lowhut', 'The Lower Alp Hut', 'nobody', 9, 7, [41, 44], B(['churn', 3, 1], ['hay', 7, 5], ['barrel', 2, 5], ['bones', 5, 3, { solid: false, dy: 0 }]));
house('uphut', 'The Upper Alp Hut', 'nobody', 9, 7, [58, 26], B(['churn', 3, 1], ['hay', 7, 5], ['hay', 2, 5], ['idried', 5, 1, { solid: false, dy: -14 }]));
house('marei', 'The Root-Wife\'s Hut', 'marei', 9, 7, [92, 59], B(['idried', 3, 1, { solid: false, dy: -14 }], ['idried', 5, 1, { solid: false, dy: -14, dx: 4 }], ['skullpike', 3, 1], ['shroom', 2, 5, { solid: false, dy: 0 }], ['shroom', 6, 5, { solid: false, dy: 0 }], ['cauldron', 5, 3, { dy: -4 }]));
// the abbey, the Sust, the camp
house('dorm', 'The Abbey Dormitory', 'ida', 9, 7, [91, 109], B(['ishelf', 3, 1], ['barrel', 7, 5], ['ibottles', 2, 5, { solid: false, dy: 0 }]));
house('library', 'The Abbey Library', 'notker', 9, 7, [100, 109], B(['ishelf', 3, 1], ['ishelf', 2, 1], ['ibottles', 3, 3, { solid: false, dy: 0 }], ['cauldron', 2, 5, { dy: -4 }]));
house('susthall', 'The Sust', 'madlen', 12, 8, [121, 91], B(['barrel', 10, 1], ['crate', 10, 2], ['crate', 9, 1], ['irack', 2, 6, { dy: -1 }], ['barrel', 1, 5], ['hay', 3, 1]));
house('knapphall', 'The Knappen Hall', 'hartmann', 12, 8, [170, 43], B(['irack', 3, 1], ['irack', 2, 6, { dy: -1 }], ['anvil', 9, 5, { dy: -3 }], ['barrel', 10, 1], ['crate', 1, 5]));
house('powder', 'The Powder Store', 'fridli', 9, 7, [165, 44], B(['barrel', 3, 1], ['barrel', 2, 5], ['barrel', 7, 5], ['barrel', 3, 4], ['crate', 6, 5, { dx: -4 }]));
// Kaltbruck
house('inn', 'The Laden Mule', 'balz', 12, 8, [157, 97], B(['barrel', 10, 1], ['barrel', 10, 2], ['barrel', 9, 1], ['itable', 3, 5], ['istool', 2, 5, { solid: false, dy: -4 }], ['cauldron', 3, 2, { solid: false, dy: -12 }]));
house('apoth', 'The Apothecary', 'sabine', 9, 7, [168, 96], B(['ishelf', 3, 1], ['ibottles', 2, 3, { solid: false, dy: 0 }], ['ibottles', 6, 5, { solid: false, dy: 0 }], ['cauldron', 2, 5, { dy: -4 }], ['idried', 5, 1, { solid: false, dy: -14 }]));
house('armoury', 'Dietrich\'s Armoury', 'dietrich', 9, 7, [151, 105], B(['irack', 3, 1], ['irack', 2, 5, { dy: -1 }], ['anvil', 6, 5, { dy: -3 }], ['crate', 7, 3]));
house('counting', 'The Saumer Counting House', 'tschudi', 9, 7, [169, 106], B(['ishelf', 3, 1], ['crate', 2, 5], ['crate', 3, 5, { dx: 2 }], ['barrel', 7, 5]));
house('widow', 'The Widow\'s House', 'agnes', 9, 7, [147, 113], B(['iloom', 3, 1], ['hay', 7, 5], ['ibottles', 2, 5, { solid: false, dy: 0 }]));
house('cellar', 'A Cellar off the Tanners\' Row', 'nobody', 9, 7, [176, 113], B(['barrel', 3, 1], ['barrel', 2, 5], ['crate', 7, 5], ['crate', 6, 5, { dx: -6 }], ['bones', 5, 3, { solid: false, dy: 0 }]));
// the Hochstadt
house('vogt', 'The Vogt\'s Hall', 'vogt', 12, 8, [164, 81], B(['banner', 3, 1, { solid: false, dy: -6 }], ['banner', 9, 1, { solid: false, dy: -6 }], ['irack', 2, 6, { dy: -1 }], ['ishelf', 10, 1], ['crate', 10, 5], ['barrel', 1, 5]));
house('elsbeth', 'The House of the Three Bells', 'elsbeth', 9, 7, [173, 88], B(['iloom', 3, 1], ['ishelf', 2, 1], ['barrel', 7, 5]));
house('scribe', 'The Chancery', 'niklaus', 9, 7, [155, 88], B(['ishelf', 3, 1], ['ishelf', 2, 1], ['crate', 7, 5], ['ibottles', 2, 5, { solid: false, dy: 0 }]));
house('farm', 'The Farmhouse', 'nobody', 9, 7, [162, 128], B(['hay', 7, 5], ['barrel', 3, 1], ['coop', 2, 5]));

const SP = (id, k) => [id, ...HOUSES[id].spots[k]];
// daily routines: [from hour, where ('out' or a house), tile x, tile y, what, bed tile?]
const daily = (h, at, wake = 6, bed = 'bed') => [[wake, 'out', ...at, 'stand'], [12, ...SP(h, 'table'), 'stand'], [13, 'out', ...at, 'stand'], [20, ...SP(h, 'hearth'), 'stand'], [22, ...SP(h, bed), 'sleep', HOUSES[h].spots[bed + 'At']]];
export const ROUTINES = {
  aloys: daily('hall', PL.aloys, 8), regula: daily('regula', PL.regula, 5), vreni: daily('vreni', PL.vreni), babette: daily('babette', PL.babette),
  gritli: daily('vreni', PL.gritli, 7, 'bed2'), koebi: daily('babette', PL.koebi, 9, 'bed2'), melk: daily('melk', PL.melk, 10), toni: daily('melk', PL.toni, 7, 'bed2'),
  marei: daily('marei', PL.marei, 5), balz: daily('inn', PL.balz, 7), sabine: daily('apoth', PL.sabine, 7), dietrich: daily('armoury', PL.dietrich, 6),
};
export const WALKS = {
  babette: [[33, 72], [36, 75], [40, 75], [42, 73], [37, 72]],
  koebi: [[32, 73], [46, 73], [46, 74], [32, 74]],
  gritli: [[34, 76], [35, 78], [38, 79], [35, 78], [33, 74]],
  watch: [[146, 100], [158, 100], [170, 101], [180, 101], [170, 100], [158, 101]],
  hwatch: [[158, 86], [162, 88], [168, 88], [172, 85], [166, 84]],
  monk: [[94, 110], [98, 110], [98, 115], [94, 115]],
  mule: [[119, 94], [124, 94], [125, 97], [120, 97]],
};
const houseAt = (px, py) => { for (const id in HOUSES) { const H = HOUSES[id]; if (px >= H.x0 * TS && px < (H.x0 + H.w) * TS && py >= H.y0 * TS && py < (H.y0 + H.h) * TS) return H; } return null; };

// ---------------------------------------------------------------- scatter the wilds
for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < MW; tx++) {
  const t = tileAt(tx, ty), r = hash(tx, ty, 7), j = { dx: Math.round((hash(tx, ty, 8) - 0.5) * 6), dy: Math.round((hash(tx, ty, 9) - 0.5) * 4) };
  if (reserved[idx(tx, ty)] || solidM[idx(tx, ty)] || t === CLIFF || t === SEA || t === VOID) continue;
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
    else if (r < 0.104) lone('bones');
    else if (r < 0.13) lone('flowers');
  } else if (t === MEADOW) {
    if (r < 0.012) round(pick(['bigrock', 'rock']), tx, ty, j);
    else if (r < 0.1) lone('flowers');
    else if (r < 0.11) lone('bush');
  } else if (t === SCREE) {
    if (r < 0.07) round(pick(['rock', 'rockf', 'bigrock', 'rock']), tx, ty, j);
    else if (r < 0.085) round(pick(['dead', 'deadf', 'pine3']), tx, ty, j);
    else if (r < 0.095) lone('bones');
  } else if (t === SNOW) {
    if (r < 0.035) round(pick(['snowpine', 'snowpine', 'dead']), tx, ty, j);
    else if (r < 0.06) round(pick(['icerock', 'rock', 'bigrock']), tx, ty, j);
    else if (r < 0.068) lone('bones');
  } else if (t === ICE) {
    if (r < 0.03) round('icerock', tx, ty, j);
    else if (r < 0.038) props.push({ k: 'frozen', x: tx * TS + 8, y: ty * TS + 15 });
  } else if (t === SAND) {
    if (r < 0.04) round(pick(['rock', 'rockf']), tx, ty, j);
    else if (r < 0.16) props.push({ k: 'reeds', x: tx * TS + 8 + j.dx, y: ty * TS + 14 });
  } else if (t === BOG) { if (r < 0.2) props.push({ k: 'reeds', x: tx * TS + 8 + j.dx, y: ty * TS + 14 }); }
}

// things to gather: roots in the green places, ore in the rock, deadfall in the wood
export const herbs = [], ores = [], woods = [];
const free = (tx, ty) => !reserved[idx(tx, ty)] && !solidM[idx(tx, ty)];
for (let ty = 10; ty < ROWS - 6; ty++) for (let tx = 6; tx < MW - 6; tx++) {
  const t = tileAt(tx, ty);
  if (!free(tx, ty)) continue;
  if ((t === GRASS || t === FOREST || t === MEADOW) && hash(tx, ty, 55) < 0.009) herbs.push([tx, ty]);
  else if ((t === SCREE && hash(tx, ty, 77) < 0.03) || (t === GRASS && hash(tx, ty, 77) < 0.003)) ores.push([tx, ty]);
  else if (t === FOREST && hash(tx, ty, 78) < 0.012) woods.push([tx, ty]);
}
for (const [x, y] of [[217, 13], [219, 17], [223, 15], [226, 23], [217, 22], [247, 22], [249, 11], [230, 4], [242, 4], [224, 20], [246, 20]]) ores.push([x, y]);

// [kind, tx, ty, id?, 'night'?]  -- ids mark unique foes that stay dead. The living country; each chapter adds its own on top.
export const spawns = [
  // wolves keep to the wood and the high pasture
  ['wolf', 36, 52], ['wolf', 38, 54], ['wolf', 46, 50], ['wolf', 62, 62], ['wolf', 64, 60], ['wolf', 72, 56], ['wolf', 86, 50], ['wolf', 88, 48],
  ['wolf', 100, 66], ['wolf', 102, 68], ['wolf', 96, 92], ['wolf', 74, 84], ['wolf', 116, 62], ['wolf', 52, 96], ['wolf', 54, 98], ['wolf', 26, 110],
  ['greymaw', 112, 52, 'greymaw'], ['wolf', 110, 53], ['wolf', 114, 53], ['wolf', 112, 55],
  // boars root in the valley
  ['boar', 56, 82], ['boar', 20, 82], ['boar', 46, 96], ['boar', 108, 98], ['boar', 142, 124], ['boar', 152, 136], ['boar', 14, 122], ['boar', 72, 116],
  // spiders in the deep of the Bannwald
  ['spider', 76, 90], ['spider', 79, 93], ['spider', 80, 90], ['spider', 77, 94], ['spider', 68, 70], ['spider', 70, 68], ['spider', 96, 74], ['spider', 106, 60], ['spider', 108, 58], ['spider', 82, 100],
  // the lake has its own tenants
  ['toad', 76, 122], ['toad', 82, 124], ['toad', 110, 124], ['toad', 118, 128], ['toad', 122, 117], ['toad', 86, 142], ['toad', 104, 142],
  ['wisp', 84, 128, null, 'night'], ['wisp', 78, 126, null, 'night'], ['wisp', 112, 128, null, 'night'], ['wisp', 92, 140, null, 'night'],
  // choughs and stone-backs on the heights
  ['gull', 44, 34], ['gull', 62, 36], ['gull', 76, 34], ['gull', 132, 40], ['gull', 150, 36], ['gull', 180, 40], ['gull', 30, 34],
  ['crab', 146, 50], ['crab', 158, 58], ['crab', 178, 52], ['crab', 186, 44], ['crab', 154, 42],
  // toll-men at the Devil's Bridge, and their kind on the roads
  ['bandit', 127, 70, 'toll1'], ['bandit', 123, 69, 'toll2'], ['archer', 122, 66, 'toll3'], ['cutthroat', 126, 67, 'toll4'], ['ox', 125, 69, 'steer'],
  ['cutthroat', 104, 86, 'cut1'], ['cutthroat', 106, 85, 'cut2'], ['poacher', 103, 83, 'cut3'],
  ['poacher', 70, 50, 'poach1'], ['cutthroat', 71, 52, 'poach2'],
  ['cutthroat', 148, 63, 'tow1'], ['archer', 151, 63, 'tow2'], ['bandit', 150, 64, 'tow3'],
  // the old battlefield does not sleep well
  ['skeleton', 36, 117, null, 'night'], ['skeleton', 40, 119, null, 'night'], ['skeleton', 38, 121, null, 'night'], ['bonebow', 42, 117, null, 'night'], ['knight', 39, 115, 'landsknecht', 'night'],
  // the crypt's own
  ['bonebow', 219, 113, 'cs1'], ['knight', 229, 113, 'cs2'], ['skeleton', 221, 116, 'cs3'], ['wight', 224, 111, 'wight'],
];

export const ZONES = Object.entries(ZR).map(([id, [x0, y0, x1, y1]]) => ({ id, x: x0 * TS, y: y0 * TS, w: (x1 - x0 + 1) * TS, h: (y1 - y0 + 1) * TS }));
export function zoneOf(px, py = 0) {
  if (px < MW * TS) return { id: 'main', x: 0, y: 0, w: MW * TS, h: ROWS * TS };
  const H = houseAt(px, py);
  if (H) return { id: 'h_' + H.id, house: H, x: H.x0 * TS, y: H.y0 * TS - 10, w: H.w * TS, h: H.h * TS + 10 };
  for (const z of ZONES) if (px >= z.x && px < z.x + z.w && py >= z.y && py < z.y + z.h) return z;
  return { id: 'main', x: 0, y: 0, w: MW * TS, h: ROWS * TS };
}
const inR = (R, x, y, m = 0) => x >= R.x0 - m && x <= R.x1 + m && y >= R.y0 - m && y <= R.y1 + m;
export function regionAt(px, py) {
  const tx = px / TS, ty = py / TS, fx = Math.floor(tx), fy = Math.floor(ty);
  if (px >= MW * TS) { const z = zoneOf(px, py); return z.id; }
  if (inVillage(fx, fy)) return 'village';
  if (inR(HOCH, fx, fy)) return 'hoch';
  if (inR(TOWN, fx, fy)) return 'town';
  if (Math.abs(tx - AX) < 9 && Math.abs(ty - AY) < 8) return 'abbey';
  if (Math.hypot(tx - 122, ty - 93) < 8) return 'sust';
  if (Math.hypot(tx - 168, ty - 46) < 9) return 'camp';
  if (Math.hypot(tx - 125, ty - 69) < 7) return 'toll';
  if (Math.hypot(tx - 22, ty - 47) < 8) return 'slide';
  const t = tileAt(fx, fy);
  if (t === ICE) return 'firn';
  if (upD(tx, ty) < 11) return 'upalp';
  if (Math.hypot(tx - 41, ty - 45) < 9) return 'lowalp';
  if (lakeD(tx, ty) < 1.5) return 'lake';
  if (t === SNOW || ty < 40 || (tx > 138 && ty < 70)) return 'high';
  if (t === FOREST && tx > 54 && tx < 124 && ty < 108) return 'wood';
  if (tx > 140 && ty > 116) return 'farms';
  return 'valley';
}

// ---------------------------------------------------------------- the map you carry: one pixel a tile
export function buildMap() {
  const c = canvas(MW, ROWS), x = c.getContext('2d');
  const COL = { [GRASS]: '#4a6240', [FOREST]: '#2c3d2b', [MEADOW]: '#6a8448', [DIRT]: '#8a7458', [SAND]: '#8a8068', [SEA]: '#2c5068', [BOG]: '#3c6070', [SNOW]: '#c8d0d8', [ICE]: '#8fc0d8', [SCREE]: '#6e6a66',
    [CLIFF]: '#34323a', [COBBLE]: '#7a7468', [STONE]: '#8a8c94', [PLANK]: '#8a7458' };
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < MW; tx++) {
    let col = COL[tileAt(tx, ty)] || '#000';
    if (solidM[idx(tx, ty)] && (inVillage(tx, ty) || inR(TOWN, tx, ty) || inR(HOCH, tx, ty))) col = '#3a2e2a';
    x.fillStyle = col; x.fillRect(tx, ty, 1, 1);
  }
  return c;
}

// ---------------------------------------------------------------- ground painting
export function buildGround() {
  const WW = COLS * TS, WH = ROWS * TS;
  const c = canvas(WW, WH), x = c.getContext('2d');
  const img = x.createImageData(WW, WH), d = img.data;
  const PALS = {
    [GRASS]: ['#42583a', '#3a4f36', '#4c6540', '#30422f'], [FOREST]: ['#2f3d2c', '#293527', '#374733', '#232d22'],
    [MEADOW]: ['#56703e', '#4c653a', '#627c44', '#425a36'], [DIRT]: ['#5e4d3c', '#54443a', '#6b5846', '#4a3c32'],
    [SAND]: ['#7c7868', '#727060', '#888472', '#666456'], [SEA]: ['#1f3a4c', '#1b3344', '#254458', '#182c3a'],
    [BOG]: ['#2c4a58', '#284452', '#345462', '#223a46'], [DEEP]: ['#1c2a2e', '#18252a', '#223236', '#152024'],
    [PLANK]: ['#35453a', '#2f3e36', '#42543f', '#283530'], [STONE]: ['#5c5e66', '#54565e', '#676971', '#4a4c54'],
    [CRYPT]: ['#3a3b44', '#34353e', '#42434c', '#2c2d35'], [FLOOR]: ['#5a4838', '#524234', '#62503e', '#483a2e'], [VOID]: ['#07060a', '#07060a', '#07060a', '#07060a'],
    [SNOW]: ['#b4bcc8', '#a8b0be', '#c4ccd6', '#98a0b0'], [ICE]: ['#7fa8c0', '#739cb6', '#94bcd0', '#6690aa'],
    [SCREE]: ['#5e5c5a', '#565452', '#6a6866', '#4a4848'], [CLIFF]: ['#2e2c34', '#28262e', '#38363e', '#201e26'],
    [COBBLE]: ['#5a5650', '#524e4a', '#66625a', '#46423e'], [SUMMER]: ['#5c8a3c', '#528038', '#6a9a44', '#487434'], [MINE]: ['#3e3a38', '#383432', '#46423e', '#2e2a2a'],
  };
  for (const k in PALS) PALS[k] = PALS[k].map(rgb);
  const natural = (t) => t !== STONE && t !== PLANK && t !== VOID && t !== CRYPT && t !== FLOOR && t !== COBBLE && t !== MINE;
  for (let py = 0; py < WH; py++) for (let px = 0; px < WW; px++) {
    let t = tileAt(px >> 4, py >> 4);
    const i = (py * WW + px) * 4;
    if (t === VOID) { d[i] = 7; d[i + 1] = 6; d[i + 2] = 10; d[i + 3] = 255; continue; }
    if (natural(t) && px < MW * TS) {
      const jx = (vnoise(px * 0.13, py * 0.13, 40) - 0.5) * 9, jy = (vnoise(px * 0.13, py * 0.13, 41) - 0.5) * 9;
      const t2 = tileAt((px + jx) >> 4, (py + jy) >> 4);
      if (natural(t2)) t = t2;
    }
    const pal = PALS[t], r = hash(px, py);
    let col;
    if (t === SEA || t === DEEP || t === BOG || t === PLANK) {
      const s = hash(px >> 2, py, 3);
      col = s < 0.08 ? pal[2] : r < 0.1 ? pal[1] : hash(px >> 3, py >> 1, 5) < 0.2 ? pal[3] : pal[0];
    } else if (t === CLIFF) {
      const s = vnoise(px / 5, py / 14, 8);
      col = s > 0.62 ? pal[2] : s < 0.34 ? pal[3] : r < 0.12 ? pal[1] : pal[0];
    } else if (t === ICE) {
      const s = vnoise(px / 18, py / 6, 9);
      col = s > 0.66 ? pal[2] : s < 0.3 ? pal[3] : r > 0.96 ? pal[2] : pal[0];
    } else {
      const patch = vnoise(px / 11, py / 11, 6);
      col = r < 0.08 ? pal[3] : r > 0.94 ? pal[2] : patch < 0.4 ? pal[1] : pal[0];
    }
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);

  const p = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const t = tileAt(tx, ty), bx = tx * TS, by = ty * TS, h1 = hash(tx, ty, 30), h2 = hash(tx, ty, 31), h3 = hash(tx, ty, 32);
    const a = bx + 2 + Math.floor(h2 * 12), b = by + 3 + Math.floor(h3 * 11);
    if (t === GRASS || t === FOREST || t === MEADOW || t === SUMMER) {
      const dk = t === GRASS ? '#2f4430' : t === FOREST ? '#1e281e' : t === SUMMER ? '#3a6a2c' : '#3c5432';
      if (h1 < 0.55) { p(a - 1, b - 1, 1, 1, dk); p(a, b, 1, 1, dk); p(a + 1, b - 1, 1, 1, dk); }
      if (t === GRASS && h1 > 0.9) { p(a, b, 1, 3, '#6a6a44'); p(a + 2, b + 1, 1, 2, '#5a5a3a'); p(a - 2, b + 1, 1, 2, '#74704a'); }
      if (t === GRASS && h1 > 0.6 && h1 < 0.66) { p(a, b, 2, 1, '#5c5e62'); p(a + 3, b + 2, 1, 1, '#4a4c50'); }
      if (t === GRASS && h2 > 0.93) { p(a - 2, b, 5, 3, '#33422f'); p(a - 1, b - 1, 3, 5, '#33422f'); }
      if (t === FOREST && h2 > 0.8) { p(a, b, 1, 1, '#4a3a22'); p(a + 3, b + 1, 1, 1, '#5a4426'); p(a - 2, b + 2, 1, 1, '#3e3220'); p(a + 1, b - 2, 1, 1, '#5a4426'); }
      if (t === FOREST && h3 > 0.9) { p(a - 3, b, 7, 1, '#1a221a'); p(a - 1, b + 1, 4, 1, '#1a221a'); }
      if (t === FOREST && h1 > 0.88) { p(a, b, 2, 1, '#6a4a3a'); p(a, b - 1, 2, 1, '#8a5a44'); p(a, b + 1, 1, 1, '#c8c0a8'); }
      if ((t === MEADOW || t === SUMMER) && h1 > 0.7) { p(a, b, 1, 1, h2 > 0.5 ? '#e8d870' : '#d8d8e8'); if (h3 > 0.5) p(a + 3, b + 2, 1, 1, '#c87a8a'); }
      if (t === MEADOW && h2 > 0.9) { p(a - 1, b, 4, 1, '#7a9450'); }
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
      const dk = t === STONE ? '#3e4048' : '#24252c';
      p(bx, by, 16, 1, dk); p(bx, by + 8, 16, 1, dk); p(bx + 4, by, 1, 8, dk); p(bx + 12, by + 8, 1, 8, dk);
      if (h1 < 0.3) { p(a, b, 3, 1, dk); p(a + 2, b + 1, 2, 1, dk); }
      if (t === STONE && h1 > 0.82) p(a, b, 3, 2, '#44563e');
    } else if (t === COBBLE) {
      const dk = '#38342f';
      for (let k = 0; k < 4; k++) { const o = (k % 2) * 3; p(bx, by + k * 4 + 3, 16, 1, dk); for (let i = o; i < 16; i += 6) p(bx + i, by + k * 4, 1, 3, dk); }
      if (h1 < 0.2) p(a, b, 3, 2, '#6e6a60'); if (h2 > 0.9) { p(a, b, 4, 2, '#3a3028'); p(a + 1, b, 2, 1, '#5a4a38'); }
    } else if (t === MINE) {
      if (h1 < 0.4) { p(a, b, 3, 1, '#2a2626'); p(a + 1, b + 1, 3, 1, '#2a2626'); }
      if (h2 > 0.85) { p(a, b, 2, 2, '#5a5652'); p(a, b, 1, 1, '#7a7670'); }
      if (h3 > 0.94) p(a, b, 1, 1, '#c8d0e0');
    } else if (t === SNOW) {
      if (h1 < 0.35) { p(a, b, 3, 1, '#d8e0e8'); p(a + 1, b - 1, 2, 1, '#e8f0f4'); }
      if (h2 > 0.9) { p(a, b, 3, 2, '#8088a0'); p(a + 1, b, 1, 1, '#687088'); }
      if (h3 > 0.93) { p(a, b, 1, 2, '#5a5448'); p(a + 2, b, 1, 3, '#5a5448'); }
    } else if (t === ICE) {
      if (h1 < 0.3) { p(a, b, 5, 1, '#b8dcec'); p(a + 4, b + 1, 3, 1, '#b8dcec'); }
      if (h2 > 0.86) { for (let k = 0; k < 6; k++) p(a - 3 + k, b + Math.round(Math.sin(k + h3 * 6) * 2), 1, 1, '#3a6078'); }
    } else if (t === SCREE) {
      for (let k = 0; k < 3; k++) { const u = bx + 2 + Math.floor(hash(tx, ty, 60 + k) * 11), v = by + 2 + Math.floor(hash(tx, ty, 65 + k) * 11); p(u, v, 3, 2, '#77756f'); p(u, v + 2, 3, 1, '#3c3a3a'); }
      if (h1 > 0.9) { p(a, b, 1, 3, '#6a7a4a'); p(a + 2, b + 1, 1, 2, '#5a6a3a'); }
    } else if (t === CLIFF) {
      if (tileAt(tx, ty + 1) !== CLIFF && tileAt(tx, ty + 1) !== VOID) { p(bx, by + 11, 16, 5, '#18161c'); p(bx, by + 10, 16, 1, '#4a4852'); }
      if (tileAt(tx, ty - 1) !== CLIFF) p(bx, by, 16, 2, tileAt(tx, ty - 1) === SNOW || ty < 34 ? '#c4ccd6' : '#4a4852');
      if (h1 > 0.6 && ty < 30) { p(a - 2, b, 6, 2, '#b4bcc8'); p(a - 1, b - 1, 4, 1, '#c4ccd6'); }
    } else if (t === SAND) { if (h1 < 0.3) p(a, b, 2, 1, '#5e5c50'); if (h1 > 0.9) { p(a, b, 3, 2, '#9a9688'); p(a, b + 2, 3, 1, '#4a4840'); } }
  }
  return c;
}
