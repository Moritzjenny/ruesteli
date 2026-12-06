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

function outlined(c) { return c; }
function outlinedOld(c, color = INK) {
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
// Painted, not outlined: fourteen by twenty-one, a small head on a long body, light from the upper left.
const shadeHex = (hex, f) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
function figure(L, dir, f) {
  const c = canvas(14, 21), x = c.getContext('2d'), p = pen(x), cl = (a, b) => x.clearRect(a, b, 1, 1), sh = shadeHex;
  const bare = L.head === 'bald' || L.head === 'skull', hc = bare ? L.skin : L.hair || '#3a3030', skin = L.skin, t = L.tunic, tr = L.trim || t;
  const metal = L.metal || '#8a8f98', legC = L.legs || t, boot = L.boots || '#2e2420', belt = L.belt || '#2a2018', eye = L.eye || sh(skin, 0.38);
  const beard = L.beard, hood = L.head === 'hood', helm = L.head === 'helm', skull = L.head === 'skull', hs = L.helmStyle;
  if (dir !== 'side') {
    // legs or skirts
    if (L.robe) {
      p(4, 12, 7, 9, t); p(3, 17, 9, 4, t); p(9, 12, 2, 9, sh(t, 0.72)); p(11, 17, 1, 4, sh(t, 0.6)); p(3, 17, 1, 4, sh(t, 1.1));
      p(6, 14, 1, 6, sh(t, 0.85)); p(3, 20, 9, 1, sh(tr, 0.7));
      if (f) p(f === 1 ? 5 : 8, 20, 2, 1, boot);
    } else {
      p(5, 13, 5, 1, legC);
      for (const [lx, short] of [[5, f === 2], [8, f === 1]]) {
        const end = short ? 18 : 20;
        p(lx, 13, 2, end - 15, legC); p(lx + 1, 13, 1, end - 15, sh(legC, 0.72));
        p(lx, end - 2, 2, 3, boot); p(lx, end - 2, 1, 1, sh(boot, 1.35)); p(lx + 1, end, 1, 1, sh(boot, 0.7));
      }
    }
    // body
    p(4, 5, 7, 8, t); p(3, 5, 9, 2, t); p(3, 5, 9, 1, sh(t, 1.15)); p(9, 6, 2, 7, sh(t, 0.74)); p(4, 7, 1, 5, sh(t, 1.08));
    if (dir === 'down') { p(6, 5, 3, 1, tr); p(7, 6, 1, 1, sh(tr, 0.8)); if (L.tabard) { p(6, 6, 3, 5, tr); p(8, 6, 1, 5, sh(tr, 0.75)); } else p(6, 8, 1, 3, sh(t, 0.86)); }
    else p(7, 6, 1, 5, sh(t, 0.8));
    p(4, 11, 7, 1, belt); if (dir === 'down') p(7, 11, 1, 1, L.buckle || '#9a8a5a');
    if (!L.robe) { p(4, 12, 7, 1, sh(t, 0.86)); p(9, 12, 2, 1, sh(t, 0.62)); }
    // arms swing against the legs
    const la = f === 1 ? 1 : f === 2 ? -1 : 0;
    p(2, 6 + la, 2, 5, sh(t, 0.94)); p(2, 6 + la, 1, 5, sh(t, 1.1)); p(2, 11 + la, 2, 2, skin);
    p(11, 6 - la, 2, 5, sh(t, 0.64)); p(11, 11 - la, 2, 2, sh(skin, 0.8));
    // what is worn over the tunic
    const arm = L.armor, back = dir === 'up';
    if (arm === 'mail') {
      for (let jj = 6; jj < 11; jj++) { for (let ii = 4; ii < 11; ii++) if ((ii + jj) % 2) p(ii, jj, 1, 1, sh(t, ii > 8 ? 0.58 : 0.8)); if (jj % 2) { p(2, jj + la, 2, 1, sh(t, 0.78)); p(11, jj - la, 2, 1, sh(t, 0.5)); } }
      p(4, 12, 7, 1, sh(t, 0.7)); for (let ii = 4; ii < 11; ii += 2) p(ii, 12, 1, 1, t);
    } else if (arm === 'fur') {
      const fu = L.fur || '#8a8274';
      p(3, 5, 9, 2, fu); p(9, 5, 3, 2, sh(fu, 0.7)); p(3, 5, 4, 1, sh(fu, 1.15)); for (const ii of [3, 5, 7]) p(ii, 7, 1, 1, fu); for (const ii of [9, 11]) p(ii, 7, 1, 1, sh(fu, 0.7));
      p(4, 12, 7, 1, sh(fu, 0.85)); p(2, 10 + la, 2, 1, fu); p(11, 10 - la, 2, 1, sh(fu, 0.7));
    } else if (arm === 'studs') {
      const mt = L.metal2 || '#7a7a84', rv = L.stud || '#c8c0a8';
      p(2, 5 + la, 2, 2, mt); p(2, 5 + la, 2, 1, sh(mt, 1.25)); p(11, 5 - la, 2, 2, sh(mt, 0.68));
      for (const jj of [7, 9]) for (const ii of [5, 7, 9]) p(ii, jj, 1, 1, ii === 9 ? sh(rv, 0.7) : rv);
      p(4, 6, 7, 1, sh(t, 0.7)); p(4, 12, 7, 1, sh(t, 0.62)); for (const ii of [5, 7, 9]) p(ii, 12, 1, 1, sh(rv, 0.8));
    } else if (arm === 'shell') {
      const sc = L.shellC || '#b06a5a';
      p(1, 5 + la, 3, 3, sc); p(1, 5 + la, 3, 1, sh(sc, 1.22)); p(10, 5 - la, 3, 3, sh(sc, 0.66)); p(10, 5 - la, 3, 1, sh(sc, 0.85));
      p(4, 6, 7, 2, sc); p(4, 6, 7, 1, sh(sc, 1.18)); p(4, 8, 7, 2, sh(sc, 0.85)); p(5, 10, 5, 1, sh(sc, 0.7)); p(9, 6, 2, 5, sh(sc, 0.6)); p(4, 8, 7, 1, sh(sc, 0.55)); p(4, 12, 7, 1, sh(sc, 0.6));
    } else if (arm === 'leather') {
      p(2, 5 + la, 2, 1, sh(tr, 0.8)); p(11, 5 - la, 2, 1, sh(tr, 0.6));
      if (!back) for (let k = 0; k < 5; k++) p(9 - k, 6 + k, 1, 1, sh(tr, 0.62)); else for (let k = 0; k < 5; k++) p(5 + k, 6 + k, 1, 1, sh(tr, 0.62));
      p(4, 9, 1, 1, sh(tr, 1.2)); p(4, 12, 7, 1, sh(tr, 0.7));
    }
    // head
    if (hood) {
      p(4, 0, 7, 6, hc); cl(4, 0); cl(10, 0); p(8, 1, 3, 5, sh(hc, 0.75)); p(3, 5, 9, 2, hc); p(9, 5, 3, 2, sh(hc, 0.7)); p(5, 0, 3, 1, sh(hc, 1.2));
      if (dir === 'down') { p(6, 2, 3, 3, skin); p(6, 2, 3, 1, sh(skin, 0.45)); p(8, 3, 1, 2, sh(skin, 0.8)); if (beard) p(6, 4, 3, 1, beard); }
      if (hs === 'wolf') { p(4, 0, 1, 1, hc); p(10, 0, 1, 1, sh(hc, 0.75)); if (dir === 'down') { p(5, 1, 5, 1, sh(hc, 1.25)); p(6, 2, 1, 1, '#e8e0c8'); p(8, 2, 1, 1, '#e8e0c8'); p(5, 1, 1, 1, '#0c0a10'); p(9, 1, 1, 1, '#0c0a10'); } }
    } else if (dir === 'down') {
      p(5, 0, 5, 5, skin); cl(5, 4); cl(9, 4); p(9, 2, 1, 2, sh(skin, 0.8));
      if (helm && hs === 'great') { p(5, 0, 5, 5, metal); p(9, 0, 1, 5, sh(metal, 0.62)); p(6, 0, 2, 1, sh(metal, 1.35)); p(5, 2, 5, 1, '#0c0a10'); p(7, 1, 1, 4, sh(metal, 0.78)); p(6, 4, 1, 1, sh(metal, 0.6)); p(8, 4, 1, 1, sh(metal, 0.6)); }
      else if (helm) { p(5, 0, 5, 2, metal); if (hs !== 'cap') p(hs === 'kettle' ? 3 : 4, 2, hs === 'kettle' ? 9 : 7, 1, sh(metal, 0.66)); p(6, 0, 2, 1, sh(metal, 1.35)); p(9, 0, 1, 2, sh(metal, 0.7)); if (!hs) p(7, 3, 1, 1, metal); if (hs === 'cap') { p(5, 2, 1, 2, sh(metal, 0.8)); p(9, 2, 1, 2, sh(metal, 0.6)); } p(6, 3, 1, 1, eye); p(8, 3, 1, 1, eye); }
      else {
        if (!bare) { p(5, 0, 5, 2, hc); p(5, 2, 1, 1, hc); p(9, 2, 1, 1, sh(hc, 0.8)); p(6, 0, 2, 1, sh(hc, 1.25)); p(9, 0, 1, 2, sh(hc, 0.75)); }
        if (skull) { p(6, 2, 1, 2, '#0c0a10'); p(8, 2, 1, 2, '#0c0a10'); p(6, 4, 3, 1, sh(skin, 0.6)); p(7, 4, 1, 1, '#0c0a10'); }
        else { p(6, 2, 1, 1, eye); p(8, 2, 1, 1, eye); p(7, 4, 1, 1, sh(skin, 0.62)); }
      }
      if (beard && hs !== 'great') { p(6, 3 + (helm ? 1 : 0), 3, 2 - (helm ? 1 : 0), beard); p(5, 3, 1, 1, beard); p(9, 3, 1, 1, sh(beard, 0.8)); }
    } else {
      const top = helm ? metal : hc;
      p(5, 0, 5, 5, top); cl(5, 4); cl(9, 4); p(8, 0, 2, 4, sh(top, 0.76)); p(6, 0, 2, 1, sh(top, 1.2));
      if (helm && hs === 'great') p(6, 4, 3, 1, sh(metal, 0.6)); else if (helm) { if (hs !== 'cap') p(hs === 'kettle' ? 3 : 4, 2, hs === 'kettle' ? 9 : 7, 1, sh(metal, 0.66)); p(6, 4, 3, 1, sh(skin, 0.75)); } else if (bare) p(6, 4, 3, 1, sh(skin, 0.8));
    }
    return c;
  }
  // facing right
  const st = f === 1;
  if (L.robe) { p(4, 12, 5, 9, t); p(3, 17, 7, 4, t); p(4, 12, 1, 9, sh(t, 0.7)); p(3, 17, 1, 4, sh(t, 0.62)); p(3, 20, 7, 1, sh(tr, 0.7)); if (st) p(8, 20, 3, 1, boot); }
  else if (st) {
    p(5, 13, 4, 1, legC);
    p(4, 13, 2, 3, sh(legC, 0.68)); p(3, 16, 2, 2, sh(legC, 0.68)); p(2, 18, 2, 2, sh(boot, 0.8));
    p(7, 13, 2, 3, legC); p(8, 16, 2, 2, legC); p(8, 18, 3, 3, boot); p(8, 18, 2, 1, sh(boot, 1.3));
  } else { p(5, 13, 3, 5, legC); p(5, 13, 1, 5, sh(legC, 0.7)); p(5, 18, 4, 3, boot); p(5, 18, 3, 1, sh(boot, 1.3)); p(5, 20, 4, 1, sh(boot, 0.7)); }
  p(4, 5, 5, 8, t); p(4, 6, 1, 7, sh(t, 0.68)); p(4, 5, 5, 1, sh(t, 1.15)); p(8, 5, 1, 1, tr);
  p(4, 11, 5, 1, belt); if (!L.robe) p(4, 12, 5, 1, sh(t, 0.84));
  const ax = st ? 7 : 6;
  p(ax, 6, 2, 5, sh(t, 0.86)); p(ax, 6, 1, 5, sh(t, 0.7)); p(ax, 11, 2, 2, skin);
  if (hood) { p(4, 0, 6, 6, hc); cl(4, 0); cl(9, 0); p(4, 1, 2, 5, sh(hc, 0.72)); p(3, 5, 7, 2, hc); p(3, 5, 2, 2, sh(hc, 0.7)); p(8, 2, 2, 3, skin); p(8, 2, 2, 1, sh(skin, 0.5)); p(10, 3, 1, 1, skin); if (beard) p(8, 4, 2, 1, beard); }
  else {
    p(5, 0, 5, 5, skin); cl(5, 4); p(10, 3, 1, 1, skin);
    if (helm && hs === 'great') { p(5, 0, 5, 5, metal); p(5, 0, 2, 5, sh(metal, 0.66)); p(7, 0, 2, 1, sh(metal, 1.35)); p(8, 2, 2, 1, '#0c0a10'); x.clearRect(10, 3, 1, 1); }
    else if (helm) { p(5, 0, 5, 2, metal); if (hs !== 'cap') p(hs === 'kettle' ? 3 : 4, 2, hs === 'kettle' ? 9 : 7, 1, sh(metal, 0.66)); p(5, 3, 2, 2, sh(metal, 0.8)); p(7, 0, 2, 1, sh(metal, 1.35)); p(8, 3, 1, 1, eye); }
    else {
      if (!bare) { p(5, 0, 5, 2, hc); p(5, 2, 2, 2, sh(hc, 0.78)); p(7, 0, 2, 1, sh(hc, 1.25)); } else p(5, 1, 2, 3, sh(skin, 0.8));
      p(8, 2, 1, skull ? 2 : 1, skull ? '#0c0a10' : eye); if (skull) p(8, 4, 2, 1, sh(skin, 0.6));
    }
    if (beard && hs !== 'great') p(7, 3 + (helm ? 1 : 0), 3, 2 - (helm ? 1 : 0), beard);
  }
  if (hs === 'wolf') { p(4, 0, 1, 1, hc); p(9, 1, 2, 1, sh(hc, 1.2)); p(10, 2, 1, 1, '#e8e0c8'); }
  // armour, seen from the side
  const am = L.armor;
  if (am === 'mail') { for (let jj = 6; jj < 11; jj++) for (let ii = 4; ii < 9; ii++) if ((ii + jj) % 2) p(ii, jj, 1, 1, sh(t, ii < 5 ? 0.55 : 0.8)); }
  else if (am === 'fur') { const fu = L.fur || '#8a8274'; p(4, 5, 5, 2, fu); p(4, 5, 2, 2, sh(fu, 0.7)); p(5, 7, 1, 1, fu); p(7, 7, 1, 1, fu); p(4, 12, 5, 1, sh(fu, 0.85)); }
  else if (am === 'studs') { const mt = L.metal2 || '#7a7a84', rv = L.stud || '#c8c0a8'; p(ax - 1, 5, 4, 2, mt); p(ax - 1, 5, 4, 1, sh(mt, 1.25)); for (const jj of [8, 10]) p(5, jj, 1, 1, rv); p(4, 12, 5, 1, sh(t, 0.62)); }
  else if (am === 'shell') { const sc = L.shellC || '#b06a5a'; p(ax - 1, 5, 4, 3, sc); p(ax - 1, 5, 4, 1, sh(sc, 1.22)); p(4, 8, 2, 3, sh(sc, 0.62)); p(4, 12, 5, 1, sh(sc, 0.6)); }
  else if (am === 'leather') { p(ax, 5, 2, 1, sh(tr, 0.75)); p(4, 12, 5, 1, sh(tr, 0.7)); }
  return c;
}
export function human(L) {
  const right = [0, 1].map((f) => figure(L, 'side', f));
  return { down: [0, 1, 2].map((f) => figure(L, 'down', f)), up: [0, 1, 2].map((f) => figure(L, 'up', f)), right, left: right.map(flipX) };
}

export const LOOKS = {
  rags: { head: 'hair', hair: '#4a3a2c', skin: '#d0a07a', tunic: '#6b5d4a', trim: '#574a3a', legs: '#453c36', boots: '#3a2c24' },
  leather: { armor: 'leather', head: 'hair', hair: '#4a3a2c', skin: '#d0a07a', tunic: '#7a5230', trim: '#5a3a22', legs: '#3d3530', boots: '#2e2420' },
  chain: { armor: 'mail', tabard: true, head: 'hair', hair: '#4a3a2c', skin: '#d0a07a', tunic: '#8a8f98', trim: '#6a2a2a', legs: '#3d3d46', boots: '#2e2420' },
  garrick: { armor: 'fur', fur: '#6e6e7a', beard: '#5a4a3a', head: 'hood', hair: '#3f5238', skin: '#c89a78', tunic: '#4f5f3e', trim: '#3a4630', legs: '#4a3f33', boots: '#2e2420' },
  brann: { armor: 'mail', tabard: true, beard: '#3a2c24', head: 'helm', skin: '#c89a78', tunic: '#6a2a2a', trim: '#8a8f98', legs: '#3d3d46', boots: '#2a2226' },
  osric: { beard: '#b8b4ac', head: 'hair', hair: '#b8b4ac', skin: '#d8b090', tunic: '#4a3458', trim: '#b8962e', robe: true },
  hedda: { head: 'hair', hair: '#9a4a2a', skin: '#d0a07a', tunic: '#5a4a3e', trim: '#3a2c24', legs: '#3d3530', boots: '#2e2420' },
  tobin: { beard: '#6a5a44', head: 'hair', hair: '#6a5a44', skin: '#d8a888', tunic: '#5d5a52', trim: '#4a4640', legs: '#3d3a36', boots: '#2e2420' },
  mirna: { head: 'hood', hair: '#3a2a44', skin: '#c8a890', tunic: '#3a2a44', trim: '#5a8a5a', robe: true },
  varga: { armor: 'leather', head: 'hood', hair: '#1e1a22', skin: '#b88a6a', tunic: '#5a1e22', trim: '#1e1a22', legs: '#2a2630', boots: '#1e1a1e' },
  bandit: { beard: '#2a2220', head: 'hood', hair: '#4a3a2e', skin: '#b88a6a', tunic: '#4a4238', trim: '#33302a', legs: '#33302c', boots: '#221c1c' },
  archer: { head: 'hood', hair: '#3a4634', skin: '#b88a6a', tunic: '#3f4a38', trim: '#2c3428', legs: '#33302c', boots: '#221c1c' },
  woman: { head: 'hair', hair: '#7a6a3a', skin: '#d8a888', tunic: '#5a4a5a', trim: '#8a7a6a', robe: true },
  man: { beard: '#3a3030', head: 'hair', hair: '#3a3030', skin: '#c89a78', tunic: '#5a5040', trim: '#4a4034', legs: '#3d3530', boots: '#2e2420' },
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
    if (!ins(i - 1, j) || !ins(i + 1, j) || !ins(i, j - 1) || !ins(i, j + 1)) col = pal.d;
    else {
      const L = ((i - w * 0.28) * 0.8 + (j - h * 0.16)) / (h * 0.72) + (hash(i, j, seed) - 0.5) * 0.28;
      col = L < 0.22 ? pal.h : L < 0.5 ? pal.l : L < 0.8 ? pal.m : pal.d;
    }
    x.fillStyle = col; x.fillRect(i, j, 1, 1);
  }
}
function makePine(v) { return makePineV(v ? 4 : 3, 4, false); }
function makeOak() { return makeOakV(5, { d: '#1c3025', m: '#28442f', l: '#36573a', h: '#4b6e45' }, [[16, 13, 12], [7.5, 21, 7.5], [24.5, 21, 7.5], [16, 24, 9.5]]); }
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
  const c = canvas(w, h), x = c.getContext('2d'), p = pen(x);
  foliage(x, w, h, leafClumps(circ, 13, 0.62), { d: '#1c3025', m: '#284230', l: '#35553a', h: '#46683f' }, 13);
  // a few twigs and the odd berry
  for (let i = 0; i < w; i += 3) if (hash(i, w, 5) < 0.3) p(i, h - 1 - Math.floor(hash(i, h, 6) * 2), 1, 2, '#2a1e1a');
  if (w > 20) for (let k = 0; k < 6; k++) p(3 + Math.floor(hash(k, 1, 77) * (w - 6)), 4 + Math.floor(hash(k, 2, 77) * (h - 9)), 1, 1, '#7a2a34');
  return c;
}
// Foliage is built from overlapping clumps of leaves, each lit from the upper left and shadowed underneath,
// with a ragged edge, so a crown reads as masses of leaves rather than one smooth ball.
function leafClumps(circ, seed, k = 0.55) {
  const out = [];
  circ.forEach(([cx, cy, r], n) => {
    const m = Math.max(3, Math.round(r * 0.7));
    for (let i = 0; i < m; i++) {
      const a = i / m * 6.283 + hash(n, i, seed) * 1.2, d = r * (0.25 + 0.4 * hash(i, n, seed + 1));
      out.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, r * (k - 0.12 + 0.24 * hash(i, n, seed + 2))]);
    }
    out.push([cx, cy - r * 0.2, r * k]);
  });
  return out.sort((p, q) => p[1] - q[1]);
}
function foliage(x, w, h, clumps, pal, seed) {
  const deep = shadeHex(pal.d, 0.66), top = shadeHex(pal.h, 1.16);
  for (const [cx, cy, r] of clumps) {
    for (let j = Math.floor(cy - r - 1); j <= cy + r + 1; j++) for (let i = Math.floor(cx - r - 1); i <= cx + r + 1; i++) {
      if (i < 0 || j < 0 || i >= w || j >= h) continue;
      const d = Math.hypot(i + 0.5 - cx, (j + 0.5 - cy) * 1.15) + (hash(i, j, seed) - 0.5) * 1.5;
      if (d > r) continue;
      const L = ((i - cx) * 0.55 + (j - cy) * 0.95) / r + (hash(i >> 1, j, seed + 3) - 0.5) * 0.55;
      let col = L < -0.62 ? top : L < -0.3 ? pal.h : L < 0.08 ? pal.l : L < 0.5 ? pal.m : pal.d;
      if (d > r - 1.3 && j > cy + r * 0.25) col = deep;
      x.fillStyle = col; x.fillRect(i, j, 1, 1);
    }
  }
}
function makeReeds() {
  const c = canvas(14, 18), x = c.getContext('2d'), p = pen(x);
  [[1, 8, -1], [3, 3, 0], [5, 6, 1], [7, 1, 0], [9, 5, -1], [11, 9, 1], [12, 4, 0]].forEach(([i, t, lean], k) => {
    const col = ['#56663e', '#6c7648', '#4a5a38'][k % 3], mid = Math.floor((18 + t) / 2);
    p(i, mid, 1, 18 - mid, col); p(i + lean, t, 1, mid - t, col); p(i + lean, t, 1, 1, shadeHex(col, 1.25));
    if (k % 3 === 1) { p(i + lean, t, 1, 4, '#4a3426'); p(i + lean, t, 1, 1, '#6a4a34'); }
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

// ================================================================ second pass: more beasts, grimmer scenery
Object.assign(LOOKS, {
  brute: { armor: 'studs', helmStyle: 'kettle', head: 'helm', metal: '#4a4c54', skin: '#a87a5a', tunic: '#3a2a26', trim: '#5a1e22', legs: '#2a2426', boots: '#1a1416' },
  cutthroat: { head: 'hood', hair: '#2a1e22', skin: '#b08060', tunic: '#3a3036', trim: '#6a1e22', legs: '#2a2630', boots: '#1a1418' },
  poacher: { head: 'hood', hair: '#4a4030', skin: '#b08060', tunic: '#4a4634', trim: '#33301e', legs: '#33302c', boots: '#221c1c' },
  ghoul: { head: 'bald', skin: '#a8a094', eye: '#7a1418', tunic: '#3a3234', trim: '#2a2224', legs: '#3a3234', boots: '#a8a094' },
  knight: { armor: 'mail', helmStyle: 'great', head: 'helm', metal: '#6a7078', skin: '#d4cdb8', eye: '#0c0a10', tunic: '#4a5058', trim: '#2a4a5a', legs: '#4a5058', boots: '#33383e' },
  bonebow: { head: 'skull', skin: '#c8c0a8', eye: '#0c0a10', tunic: '#5a4a3a', trim: '#2a2630', legs: '#a8a08a', boots: '#c8c0a8' },
  hag: { head: 'hood', hair: '#2a3626', skin: '#8a9a7a', eye: '#d8e060', tunic: '#2a3626', trim: '#5a4a2a', robe: true },
  wrecker: { head: 'hood', hair: '#2a3a40', skin: '#b08a70', tunic: '#34464a', trim: '#8a7a4a', legs: '#2a3034', boots: '#1e2226' },
  carrow: { head: 'hair', hair: '#c8c4b8', skin: '#b89a84', tunic: '#1e3a3a', trim: '#b8962e', robe: true },
  marta: { head: 'hair', hair: '#5a3a26', skin: '#d0a07a', tunic: '#6a4a3a', trim: '#b8a888', robe: true },
  ysra: { head: 'hood', hair: '#6a3a4a', skin: '#b88a6a', tunic: '#6a3a4a', trim: '#b8962e', robe: true },
  ansa: { head: 'hood', hair: '#b8b4ac', skin: '#d8b8a0', tunic: '#8a8880', trim: '#4a4640', robe: true },
  bera: { head: 'hair', hair: '#a8a49c', skin: '#c8a088', tunic: '#4a4a3a', trim: '#33332a', robe: true },
  wat: { armor: 'leather', tabard: true, helmStyle: 'kettle', beard: '#6a5038', head: 'helm', skin: '#c89a78', tunic: '#6a2a2a', trim: '#8a8f98', legs: '#3d3d46', boots: '#2a2226' },
  edda: { head: 'hair', hair: '#8a5a3a', skin: '#c8a088', tunic: '#3a4a5a', trim: '#8a8f98', legs: '#33383e', boots: '#2a2226' },
  corm: { beard: '#8a8a8a', head: 'hood', hair: '#33383e', skin: '#a88a78', tunic: '#33383e', trim: '#22262a', robe: true },
  pell: { head: 'hair', hair: '#c8a050', skin: '#d8a888', tunic: '#3a4a5a', trim: '#8a8f98', legs: '#33383e', boots: '#2a2226' },
  steward: { beard: '#8a9a94', head: 'hair', hair: '#8a9a94', skin: '#6f8f7a', eye: '#0c1410', tunic: '#2a2a44', trim: '#7a8a3e', robe: true },
  kingB: { beard: '#5a7a6a', head: 'hair', hair: '#3a5a4e', skin: '#7f9f8a', eye: '#9ff4ff', tunic: '#2a2440', trim: '#b8962e', robe: true },
  sentryw: { head: 'hair', hair: '#2a1e1a', skin: '#b88a6a', tunic: '#4a4238', trim: '#6a1e22', legs: '#33302c', boots: '#221c1c' },
});

const both = (fr) => ({ r: fr, l: fr.map(flipX) });
function beastFrames(w, h, draw) { return both([0, 1, 2].map((f) => { const c = canvas(w, h), x = c.getContext('2d'); draw(pen(x, 1), f); return outlined(c); })); }
export const beast = {
  wolf,
  // a bigger, scarred wolf for the pack mother
  alpha: both([0, 1, 2].map((f) => { const s = makeWolf(f), c = canvas(31, 19), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, 31, 19);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(20,14,20,0.45)'; x.fillRect(0, 0, 31, 19); x.fillStyle = '#b8b0a0'; x.fillRect(7, 5, 9, 1); x.fillStyle = '#e04030'; x.fillRect(23, 4, 1, 1); return c; })),
  boar: beastFrames(25, 15, (p, f) => {
    const b = '#4a3a30', d = '#2e221c', l = '#6a5444';
    p(3, 4, 14, 7, b); p(4, 3, 12, 1, d); p(6, 2, 8, 1, d); p(8, 1, 4, 1, d); p(5, 10, 10, 1, l);
    p(16, 5, 5, 6, b); p(20, 7, 3, 3, l); p(22, 8, 1, 1, INK); p(17, 6, 1, 1, '#e04030'); p(15, 3, 2, 2, d);
    p(19, 10, 1, 2, '#e8e0c8'); p(21, 10, 1, 1, '#e8e0c8'); p(2, 5, 1, 3, d);
    if (f === 2) { p(1, 10, 4, 1, b); p(15, 11, 5, 1, b); } else (f ? [4, 7, 13, 16] : [5, 8, 12, 15]).forEach((lx, i) => p(lx, 11, 1, 2, i % 2 ? d : b));
  }),
  spider: beastFrames(17, 11, (p, f) => {
    const b = '#1e1a24', d = '#2e2836', h = '#4a4058';
    p(2, 3, 7, 6, b); p(3, 2, 5, 1, b); p(4, 4, 3, 2, h); p(9, 4, 4, 4, d); p(12, 5, 1, 1, '#e04030'); p(12, 7, 1, 1, '#e04030'); p(13, 5, 1, 2, '#c8c0a8');
    const up = f === 1 ? 1 : 0;
    for (let i = 0; i < 4; i++) { const lx = 3 + i * 3; p(lx, 1 - (f === 2 ? 1 : 0) + (i % 2 ? up : 0), 1, 2, d); p(lx - 1, 0 + (i % 2 ? up : 0), 1, 1, d); p(lx, 8, 1, 2 - (i % 2 ? up : 0), d); p(lx + 1, 9, 1, 1, d); }
  }),
  toad: beastFrames(15, 11, (p, f) => {
    const b = '#3e4a30', d = '#28301e', l = '#5a6a3e';
    const y = f === 1 ? 1 : 0;
    p(2, 4 + y, 11, 5 - y, b); p(3, 3 + y, 8, 1, b); p(4, 5 + y, 3, 1, l); p(8, 6 + y, 2, 1, l); p(3, 7, 2, 1, d);
    p(10, 2 + y, 3, 3, b); p(11, 2 + y, 1, 1, '#d8c860'); p(1, 8, 3, 2, d); p(11, 8, 3, 2, d);
    if (f === 2) { p(12, 5, 2, 2, '#7a2a3a'); p(13, 4, 1, 1, b); } else p(11, 6 + y, 3, 1, d);
    p(5, 4 + y, 1, 1, '#7a8a4a'); p(8, 4 + y, 1, 1, '#7a8a4a');
  }),
  gull: beastFrames(15, 9, (p, f) => {
    const b = '#b8b8b0', d = '#55575e';
    p(5, 4, 6, 2, b); p(11, 3, 2, 2, b); p(13, 4, 1, 1, '#c8a040'); p(12, 3, 1, 1, INK); p(3, 5, 2, 1, d);
    if (f === 0) { p(4, 1, 2, 3, d); p(6, 0, 2, 2, d); p(8, 2, 2, 2, d); } else if (f === 1) { p(3, 5, 4, 1, d); p(6, 6, 4, 1, d); } else { p(2, 2, 4, 1, d); p(8, 6, 4, 2, d); }
  }),
  crab: beastFrames(19, 11, (p, f) => {
    const b = '#6a4a44', d = '#3e2a2a', l = '#8a6a5e';
    p(4, 3, 11, 5, b); p(5, 2, 9, 1, l); p(6, 4, 3, 1, l); p(11, 5, 2, 1, d); p(7, 1, 1, 2, d); p(11, 1, 1, 2, d); p(7, 0, 1, 1, '#e8e0c8'); p(11, 0, 1, 1, '#e8e0c8');
    const o = f === 2 ? -1 : 0;
    p(0, 3 + o, 3, 3, l); p(1, 2 + o, 2, 1, d); p(16, 3 + o, 3, 3, l); p(16, 2 + o, 2, 1, d); p(3, 5, 1, 1, d); p(15, 5, 1, 1, d);
    for (let i = 0; i < 3; i++) { p(4 + i * 2, 8, 1, 2 - ((i + f) % 2), d); p(10 + i * 2, 8, 1, 2 - ((i + f + 1) % 2), d); }
  }),
  wisp: both([0, 1, 2].map((f) => sprite(['..aaa..', '.abbba.', 'abbcbba', 'abcccba', 'abbcbba', '.abbba.', '..aaa..'], { a: f === 2 ? 'rgba(255,120,120,0.35)' : 'rgba(110,230,200,0.3)', b: f === 2 ? '#ff9a8a' : f ? '#8ff0d8' : '#6fe0c8', c: '#ffffff' }))),
};

function makePineV(seed, tiers, ragged) {
  const top = 3 + tiers * 8, c = canvas(28, top + 10), x = c.getContext('2d'), p = pen(x);
  // trunk, with a flare at the root
  p(12, top - 6, 4, 15, '#33251f'); p(14, top - 6, 2, 15, '#231917'); p(11, top + 7, 6, 2, '#33251f'); p(15, top + 7, 2, 2, '#231917'); p(12, top - 2, 1, 5, '#4a382c');
  const pal = [['#0b1412', '#13241c', '#1b3327', '#274632', '#345a3c'], ['#0d1610', '#182818', '#223a20', '#2f4c2a', '#3e6034'], ['#0c1116', '#152522', '#1d352d', '#274638', '#325a48'],
    ['#0e1814', '#16291f', '#1f3a2a', '#2b4d35', '#3a6340'], ['#0c1513', '#142620', '#1c372b', '#284a38', '#365e44']][seed % 5];
  p(13, 0, 2, 3, pal[2]); p(13, 0, 1, 2, pal[3]);
  // each tier is a skirt of drooping boughs: ragged at the tips, lit on the left shoulder, dark where the next tier overhangs it
  for (let tr = 0; tr < tiers; tr++) {
    const y0 = 2 + tr * 8 - (tr ? 2 : 0), rows = 10, wMax = Math.min(13, 4.5 + tr * 2.4 - (ragged && hash(tr, seed, 3) < 0.4 ? 2 : 0));
    for (let ry = 0; ry < rows; ry++) {
      const y = y0 + ry, hw = 1 + (wMax - 1) * Math.pow(ry / (rows - 1), 0.8);
      for (let i = Math.floor(14 - hw - 1); i <= 14 + hw + 1; i++) {
        const dx = i + 0.5 - 14, e = Math.abs(dx) - hw + (hash(i, y, seed + 5) - 0.5) * 1.6;
        if (e > 0) continue;
        // the lowest rows break up into separate hanging tips
        if (ry >= rows - 2 && (i + tr + (ry === rows - 1 ? 1 : 0)) % 3 === 0) continue;
        if (ragged && hash(i >> 1, y >> 1, seed + 40) < 0.1) continue;
        const k = dx / hw, n = hash(i, y >> 1, seed + 11);
        let col = ry < 2 && tr ? pal[0] : k < -0.45 ? (n < 0.35 ? pal[4] : pal[3]) : k < 0.1 ? (n < 0.3 ? pal[3] : pal[2]) : k < 0.6 ? (n < 0.25 ? pal[2] : pal[1]) : pal[1];
        if (ry >= rows - 2) col = k < 0 ? pal[2] : pal[0];
        if (e > -1.1 && k > 0.2) col = pal[0];
        p(i, y, 1, 1, col);
      }
    }
  }
  return c;
}
function makeOakV(seed, pal, circ) {
  const c = canvas(32, 46), x = c.getContext('2d'), p = pen(x);
  // a leaning trunk with roots and two limbs reaching up into the crown
  p(13, 26, 6, 17, '#3a2b23'); p(16, 26, 3, 17, '#281d19'); p(13, 30, 1, 9, '#4e3c30'); p(15, 31, 1, 5, '#1c1412');
  p(11, 41, 3, 2, '#3a2b23'); p(18, 41, 4, 2, '#281d19'); p(10, 43, 2, 1, '#3a2b23'); p(21, 43, 2, 1, '#281d19');
  for (let i = 0; i < 6; i++) { p(12 - i, 27 - i, 2, 1, '#3a2b23'); p(19 + i, 26 - i, 2, 1, '#281d19'); }
  foliage(x, 32, 38, leafClumps(circ, seed), pal, seed);
  // sky showing through, and a limb or two
  for (let k = 0; k < 5; k++) { const hx = 6 + Math.floor(hash(k, seed, 61) * 20), hy = 10 + Math.floor(hash(k, seed, 62) * 16); x.clearRect(hx, hy, 1 + (k % 2), 1); }
  p(15, 22, 1, 4, '#281d19'); p(11, 20, 1, 2, '#33251f');
  return c;
}
function hanging(p, x, y) { p(x, y, 1, 4, '#8a7a5a'); p(x - 1, y + 4, 3, 3, '#8a8478'); p(x - 1, y + 7, 3, 6, '#4a3a34'); p(x - 2, y + 8, 1, 4, '#4a3a34'); p(x + 2, y + 8, 1, 4, '#4a3a34'); p(x - 1, y + 13, 1, 4, '#3a3030'); p(x + 1, y + 13, 1, 4, '#3a3030'); }
Object.assign(prop, {
  pine2: makePineV(1, 4, true), pine3: makePineV(2, 3, false), pine4: makePineV(0, 5, true), pine5: makePineV(1, 5, false),
  oak1: makeOakV(8, { o: '#151512', d: '#2e2a1c', m: '#463c22', l: '#5a4a28', h: '#6e5a30' }, [[16, 14, 11], [8, 21, 7], [24, 20, 7.5], [17, 24, 9]]),
  oak2: makeOakV(3, { o: '#0f1714', d: '#182a20', m: '#223a29', l: '#2e4c33', h: '#3e5e3c' }, [[14, 12, 10], [9, 22, 8], [23, 18, 9], [16, 25, 8.5]]),
  stump: make(12, 9, (p) => { p(2, 1, 8, 6, '#3f2f26'); p(2, 1, 8, 2, '#6a5444'); p(4, 1, 3, 1, '#8a705a'); p(1, 6, 2, 2, '#33251f'); p(9, 6, 2, 2, '#33251f'); p(7, 3, 1, 3, '#2a1e1a'); }, true, 1),
  log: make(22, 8, (p) => { p(1, 2, 20, 5, '#3f2f26'); p(1, 2, 20, 1, '#5a4636'); p(19, 2, 2, 5, '#6a5444'); p(20, 3, 1, 3, '#8a705a'); p(5, 4, 4, 1, '#2a1e1a'); p(12, 5, 5, 1, '#2a1e1a'); p(8, 1, 3, 1, '#4d6b4a'); p(14, 1, 2, 1, '#4d6b4a'); }, true, 1),
  fern: make(12, 8, (p) => { for (let i = 0; i < 5; i++) { p(5 - i, 6 - i, 1, 1, '#2c4a30'); p(6 + i, 6 - i, 1, 1, '#24402a'); p(5 - i, 5 - i, 1, 1, '#3a5a38'); } p(5, 2, 2, 5, '#2c4a30'); p(5, 1, 1, 1, '#3a5a38'); }, false, 1),
  shroom: make(9, 7, (p) => { p(1, 3, 3, 2, '#8a3a34'); p(2, 5, 1, 2, '#c8c0a8'); p(5, 1, 4, 2, '#7a2e2e'); p(6, 3, 2, 4, '#c8c0a8'); p(6, 1, 1, 1, '#d8c8b8'); p(2, 3, 1, 1, '#d8c8b8'); }, false),
  bones: make(13, 7, (p) => { p(1, 4, 7, 1, '#c8c0a8'); p(0, 3, 1, 3, '#c8c0a8'); p(8, 3, 1, 3, '#c8c0a8'); p(4, 1, 5, 1, '#a8a08a'); p(9, 2, 4, 3, '#c8c0a8'); p(10, 3, 1, 1, INK); p(12, 3, 1, 1, INK); p(10, 5, 3, 1, '#a8a08a'); }, false),
  blood: make(12, 6, (p) => { p(2, 2, 7, 3, 'rgba(90,20,26,0.55)'); p(4, 1, 4, 1, 'rgba(90,20,26,0.55)'); p(9, 3, 3, 1, 'rgba(90,20,26,0.4)'); p(0, 3, 2, 1, 'rgba(90,20,26,0.4)'); p(5, 5, 2, 1, 'rgba(90,20,26,0.4)'); }, false),
  carcass: make(18, 9, (p) => { p(2, 4, 12, 4, '#5a2a2c'); p(3, 3, 9, 1, '#4d4d5a'); p(13, 5, 4, 3, '#4d4d5a'); for (let i = 0; i < 4; i++) p(4 + i * 2, 2, 1, 5, '#c8c0a8'); p(1, 7, 3, 1, '#4d4d5a'); p(6, 6, 4, 1, '#7a3034'); }, true, 1),
  gibbet: make(18, 44, (p) => { p(2, 2, 2, 41, '#3a2a22'); p(2, 2, 13, 2, '#3a2a22'); p(4, 4, 4, 1, '#2a1e1a'); p(5, 5, 2, 1, '#2a1e1a'); p(12, 4, 1, 5, '#55575e');
    p(9, 9, 7, 1, '#44464e'); for (let i = 0; i < 4; i++) p(9 + i * 2, 9, 1, 17, '#44464e'); p(9, 25, 7, 1, '#44464e'); p(9, 17, 7, 1, '#33353c');
    p(11, 11, 3, 3, '#a8a08a'); p(11, 14, 3, 7, '#4a3a34'); p(11, 21, 1, 4, '#a8a08a'); p(13, 21, 1, 4, '#a8a08a'); p(0, 42, 6, 1, '#2a1e1a'); }, true, 1),
  hanged: (() => { const c = canvas(26, 40), x = c.getContext('2d'); x.drawImage(makeDeadTree(), 0, 0); hanging(pen(x, 0), 21, 11); return c; })(),
  skullpike: make(7, 22, (p) => { p(3, 6, 1, 15, '#3a2a22'); p(1, 0, 5, 4, '#c8c0a8'); p(2, 4, 3, 2, '#a8a08a'); p(2, 2, 1, 1, INK); p(4, 2, 1, 1, INK); p(3, 5, 1, 1, INK); p(2, 8, 3, 1, '#5a1e22'); }, true, 1),
  cart: make(34, 18, (p) => { p(2, 6, 26, 6, '#4a3a2c'); p(2, 6, 26, 1, '#5e4a38'); p(2, 9, 26, 1, '#33271f'); p(26, 2, 2, 5, '#3a2c22'); p(2, 3, 2, 4, '#3a2c22'); p(28, 9, 6, 1, '#3a2c22');
    p(5, 10, 7, 7, '#2a201c'); p(6, 11, 5, 5, '#55463a'); p(8, 13, 1, 1, '#2a201c'); p(19, 13, 9, 3, '#2a201c'); p(20, 14, 7, 1, '#55463a'); p(9, 3, 9, 3, '#6a6050'); p(11, 2, 5, 1, '#6a6050'); }, true, 1),
  stall: make(34, 30, (p) => { p(1, 8, 2, 21, '#3a2c22'); p(31, 8, 2, 21, '#3a2c22'); for (let i = 0; i < 34; i++) p(i, 2 + (i % 8 < 4 ? 0 : 1), 1, 7, i % 8 < 4 ? '#6a2a2a' : '#b8a888'); p(0, 9, 34, 1, '#3a1a1c');
    p(2, 18, 30, 4, '#5a4634'); p(2, 18, 30, 1, '#6e5840'); p(3, 22, 28, 6, '#3a2c22'); p(6, 15, 4, 3, '#8a6a3a'); p(13, 14, 3, 4, '#55575e'); p(19, 16, 5, 2, '#7a3034'); p(26, 15, 3, 3, '#5a8a4a'); }, true, 1),
  barrel: make(10, 13, (p) => { p(1, 0, 8, 12, '#5a4030'); p(0, 2, 10, 8, '#5a4030'); p(1, 0, 8, 1, '#7a5a40'); p(0, 3, 10, 1, '#2e2e36'); p(0, 8, 10, 1, '#2e2e36'); p(3, 1, 1, 11, '#44301f'); p(6, 1, 1, 11, '#44301f'); }, true, 1),
  hay: make(20, 13, (p) => { p(2, 3, 16, 9, '#8a7a3e'); p(4, 1, 12, 2, '#8a7a3e'); for (let i = 0; i < 9; i++) p(3 + i * 2, 2 + (i * 5) % 7, 1, 3, i % 2 ? '#a89448' : '#6a5a2e'); p(2, 11, 16, 1, '#4a4020'); }, true, 1),
  board: make(22, 24, (p) => { p(2, 4, 2, 19, '#3a2c22'); p(18, 4, 2, 19, '#3a2c22'); p(0, 3, 22, 13, '#5a4634'); p(0, 3, 22, 1, '#6e5840'); p(0, 0, 22, 3, '#3a2c22');
    p(3, 6, 6, 7, '#c8c0a8'); p(4, 8, 4, 1, '#55463a'); p(4, 10, 3, 1, '#55463a'); p(11, 5, 7, 5, '#b8b09a'); p(12, 7, 5, 1, '#7a3034'); p(12, 11, 6, 4, '#c8c0a8'); p(13, 12, 3, 1, '#55463a'); p(6, 6, 1, 1, '#7a3034'); }, true, 1),
  banner: make(10, 34, (p) => { p(1, 0, 2, 33, '#3a2c22'); p(3, 2, 6, 14, '#5a1e22'); p(3, 2, 6, 1, '#7a2a2e'); p(5, 6, 2, 5, '#b8962e'); p(4, 8, 4, 1, '#b8962e'); p(3, 16, 2, 2, '#5a1e22'); p(7, 16, 2, 2, '#5a1e22'); }, true, 1),
  shrine: make(16, 26, (p) => { p(2, 14, 12, 11, STD); p(1, 12, 14, 3, ST); p(6, 0, 4, 13, ST); p(3, 3, 10, 3, ST); p(9, 0, 1, 13, STD); p(4, 17, 2, 3, '#e8d8a0'); p(10, 18, 2, 2, '#e8d8a0'); p(4, 16, 1, 1, '#f29b2c'); p(10, 17, 1, 1, '#f29b2c'); p(2, 23, 4, 1, MOSS); }, true, 1),
  laundry: make(30, 16, (p) => { p(0, 0, 1, 15, '#3a2c22'); p(29, 0, 1, 15, '#3a2c22'); p(1, 2, 28, 1, '#6a6050'); p(4, 3, 5, 7, '#8a8478'); p(11, 3, 4, 9, '#5a4a5a'); p(17, 3, 6, 5, '#b8b09a'); p(24, 3, 3, 8, '#6a5a44'); }, false, 1),
  coop: make(18, 14, (p) => { p(1, 5, 16, 8, '#4a3a2c'); p(0, 3, 18, 3, '#6a5a2e'); p(2, 1, 14, 2, '#8a7a3e'); p(7, 8, 4, 5, '#1a1418'); p(2, 7, 3, 1, '#33271f'); p(13, 7, 3, 1, '#33271f'); }, true, 1),
  lighthouse: make(40, 92, (p) => {
    for (let y = 18; y < 90; y++) { const hw = Math.round(9 + (y - 18) * 0.11); for (let i = 20 - hw; i < 20 + hw; i++) p(i, y, 1, 1, i > 20 + hw - 5 ? '#44464e' : i < 20 - hw + 2 ? '#8a8c92' : (y % 9 === 0 || (i + (y >> 3) * 5) % 11 === 0) ? '#55575e' : '#6c6e76'); }
    p(8, 16, 24, 3, '#3a3c44'); p(10, 6, 20, 10, '#22242a'); p(12, 7, 16, 8, '#1a3a30'); p(15, 8, 10, 6, '#3fd89a'); p(18, 9, 4, 4, '#d8ffe8'); p(11, 6, 1, 10, '#55575e'); p(19, 6, 1, 10, '#44464e'); p(28, 6, 1, 10, '#55575e');
    p(9, 3, 22, 3, '#3a3c44'); p(13, 1, 14, 2, '#2c2d34'); p(19, 0, 2, 1, '#2c2d34'); p(16, 76, 8, 14, '#1a1418'); p(17, 77, 6, 13, '#3a2c22'); p(21, 83, 1, 1, '#b8962e');
    p(17, 34, 4, 6, '#14161a'); p(21, 54, 4, 6, '#14161a'); p(6, 60, 4, 2, MOSS); p(28, 80, 5, 2, MOSS); p(12, 88, 3, 1, MOSS);
  }, true, 1),
  boat: make(34, 13, (p) => { p(3, 5, 28, 6, '#3a2e28'); p(1, 4, 32, 2, '#4e4038'); p(0, 3, 2, 2, '#4e4038'); p(32, 3, 2, 2, '#4e4038'); p(5, 6, 24, 3, '#1e1816'); p(10, 5, 2, 4, '#5a4a3e'); p(21, 5, 2, 4, '#5a4a3e'); p(4, 10, 26, 1, '#2a201c'); p(14, 1, 1, 5, '#6a5a44'); p(15, 2, 12, 1, '#6a5a44'); }, true, 1),
  cage: make(18, 24, (p) => { p(0, 0, 18, 2, '#33353c'); p(0, 21, 18, 2, '#33353c'); for (let i = 0; i < 6; i++) p(1 + i * 3, 2, 1, 19, '#55575e'); p(0, 11, 18, 1, '#44464e'); p(13, 10, 3, 3, '#8a7a4a'); }, true, 1),
  cageOpen: make(18, 24, (p) => { p(0, 0, 18, 2, '#33353c'); p(0, 21, 18, 2, '#33353c'); for (let i = 0; i < 3; i++) p(1 + i * 3, 2, 1, 19, '#55575e'); p(16, 2, 1, 19, '#55575e'); p(0, 11, 8, 1, '#44464e'); }, true, 1),
  net: make(20, 14, (p) => { p(0, 0, 1, 13, '#3a2c22'); p(19, 0, 1, 13, '#3a2c22'); for (let i = 0; i < 6; i++) { p(1, 2 + i * 2, 18, 1, 'rgba(138,124,96,0.7)'); p(2 + i * 3, 1, 1, 11, 'rgba(138,124,96,0.5)'); } p(7, 6, 3, 2, '#8a929a'); p(13, 4, 2, 1, '#8a929a'); }, false, 1),
  wrackfire: make(14, 7, (p) => { p(1, 3, 12, 3, '#33271f'); p(3, 1, 3, 5, '#44362a'); p(8, 1, 3, 5, '#2e221c'); p(0, 5, 2, 2, '#55575e'); p(12, 5, 2, 2, '#55575e'); }, true),
});
for (const k of ['pine0', 'pine1', 'pine2', 'pine4', 'oak', 'oak1', 'dead', 'rock', 'log', 'stump']) prop[k + 'f'] = flipX(prop[k]);
export const hen = both([0, 1].map((f) => sprite(f ? ['.....rw.', '....www.', '.wwwwwy.', 'wwwwww..', '.wwww...', '..o..o..'] : ['.....rw.', '....www.', '.wwwwwy.', 'wwwwww..', '.wwww...', '...oo...'], { w: '#b8b0a0', r: '#a8323a', y: '#c8a040', o: '#8a6a3a' })));

// ================================================================ materials and workplaces
Object.assign(icon, {
  ore: sprite(['..ddd...', '.dDDod..', 'dDoDDDd.', 'dDDDoDd.', '.dDoDd..', '..ddd...'], { d: '#3a3a44', D: '#6a6a74', o: '#c8703a' }),
  coal: sprite(['..kkk...', '.kKKkk..', 'kKkkKkk.', 'kkKkkKk.', '.kkkKk..', '..kkk...'], { k: '#15141a', K: '#3a3840' }),
  wood: sprite(['......bb', '....bbBb', '..bbBBb.', 'bbBBbb..', 'bBbb....', 'bb......'], { b: '#3f2f26', B: '#8a6a4a' }),
  bone: sprite(['ww....ww', 'www..ww.', '..www...', '..www...', '.ww..www', 'ww....ww'], { w: '#d8d0b8' }),
  silk: sprite(['w..w..w.', '.w.w.w..', '..www...', 'wwwwwww.', '..www...', '.w.w.w..', 'w..w..w.'], { w: '#e0e0ea' }),
  gland: sprite(['...g....', '..gGg...', '.gGGGg..', '.gGyGg..', '.gGGGg..', '..ggg...'], { g: '#3a5a2a', G: '#8fc850', y: '#e0f090' }),
  tusk: sprite(['.....ww.', '....www.', '...www..', '..www...', '.ww.....', 'w.......'], { w: '#e8e0c8' }),
  shell: sprite(['..rrrr..', '.rRRRRr.', 'rRrRRrRr', 'rRRRRRRr', '.rrrrrr.'], { r: '#6a3a34', R: '#b06a5a' }),
  dust: sprite(['..c..c..', '.c.cc...', '..cCCc.c', '.cCwCc..', '..cCCc..', '.c.cc.c.'], { c: '#5fc8b0', C: '#8ff0d8', w: '#ffffff' }),
  ingot: sprite(['..dddddd', '.dLLLLLd', 'dLLLLLd.', 'dDDDDDd.', 'dddddd..'], { d: '#3a3a44', D: '#6a6a74', L: '#9a9aa4' }),
  steel: sprite(['..dddddd', '.dLLLLLd', 'dLLwLLd.', 'dDDDDDd.', 'dddddd..'], { d: '#2a3440', D: '#6a7a8a', L: '#b8c8d8', w: '#ffffff' }),
  cured: sprite(['.bbbbbb.', 'bBBBBBBb', 'bBBbbBBb', 'bBBBBBBb', '.bbbbbb.'], { b: '#4a3020', B: '#9a6a44' }),
  saltiron: sprite(['.gg..r..', 'gGGgrRr.', '.gGGGrr.', '..gGGg..', '.rrgGGg.', '.r..gg..'], { g: '#3a4a4a', G: '#6a8a84', r: '#8a4a2a', R: '#c8703a' }),
});
Object.assign(prop, {
  ore: make(13, 9, (p) => { p(2, 2, 9, 6, '#4a4a54'); p(1, 4, 11, 4, '#4a4a54'); p(3, 2, 6, 1, '#7a7a84'); p(4, 4, 2, 1, '#c8703a'); p(8, 5, 2, 1, '#c8703a'); p(6, 3, 1, 1, '#e89050'); p(3, 6, 1, 1, '#c8703a'); p(9, 3, 1, 1, '#8a4a2a'); }),
  deadfall: make(14, 8, (p) => { p(1, 5, 12, 2, '#3f2f26'); p(1, 5, 12, 1, '#7a5c44'); p(3, 2, 9, 2, '#4a382c'); p(3, 2, 9, 1, '#8a6a4a'); p(0, 5, 1, 2, '#a88a68'); p(12, 2, 1, 2, '#a88a68'); p(6, 0, 1, 2, '#3f2f26'); }),
  rack: make(16, 15, (p) => { p(1, 1, 1, 13, '#3f2f26'); p(14, 1, 1, 13, '#3f2f26'); p(1, 1, 14, 1, '#6a5444'); p(1, 12, 14, 1, '#4a382c'); p(4, 3, 8, 8, '#8a6a4a'); p(5, 4, 6, 6, '#a8845c'); p(3, 2, 1, 1, '#c8c0a8'); p(12, 2, 1, 1, '#c8c0a8'); p(3, 11, 1, 1, '#c8c0a8'); p(12, 11, 1, 1, '#c8c0a8'); p(7, 6, 2, 2, '#8a6a4a'); }),
});

// ================================================================ indoors
Object.assign(prop, {
  iwall: make(16, 26, (p) => { p(0, 0, 16, 26, '#3a2c24'); p(0, 3, 16, 19, '#6a5c48'); p(0, 3, 16, 1, '#7a6c56'); p(0, 0, 16, 3, '#2a1e1a'); p(0, 22, 16, 4, '#2a1e1a'); p(7, 3, 2, 19, '#3a2c24'); p(1, 9, 2, 1, '#5a4c3c'); p(11, 15, 3, 1, '#5a4c3c'); p(12, 6, 1, 1, '#5a4c3c'); }, false),
  iwallwin: make(16, 26, (p) => { p(0, 0, 16, 26, '#3a2c24'); p(0, 3, 16, 19, '#6a5c48'); p(0, 0, 16, 3, '#2a1e1a'); p(0, 22, 16, 4, '#2a1e1a'); p(4, 7, 8, 9, '#2a1e1a'); p(5, 8, 6, 7, '#26323e'); p(7, 8, 1, 7, '#2a1e1a'); p(5, 11, 6, 1, '#2a1e1a'); p(5, 8, 2, 2, '#3e5466'); }, false),
  ibed: make(14, 28, (p) => { p(0, 0, 14, 28, '#3f2f26'); p(1, 1, 12, 3, '#5a4434'); p(1, 4, 12, 23, '#8a8272'); p(2, 5, 10, 6, '#c8c0a8'); p(3, 6, 8, 4, '#d8d0b8'); p(1, 12, 12, 15, '#5a3a34'); p(1, 12, 12, 2, '#7a4a40'); p(3, 17, 1, 1, '#7a4a40'); p(9, 21, 1, 1, '#7a4a40'); p(1, 25, 12, 2, '#4a2e2a'); }),
  hearth: make(22, 24, (p) => { p(0, 2, 22, 22, '#55575e'); p(0, 0, 22, 3, '#7d7f86'); p(2, 4, 18, 1, '#44464d'); p(5, 10, 12, 14, '#141216'); p(4, 9, 14, 2, '#3a3c43'); p(1, 7, 3, 1, '#44464d'); p(18, 13, 3, 1, '#44464d'); p(2, 17, 2, 1, '#44464d'); p(9, 5, 4, 3, '#3a3c43'); }),
  itable: make(20, 14, (p) => { p(0, 2, 20, 6, '#6a5040'); p(0, 2, 20, 1, '#8a6a54'); p(0, 7, 20, 1, '#3f2f26'); p(1, 8, 2, 5, '#3f2f26'); p(17, 8, 2, 5, '#3f2f26'); p(4, 0, 3, 3, '#8a7a5a'); p(5, 1, 1, 1, '#c8b890'); p(12, 1, 4, 2, '#b8b0a0'); p(13, 0, 2, 1, '#8a8272'); }),
  ishelf: make(14, 24, (p) => { p(0, 0, 14, 24, '#3f2f26'); p(1, 1, 12, 6, '#1e1614'); p(1, 9, 12, 6, '#1e1614'); p(1, 17, 12, 6, '#1e1614'); p(2, 3, 2, 4, '#8a7a5a'); p(5, 4, 3, 3, '#5a8a4a'); p(9, 2, 2, 5, '#9fb7c4'); p(2, 11, 4, 4, '#b8b0a0'); p(8, 12, 3, 3, '#b8323a'); p(3, 19, 3, 4, '#6a5040'); p(8, 20, 4, 3, '#c8b890'); }),
  istool: make(8, 8, (p) => { p(0, 1, 8, 3, '#6a5040'); p(0, 1, 8, 1, '#8a6a54'); p(1, 4, 1, 3, '#3f2f26'); p(6, 4, 1, 3, '#3f2f26'); }),
  irack: make(16, 20, (p) => { p(0, 2, 1, 18, '#3f2f26'); p(15, 2, 1, 18, '#3f2f26'); p(0, 5, 16, 1, '#5a4434'); p(0, 15, 16, 1, '#5a4434'); p(3, 0, 1, 17, '#b8bec6'); p(2, 14, 3, 1, '#8a7a4a'); p(7, 1, 1, 18, '#6a5040'); p(6, 1, 3, 3, '#b8bec6'); p(11, 3, 1, 15, '#6a5040'); p(10, 2, 4, 4, '#8a8e96'); }),
  iloom: make(16, 22, (p) => { p(0, 0, 2, 22, '#3f2f26'); p(14, 0, 2, 22, '#3f2f26'); p(0, 0, 16, 2, '#5a4434'); p(0, 16, 16, 2, '#5a4434'); for (let i = 3; i < 13; i += 2) p(i, 2, 1, 14, '#c8c0a8'); p(2, 9, 12, 5, '#6a3a40'); p(2, 11, 12, 1, '#8a5a50'); }),
  ibottles: make(12, 8, (p) => { p(1, 3, 2, 5, '#3a5a4a'); p(1, 1, 1, 2, '#3a5a4a'); p(5, 4, 3, 4, '#5a4434'); p(6, 2, 1, 2, '#5a4434'); p(9, 5, 3, 2, '#3a5a4a'); }),
  imat: make(16, 5, (p) => { p(0, 0, 16, 5, '#4a3a2c'); p(1, 1, 14, 3, '#6a5a40'); p(3, 2, 10, 1, '#4a3a2c'); }, false),
  idried: make(14, 10, (p) => { p(0, 0, 14, 1, '#3f2f26'); p(2, 1, 2, 6, '#5c7a48'); p(6, 1, 2, 8, '#7a6a3a'); p(10, 1, 2, 5, '#6a4a5a'); p(3, 7, 1, 2, '#4a6038'); p(11, 6, 1, 2, '#5a3a4a'); }),
});

Object.assign(icon, {
  bow: sprite(['..bb....', '.b..s...', 'b....s..', 'b.....s.', 'b....s..', '.b..s...', '..bb....'], { b: '#8a6a4a', s: '#c8c0a8' }),
  arrow: sprite(['......ww', '.....sw.', '....s...', '...s....', 'f.s.....', 'ff......', '.f......'], { w: '#cfd6dc', s: '#8a6a4a', f: '#c8c0a8' }),
});

Object.assign(LOOKS, {
  wolfcoat: { armor: 'fur', fur: '#7a7a86', head: 'hair', hair: '#4a3a2c', skin: '#d0a07a', tunic: '#5a4a3c', trim: '#3a2c22', legs: '#3d3530', boots: '#2e2420' },
  brigandine: { armor: 'studs', head: 'hair', hair: '#4a3a2c', skin: '#d0a07a', tunic: '#5a3a26', trim: '#3a2418', legs: '#3a3230', boots: '#241c1a' },
  shellmail: { armor: 'shell', head: 'hair', hair: '#4a3a2c', skin: '#d0a07a', tunic: '#6a7078', trim: '#3a4048', legs: '#3d3d46', boots: '#2a2226' },
});
Object.assign(icon, {
  helm: sprite(['..mmmm..', '.mMMMMm.', 'mMMMMMMm', 'mMMMMMMm', 'dddddddd', '.m.dd.m.', '.m....m.'], { m: '#6a6e78', M: '#9a9ea8', d: '#3a3c44' }),
});
