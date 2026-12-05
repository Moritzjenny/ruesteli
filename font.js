// Tiny 3x5 bitmap font, drawn pixel-perfect into the low-res buffer.

const GLYPHS = {
  A: '.#.|#.#|###|#.#|#.#', B: '##.|#.#|##.|#.#|##.', C: '.##|#..|#..|#..|.##',
  D: '##.|#.#|#.#|#.#|##.', E: '###|#..|##.|#..|###', F: '###|#..|##.|#..|#..',
  G: '.##|#..|#.#|#.#|.##', H: '#.#|#.#|###|#.#|#.#', I: '###|.#.|.#.|.#.|###',
  J: '..#|..#|..#|#.#|.#.', K: '#.#|#.#|##.|#.#|#.#', L: '#..|#..|#..|#..|###',
  M: '#...#|##.##|#.#.#|#...#|#...#', N: '#..#|##.#|#.##|#..#|#..#',
  O: '.#.|#.#|#.#|#.#|.#.', P: '##.|#.#|##.|#..|#..', Q: '.#.|#.#|#.#|##.|.##',
  R: '##.|#.#|##.|#.#|#.#', S: '.##|#..|.#.|..#|##.', T: '###|.#.|.#.|.#.|.#.',
  U: '#.#|#.#|#.#|#.#|###', V: '#.#|#.#|#.#|#.#|.#.', W: '#...#|#...#|#.#.#|##.##|#...#',
  X: '#.#|#.#|.#.|#.#|#.#', Y: '#.#|#.#|.#.|.#.|.#.', Z: '###|..#|.#.|#..|###',
  'Ü': '#.#|...|#.#|#.#|#.#|###', 'Ä': '#.#|.#.|#.#|###|#.#|#.#', 'Ö': '#.#|...|###|#.#|#.#|###',
  0: '###|#.#|#.#|#.#|###', 1: '.#.|##.|.#.|.#.|###', 2: '##.|..#|.#.|#..|###',
  3: '##.|..#|.#.|..#|##.', 4: '#.#|#.#|###|..#|..#', 5: '###|#..|##.|..#|##.',
  6: '.##|#..|###|#.#|###', 7: '###|..#|.#.|.#.|.#.', 8: '###|#.#|###|#.#|###',
  9: '###|#.#|###|..#|##.',
  '.': '.|.|.|.|#', ',': '.|.|.|#|#', '!': '#|#|#|.|#', '?': '##.|..#|.#.|...|.#.',
  ':': '.|#|.|#|.', '-': '...|...|###|...|...', '+': '...|.#.|###|.#.|...',
  '/': '..#|..#|.#.|#..|#..', "'": '#|#|.|.|.', '(': '.#|#.|#.|#.|.#', ')': '#.|.#|.#|.#|#.',
  '%': '#.#|..#|.#.|#..|#.#', '>': '#..|.#.|..#|.#.|#..', '<': '..#|.#.|#..|.#.|..#',
  '"': '#.#|#.#|...|...|...', '*': '...|#.#|.#.|#.#|...', ';': '.|#|.|#|#', '[': '##|#.|#.|#.|##', ']': '##|.#|.#|.#|##',
  '&': '.#..|#.#.|.#..|#.#.|.#.#',
  '·': '.|.|#|.|.', '♥': '.#.#.|#####|#####|.###.|..#..', ' ': '..|..|..|..|..',
};

const widths = {};
for (const k in GLYPHS) widths[k] = Math.max(...GLYPHS[k].split('|').map((r) => r.length));

const cache = new Map();
function glyph(ch, color) {
  const key = ch + color;
  let g = cache.get(key);
  if (g) return g;
  const rows = GLYPHS[ch].split('|');
  const w = widths[ch], h = rows.length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = color;
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') x.fillRect(i, j, 1, 1); });
  g = { c, w, h, off: h - 5 };
  cache.set(key, g);
  return g;
}

const norm = (s) => [...String(s).toUpperCase()].map((ch) => (GLYPHS[ch] ? ch : ' '));

export function textWidth(s, scale = 1) {
  const chars = norm(s);
  let w = 0;
  for (const ch of chars) w += widths[ch] + 1;
  return Math.max(0, w - 1) * scale;
}

function raw(ctx, chars, x, y, color, sc) {
  for (const ch of chars) {
    const g = glyph(ch, color);
    ctx.drawImage(g.c, x, y - g.off * sc, g.w * sc, g.h * sc);
    x += (g.w + 1) * sc;
  }
}

export function drawText(ctx, s, x, y, color = '#fff', o = {}) {
  const chars = norm(s);
  const sc = o.scale || 1;
  const w = textWidth(s, sc);
  if (o.align === 'center') x = Math.round(x - w / 2);
  else if (o.align === 'right') x = Math.round(x - w);
  if (o.outline) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]])
      raw(ctx, chars, x + dx, y + dy, o.outline, sc);
    for (let k = 2; k <= sc; k++) raw(ctx, chars, x, y + k, o.outline, sc);
  }
  if (o.shadow) raw(ctx, chars, x, y + sc, o.shadow, sc);
  raw(ctx, chars, x, y, color, sc);
  return w;
}

export function wrap(s, maxW) {
  const lines = [];
  let line = '';
  for (const word of String(s).split(' ')) {
    const test = line ? line + ' ' + word : word;
    if (textWidth(test) > maxW && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
