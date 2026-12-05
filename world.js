// The farm map: tile grid, objects, and the pre-rendered ground layer.

import { canvas, hash, rgb } from './art.js';

export const TS = 16, COLS = 30, ROWS = 20, WW = COLS * TS, WH = ROWS * TS;
export const GRASS = 0, FIELD = 1, PATH = 2, WATER = 3, BLOCK = 4;

const grid = new Uint8Array(COLS * ROWS);
const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < COLS && y < ROWS) grid[y * COLS + x] = v; };
export function tileAt(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return BLOCK;
  return grid[ty * COLS + tx];
}
export const solid = (tx, ty) => { const t = tileAt(tx, ty); return t === BLOCK || t === WATER; };

export const FIELD_R = { x0: 9, y0: 9, x1: 19, y1: 15 };
export const POND = { cx: 24.5 * TS, cy: 14.5 * TS, rx: 3.4 * TS, ry: 2.6 * TS };
export const pondE = (px, py) => ((px - POND.cx) / POND.rx) ** 2 + ((py - POND.cy) / POND.ry) ** 2;
export const HOUSE = { x: 2 * TS, y: 1 * TS };          // 80x80 sprite, base at y = 96
export const DOOR = { tx: 4, ty: 5 };
export const BIN = { tx: 7, ty: 5 };
export const STALL = { tx: 22, ty: 3, w: 3, h: 2, x: 22 * TS - 1, y: 5 * TS - 50 };
export const SPAWN = { x: 4 * TS + 8, y: 6 * TS + 12 };

// ---- layout
for (let x = FIELD_R.x0; x <= FIELD_R.x1; x++) for (let y = FIELD_R.y0; y <= FIELD_R.y1; y++) set(x, y, FIELD);
for (let x = 3; x <= 25; x++) set(x, 7, PATH);
set(4, 6, PATH); set(23, 5, PATH); set(23, 6, PATH); set(14, 8, PATH);
for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (pondE(x * TS + 8, y * TS + 8) < 0.95) set(x, y, WATER);
for (let x = 2; x <= 6; x++) for (let y = 2; y <= 5; y++) set(x, y, BLOCK);
set(BIN.tx, BIN.ty, BLOCK);
for (let x = STALL.tx; x < STALL.tx + STALL.w; x++) for (let y = STALL.ty; y < STALL.ty + STALL.h; y++) set(x, y, BLOCK);

export const trees = [];
export const bushes = [];
// forest border
for (let x = 0; x < COLS; x++) {
  for (const y of [0, 1]) { set(x, y, BLOCK); trees.push({ x: x * TS + 8 + (hash(x, y, 1) - 0.5) * 8, y: y * TS + 13 + hash(x, y, 4) * 3, v: hash(x, y, 2) < 0.3 ? 1 : 0 }); }
  set(x, 19, BLOCK);
  trees.push({ x: x * TS + 8 + (hash(x, 19, 1) - 0.5) * 8, y: 19 * TS + 14, v: hash(x, 19, 2) < 0.3 ? 1 : 0 });
}
for (let y = 2; y < 19; y++) for (const x of [0, COLS - 1]) {
  set(x, y, BLOCK);
  trees.push({ x: x * TS + 8 + (hash(x, y, 1) - 0.5) * 6, y: y * TS + 14, v: hash(x, y, 2) < 0.3 ? 1 : 0 });
}
for (const [x, y, v] of [[2, 10, 0], [3, 14, 1], [1, 17, 0], [6, 17, 0], [12, 18, 1], [17, 17, 0], [27, 4, 1], [27, 9, 0], [20, 4, 0], [11, 3, 1], [15, 4, 2]]) {
  set(x, y, BLOCK); trees.push({ x: x * TS + 8, y: y * TS + 14, v });
}
for (const [x, y, v] of [[8, 3, 0], [18, 3, 1], [26, 7, 2], [21, 17, 0], [1, 12, 1], [7, 14, 2], [4, 9, 1]]) {
  set(x, y, BLOCK); bushes.push({ x: x * TS + 8, y: y * TS + 14, v });
}

// sparkle spots on the pond
export const sparkles = [];
for (let i = 0; sparkles.length < 16 && i < 500; i++) {
  const x = POND.cx + (hash(i, 0, 21) - 0.5) * 2 * POND.rx, y = POND.cy + (hash(i, 1, 21) - 0.5) * 2 * POND.ry;
  if (pondE(x, y) < 0.6) sparkles.push({ x, y, ph: hash(i, 2, 21) });
}

// ---- ground layer
export function buildGround() {
  const c = canvas(WW, WH), x = c.getContext('2d');
  const img = x.createImageData(WW, WH), d = img.data;
  const G = ['#8cc06a', '#80b562', '#99ca74', '#74a858'].map(rgb);
  const F = ['#a3c873', '#97be69', '#afd17e'].map(rgb);
  const P = ['#e3cc9c', '#d6bd8c', '#ebd7ab'].map(rgb);
  const Wt = ['#5aa3c8', '#6db7d6', '#8ccbe0'].map(rgb);
  const S = ['#e8d8a6', '#dccb96'].map(rgb);
  const isP = (tx, ty) => tileAt(tx, ty) === PATH;
  for (let py = 0; py < WH; py++) for (let px = 0; px < WW; px++) {
    const tx = px >> 4, ty = py >> 4, lx = px & 15, ly = py & 15, t = tileAt(tx, ty);
    const r = hash(px, py);
    const e = pondE(px + 0.5, py + 0.5) + (hash(px >> 1, py >> 1, 9) - 0.5) * 0.05;
    let col;
    if (e < 1.12) {
      col = e < 0.5 ? Wt[0] : e < 0.82 ? Wt[1] : e < 0.92 ? Wt[2] : (hash(px, py, 4) < 0.15 ? S[1] : S[0]);
    } else if (t === PATH && !((
      (lx < 2 && !isP(tx - 1, ty)) || (lx > 13 && !isP(tx + 1, ty)) ||
      (ly < 2 && !isP(tx, ty - 1)) || (ly > 13 && !isP(tx, ty + 1))) && hash(px, py, 5) < 0.55)) {
      col = r < 0.08 ? P[1] : r > 0.94 ? P[2] : P[0];
    } else if (t === FIELD) {
      col = r < 0.1 ? F[1] : r > 0.93 ? F[2] : F[0];
    } else {
      const patch = hash(px >> 3, py >> 3, 1);
      col = r < 0.07 ? G[3] : r > 0.95 ? G[2] : patch < 0.3 ? G[1] : G[0];
    }
    const i = (py * WW + px) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);

  const p = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const t = tileAt(tx, ty), bx = tx * TS, by = ty * TS;
    if (t === GRASS || t === BLOCK) {
      for (let k = 0; k < 2; k++) if (hash(tx, ty, 30 + k) < 0.4) {
        const a = bx + 2 + Math.floor(hash(tx, ty, 40 + k) * 12), b = by + 2 + Math.floor(hash(tx, ty, 50 + k) * 12);
        if (pondE(a, b) < 1.2) continue;
        p(a - 1, b - 1, 1, 1, '#6a9e4e'); p(a, b, 1, 1, '#6a9e4e'); p(a + 1, b - 1, 1, 1, '#6a9e4e');
      }
      if (t === GRASS && hash(tx, ty, 60) < 0.13) {
        const colr = ['#f7f3e8', '#f6d55c', '#f19bb0', '#8fb8ef'][Math.floor(hash(tx, ty, 61) * 4)];
        const n = 1 + Math.floor(hash(tx, ty, 62) * 3);
        for (let k = 0; k < n; k++) {
          const a = bx + 3 + Math.floor(hash(tx, ty, 70 + k) * 10), b = by + 3 + Math.floor(hash(tx, ty, 80 + k) * 10);
          if (pondE(a, b) < 1.25) continue;
          p(a, b + 1, 1, 2, '#5f9a48'); p(a - 1, b, 3, 1, colr); p(a, b - 1, 1, 3, colr); p(a, b, 1, 1, '#f6c945');
        }
      }
    } else if (t === FIELD) {
      if (hash(tx, ty, 33) < 0.5) {
        const a = bx + 2 + Math.floor(hash(tx, ty, 34) * 12), b = by + 2 + Math.floor(hash(tx, ty, 35) * 12);
        p(a - 1, b - 1, 1, 1, '#8db563'); p(a, b, 1, 1, '#8db563'); p(a + 1, b - 1, 1, 1, '#8db563');
      }
    } else if (t === PATH) {
      for (let k = 0; k < 3; k++) {
        const a = bx + 2 + Math.floor(hash(tx, ty, 90 + k) * 12), b = by + 2 + Math.floor(hash(tx, ty, 95 + k) * 12);
        p(a, b, 2, 1, '#c4a878'); p(a, b + 1, 2, 1, '#b3976a');
      }
    }
  }
  // lily pads
  for (const [a, b, f] of [[-26, -8, 1], [18, 10, 0], [8, -16, 0], [-10, 16, 1]]) {
    const cx = POND.cx + a, cy = POND.cy + b;
    p(cx - 3, cy - 1, 7, 3, '#5f9e4a'); p(cx - 2, cy - 2, 5, 5, '#5f9e4a'); p(cx, cy - 2, 1, 2, '#6db7d6');
    p(cx - 2, cy - 1, 2, 1, '#7dbb5f');
    if (f) { p(cx + 1, cy, 2, 2, '#f19bb0'); p(cx + 1, cy, 1, 1, '#fff'); }
  }
  // stones on the shore
  for (let i = 0; i < 10; i++) {
    const ang = hash(i, 3, 77) * Math.PI * 2;
    const a = Math.round(POND.cx + Math.cos(ang) * POND.rx * 1.02), b = Math.round(POND.cy + Math.sin(ang) * POND.ry * 1.02);
    p(a, b, 3, 2, '#a7a39a'); p(a, b, 2, 1, '#c9c5bb');
  }
  return c;
}
