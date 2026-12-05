// Rüesteli – a tiny cozy farming game.

import { input } from './input.js';
import * as audio from './audio.js';
import { drawText, textWidth, wrap } from './font.js';
import * as art from './art.js';
import * as world from './world.js';

const W = 320, H = 180, TS = 16;
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
if (IS_TOUCH) document.body.classList.add('touch');
const K = IS_TOUCH ? { act: 'A', alt: 'B' } : { act: 'SPACE', alt: 'Q' };

// ---------------------------------------------------------------- screen
const screen = document.getElementById('screen');
const sctx = screen.getContext('2d');
const buffer = art.canvas(W, H);
const ctx = buffer.getContext('2d');
function resize() {
  const fit = Math.min(innerWidth / W, innerHeight / H);
  const s = fit >= 2 ? Math.floor(fit) : fit;
  const k = Math.max(1, Math.ceil(s));
  screen.width = W * k; screen.height = H * k;
  screen.style.width = Math.floor(W * s) + 'px';
  screen.style.height = Math.floor(H * s) + 'px';
  sctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- data
const CROPS = {
  turnip: { name: 'Turnip', seed: 8, sell: 22, days: 3, unlock: 0 },
  carrot: { name: 'Carrot', seed: 15, sell: 40, days: 4, unlock: 150 },
  strawberry: { name: 'Strawberry', seed: 35, sell: 28, days: 5, regrow: 2, unlock: 400 },
  pumpkin: { name: 'Pumpkin', seed: 60, sell: 210, days: 7, unlock: 900 },
};
const ORDER = ['turnip', 'carrot', 'strawberry', 'pumpkin'];
const GOAL = 2500;
const CAN = { price: 200, unlock: 150, size: 20 };
const SAVE_KEY = 'ruesteli-save-v1';
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DARK = '#4a3426', MUTED = '#9c8468', CREAM = '#f6ead2', ACCENT = '#c8553d';

function newState() {
  return {
    day: 1, time: 6 * 60, gold: 60, earned: 0, weather: 'sun',
    seeds: { turnip: 8, carrot: 0, strawberry: 0, pumpkin: 0 },
    bag: { turnip: 0, carrot: 0, strawberry: 0, pumpkin: 0 },
    ship: {}, sel: 'turnip', water: 10, canMax: 10,
    plots: {}, seen: { turnip: true }, goal: false, love: 0,
  };
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.day) {
      const d = newState();
      return { ...d, ...s, seeds: { ...d.seeds, ...s.seeds }, bag: { ...d.bag, ...s.bag } };
    }
  } catch { /* fresh start */ }
  return null;
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* storage full or blocked */ } }

let hasSave = !!loadSave();
let S = loadSave() || newState();
const unlocked = (c) => S.earned >= CROPS[c].unlock;

// ---------------------------------------------------------------- actors & fx
const player = { x: world.SPAWN.x, y: world.SPAWN.y, dir: 'down', walkT: 0, moving: false, bump: 0, hold: null };
const cat = { x: world.SPAWN.x + 22, y: world.SPAWN.y + 6, face: 1, pose: 'sit', goal: null, timer: 2, walkT: 0, zT: 0 };
const cam = { x: 0, y: 0 };
let mode = 'title', t = 0, saveT = 0, smokeT = 0;
let particles = [], floaters = [];
let dialog = null, shop = null, night = null, seedHint = 0, binOpen = 0, celebrate = 0;

const rand = (a, b) => a + Math.random() * (b - a);
const butterflies = Array.from({ length: 5 }, (_, i) => ({
  x: rand(60, world.WW - 60), y: rand(60, world.WH - 60), ph: rand(0, 6.28), c: ['#f7f3e8', '#f6d55c', '#8fb8ef', '#f19bb0', '#f7f3e8'][i],
}));
const fireflies = Array.from({ length: 16 }, () => ({ x: rand(40, world.WW - 40), y: rand(50, world.WH - 40), ph: rand(0, 6.28) }));
const drops = Array.from({ length: 90 }, () => ({ x: rand(0, W + 40), y: rand(0, H), v: rand(160, 220) }));
const stars = Array.from({ length: 50 }, (_, i) => ({ x: art.hash(i, 1, 5) * W, y: art.hash(i, 2, 5) * H, ph: art.hash(i, 3, 5) * 6 }));

function burst(x, y, n, o) {
  for (let i = 0; i < n; i++) {
    const life = rand(o.life * 0.6, o.life);
    particles.push({
      x: x + rand(-o.spread || 0, o.spread || 0), y: y + rand(-(o.spreadY ?? o.spread ?? 0), o.spreadY ?? o.spread ?? 0),
      vx: rand(o.vx[0], o.vx[1]), vy: rand(o.vy[0], o.vy[1]), g: o.g || 0, life, max: life,
      c: Array.isArray(o.c) ? o.c[Math.floor(Math.random() * o.c.length)] : o.c, s: o.s || 1, icon: o.icon,
    });
  }
}
function floater(text, icon, x = player.x, y = player.y - 24) { floaters.push({ text, icon, x, y, t: 0 }); }

// ---------------------------------------------------------------- time & light
const nightAmt = () => {
  const h = S.time / 60;
  if (h < 7) return Math.max(0, Math.min(1, 7 - h)) * 0.4;
  if (h < 18.5) return 0;
  return Math.min(1, (h - 18.5) / 2);
};
function skyTint() {
  const h = S.time / 60;
  let c;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  if (h < 7.5) c = [255, 170, 150, 0.2 * Math.max(0, 1 - (h - 6) / 1.5)];
  else if (h < 16.5) c = [0, 0, 0, 0];
  else if (h < 19) c = [255, 140, 70, 0.22 * (h - 16.5) / 2.5];
  else if (h < 21) c = mix([255, 140, 70, 0.22], [22, 26, 64, 0.6], (h - 19) / 2);
  else c = [22, 26, 64, 0.6];
  if (S.weather === 'rain') {
    const rc = [60, 72, 100, 0.28];
    c = c[3] < rc[3] ? mix(c, rc, 0.8) : mix(c, rc, 0.3);
    c[3] = Math.max(c[3], 0.26);
  }
  return c;
}
const clock = () => {
  const m = Math.floor(S.time);
  return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor((m % 60) / 10) * 10).padStart(2, '0');
};

// ---------------------------------------------------------------- flow
function startGame(fresh) {
  if (fresh) { S = newState(); localStorage.removeItem(SAVE_KEY); }
  placeAtDoor();
  mode = 'play';
  audio.setRain(S.weather === 'rain');
  if (fresh) {
    say([
      'WELCOME TO YOUR LITTLE FARM! THE MEADOW BELOW THE HOUSE IS YOURS TO TEND.',
      `TILL THE SOIL, PLANT SEEDS AND WATER THEM ONCE A DAY. PRESS ${K.act} ON A PATCH OF MEADOW.`,
      'PUT YOUR HARVEST IN THE WOODEN BIN NEXT TO THE HOUSE. YOU GET PAID OVERNIGHT.',
      'BUY MORE SEEDS AT THE STAND. SLEEP IN YOUR HOUSE TO END THE DAY. MOCHI THE CAT WILL KEEP YOU COMPANY ♥',
    ]);
  }
}
function placeAtDoor() {
  player.x = world.SPAWN.x; player.y = world.SPAWN.y; player.dir = 'down'; player.hold = null;
  cat.x = player.x + 22; cat.y = player.y + 6; cat.pose = 'sit'; cat.goal = null; cat.timer = 2;
  snapCam();
}
function say(pages, onDone) { dialog = { pages, i: 0, chars: 0, onDone }; mode = 'dialog'; }

function goToBed(passedOut) {
  mode = 'night';
  night = { phase: 'out', t: 0, passedOut, info: null };
  audio.sfx.sleep();
}

function newDay(passedOut) {
  const lines = [];
  let income = 0;
  for (const c of ORDER) {
    const n = S.ship[c] || 0;
    if (!n) continue;
    const v = n * CROPS[c].sell;
    income += v;
    lines.push({ c, text: `${n} ${CROPS[c].name}${n > 1 ? 'S' : ''}`, v });
  }
  S.gold += income; S.earned += income; S.ship = {};
  for (const k in S.plots) {
    const pl = S.plots[k];
    if (pl.crop && !pl.crop.ripe && pl.wet) {
      pl.crop.grown++;
      if (pl.crop.grown >= CROPS[pl.crop.type].days) pl.crop.ripe = true;
    }
    pl.wet = false;
  }
  S.day++;
  S.time = 6 * 60;
  S.weather = S.day > 2 && Math.random() < 0.22 ? 'rain' : 'sun';
  if (S.weather === 'rain') for (const k in S.plots) S.plots[k].wet = true;
  S.water = S.canMax;
  const notes = [];
  for (const c of ORDER) if (!S.seen[c] && unlocked(c)) { S.seen[c] = true; notes.push(`THE STAND NOW SELLS ${CROPS[c].name} SEEDS!`); }
  if (!S.seen.can && S.earned >= CAN.unlock) { S.seen.can = true; notes.push('A BIGGER WATERING CAN IS FOR SALE!'); }
  let goalNow = false;
  if (!S.goal && S.earned >= GOAL) { S.goal = true; goalNow = true; }
  placeAtDoor();
  save(); hasSave = true;
  return { lines, income, notes, passedOut, goalNow };
}

// ---------------------------------------------------------------- interactions
function target() {
  const [dx, dy] = DIRS[player.dir];
  return { tx: Math.floor(player.x / TS) + dx, ty: Math.floor((player.y - 3) / TS) + dy };
}
const inStall = (tx, ty) => tx >= world.STALL.tx && tx < world.STALL.tx + world.STALL.w && ty >= world.STALL.ty && ty < world.STALL.ty + world.STALL.h;

function actionFor(tx, ty) {
  const cx = tx * TS + 8, cy = ty * TS + 8;
  if (Math.abs(cat.x - cx) < 11 && Math.abs(cat.y - 4 - cy) < 11) return { label: 'PET', fn: petCat };
  if (tx === world.DOOR.tx && ty === world.DOOR.ty) return { label: 'SLEEP', fn: () => { mode = 'sleep'; audio.sfx.select(); } };
  if (tx === world.BIN.tx && ty === world.BIN.ty) return { label: 'SHIP', fn: ship };
  if (inStall(tx, ty)) return { label: 'SHOP', fn: openShop };
  const tt = world.tileAt(tx, ty);
  if (tt === world.WATER) return { label: S.water < S.canMax ? 'REFILL' : '', fn: refill };
  if (tt !== world.FIELD) return null;
  const pl = S.plots[tx + ',' + ty];
  if (!pl) return { label: 'TILL', fn: () => till(tx, ty) };
  if (pl.crop) {
    if (pl.crop.ripe) return { label: 'HARVEST', fn: () => harvest(tx, ty) };
    if (!pl.wet) return { label: 'WATER', fn: () => water(tx, ty) };
    const left = CROPS[pl.crop.type].days - pl.crop.grown;
    return { label: left === 1 ? 'READY TOMORROW' : `${left} DAYS LEFT`, info: true };
  }
  if (S.seeds[S.sel] > 0) return { label: 'PLANT', fn: () => plant(tx, ty) };
  return { label: 'NO SEEDS', info: true, fn: () => { floater('BUY SEEDS AT THE STAND'); audio.sfx.deny(); } };
}

function interact() {
  const { tx, ty } = target();
  const a = actionFor(tx, ty);
  if (a && a.fn) { a.fn(); player.bump = 0.12; }
}

function till(tx, ty) {
  S.plots[tx + ',' + ty] = { wet: S.weather === 'rain', crop: null };
  audio.sfx.till();
  burst(tx * TS + 8, ty * TS + 10, 10, { spread: 5, vx: [-35, 35], vy: [-60, -20], g: 220, life: 0.45, c: ['#8a5838', '#a46d46', '#6a9e4e'] });
}
function plant(tx, ty) {
  const pl = S.plots[tx + ',' + ty];
  S.seeds[S.sel]--;
  pl.crop = { type: S.sel, grown: 0, ripe: false, seed: Math.random() * 10 };
  audio.sfx.plant();
  burst(tx * TS + 8, ty * TS + 6, 6, { spread: 3, vx: [-15, 15], vy: [-30, -5], g: 160, life: 0.4, c: '#4a2f20' });
  if (S.seeds[S.sel] === 0) {
    const other = ORDER.find((c) => S.seeds[c] > 0);
    if (other) { S.sel = other; seedHint = 2.5; }
  }
}
function water(tx, ty) {
  if (S.water <= 0) { floater('THE CAN IS EMPTY. REFILL IT AT THE POND'); audio.sfx.deny(); return; }
  S.water--;
  S.plots[tx + ',' + ty].wet = true;
  audio.sfx.water();
  burst(tx * TS + 8, ty * TS + 2, 12, { spread: 6, spreadY: 2, vx: [-10, 10], vy: [10, 60], g: 220, life: 0.4, c: ['#8fd0f0', '#d8f0f5', '#6db7d6'] });
}
function harvest(tx, ty) {
  const pl = S.plots[tx + ',' + ty], c = pl.crop, def = CROPS[c.type];
  S.bag[c.type]++;
  if (def.regrow) { c.grown = def.days - def.regrow; c.ripe = false; } else pl.crop = null;
  audio.sfx.harvest();
  player.hold = { icon: art.icon[c.type], t: 0.7 };
  floater(`+1 ${def.name}`);
  burst(tx * TS + 8, ty * TS + 6, 8, { spread: 6, vx: [-20, 20], vy: [-40, -10], g: 40, life: 0.7, c: ['#fff8d0', '#f6e08a'] });
}
function refill() {
  if (S.water >= S.canMax) { floater('THE CAN IS ALREADY FULL'); return; }
  S.water = S.canMax;
  audio.sfx.refill();
  const { tx, ty } = target();
  burst(tx * TS + 8, ty * TS + 8, 14, { spread: 4, vx: [-30, 30], vy: [-70, -30], g: 240, life: 0.5, c: ['#8fd0f0', '#d8f0f5'] });
  floater('CAN REFILLED', art.icon.can);
}
function ship() {
  let n = 0, v = 0;
  for (const c of ORDER) {
    if (!S.bag[c]) continue;
    S.ship[c] = (S.ship[c] || 0) + S.bag[c];
    n += S.bag[c]; v += S.bag[c] * CROPS[c].sell;
    S.bag[c] = 0;
  }
  binOpen = 0.6;
  if (!n) { floater('NOTHING TO SHIP YET'); audio.sfx.select(); return; }
  audio.sfx.coin();
  floater(`+${v}G TOMORROW`, art.icon.coin);
  burst(world.BIN.tx * TS + 8, world.BIN.ty * TS + 2, 5, { spread: 4, vx: [-20, 20], vy: [-60, -40], g: 140, life: 0.7, icon: art.icon.coin });
}
function petCat() {
  cat.pose = 'sit'; cat.goal = null; cat.timer = 3;
  cat.face = player.x < cat.x ? -1 : 1;
  S.love++;
  audio.sfx.pet();
  burst(cat.x, cat.y - 14, 3, { spread: 5, vx: [-6, 6], vy: [-25, -15], life: 1.1, icon: art.icon.heart });
  if (S.love === 1) floater('MOCHI PURRS HAPPILY');
}
function selectSeed(c) {
  if (!unlocked(c)) return;
  S.sel = c; seedHint = 2.5; audio.sfx.select();
}
function cycleSeed() {
  const av = ORDER.filter(unlocked);
  selectSeed(av[(av.indexOf(S.sel) + 1) % av.length]);
}

// ---------------------------------------------------------------- shop
function shopItems() {
  const items = ORDER.map((c) => ({
    kind: 'seed', id: c, name: `${CROPS[c].name} seeds`, price: CROPS[c].seed, locked: !unlocked(c), req: CROPS[c].unlock,
    info: `${CROPS[c].days} DAYS · SELLS FOR ${CROPS[c].sell}G${CROPS[c].regrow ? ' · REGROWS' : ''}`, own: S.seeds[c],
  }));
  items.push({ kind: 'can', name: 'Big watering can', price: CAN.price, locked: S.earned < CAN.unlock, req: CAN.unlock,
    info: `HOLDS ${CAN.size} SPLASHES OF WATER`, sold: S.canMax >= CAN.size });
  return items;
}
function openShop() { mode = 'shop'; shop = { i: 0, hold: 0, rep: 0, msg: 'HI THERE! FRESH SEEDS TODAY.', msgT: 3 }; audio.sfx.open(); }
function buy(silentFail) {
  const it = shopItems()[shop.i];
  const fail = (m) => { if (!silentFail) { shop.msg = m; shop.msgT = 2; audio.sfx.deny(); } return false; };
  if (it.locked) return fail(`EARN ${it.req}G IN TOTAL TO UNLOCK THIS`);
  if (it.sold) return fail('YOU ALREADY HAVE ONE');
  if (S.gold < it.price) return fail('NOT ENOUGH GOLD');
  S.gold -= it.price;
  if (it.kind === 'seed') { S.seeds[it.id]++; if (S.seeds[S.sel] === 0 || S.seeds[it.id] === 1) S.sel = it.id; }
  else { S.canMax = CAN.size; S.water = CAN.size; shop.msg = 'ENJOY YOUR NEW CAN!'; shop.msgT = 2; }
  audio.sfx.coin();
  return true;
}
function updateShop(dt) {
  const n = shopItems().length;
  if (input.hit('up')) { shop.i = (shop.i + n - 1) % n; audio.sfx.select(); }
  if (input.hit('down')) { shop.i = (shop.i + 1) % n; audio.sfx.select(); }
  if (input.hit('act')) { buy(false); shop.hold = 0; shop.rep = 0; }
  else if (input.held('act')) {
    shop.hold += dt;
    if (shop.hold > 0.45) { shop.rep += dt; while (shop.rep > 0.09) { shop.rep -= 0.09; if (!buy(true)) break; } }
  }
  shop.msgT -= dt;
  if (input.hit('alt') || input.hit('back')) { mode = 'play'; shop = null; audio.sfx.select(); }
}

// ---------------------------------------------------------------- movement
function blockedAt(x, y) {
  const l = Math.floor((x - 4) / TS), r = Math.floor((x + 3) / TS), tp = Math.floor((y - 4) / TS), b = Math.floor(y / TS);
  return world.solid(l, tp) || world.solid(r, tp) || world.solid(l, b) || world.solid(r, b);
}
function updatePlay(dt) {
  S.time += dt * 4;
  if (S.time >= 24 * 60) { S.time = 24 * 60; goToBed(true); return; }
  const ix = input.dx, iy = input.dy;
  player.moving = !!(ix || iy);
  if (player.moving) {
    if (ix && !iy) player.dir = ix > 0 ? 'right' : 'left';
    else if (iy && !ix) player.dir = iy > 0 ? 'down' : 'up';
    else {
      const [fx, fy] = DIRS[player.dir];
      if (!(fx === ix || fy === iy)) player.dir = ix > 0 ? 'right' : 'left';
    }
    const k = ix && iy ? Math.SQRT1_2 : 1, sp = 64 * dt;
    const mx = ix * k * sp, my = iy * k * sp;
    if (mx && !blockedAt(player.x + mx, player.y)) player.x += mx;
    if (my && !blockedAt(player.x, player.y + my)) player.y += my;
    player.walkT += dt;
  } else player.walkT = 0;
  if (input.hit('act')) interact();
  if (input.hit('alt')) cycleSeed();
  ORDER.forEach((c, i) => { if (input.hit('s' + (i + 1))) selectSeed(c); });
  saveT += dt;
  if (saveT > 15) { saveT = 0; save(); hasSave = true; }
}

function updateCat(dt) {
  const late = S.time >= 21 * 60;
  const dx = player.x - cat.x, dy = player.y - cat.y, d = Math.hypot(dx, dy);
  cat.timer -= dt;
  if (late) {
    if (cat.pose !== 'sleep') { cat.goal = { x: world.DOOR.tx * TS + 30, y: 6 * TS + 10 }; cat.pose = 'walk'; }
  } else if (d > 80 && mode === 'play') {
    cat.goal = { x: player.x - Math.sign(dx) * 16, y: player.y + 5 }; cat.pose = 'walk'; cat.run = true;
  } else if (cat.timer <= 0) {
    cat.run = false;
    if (Math.random() < 0.45) {
      cat.pose = 'walk'; cat.goal = { x: player.x + rand(-50, 50), y: player.y + rand(-30, 30) }; cat.timer = rand(3, 6);
    } else { cat.pose = Math.random() < 0.25 ? 'sleep' : 'sit'; cat.goal = null; cat.timer = rand(2, 6); }
  }
  if (cat.pose === 'walk' && cat.goal) {
    const gx = cat.goal.x - cat.x, gy = cat.goal.y - cat.y, gd = Math.hypot(gx, gy);
    if (gd < 2) { cat.goal = null; cat.pose = late ? 'sleep' : 'sit'; cat.run = false; return; }
    const sp = (cat.run ? 60 : 26) * dt;
    const nx = cat.x + (gx / gd) * sp, ny = cat.y + (gy / gd) * sp;
    if (world.solid(Math.floor(nx / TS), Math.floor((ny - 2) / TS))) {
      if (late) { cat.x = cat.goal.x; cat.y = cat.goal.y; } else { cat.goal = null; cat.pose = 'sit'; cat.timer = 1.5; }
      return;
    }
    cat.x = nx; cat.y = ny; cat.face = gx < 0 ? -1 : 1; cat.walkT += dt;
  }
  if (cat.pose === 'sleep') {
    cat.zT -= dt;
    if (cat.zT <= 0) { cat.zT = 1.6; floaters.push({ text: 'z', x: cat.x + 4 * cat.face, y: cat.y - 12, t: 0, small: true }); }
  }
}

// ---------------------------------------------------------------- update
function snapCam() {
  cam.x = Math.max(0, Math.min(world.WW - W, player.x - W / 2));
  cam.y = Math.max(0, Math.min(world.WH - H, player.y - 8 - H / 2));
}
function update(dt) {
  t += dt;
  audio.setNight(nightAmt());
  if (input.hit('mute')) audio.toggleMute();

  if (mode === 'title') {
    cam.x = 80 + Math.sin(t * 0.12) * 70; cam.y = 70 + Math.sin(t * 0.09) * 50;
    if (input.hit('act') || input.hit('tap')) { audio.sfx.open(); startGame(!hasSave); }
    else if (hasSave && (input.hit('new') || input.hit('alt'))) { audio.sfx.open(); startGame(true); }
  } else if (mode === 'play') updatePlay(dt);
  else if (mode === 'dialog') {
    dialog.chars += dt * 70;
    if (input.hit('act') || input.hit('tap')) {
      const page = dialog.pages[dialog.i];
      if (dialog.chars < page.length) dialog.chars = page.length;
      else if (++dialog.i >= dialog.pages.length) { const f = dialog.onDone; dialog = null; mode = 'play'; f?.(); }
      else { dialog.chars = 0; audio.sfx.select(); }
    }
  } else if (mode === 'shop') updateShop(dt);
  else if (mode === 'sleep') {
    if (input.hit('act')) goToBed(false);
    else if (input.hit('alt') || input.hit('back')) mode = 'play';
  } else if (mode === 'night') {
    night.t += dt;
    if (night.phase === 'out' && night.t > 1) { night.info = newDay(night.passedOut); night.phase = 'card'; night.t = 0; if (night.info.notes.length) audio.sfx.unlock(); }
    else if (night.phase === 'card' && night.t > 0.8 && (input.hit('act') || input.hit('tap'))) { night.phase = 'in'; night.t = 0; audio.setRain(S.weather === 'rain'); }
    else if (night.phase === 'in' && night.t > 0.8) {
      const goalNow = night.info.goalNow;
      night = null; mode = 'play';
      if (goalNow) {
        celebrate = 6; audio.sfx.unlock();
        say(['YOUR LITTLE FARM IS THRIVING! THE WHOLE VALLEY TALKS ABOUT YOUR HARVESTS.',
          'THANK YOU FOR PLAYING THIS TINY PROOF OF CONCEPT ♥ FEEL FREE TO KEEP FARMING AS LONG AS YOU LIKE.']);
      }
    }
  }

  if (mode !== 'title') {
    if (mode !== 'night') updateCat(dt);
    const tx = Math.max(0, Math.min(world.WW - W, player.x - W / 2));
    const ty = Math.max(0, Math.min(world.WH - H, player.y - 8 - H / 2));
    const k = Math.min(1, dt * 6);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  }

  player.bump = Math.max(0, player.bump - dt);
  if (player.hold && (player.hold.t -= dt) <= 0) player.hold = null;
  binOpen = Math.max(0, binOpen - dt);
  seedHint = Math.max(0, seedHint - dt);

  smokeT -= dt;
  if (smokeT <= 0) {
    smokeT = 0.35;
    particles.push({ x: world.HOUSE.x + art.HOUSE_CHIMNEY.x + rand(-2, 2), y: world.HOUSE.y + art.HOUSE_CHIMNEY.y, vx: rand(3, 7), vy: rand(-12, -8), g: 0, life: 3, max: 3, c: '#ece7e2', smoke: true });
  }
  if (celebrate > 0) {
    celebrate -= dt;
    burst(player.x + rand(-80, 80), cam.y - 4, 2, { vx: [-15, 15], vy: [20, 50], g: 20, life: 3, s: 2, c: ['#e0574b', '#f6d55c', '#8fb8ef', '#f19bb0', '#7fae6a'] });
  }
  if (S.weather === 'rain' && mode !== 'title') {
    for (const d of drops) { d.y += d.v * dt; d.x -= d.v * 0.25 * dt; if (d.y > H) { d.y = -4; d.x = rand(0, W + 40); } }
    if (Math.random() < 0.5) burst(cam.x + rand(0, W), cam.y + rand(0, H), 2, { vx: [-12, 12], vy: [-18, -8], g: 80, life: 0.25, c: '#cde3f2' });
  }
  for (const b of butterflies) {
    b.x += (Math.cos(t * 0.6 + b.ph) * 16 + Math.sin(t * 2.3 + b.ph) * 10) * dt;
    b.y += (Math.sin(t * 0.5 + b.ph * 2) * 12 + Math.cos(t * 3.1 + b.ph) * 8) * dt;
    b.x = Math.max(24, Math.min(world.WW - 24, b.x)); b.y = Math.max(40, Math.min(world.WH - 40, b.y));
  }
  for (const f of fireflies) { f.x += Math.cos(t * 0.4 + f.ph * 3) * 6 * dt; f.y += Math.sin(t * 0.5 + f.ph) * 5 * dt; }
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
  particles = particles.filter((p) => p.life > 0);
  for (const f of floaters) f.t += dt;
  floaters = floaters.filter((f) => f.t < (f.small ? 1.6 : 1.4));
  input.endFrame();
}

// ---------------------------------------------------------------- draw helpers
function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(40,28,24,0.35)'; ctx.fillRect(x + 1, y + 2, w, h);
  ctx.fillStyle = '#5b3a29'; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = CREAM; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#e6d3ad'; ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
}
function shadow(x, y, w) {
  ctx.fillStyle = 'rgba(40,60,30,0.25)';
  ctx.fillRect(x - w / 2 + 1, y - 1, w - 2, 3); ctx.fillRect(x - w / 2, y, w, 1);
}
const blink = (rate = 2) => Math.floor(t * rate) % 2 === 0;

// ---------------------------------------------------------------- world
function drawWorld() {
  const cx = Math.round(cam.x), cy = Math.round(cam.y);
  ctx.drawImage(ground, -cx, -cy);
  for (const s of world.sparkles) {
    const ph = (t * 0.5 + s.ph) % 1;
    if (ph < 0.5) {
      const len = ph < 0.15 || ph > 0.35 ? 2 : 3;
      ctx.fillStyle = 'rgba(235,250,255,0.75)';
      ctx.fillRect(Math.round(s.x - cx + Math.sin(t + s.ph * 6) * 1.5), Math.round(s.y - cy), len, 1);
    }
  }
  const list = [];
  for (const k in S.plots) {
    const [tx, ty] = k.split(',').map(Number), pl = S.plots[k];
    const x = tx * TS - cx, y = ty * TS - cy;
    if (x < -16 || y < -16 || x > W || y > H) continue;
    ctx.drawImage(pl.wet ? art.soil.wet : art.soil.dry, x, y);
    if (pl.crop) {
      const c = pl.crop, def = CROPS[c.type];
      const stage = c.ripe ? 3 : c.grown === 0 ? 0 : c.grown / def.days >= 0.5 ? 2 : 1;
      list.push({ y: ty * TS + 12, d: () => art.drawCrop(ctx, c.type, stage, x, y, t, c.seed) });
    }
  }
  const vis = (x, y, w, h) => x - cx < W && x - cx + w > 0 && y - cy < H && y - cy + h > 0;
  for (const tr of world.trees) if (vis(tr.x - 16, tr.y - 44, 32, 46)) list.push({ y: tr.y, d: () => {
    shadow(Math.round(tr.x - cx), Math.round(tr.y - cy), 18);
    ctx.drawImage(art.trees[tr.v], Math.round(tr.x - 16 - cx), Math.round(tr.y - 43 - cy));
  } });
  for (const b of world.bushes) if (vis(b.x - 9, b.y - 15, 18, 16)) list.push({ y: b.y, d: () => {
    shadow(b.x - cx, b.y - cy, 14); ctx.drawImage(art.bushes[b.v], b.x - 9 - cx, b.y - 14 - cy);
  } });
  list.push({ y: 96, d: drawHouse });
  list.push({ y: (world.BIN.ty + 1) * TS - 1, d: () => ctx.drawImage(art.bin[binOpen > 0 ? 1 : 0], world.BIN.tx * TS - 1 - cx, world.BIN.ty * TS - 4 - cy) });
  list.push({ y: (world.STALL.ty + world.STALL.h) * TS, d: () => ctx.drawImage(art.stall, world.STALL.x - cx, world.STALL.y - cy) });
  list.push({ y: player.y, d: drawPlayer });
  list.push({ y: cat.y, d: drawCat });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) o.d();

  const day = 1 - nightAmt();
  if (day > 0.3 && S.weather !== 'rain') for (const b of butterflies) {
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy), up = Math.sin(t * 18 + b.ph) > 0;
    ctx.fillStyle = b.c;
    if (up) { ctx.fillRect(x - 2, y - 2, 2, 2); ctx.fillRect(x + 1, y - 2, 2, 2); }
    else { ctx.fillRect(x - 2, y, 2, 1); ctx.fillRect(x + 1, y, 2, 1); }
    ctx.fillStyle = art.INK; ctx.fillRect(x, y - 1, 1, 2);
  }
  for (const p of particles) {
    const x = Math.round(p.x - cx), y = Math.round(p.y - cy);
    if (p.icon) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.drawImage(p.icon, x - (p.icon.width >> 1), y - (p.icon.height >> 1)); ctx.globalAlpha = 1; continue; }
    if (p.smoke) {
      const k = p.life / p.max, s = Math.round(1 + (1 - k) * 3);
      ctx.globalAlpha = k * 0.6; ctx.fillStyle = p.c; ctx.fillRect(x, y, s, s); ctx.globalAlpha = 1; continue;
    }
    ctx.fillStyle = p.c; ctx.fillRect(x, y, p.s, p.s);
  }
}
function drawHouse() {
  const x = world.HOUSE.x - Math.round(cam.x), y = world.HOUSE.y - Math.round(cam.y);
  ctx.drawImage(art.house, x, y);
  const n = nightAmt();
  if (n > 0.2 || S.weather === 'rain') for (const w of art.HOUSE_WINDOWS) {
    ctx.fillStyle = '#ffd479'; ctx.fillRect(x + w.x, y + w.y, w.w, w.h);
    ctx.fillStyle = '#fff0b8'; ctx.fillRect(x + w.x + 1, y + w.y + 1, 3, 2);
    ctx.fillStyle = '#c98f4a'; ctx.fillRect(x + w.x + 5, y + w.y, 1, w.h); ctx.fillRect(x + w.x, y + w.y + 4, w.w, 1);
  }
  if (S.goal) {
    const fx = x + 38, fy = y - 2, wave = Math.floor(t * 4) % 2;
    ctx.fillStyle = art.INK; ctx.fillRect(fx, fy, 1, 13);
    ctx.fillStyle = '#e8506a'; ctx.fillRect(fx + 1, fy, 6, 2); ctx.fillRect(fx + 1, fy + 2, 5 - wave, 2); ctx.fillRect(fx + 1, fy + 4, 3, 1);
  }
}
function drawPlayer() {
  const x = Math.round(player.x - cam.x), y = Math.round(player.y - cam.y);
  shadow(x, y, 10);
  const frames = art.player[player.dir];
  let f = 0;
  if (player.moving) {
    const s = Math.floor(player.walkT * 8) % 4;
    f = frames.length === 3 ? [1, 0, 2, 0][s] : [1, 0, 1, 0][s];
  }
  let ox = 0, oy = 0;
  if (player.bump > 0) [ox, oy] = DIRS[player.dir];
  const bob = player.moving && f === 0 ? -1 : 0;
  ctx.drawImage(frames[f], x - 6 + ox, y - 15 + oy + bob);
  if (player.hold) ctx.drawImage(player.hold.icon, x - 4, y - 25);
}
function drawCat() {
  const x = Math.round(cat.x - cam.x), y = Math.round(cat.y - cam.y);
  shadow(x, y, 12);
  const set = cat.face < 0 ? art.cat.l : art.cat.r;
  const img = cat.pose === 'walk' ? set.walk[Math.floor(cat.walkT * (cat.run ? 10 : 6)) % 2] : set[cat.pose];
  ctx.drawImage(img, x - 9, y - 12);
}

function lights() {
  const L = [];
  for (const w of art.HOUSE_WINDOWS) L.push({ x: world.HOUSE.x + w.x + w.w / 2, y: world.HOUSE.y + w.y + w.h / 2 + 4, r: 34, s: 0.9, warm: true });
  L.push({ x: world.HOUSE.x + art.HOUSE_LANTERN.x, y: world.HOUSE.y + art.HOUSE_LANTERN.y, r: 26, s: 0.8, warm: true });
  L.push({ x: world.STALL.x + art.STALL_LANTERN.x, y: world.STALL.y + art.STALL_LANTERN.y, r: 30, s: 0.85, warm: true });
  L.push({ x: player.x, y: player.y - 6, r: 34, s: 0.55 });
  for (const f of fireflies) L.push({ x: f.x, y: f.y, r: 7, s: 0.6 * Math.max(0, Math.sin(t * 2 + f.ph)) });
  return L;
}
function drawLighting() {
  const [r, g, b, a] = skyTint();
  if (a < 0.01) return;
  const n = nightAmt(), cx = Math.round(cam.x), cy = Math.round(cam.y);
  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, W, H);
  lctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${a})`;
  lctx.fillRect(0, 0, W, H);
  const L = n > 0.05 ? lights() : [];
  lctx.globalCompositeOperation = 'destination-out';
  for (const l of L) {
    const x = l.x - cx, y = l.y - cy;
    if (x < -l.r || y < -l.r || x > W + l.r || y > H + l.r) continue;
    const gr = lctx.createRadialGradient(x, y, 0, x, y, l.r);
    gr.addColorStop(0, `rgba(0,0,0,${l.s * n})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = gr; lctx.fillRect(x - l.r, y - l.r, l.r * 2, l.r * 2);
  }
  ctx.drawImage(lightC, 0, 0);
  if (n > 0.05) {
    ctx.globalCompositeOperation = 'lighter';
    for (const l of L) {
      if (!l.warm) continue;
      const x = l.x - cx, y = l.y - cy;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, l.r * 0.8);
      gr.addColorStop(0, `rgba(255,170,80,${0.22 * n})`); gr.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = gr; ctx.fillRect(x - l.r, y - l.r, l.r * 2, l.r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const f of fireflies) {
      const k = Math.sin(t * 2 + f.ph);
      if (k < 0.2) continue;
      ctx.fillStyle = `rgba(226,255,140,${k * n})`;
      ctx.fillRect(Math.round(f.x - cx), Math.round(f.y - cy), 1, 1);
    }
  }
}
function drawRain() {
  if (S.weather !== 'rain') return;
  ctx.fillStyle = 'rgba(190,214,236,0.55)';
  for (const d of drops) { const x = Math.round(d.x), y = Math.round(d.y); ctx.fillRect(x, y, 1, 2); ctx.fillRect(x - 1, y + 2, 1, 2); }
}

// ---------------------------------------------------------------- UI
function drawCursor() {
  const { tx, ty } = target();
  const a = actionFor(tx, ty);
  if (!a) return;
  const x = tx * TS - Math.round(cam.x), y = ty * TS - Math.round(cam.y), o = blink(3) ? 0 : 1;
  ctx.fillStyle = '#fff8e0';
  for (const [px, py, sx, sy] of [[x - o, y - o, 1, 1], [x + 15 + o, y - o, -1, 1], [x - o, y + 15 + o, 1, -1], [x + 15 + o, y + 15 + o, -1, -1]]) {
    ctx.fillRect(sx > 0 ? px : px - 2, py, 3, 1);
    ctx.fillRect(px, sy > 0 ? py : py - 2, 1, 3);
  }
  if (a.label) drawText(ctx, a.label, x + 8, Math.max(3, y - 8), a.info ? '#e8e0cc' : '#ffffff', { align: 'center', outline: art.INK });
}
function drawFloaters() {
  for (const f of floaters) {
    const k = f.t / (f.small ? 1.6 : 1.4);
    const x = Math.round(f.x - cam.x), y = Math.round(f.y - cam.y - k * 14);
    ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1;
    if (f.small) drawText(ctx, f.text, x, y, '#e8eef4', { outline: '#3d4a66' });
    else {
      const w = drawText(ctx, f.text, x + (f.icon ? 5 : 0), y, '#ffffff', { align: 'center', outline: art.INK });
      if (f.icon) ctx.drawImage(f.icon, Math.round(x + 5 - w / 2 - f.icon.width - 3), y - 1);
    }
    ctx.globalAlpha = 1;
  }
}
function nextGoal() {
  for (const c of ORDER) if (S.earned < CROPS[c].unlock) return { label: `${CROPS[c].name} seeds`, need: CROPS[c].unlock };
  if (!S.goal) return { label: 'Thriving farm', need: GOAL };
  return null;
}
function drawHUD() {
  const n = nightAmt();
  panel(4, 4, 58, 19);
  ctx.drawImage(S.weather === 'rain' ? art.icon.rain : n > 0.5 ? art.icon.moon : art.icon.sun, 8, 9);
  drawText(ctx, `DAY ${S.day}`, 21, 8, DARK);
  drawText(ctx, clock(), 21, 15, MUTED);

  const gs = String(S.gold), gw = textWidth(gs) + 17;
  panel(W - 4 - gw, 4, gw, 12);
  ctx.drawImage(art.icon.coin, W - gw + 1, 6);
  drawText(ctx, gs, W - 9, 8, DARK, { align: 'right' });

  const ng = nextGoal();
  if (ng) {
    const pw = Math.max(76, textWidth('NEXT: ' + ng.label) + 8), px = W - 4 - pw;
    panel(px, 19, pw, 15);
    drawText(ctx, 'NEXT: ' + ng.label, px + 4, 22, MUTED);
    ctx.fillStyle = '#e2cfa8'; ctx.fillRect(px + 4, 29, pw - 8, 2);
    ctx.fillStyle = '#7fae6a'; ctx.fillRect(px + 4, 29, Math.round((pw - 8) * Math.min(1, S.earned / ng.need)), 2);
  }

  // hotbar
  const crops = ORDER.filter(unlocked);
  const slots = crops.length + 2, sw = 18, gap = 2;
  const total = slots * sw + (slots - 1) * gap + 6;
  let x = Math.round((W - total) / 2);
  const y = H - 22;
  const slot = (sx, sel) => {
    const yy = sel ? y - 2 : y;
    ctx.fillStyle = 'rgba(40,28,24,0.35)'; ctx.fillRect(sx + 1, yy + 2, sw, sw);
    ctx.fillStyle = sel ? ACCENT : '#5b3a29'; ctx.fillRect(sx, yy, sw, sw);
    ctx.fillStyle = sel ? '#fff6e2' : CREAM; ctx.fillRect(sx + 1, yy + 1, sw - 2, sw - 2);
    if (sel) { ctx.fillStyle = ACCENT; ctx.fillRect(sx + 1, yy + 1, sw - 2, 1); }
    return yy;
  };
  for (const c of crops) {
    const sel = S.sel === c, yy = slot(x, sel);
    ctx.drawImage(art.seedIcon[c], x + 5, yy + 3);
    drawText(ctx, S.seeds[c], x + sw - 3, yy + sw - 7, S.seeds[c] ? DARK : '#c4ad8a', { align: 'right' });
    x += sw + gap;
  }
  x += 6;
  let yy = slot(x, false);
  ctx.drawImage(art.icon.can, x + 4, yy + 3);
  ctx.fillStyle = '#e2cfa8'; ctx.fillRect(x + 3, yy + 13, 12, 2);
  ctx.fillStyle = '#6db7d6'; ctx.fillRect(x + 3, yy + 13, Math.round(12 * S.water / S.canMax), 2);
  x += sw + gap;
  yy = slot(x, false);
  ctx.drawImage(art.icon.basket, x + 5, yy + 4);
  const bagN = ORDER.reduce((s, c) => s + S.bag[c], 0);
  if (bagN) drawText(ctx, bagN, x + sw - 3, yy + sw - 7, DARK, { align: 'right' });

  if (seedHint > 0 && mode === 'play') {
    ctx.globalAlpha = Math.min(1, seedHint * 2);
    drawText(ctx, `${CROPS[S.sel].name} seeds`, W / 2, y - 10, '#ffffff', { align: 'center', outline: art.INK });
    ctx.globalAlpha = 1;
  }
}

function drawDialog() {
  const bx = 10, bw = W - 20, bh = 42, by = H - bh - 28;
  panel(bx, by, bw, bh);
  const page = dialog.pages[dialog.i];
  const shown = page.slice(0, Math.floor(dialog.chars));
  wrap(page, bw - 16).reduce((used, line, i) => {
    const part = shown.slice(used, used + line.length);
    drawText(ctx, part, bx + 8, by + 7 + i * 8, DARK);
    return used + line.length + 1;
  }, 0);
  if (dialog.chars >= page.length && blink()) {
    ctx.fillStyle = ACCENT;
    ctx.fillRect(bx + bw - 12, by + bh - 9, 5, 1); ctx.fillRect(bx + bw - 11, by + bh - 8, 3, 1); ctx.fillRect(bx + bw - 10, by + bh - 7, 1, 1);
  }
}
function drawShop() {
  const px = 34, py = 14, pw = 252, ph = 140;
  panel(px, py, pw, ph);
  drawText(ctx, 'SEED STAND', px + 8, py + 7, ACCENT);
  ctx.drawImage(art.icon.coin, px + pw - 14 - textWidth(String(S.gold)) - 10, py + 6);
  drawText(ctx, S.gold, px + pw - 10, py + 7, DARK, { align: 'right' });
  ctx.fillStyle = '#e2cfa8'; ctx.fillRect(px + 6, py + 15, pw - 12, 1);
  shopItems().forEach((it, i) => {
    const y = py + 20 + i * 19;
    if (i === shop.i) {
      ctx.fillStyle = '#efdcb4'; ctx.fillRect(px + 5, y - 2, pw - 10, 18);
      if (blink(3)) { ctx.fillStyle = ACCENT; ctx.fillRect(px + 7, y + 4, 1, 5); ctx.fillRect(px + 8, y + 5, 1, 3); ctx.fillRect(px + 9, y + 6, 1, 1); }
    }
    const icon = it.locked ? art.icon.lock : it.kind === 'seed' ? art.seedIcon[it.id] : art.icon.can;
    ctx.drawImage(icon, px + 13, y + 3);
    const nameCol = it.locked ? '#b8a382' : DARK;
    drawText(ctx, it.name, px + 26, y + 1, nameCol);
    if (it.kind === 'seed' && !it.locked) drawText(ctx, `X${it.own}`, px + 30 + textWidth(it.name), y + 1, MUTED);
    drawText(ctx, it.locked ? `EARN ${it.req}G IN TOTAL TO UNLOCK` : it.info, px + 26, y + 8, it.locked ? '#c4ad8a' : MUTED);
    if (it.sold) drawText(ctx, 'OWNED', px + pw - 10, y + 4, '#7fae6a', { align: 'right' });
    else {
      drawText(ctx, it.price, px + pw - 10, y + 4, it.locked || S.gold < it.price ? '#c4ad8a' : DARK, { align: 'right' });
      ctx.drawImage(art.icon.coin, px + pw - 20 - textWidth(String(it.price)), y + 3);
    }
  });
  ctx.fillStyle = '#e2cfa8'; ctx.fillRect(px + 6, py + ph - 17, pw - 12, 1);
  const msg = shop.msgT > 0 ? shop.msg : `${K.act}: BUY (HOLD FOR MORE)   ${K.alt}: LEAVE`;
  drawText(ctx, msg, px + pw / 2, py + ph - 11, shop.msgT > 0 ? ACCENT : MUTED, { align: 'center' });
}
function drawSleep() {
  const pw = 170, ph = 36, px = (W - pw) / 2, py = 60;
  panel(px, py, pw, ph);
  drawText(ctx, 'GO TO BED AND END THE DAY?', W / 2, py + 8, DARK, { align: 'center' });
  drawText(ctx, `${K.act}: SLEEP     ${K.alt}: NOT YET`, W / 2, py + 22, MUTED, { align: 'center' });
}
function drawNight() {
  if (night.phase === 'out') {
    ctx.fillStyle = `rgba(20,16,32,${Math.min(1, night.t / 0.9)})`; ctx.fillRect(0, 0, W, H); return;
  }
  if (night.phase === 'in') {
    ctx.fillStyle = `rgba(20,16,32,${Math.max(0, 1 - night.t / 0.8)})`; ctx.fillRect(0, 0, W, H); return;
  }
  ctx.fillStyle = '#141020'; ctx.fillRect(0, 0, W, H);
  for (const s of stars) {
    const k = (Math.sin(t * 1.5 + s.ph) + 1) / 2;
    ctx.fillStyle = `rgba(255,244,214,${0.2 + k * 0.6})`; ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
  }
  ctx.globalAlpha = Math.min(1, night.t * 2);
  const info = night.info;
  let y = 26;
  drawText(ctx, `DAY ${S.day}`, W / 2, y, '#fff4dc', { align: 'center', scale: 2 });
  y += 18;
  const wt = S.weather === 'rain' ? 'RAIN TODAY. IT WILL WATER YOUR CROPS.' : 'A SUNNY DAY';
  const ww = textWidth(wt) + 13;
  ctx.drawImage(S.weather === 'rain' ? art.icon.rain : art.icon.sun, Math.round(W / 2 - ww / 2), y - 2);
  drawText(ctx, wt, Math.round(W / 2 - ww / 2) + 13, y, '#cfc4e8');
  y += 13;
  if (info.passedOut) { drawText(ctx, 'YOU DOZED OFF OUTSIDE. MOCHI CURLED UP NEXT TO YOU.', W / 2, y, '#cfc4e8', { align: 'center' }); y += 11; }
  if (info.lines.length) {
    drawText(ctx, 'SHIPPED YESTERDAY', W / 2, y, '#9d93b8', { align: 'center' }); y += 9;
    for (const l of info.lines) {
      ctx.drawImage(art.icon[l.c], W / 2 - 60, y - 2);
      drawText(ctx, l.text, W / 2 - 48, y, '#fff4dc');
      drawText(ctx, `+${l.v}G`, W / 2 + 60, y, '#f6c945', { align: 'right' });
      y += 9;
    }
    drawText(ctx, `TOTAL +${info.income}G`, W / 2 + 60, y + 1, '#f6c945', { align: 'right' }); y += 12;
  } else { drawText(ctx, 'NOTHING SHIPPED YESTERDAY.', W / 2, y, '#9d93b8', { align: 'center' }); y += 11; }
  for (const nt of info.notes) { drawText(ctx, '♥ ' + nt, W / 2, y, '#f6c945', { align: 'center' }); y += 9; }
  if (night.t > 0.8 && blink()) drawText(ctx, `${K.act} TO START THE DAY`, W / 2, H - 14, '#cfc4e8', { align: 'center' });
  ctx.globalAlpha = 1;
}
function drawTitle() {
  ctx.fillStyle = 'rgba(30,20,36,0.35)'; ctx.fillRect(0, 0, W, H);
  drawText(ctx, 'RÜESTELI', W / 2, 44, '#fff4dc', { align: 'center', scale: 3, outline: art.INK });
  drawText(ctx, 'A TINY COZY FARM', W / 2, 70, '#ffe7b0', { align: 'center', outline: art.INK });
  ORDER.forEach((c, i) => ctx.drawImage(art.icon[c], W / 2 - 26 + i * 14, 82));
  if (hasSave) {
    if (blink()) drawText(ctx, `${K.act}: CONTINUE DAY ${S.day}`, W / 2, 112, '#ffffff', { align: 'center', outline: art.INK });
    drawText(ctx, IS_TOUCH ? 'B: NEW FARM' : 'N: NEW FARM', W / 2, 124, '#e8e0cc', { align: 'center', outline: art.INK });
  } else if (blink()) drawText(ctx, IS_TOUCH ? 'TAP TO START' : 'PRESS SPACE TO START', W / 2, 114, '#ffffff', { align: 'center', outline: art.INK });
  if (!IS_TOUCH) drawText(ctx, 'ARROWS/WASD MOVE · SPACE USE · Q SWITCH SEEDS · M MUSIC', W / 2, H - 10, '#e8e0cc', { align: 'center', outline: art.INK });
}

// ---------------------------------------------------------------- frame
const ground = world.buildGround();
const lightC = art.canvas(W, H), lctx = lightC.getContext('2d');

function render() {
  drawWorld();
  drawRain();
  drawLighting();
  if (mode === 'title') drawTitle();
  else {
    if (mode === 'play') drawCursor();
    drawFloaters();
    drawHUD();
    if (mode === 'dialog') drawDialog();
    else if (mode === 'shop') drawShop();
    else if (mode === 'sleep') drawSleep();
    else if (mode === 'night') drawNight();
  }
  sctx.drawImage(buffer, 0, 0, screen.width, screen.height);
}

input.onGesture(() => audio.init());
addEventListener('pagehide', () => { if (mode !== 'title') save(); });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__game = { get S() { return S; }, player, startGame, goToBed, get mode() { return mode; } };
