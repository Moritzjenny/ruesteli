// Rüesteli – a dark little action RPG. Engine: combat, actors, dialogue, quests, UI.

import { input } from './input.js';
import * as audio from './audio.js';
import { voice } from './voice.js';
import { drawText, textWidth, wrap } from './font.js';
import * as art from './art.js';
import * as world from './world.js';
import { ITEMS, PERKS, QUESTS, NPCS, STATUE_TEXT, BRAZIER_ORDER, TRADES, RECIPES, RANKS, RANK_AT, BUFFS } from './story.js';

const W = 480, H = 270, TS = 16;
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
if (IS_TOUCH) document.body.classList.add('touch');
const PL = world.PL;
const px = (t) => t * TS + 8, py = (t) => t * TS + 15;

// ---------------------------------------------------------------- screen
const screen = document.getElementById('screen');
const sctx = screen.getContext('2d');
const buffer = art.canvas(W, H);
const ctx = buffer.getContext('2d');
ctx.imageSmoothingEnabled = false;
function resize() {
  const fit = Math.min(innerWidth / W, innerHeight / H);
  // fill the window: on a 16:9 screen there is no border at all
  const s = fit, k = Math.max(1, Math.ceil(s));
  screen.width = W * k; screen.height = H * k;
  screen.style.width = Math.round(W * s) + 'px'; screen.style.height = Math.round(H * s) + 'px';
  sctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);
resize();

const BONE = '#d8cfc0', DIM = '#8a8294', GOLD = '#d8b040', BLOOD = '#a8323a', PANEL = '#15111a', EDGE = '#6b5a3a';
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const dirOf = (a) => (Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? 'right' : 'left') : (Math.sin(a) > 0 ? 'down' : 'up'));

// ---------------------------------------------------------------- data
// style: how it moves (melee / pack / ranged / skirmish)      moves: [attack, min distance, max distance, weight]
// guard: parries frontal blows   combo: chained swings   dodge: springs back   tough: shrugs off light hits   shell: armoured front
const RED = '#8a2a30';
const MON = {
  wolf: { name: 'Wolf', beast: 'wolf', hp: 34, dmg: 11, spd: 70, wind: 0.42, rec: 0.5, aggro: 100, xp: 14, lunge: 230, r: 5, style: 'pack', moves: [['lunge', 0, 58, 1]] },
  boar: { name: 'Boar', beast: 'boar', hp: 78, dmg: 17, spd: 46, range: 19, wind: 0.5, rec: 0.9, aggro: 86, xp: 26, r: 6, tough: true, style: 'melee', moves: [['charge', 38, 130, 3], ['swing', 0, 19, 1]] },
  spider: { name: 'Wood spider', beast: 'spider', hp: 26, dmg: 9, spd: 68, wind: 0.34, rec: 0.5, aggro: 92, xp: 14, r: 4, style: 'skirmish', keep: 52, pool: 'web', blood: '#5a6a3a', moves: [['spit', 30, 96, 2], ['leap', 18, 70, 2]] },
  toad: { name: 'Bog toad', beast: 'toad', hp: 46, dmg: 12, spd: 32, wind: 0.6, rec: 1.0, aggro: 100, xp: 18, r: 5, style: 'skirmish', keep: 66, pool: 'poison', blood: '#5a8a4a', moves: [['spit', 30, 112, 3], ['leap', 0, 44, 1]] },
  wisp: { name: 'Corpse-light', beast: 'wisp', hp: 22, dmg: 14, spd: 44, wind: 0.7, rec: 0.8, aggro: 112, xp: 20, r: 3, fly: true, glow: '110,230,200', style: 'skirmish', keep: 72, blood: '#8ff0d8', moves: [['orb', 30, 132, 3], ['blink', 0, 64, 2]] },
  gull: { name: 'Reef gull', beast: 'gull', hp: 16, dmg: 8, spd: 84, wind: 0.34, rec: 0.4, aggro: 112, xp: 8, lunge: 240, r: 4, fly: true, style: 'pack', ring: 56, moves: [['lunge', 0, 72, 1]] },
  crab: { name: 'Reef crab', beast: 'crab', hp: 62, dmg: 16, spd: 40, range: 17, wind: 0.4, rec: 0.7, aggro: 72, xp: 20, r: 6, shell: true, turn: 1.7, style: 'melee', blood: '#8a6a5e', moves: [['swing', 0, 17, 1]] },
  bandit: { name: 'Crow', look: 'bandit', hp: 58, dmg: 14, spd: 50, range: 21, wind: 0.42, rec: 0.6, aggro: 90, xp: 24, blade: 11, team: 'bandit', guard: 2, combo: 2, dodge: 0.3 },
  archer: { name: 'Crow archer', look: 'archer', hp: 34, dmg: 13, spd: 46, keep: 70, wind: 0.7, rec: 0.9, aggro: 136, xp: 24, team: 'bandit', style: 'ranged', moves: [['shot', 36, 124, 1]] },
  cutthroat: { name: 'Cutthroat', look: 'cutthroat', hp: 50, dmg: 13, spd: 62, range: 19, wind: 0.32, rec: 0.45, aggro: 98, xp: 26, blade: 8, combo: 2, dodge: 0.5, moves: [['dash', 36, 100, 2], ['swing', 0, 19, 2]] },
  poacher: { name: 'Poacher', look: 'poacher', hp: 36, dmg: 12, spd: 48, keep: 74, wind: 0.75, rec: 0.9, aggro: 136, xp: 24, style: 'ranged', moves: [['shot', 36, 128, 2], ['volley', 36, 110, 1]] },
  varga: { name: 'Varga, the Crow', look: 'varga', hp: 230, dmg: 19, spd: 58, range: 23, wind: 0.34, rec: 0.5, aggro: 120, xp: 110, blade: 13, boss: true, team: 'bandit', guard: 3, combo: 3, dodge: 0.5, moves: [['dash', 56, 112, 2], ['swing', 0, 23, 4], ['spin', 0, 26, 1]] },
  drowned: { name: 'Drowned', look: 'drowned', hp: 84, dmg: 19, spd: 30, range: 21, wind: 0.66, rec: 0.9, aggro: 80, xp: 22, blade: 0, blood: '#3f6a55', tough: true, pool: 'poison', moves: [['grab', 0, 22, 3], ['slam', 14, 46, 2], ['spit', 48, 104, 1.2]] },
  ghoul: { name: 'Ghoul', look: 'ghoul', hp: 60, dmg: 16, spd: 66, range: 19, wind: 0.3, rec: 0.5, aggro: 124, xp: 28, combo: 2, dodge: 0.3, blood: '#5a2a2c', moves: [['grab', 0, 21, 2], ['swing', 0, 19, 3], ['leap', 56, 104, 0.8]] },
  skeleton: { name: 'Risen', look: 'skeleton', hp: 52, dmg: 15, spd: 50, range: 21, wind: 0.4, rec: 0.7, aggro: 110, xp: 24, blade: 11, blood: '#cfc8b4', combo: 3 },
  bonebow: { name: 'Risen archer', look: 'bonebow', hp: 36, dmg: 12, spd: 42, keep: 78, wind: 0.8, rec: 1.0, aggro: 140, xp: 26, blood: '#cfc8b4', style: 'ranged', moves: [['volley', 36, 132, 1], ['shot', 36, 132, 2]] },
  knight: { name: 'Sworn knight', look: 'knight', hp: 120, dmg: 20, spd: 36, range: 23, wind: 0.5, rec: 0.7, aggro: 104, xp: 46, blade: 13, guard: 4, tough: true, combo: 2, blood: '#cfc8b4', moves: [['swing', 0, 22, 3], ['spin', 0, 27, 1]] },
  wrecker: { name: 'Wrecker', look: 'wrecker', hp: 62, dmg: 15, spd: 50, range: 21, wind: 0.42, rec: 0.6, aggro: 92, xp: 26, blade: 10, team: 'wrecker', combo: 2, moves: [['hook', 44, 122, 2], ['swing', 0, 21, 3]] },
  // mini-bosses
  greymaw: { name: 'Greymaw, the Pack Mother', beast: 'alpha', hp: 270, dmg: 17, spd: 80, wind: 0.38, rec: 0.42, aggro: 124, xp: 130, lunge: 255, r: 8, boss: true, mini: true, style: 'pack', ring: 52, summon: 'wolf', moves: [['lunge', 0, 66, 4], ['summon', 0, 220, 1]] },
  ox: { name: 'The Ox', look: 'brute', scale: 1.4, hp: 340, dmg: 26, spd: 40, range: 27, wind: 0.7, rec: 0.9, aggro: 112, xp: 140, blade: 16, arc: 1.5, r: 7, boss: true, mini: true, moves: [['slam', 22, 96, 3], ['swing', 0, 27, 2], ['spin', 0, 31, 1]] },
  nettle: { name: 'Old Nettle', look: 'hag', hp: 230, dmg: 18, spd: 46, wind: 0.6, rec: 0.7, aggro: 132, xp: 140, boss: true, mini: true, style: 'skirmish', keep: 82, pool: 'poison', summon: 'toad', blood: '#5a8a4a', glow: '160,230,90', moves: [['orb', 30, 152, 3], ['blink', 0, 72, 3], ['summon', 0, 220, 1], ['spit', 40, 122, 2]] },
  bosun: { name: 'The Bosun', look: 'brute', scale: 1.3, hp: 270, dmg: 22, spd: 44, range: 26, wind: 0.6, rec: 0.8, aggro: 100, xp: 120, blade: 15, arc: 1.4, r: 7, boss: true, mini: true, team: 'wrecker', moves: [['slam', 22, 86, 2], ['swing', 0, 26, 3], ['hook', 50, 124, 2]] },
  // bosses
  carrow: { name: 'Mother Carrow', look: 'carrow', hp: 430, dmg: 22, spd: 54, range: 24, wind: 0.4, rec: 0.55, aggro: 160, xp: 300, blade: 15, boss: true, team: 'wrecker', combo: 3, dodge: 0.5, summon: 'gull', moves: [['hook', 50, 142, 3], ['swing', 0, 24, 4], ['spin', 0, 28, 1], ['summon', 0, 220, 1], ['volley', 60, 150, 1]] },
  wight: { name: 'Sir Aldric, the Sworn', hp: 480, dmg: 25, spd: 40, range: 30, wind: 0.6, rec: 0.7, aggro: 200, xp: 250, blade: 19, boss: true, blood: '#7fd8e8', arc: 1.7, combo: 2, toll: 50, summon: 'skeleton', moves: [['swing', 0, 28, 4], ['toll', 0, 50, 1.5], ['summon', 0, 220, 0.6]] },
};
for (const k in MON) { const d = MON[k]; d.team ??= 'mon'; d.blood ??= RED; d.style ??= 'melee'; d.range ??= 18; d.moves ??= [['swing', 0, d.range * 0.9, 1]]; }
// how long each attack is telegraphed, relative to the creature's own wind-up
const WK = { grab: 1.35, swing: 1, lunge: 1, lurch: 1.25, dash: 1.1, shot: 1, volley: 1.4, toll: 1.5, slam: 1.6, charge: 1.7, spit: 1, orb: 1.2, leap: 1.1, spin: 1.5, hook: 1.2, summon: 1.6, blink: 0.6 };
// rushing attacks: [duration, speed (0 = the creature's own), damage multiplier, hit radius]
const RUSH = { lunge: [0.27, 0, 1, 10], lurch: [0.36, 0, 1.2, 12], dash: [0.34, 270, 1, 10], charge: [0.85, 215, 1.35, 12] };
// weapon classes: how a weapon handles matters more than its numbers
//   dur: length of a swing   hitAt: when it lands   arc: half-width of what it hits   sweep: how far the blade travels
//   st: stamina   kb: knockback   step: lunge forward   ramp: combo damage gain per chained blow
const WCLASS = {
  blunt: { label: 'CLUB', dur: 0.4, hitAt: 0.32, arc: 1.25, sweep: 1.5, st: 13, kb: 1.3, step: 30, ramp: 0.12, stun: 1.6 },
  sword: { label: 'SWORD', dur: 0.36, hitAt: 0.3, arc: 1.3, sweep: 1.5, st: 11, kb: 1, step: 34, ramp: 0.18 },
  dagger: { label: 'DAGGER', dur: 0.22, hitAt: 0.3, arc: 0.85, sweep: 0.9, st: 6, kb: 0.3, step: 85, ramp: 0.08, light: true },
  spear: { label: 'SPEAR', dur: 0.46, hitAt: 0.36, arc: 0.3, sweep: 0, st: 14, kb: 1.6, step: 12, ramp: 0.1, thrust: true },
  bow: { label: 'BOW', dur: 0.5, hitAt: 0.6, arc: 0, sweep: 0, st: 8, kb: 0.5, step: 0, ramp: 0, ranged: true, ammo: 'arrow', speed: 250, light: true },
  xbow: { label: 'CROSSBOW', dur: 1.05, hitAt: 0.14, arc: 0, sweep: 0, st: 5, kb: 1.8, step: 0, ramp: 0, ranged: true, ammo: 'bolt', speed: 340, crush: true },
  axe: { label: 'AXE', dur: 0.5, hitAt: 0.34, arc: 2.5, sweep: 2.6, st: 23, kb: 2.1, step: 18, ramp: 0.25, crush: true },
};
const frames = {};
// the player is drawn as what they wear: body armour and whatever is on their head
function myFrames() {
  const k = G.p.armor + '|' + (G.p.head || '');
  return frames['me:' + k] || (frames['me:' + k] = art.human({ ...art.LOOKS[ITEMS[G.p.armor].look], ...(G.p.head ? ITEMS[G.p.head].wear : {}) }));
}
for (const k in art.LOOKS) frames[k] = art.human(art.LOOKS[k]);
const AREA = { rock: 'Gallows Rock', shore: 'The Drowned Shore', heath: 'The Grey Heath', wood: 'The Wolfwood', village: 'Mournstead', fen: 'The Grey Fen', chapel: 'Saint Ysolde\'s Chapel', roost: 'The Crow\'s Roost', crypt: 'Crypt of the Sworn' };
const FOG = { rock: 0.4, shore: 0.3, heath: 0.14, wood: 0.26, village: 0.07, fen: 0.62, chapel: 0.5, roost: 0.16, crypt: 0.22 };
const SAVE_KEY = 'ruesteli-rpg-v1';

function newState() {
  return {
    time: 16.5 * 60, day: 1, weather: 'clear', f: {}, q: {}, qorder: [], taken: {}, dead: {}, seq: [],
    inv: { gold: 0, branch: 1, rags: 1 },
    p: { lvl: 1, xp: 0, lp: 0, str: 3, vit: 3, end: 3, hp: 80, weapon: 'branch', armor: 'rags', perks: {}, craft: {}, cpts: {} },
    rest: { x: px(PL.start[0]), y: py(PL.start[1]) }, pos: null,
  };
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.p) { const d = newState(); return { ...d, ...s, p: { ...d.p, ...s.p } }; }
  } catch { /* fresh start */ }
  return null;
}
function save() {
  if (P.dead) return;
  G.pos = world.zoneOf(P.x, P.y).id === 'main' && !anyHostileNear(150) ? { x: P.x, y: P.y } : G.pos;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); hasSave = true; } catch { /* storage blocked */ }
}
let hasSave = !!loadSave();
let G = loadSave() || newState();

const maxHp = () => 50 + G.p.vit * 10 + (G.p.perks.oath ? 25 : 0);
const maxSt = () => 70 + G.p.end * 10;
const weapon = () => ITEMS[G.p.weapon];
const wcls = () => WCLASS[weapon().cls] || WCLASS.sword;
const buff = (k) => !!(G.buff && G.buff[k] > 0);
const damage = () => weapon().dmg * (buff('oil') ? 1.33 : 1) + G.p.str * 1.5;
const armor = () => ITEMS[G.p.armor].def + (G.p.head ? ITEMS[G.p.head].def : 0) + (G.p.perks.oath ? 1 : 0) + (G.p.perks.ironskin ? 2 : 0) + (buff('bark') ? 4 : 0);
const xpNeed = (l = G.p.lvl) => Math.round(40 * Math.pow(l, 1.6));
const hour = () => Math.floor(G.time / 60) % 24;
const isNight = () => hour() >= 21 || hour() < 5;

// ---------------------------------------------------------------- runtime
const P = { x: 0, y: 0, aim: Math.PI / 2, st: 100, stDelay: 0, atk: null, combo: 0, comboT: 0, queue: false, rollT: 0, rollDx: 0, rollDy: 1,
  blocking: false, blockT: 0, hurtT: 0, inv: 0, walkT: 0, moving: false, dead: false, kx: 0, ky: 0, potionCd: 0, hpLag: 80 };
let actors = [], things = [], particles = [], floaters = [], arrows = [], toasts = [], zones = [];
const cam = { x: 0, y: 0 };
let mode = 'title', t = 0, hitstop = 0, shake = 0, fade = null, saveT = 0, stFlash = 0, hintT = 0;
let dlg = null, menu = null, card = null, pendingEnd = false, pendingCraft = null, craft = null;
let region = '', regionT = 0, areaShow = 0, fogAmt = 0.3, lastHour = -1, gatesOpen = null, bossRef = null;
const wisps = Array.from({ length: 14 }, (_, i) => ({ x: rand(36, 92) * TS, y: rand(62, 78) * TS, ph: i * 1.7 }));
const drops = Array.from({ length: 90 }, () => ({ x: rand(0, W + 40), y: rand(0, H), v: rand(170, 230) }));

function toast(text, col = BONE) { toasts.push({ text, col, t: 0 }); if (toasts.length > 4) toasts.shift(); }
function floater(text, x, y, col = '#ffffff') { floaters.push({ text, x, y: y - 5, t: 0, col }); }
function burst(x, y, n, o) {
  for (let i = 0; i < n; i++) {
    const life = rand(o.life * 0.5, o.life), a = o.ang !== undefined ? o.ang + rand(-0.8, 0.8) : rand(0, 6.28), sp = rand(o.sp * 0.3, o.sp);
    particles.push({ x: x + rand(-2, 2), y: y + rand(-2, 2), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (o.up || 0), g: o.g || 0, life, max: life,
      c: Array.isArray(o.c) ? o.c[Math.floor(Math.random() * o.c.length)] : o.c, s: o.s || 1, fade: o.fade });
  }
}

// ---------------------------------------------------------------- story API
const A = {
  has: (id, n = 1) => (G.inv[id] || 0) >= n,
  give(id, n = 1) {
    G.inv[id] = (G.inv[id] || 0) + n;
    toast(id === 'gold' ? `+${n} GOLD` : `RECEIVED: ${ITEMS[id].name}${n > 1 ? ' X' + n : ''}`, id === 'gold' ? GOLD : BONE);
    audio.sfx[id === 'gold' ? 'coin' : 'pick']();
  },
  take(id, n = 1) { G.inv[id] = Math.max(0, (G.inv[id] || 0) - n); },
  equip(id) { const it = ITEMS[id]; if (it.type === 'weapon') G.p.weapon = id; if (it.type === 'armor') G.p.armor = id; if (it.type === 'head') G.p.head = G.p.head === id ? null : id; },
  journal(q, text, state) {
    const isNew = !G.q[q];
    if (isNew) { G.q[q] = { state: 'active', log: [] }; G.qorder.unshift(q); }
    G.q[q].log.push(text);
    if (state) G.q[q].state = state;
    toast(state === 'done' ? `QUEST COMPLETE: ${QUESTS[q]}` : isNew ? `NEW QUEST: ${QUESTS[q]}` : `JOURNAL UPDATED: ${QUESTS[q]}`, GOLD);
    audio.sfx.journal();
  },
  xp(n) {
    G.p.xp += n; toast(`+${n} XP`, '#9fc8a0');
    while (G.p.xp >= xpNeed()) {
      G.p.xp -= xpNeed(); G.p.lvl++; G.p.lp += 3; G.p.hp = maxHp();
      toast(`LEVEL ${G.p.lvl}! +3 LEARNING POINTS (${IS_TOUCH ? 'MENU' : 'TAB'})`, GOLD); audio.sfx.level();
      burst(P.x, P.y - 8, 24, { sp: 70, life: 0.9, c: ['#d8b040', '#fff0a0'], up: -30 });
    }
  },
  learn(perk, cost) { G.p.lp -= cost; G.p.perks[perk] = 1; if (perk === 'oath') G.p.hp = maxHp(); toast(`LEARNED: ${PERKS[perk].name}`, GOLD); audio.sfx.level(); },
  end() { pendingEnd = 1; },
  trade(t) { G.p.craft[t] = 1; G.p.cpts[t] = 0; toast(`TRADE LEARNED: ${TRADES[t].name}`, GOLD); toast(`WORK AT ${TRADES[t].place}`, DIM); audio.sfx.level(); },
  craft(t) { pendingCraft = t; },
  end2() { pendingEnd = 2; },
  hurt: () => G.p.hp < maxHp(),
  heal() { G.p.hp = maxHp(); audio.sfx.drink(); burst(P.x, P.y - 6, 12, { sp: 30, life: 0.8, c: ['#8fe08f', '#c8ffc8'], up: -30 }); },
  sail(to) { const [tx, ty] = to === 'rock' ? PL.rockLand : PL.corm; teleport(px(tx), py(ty), to === 'rock' ? -Math.PI / 2 : 0); audio.sfx.splash(); },
  // a unique creature leaves the world without a fight
  vanish(id) { const a = actors.find((o) => o.id === id && !o.dead); G.dead[id] = 1; if (a) { a.dead = true; a.state = 'dead'; a.t = 2.2; audio.sfx.splash(); burst(a.x, a.y - 8, 30, { sp: 35, life: 1.8, c: ['#7fb8c8', '#cfe8ee'], up: -20 }); } },
};

// ---------------------------------------------------------------- actors
function freeSpot(x, y) {
  for (let r = 0; r < 4; r++) for (let a = 0; a < 8; a++) {
    const nx = x + Math.cos(a * 0.785) * r * 12, ny = y + Math.sin(a * 0.785) * r * 12;
    if (!blocked(nx, ny) && !inRound(nx, ny)) return [nx, ny];
  }
  return [x, y];
}
function spawn(kind, x, y, o = {}) {
  const def = MON[kind];
  [x, y] = freeSpot(x, y);
  const a = { kind, def, x, y, hx: x, hy: y, hp: def.hp, maxhp: def.hp, state: 'idle', t: 0, ang: Math.PI / 2, walkT: 0, flash: 0, kx: 0, ky: 0, face: 1,
    poise: 0, guard: def.guard || 0, wait: 0, orbit: Math.random() < 0.5 ? -1 : 1, chain: 0, team: def.team, frames: def.look ? frames[def.look] : null, alert: 0, ...o };
  actors.push(a);
  return a;
}
function populate(keepUnique) {
  actors = actors.filter((a) => keepUnique && (a.isNpc || (a.id && !a.dead)));
  for (const [kind, tx, ty, id, flag] of world.spawns) {
    if (id && (G.dead[id] || actors.some((a) => a.id === id))) continue;
    if (kind === 'wight' && G.f.wight) continue;
    const a = spawn(kind, px(tx), py(ty), { id, night: flag === 'night' });
    if (id && NPCS[id]) a.npc = id;
    if (id && id.startsWith('crow')) a.team = 'bandit';
    if (id === 'halvard') { a.hp = a.maxhp = 130; a.def = { ...a.def, name: 'Halvard', dmg: 19, xp: 60 }; }
  }
  if (!keepUnique) for (const id in NPCS) {
    const n = NPCS[id];
    if (n.actor || (!n.at && n.tx === undefined)) continue;
    const [tx, ty] = n.at ? PL[n.at] : [n.tx, n.ty];
    actors.push({ isNpc: true, npc: id, x: px(tx), y: py(ty), frames: frames[n.look], ang: Math.PI / 2, walkT: 0, team: 'town', pi: 0, pause: rand(0, 4), sched: world.ROUTINES[id] || null, where: 'out', rt: -1e9,
      path: n.walk ? world.WALKS[n.walk].map(([x, y]) => [px(x), py(y)]) : null });
  }
  if (!keepUnique) for (const [tx, ty] of world.HENS) actors.push({ isNpc: true, hen: true, x: px(tx), y: py(ty), hx: px(tx), hy: py(ty), face: 1, walkT: 0, pause: rand(0, 3), ang: 0, team: 'town' });
}
function hostile(a) {
  if (a.dead || a.isNpc) return false;
  if (a.kind === 'wight') return !!G.f.wightWar;
  if (a.id === 'halvard') return !!G.f.halvardWar;
  if (a.team === 'wrecker') return !!G.f.wreckWar;
  if (a.team === 'bandit') return !!G.f.banditWar || (a.id === 'varga' && G.f.duel === 'on');
  if (a.night && a.state === 'idle' && (!isNight() || G.f.wight)) return false;
  return true;
}
const dormant = (a) => a.night && a.state === 'idle' && (!isNight() || G.f.wight);
const anyHostileNear = (r) => actors.some((a) => hostile(a) && a.state !== 'idle' && Math.hypot(a.x - P.x, a.y - P.y) < r);

function blocked(x, y) {
  const l = Math.floor((x - 3) / TS), r = Math.floor((x + 2) / TS), tp = Math.floor((y - 4) / TS), b = Math.floor(y / TS);
  return world.solid(l, tp) || world.solid(r, tp) || world.solid(l, b) || world.solid(r, b);
}
const BODY = 3;
function inRound(x, y) {
  for (const c of world.roundsNear(x, y - 2)) if (Math.hypot(x - c.x, y - 2 - c.y) < c.r + BODY - 0.5) return true;
  return false;
}
function tryMove(o, dx, dy) {
  const ox = o.x, oy = o.y;
  let hitX = false, hitY = false;
  if (dx) { if (!blocked(o.x + dx, o.y)) o.x += dx; else hitX = true; }
  if (dy) { if (!blocked(o.x, o.y + dy)) o.y += dy; else hitY = true; }
  // walls: when one axis is blocked right at a corner, slip around it instead of sticking
  if (hitX && !dy) for (const k of [2, -2, 4, -4, 6, -6]) if (!blocked(o.x + dx, o.y + k) && !blocked(o.x, o.y + Math.sign(k))) { o.y += Math.sign(k) * Math.abs(dx); break; }
  if (hitY && !dx) for (const k of [2, -2, 4, -4, 6, -6]) if (!blocked(o.x + k, o.y + dy) && !blocked(o.x + Math.sign(k), o.y)) { o.x += Math.sign(k) * Math.abs(dy); break; }
  // trunks and boulders are round: get pushed out along the surface, which slides you past
  for (const c of world.roundsNear(o.x, o.y - 2)) {
    const ex = o.x - c.x, ey = o.y - 2 - c.y, d = Math.hypot(ex, ey) || 0.01, min = c.r + BODY;
    if (d < min) { const nx = c.x + ex / d * min, ny = c.y + ey / d * min + 2; if (!blocked(nx, ny)) { o.x = nx; o.y = ny; } else { o.x = ox; o.y = oy; } }
  }
  return Math.abs(o.x - ox) + Math.abs(o.y - oy);
}

// ---------------------------------------------------------------- things you can use
function buildThings() {
  things = [];
  const add = (o) => { things.push(o); return o; };
  const fire = (key) => { const [tx, ty] = PL[key]; world.setSolid(tx, ty, 1);
    add({ kind: 'fire', x: px(tx), y: py(ty), r: 24, label: () => 'REST', use: () => openDialog('fire') }); };
  ['fireG', 'vfire', 'bfire', 'mfire', 'rfire'].forEach(fire);

  const chest = (id, key, loot, onOpen) => { const [tx, ty] = PL[key]; world.setSolid(tx, ty, 1);
    add({ kind: 'chest', id, x: px(tx), y: py(ty), r: 22, spr: () => art.prop[G.taken[id] ? 'chestOpen' : 'chest'],
      label: () => (G.taken[id] ? null : 'OPEN'), use() {
        if (onOpen && onOpen() === false) return;
        G.taken[id] = 1; audio.sfx.open();
        for (const k in loot) if (!(k === 'crate' && G.f.crateGot)) A.give(k, loot[k]);
        if (loot.crate && !G.f.crateGot) { G.f.crateGot = 1; if (G.q.crate) A.journal('crate', 'I took the crate from the Crows\' chest. Time to bring it to Hedda.'); }
      } }); };
  chest('c_wreck', 'wreckChest', { gold: 15, herb: 1 });
  chest('c_stash', 'stash', { shortsword: 1, gold: 20 });
  chest('c_islet', 'islet', { leather: 1, draught: 1 });
  chest('c_crypt', 'cryptChest', { gold: 80, draught: 2 });
  chest('c_crows', 'bChest', { gold: 30, crate: 1 }, () => {
    if (!G.f.banditWar && actors.some((a) => a.team === 'bandit' && !a.dead)) { G.f.banditWar = 1; G.f.duel = null; toast('"THIEF! CROWS, TO ME!"', BLOOD); audio.sfx.growl(); }
  });

  chest('c_wreck', 'rchest', { gold: 60, logpage: 1, stiletto: 1 }, () => {
    const seen = actors.some((a) => a.team === 'wrecker' && !a.dead && Math.hypot(a.x - P.x, a.y - P.y) < (isNight() ? 50 : 400));
    if (!G.f.wreckWar && seen) { G.f.wreckWar = 1; toast('"HANDS OFF THE TAKINGS! GUT THEM!"', BLOOD); audio.sfx.growl(); }
    if (G.q.light) A.journal('light', 'In the wreckers\' chest: a torn page of the keeper\'s log. "The true light is bone, never weed. Bone opens the signal and blood closes it."');
  });
  add({ kind: 'sign', x: px(PL.board[0]), y: py(PL.board[1] - 1), r: 24, label: () => 'READ NOTICES', use: () => showText('Three notices, nailed over older ones. "BY ORDER OF THE GATE: SILVER FOR THE HEAD OF THE OX, WHO TAKES TOLL IN THE WEST WOOD. FOR THE WOLF GREYMAW, NORTH-EAST WHERE THE WOOD GOES BLACK. FOR THE HAG NETTLE, IN THE FEN BEYOND THE ISLET. SEE BRANN."', () => {
    if (!G.q.bounty) A.journal('bounty', 'Three bounties are posted in Mournstead, paid by Brann: the Ox (a toll camp in the west wood, off the wolf trail), the wolf Greymaw (far north-east of the Wolfwood), and the hag Old Nettle (in the fen, east past the islet). Marta at the stew stall knows more about each.');
  }) });
  add({ kind: 'sign', x: px(PL.jetty[0]), y: py(58), r: 20, flat: true, label: () => (G.f.ferry ? 'BOARD THE BOAT' : null), use: () => A.sail('rock') });
  add({ kind: 'sign', x: px(PL.rockBoat[0]), y: py(PL.rockBoat[1]), r: 24, label: () => 'ROW BACK TO THE COAST', use: () => A.sail('shore') });
  add({ kind: 'sign', x: px(PL.lintel[0]), y: py(PL.lintel[1]), r: 18, label: () => 'READ', use: () => showText('Cut into the stone beside the door, worn nearly smooth: "BETWEEN THE FIRST LIGHT AND THE LAST, HOLD THE DARK FOR TWO BREATHS." Below it, newer and cruder: "TOUCH THE WHEEL AND FEED THE CRABS - C."', () => {
    if (G.q.light) A.journal('light', 'Carved at the lighthouse door: "Between the first light and the last, hold the dark for two breaths."');
  }) });
  add({ kind: 'sign', x: px(PL.lamp[0]), y: py(PL.lamp[1]), r: 20, label: () => (G.f.light ? null : 'THE LAMP WHEEL'), use: () => openDialog('lamp') });
  add({ kind: 'cage', x: px(PL.cage[0]), y: py(PL.cage[1]) + 3, r: 0, spr: () => art.prop[G.f.eddaFree ? 'cageOpen' : 'cage'], label: () => null, use() {} });
  add({ kind: 'sign', x: px(31), y: py(52), r: 20, label: () => 'LOOK', use: () => showText('The cage has been here longer than whoever is in it. A board hangs from the post: "HE OPENED THE GATE AT NIGHT."') });

  // homes: a door outside, a mat inside, a hearth to rest at, and a chest that is not yours
  const HLOOT = { hall: { gold: 45, draught: 1 }, hedda: { ingot: 2, coal: 3 }, marta: { stew: 2, gold: 12 }, bera: { cured: 1, herb: 2 }, tobin: { gold: 6, bone: 3 }, mirna: { draught: 1, gland: 2, dust: 1 } };
  for (const id in world.HOUSES) {
    const Hs = world.HOUSES[id], owner = NPCS[Hs.owner].name;
    fire('hf_' + id);
    add({ kind: 'sign', x: px(Hs.out[0]), y: py(Hs.out[1]) - 6, r: 17, label: () => `ENTER ${Hs.name.toUpperCase()}`, use: () => { audio.sfx.open(); teleport(px(Hs.in[0]), py(Hs.in[1]) - 2, -Math.PI / 2); } });
    add({ kind: 'sign', x: px(Hs.in[0]), y: py(Hs.in[1]) + 8, r: 15, flat: true, label: () => 'LEAVE', use: () => { audio.sfx.open(); teleport(px(Hs.out[0]), py(Hs.out[1]) + 4, Math.PI / 2); } });
    chest('c_h_' + id, 'hc_' + id, HLOOT[id], () => {
      // nobody minds what they do not see
      const watching = actors.find((a) => a.isNpc && a.where === id && !a.sleeping);
      if (watching) { toast(`"THAT IS NOT YOURS." - ${NPCS[watching.npc].name.toUpperCase()}`, BLOOD); audio.sfx.deny(); return false; }
      toast(`STOLEN FROM ${owner.toUpperCase()}`, DIM);
    });
  }
  // gathering: nodes grow back when you rest, like the roots do
  world.ores.forEach(([tx, ty], i) => add({ kind: 'herb', id: 'h_o' + i, x: px(tx), y: py(ty) - 2, r: 16, spr: () => (G.taken['h_o' + i] ? null : art.prop.ore),
    label: () => (G.taken['h_o' + i] ? null : 'DIG BOG IRON'), use() { G.taken['h_o' + i] = 1; audio.sfx.wood(); burst(px(tx), py(ty) - 4, 8, { sp: 60, life: 0.4, c: ['#6a6a74', '#c8703a'], g: 160 }); A.give('ore', 2); } }));
  world.woods.forEach(([tx, ty], i) => add({ kind: 'herb', id: 'h_w' + i, x: px(tx), y: py(ty) - 2, r: 16, spr: () => (G.taken['h_w' + i] ? null : art.prop.deadfall),
    label: () => (G.taken['h_w' + i] ? null : 'GATHER ASH WOOD'), use() { G.taken['h_w' + i] = 1; audio.sfx.wood(); A.give('wood'); } }));
  for (const [t, key] of [['smith', 'anvil'], ['tanner', 'rack'], ['alch', 'cauldron']]) add({ kind: 'sign', x: px(PL[key][0]), y: py(PL[key][1]), r: 28, label: () => TRADES[t].place, use: () => openCraft(t) });
  world.herbs.forEach(([tx, ty], i) => add({ kind: 'herb', id: 'h' + i, x: px(tx), y: py(ty) - 3, r: 16, spr: () => (G.taken['h' + i] ? null : art.prop.herb),
    label: () => (G.taken['h' + i] ? null : 'PICK ROOT'), use() { G.taken['h' + i] = 1; A.give('herb'); } }));
  world.FLOWERS.forEach(([tx, ty], i) => add({ kind: 'flower', id: 'f' + i, x: px(tx), y: py(ty) - 2, r: 16,
    spr: () => (G.taken['f' + i] ? null : isNight() ? art.prop.flowerOpen : art.prop.flowerShut),
    label: () => (G.taken['f' + i] ? null : isNight() ? 'PICK MOONFLOWER' : 'LOOK'),
    use() { if (!isNight()) return showText('A pale bud, shut tight as a fist. It is waiting for something.'); G.taken['f' + i] = 1; A.give('moonflower'); } }));

  for (const s of world.STATUES) {
    add({ kind: 'statue', x: px(s.t[0]), y: py(s.t[1]), r: 24, spr: () => art.statue[s.kind], label: () => 'READ', use: () => showText(STATUE_TEXT[s.kind]) });
    add({ kind: 'brazier', who: s.kind, x: px(s.b[0]), y: py(s.b[1]), r: 22, spr: () => art.prop.brazier,
      lit: () => G.f.cryptOpen || G.seq.includes(s.kind),
      label() { return this.lit() ? null : 'LIGHT'; }, use() { lightBrazier(s.kind); } });
  }
  const canEnter = () => G.f.cryptOpen || G.f.wight || hour() === 0;
  add({ kind: 'door', x: px(PL.door[0]), y: py(PL.door[1]), r: 26, spr: () => art.prop[canEnter() ? 'cryptOpen' : 'cryptDoor'],
    label: () => (canEnter() ? 'ENTER THE CRYPT' : 'EXAMINE'),
    use() {
      if (canEnter()) return teleport(px(PL.cryptIn[0]), py(PL.cryptIn[1]) - 8, -Math.PI / 2);
      showText('A slab of grey stone, sealed without lock or handle. Four stone mourners watch it from the yard, each beside a cold brazier.', () => {
        if (!G.f.riddle) { G.f.riddle = 1; A.journal('mourners', 'The crypt door at the chapel is sealed. Four statues stand in the yard, each with a cold brazier and a plaque. Someone in Mournstead must know what they mean.'); }
      });
    } });
  add({ kind: 'hatch', x: px(PL.hatch[0]), y: py(PL.hatch[1]) - 3, r: 20, flat: true, spr: () => art.prop.hatch, label: () => 'OPEN HATCH',
    use() {
      if (!A.has('key')) return showText('An iron hatch, set into the earth behind the chapel. Locked. The keyhole is strangely clean - someone used this, once.');
      if (G.f.hatchOpen) return teleport(px(PL.cryptIn[0]), py(PL.cryptIn[1]) - 8, -Math.PI / 2);
      G.f.hatchOpen = 1; audio.sfx.stone();
      showText('The sexton\'s key turns with a shriek of rust. Cold air breathes up from below.', () => { A.xp(60); teleport(px(PL.cryptIn[0]), py(PL.cryptIn[1]) - 8, -Math.PI / 2); });
    } });
  add({ kind: 'stairs', x: px(PL.cryptIn[0]), y: py(PL.cryptIn[1] + 1), r: 22, flat: true, spr: () => art.prop.stairs, label: () => 'LEAVE THE CRYPT',
    use: () => teleport(px(PL.door[0]), py(PL.door[1] + 1), Math.PI / 2) });
  add({ kind: 'tomb', x: px(PL.sarc[0]) + 8, y: py(PL.sarc[1]) + 8, r: 26, label: () => 'READ', use() {
    showText('Carved into the lid: "HERE SLEEPS SIR ALDRIC, SWORN TO WATCH THE FEN. HE WAS BURIED WITH THE SIGNET OF HIS OATH." The lid has been forced. Inside, a bare groove where a hand once lay.', () => {
      if (!G.f.readTomb) { G.f.readTomb = 1; A.journal('bell', 'Sir Aldric\'s tomb in the crypt was robbed. He was buried with a signet ring - the ring of his oath - and it is gone.'); }
    });
  } });
  add({ kind: 'sign', x: px(28), y: py(55), r: 22, label: () => 'READ', use: () => showText('"EAST: MOURNSTEAD. NORTH: THE WOLFWOOD - TRAVEL ARMED." Someone has scratched beneath it: "SOUTH-EAST: DON\'T."') });
  add({ kind: 'sign', x: px(11), y: py(64), r: 20, label: () => 'READ', use: () => showText('A driftwood cross. Three names burned into it, and a fourth space left empty.') });
}

function lightBrazier(kind) {
  G.seq.push(kind); audio.sfx.flame();
  if (G.seq.length < 4) return;
  if (G.seq.every((k, i) => k === BRAZIER_ORDER[i])) {
    G.f.cryptOpen = 1; shake = 6; audio.sfx.stone();
    showText('The fourth flame catches. Somewhere beneath the yard, stone grinds on stone. The crypt door stands open.', () => {
      A.journal('mourners', 'I lit the Mourners in the right order: the maiden, the knight, the king, the fool. The crypt is open.', 'done'); A.xp(120);
    });
  } else {
    G.seq = []; audio.sfx.rattle(); shake = 4;
    const n = isNight() ? 3 : 2;
    for (let i = 0; i < n; i++) { const a = spawn('skeleton', px(world.PL.chapel[0]) + rand(-70, 70), py(world.PL.chapel[1]) + rand(20, 60), { temp: true }); a.state = 'chase'; a.alert = 0.8; }
    showText('The flames gutter and die, all four at once. The wrong order. Beneath the graves, something answers.');
  }
}
function teleport(x, y, aim) {
  fade = { t: 0, mid: () => { P.x = x; P.y = y; P.aim = aim; snapCam(); arrows = []; zones = []; region = ''; save(); } };
  audio.sfx.stone();
}

// ---------------------------------------------------------------- dialogue
NPCS.fire = { name: '', greet: [['', 'You sit by the fire. For a moment the dark keeps its distance.']], topics: [
  { id: 'dawn', label: 'Sleep until dawn.', end: true, say: [['', 'You sleep. Nothing finds you.']], then: () => rest(6) },
  { id: 'dusk', label: 'Wait for dusk.', end: true, say: [['', 'You watch the light drain out of the sky.']], then: () => rest(19) },
  { id: 'late', label: 'Wait until the eleventh hour of night.', end: true, say: [['', 'You wait. The fire burns low. An hour before midnight, you rise.']], then: () => rest(23) },
  { id: 'warm', label: 'Only warm your hands.', end: true, say: [['', 'The warmth goes into your bones.']], then: () => rest(null) },
] };
const GLASS = { white: 'white', red: 'red', green: 'green', dark: 'dark' };
const turnLamp = (k) => ({ id: 'turn_' + k, label: k === 'dark' ? 'Close the shutter. (Dark)' : `Turn to the ${k} glass.`, cond: () => !G.f.light,
  say: () => [['', (G.lamp || []).length >= 3 ? 'The wheel clacks home. High above, the beam swings out across the water.' : `The wheel clacks. ${['One turn', 'Two turns', 'Three turns'][(G.lamp || []).length]} of four.`]],
  then() {
    G.lamp = [...(G.lamp || []), k]; audio.sfx.stone();
    if (G.lamp.length < 4) return;
    const crew = actors.some((a) => a.team === 'wrecker' && !a.dead);
    if (G.lamp.join() === 'white,dark,dark,red') {
      G.f.light = 'true'; shake = 5; audio.bell(0.5);
      toast('BONE. DARK. DARK. BLOOD. THE TRUE SIGNAL BURNS.', '#ffe8b0');
      A.journal('light', 'I set the true signal on Gallows Rock: white, dark, dark, red. Garrick should know. So, by now, do the wreckers.'); A.xp(200);
      if (crew && !G.f.wreckWar) { G.f.wreckWar = 1; toast('DOWN IN THE CAMP, SHOUTING.', BLOOD); }
    } else {
      G.lamp = []; shake = 4; audio.sfx.deny();
      toast('THE BEAM STUTTERS ACROSS THE CAMP. WRONG.', BLOOD);
      if (crew && !G.f.wreckWar) { G.f.wreckWar = 1; toast('"SOMEBODY IS AT THE WHEEL!"', BLOOD); }
      for (let i = 0; i < 2; i++) { const g = spawn('gull', P.x + rand(-80, 80), P.y + rand(30, 70), { temp: true }); g.state = 'chase'; }
    }
  } });
NPCS.lamp = { name: '', greet: [['', 'An iron wheel beside the door turns the lamp\'s three glasses and its shutter. Four turns set a signal. The wheel is greasy with use; the green glass sits in the beam.']], topics: [
  turnLamp('white'), turnLamp('red'), turnLamp('green'), turnLamp('dark'),
  { id: 'smash', label: '[Smash the green glass.]', cond: () => G.dead.carrow && !G.f.light, end: true,
    say: [['', 'With no one left to stop you, you put your pommel through the green glass. The beam goes white, and stays white.']],
    then() { G.f.light = 'smashed'; A.journal('light', 'Carrow is dead and the green glass is broken. A plain white light burns on Gallows Rock. Garrick should know.'); A.xp(150); } },
] };
const DW = 284;
function pagesOf(lines) {
  const out = [];
  for (const [who, text] of lines) {
    const ls = wrap(text, DW);
    const name = who === 'me' ? 'You' : who;
    for (let i = 0; i < ls.length; i += 3) out.push({ name, lines: ls.slice(i, i + 3), speak: i === 0 ? text : null });
  }
  return out;
}
function openDialog(id, actor) {
  if (id === 'fire' && anyHostileNear(130)) return toast('NOT WHILE ENEMIES ARE NEAR', BLOOD);
  const npc = NPCS[id];
  dlg = { npc, id, actor, pages: [], pi: 0, chars: 0, options: null, sel: 0, after: null };
  mode = 'dialog'; P.atk = null; P.blocking = false;
  const first = !G.f['met_' + id];
  G.f['met_' + id] = 1;
  if (first || !availTopics().length) play(npc.greet, showTopics); else showTopics();
}
const availTopics = () => dlg.npc.topics.filter((tp) => !(tp.once && G.f['t_' + dlg.id + '_' + tp.id]) && (!tp.cond || tp.cond(G, A)));
function showTopics() {
  const ts = availTopics();
  if (!ts.length) return closeDialog();
  dlg.options = [...ts.map((tp) => ({ label: tp.label, tp })), { label: '[Leave]', leave: true }];
  dlg.sel = 0; dlg.pages = [];
}
function play(lines, after) { dlg.pages = pagesOf(lines); dlg.pi = 0; dlg.chars = 0; dlg.options = null; dlg.after = after; speakPage(); }
function speakPage() {}
function choose(o) {
  if (o.leave) return closeDialog();
  const tp = o.tp;
  G.f['t_' + dlg.id + '_' + tp.id] = 1;
  play(typeof tp.say === 'function' ? tp.say(G, A) : tp.say, () => { tp.then?.(G, A); if (!dlg) return; if (tp.end) closeDialog(); else showTopics(); });
}
function closeDialog() {
  dlg = null; mode = 'play';
  if (pendingCraft) { const t = pendingCraft; pendingCraft = null; openCraft(t); }
  if (pendingEnd) { const n = pendingEnd; pendingEnd = false; showEnding(n); }
  save();
}
function showText(text, after) {
  dlg = { npc: { topics: [] }, id: '_', pages: [], pi: 0, chars: 0, options: null, sel: 0 };
  mode = 'dialog'; P.atk = null;
  play([['', text]], () => { closeDialog(); after?.(); });
}
function updateDialog(dt) {
  const ok = input.hit('act') || input.hit('use') || input.hit('tap');
  if (dlg.options) {
    const n = dlg.options.length;
    if (input.hit('up')) { dlg.sel = (dlg.sel + n - 1) % n; audio.sfx.select(); }
    if (input.hit('down')) { dlg.sel = (dlg.sel + 1) % n; audio.sfx.select(); }
    if (ok) { audio.sfx.select(); choose(dlg.options[dlg.sel]); }
    else if (input.hit('back')) closeDialog();
    return;
  }
  const page = dlg.pages[dlg.pi], len = page.lines.join(' ').length;
  const shown = dlg.chars;
  dlg.chars += dt * voice.rate(page.name);
  if (shown < len) voice.tick(page.name, page.lines.join(' '), shown, dlg.chars);
  if (input.hit('back')) { dlg.pi = dlg.pages.length; dlg.after(); return; }
  if (!ok) return;
  if (dlg.chars < len) dlg.chars = len;
  else if (++dlg.pi >= dlg.pages.length) dlg.after();
  else { dlg.chars = 0; speakPage(); }
}

function rest(h) {
  fade = { t: 0, mid: () => {
    if (h !== null) {
      if (h * 60 <= G.time) { G.day++; G.weather = Math.random() < 0.3 ? 'rain' : 'clear'; }
      G.time = h * 60; lastHour = h;
      populate(true);
      for (const k in G.taken) if (k[0] === 'h') delete G.taken[k];
      G.seq = G.f.cryptOpen ? G.seq : [];
    }
    G.p.hp = maxHp(); P.st = maxSt(); G.rest = { x: P.x, y: P.y };
    audio.setRain(G.weather === 'rain');
    save(); toast('RESTED. PROGRESS SAVED.', '#9fc8a0');
  } };
}
function showEnding(n = 1) {
  const e = G.f.ending, e2 = G.f.ending2;
  card = { lines: n === 2 ? [
    e2 === 'wrecker' ? 'THE GREEN LIGHT BURNS ON OVER GALLOWS ROCK, AND NOW IT BURNS FOR YOU.' : 'WHITE. DARK. DARK. RED. THE OLD SIGNAL SWEEPS THE REEF AGAIN.',
    e2 === 'wrecker' ? 'SOMEWHERE OUT THERE A HELMSMAN TURNS TOWARD IT, GRATEFUL.' : e2 === 'purged' ? 'MOTHER CARROW LIES UNDER THE TIDE SHE FED. THE CRABS ARE THOROUGH.' : 'MOTHER CARROW IS STILL OUT THERE, POORER, AND SHE KNOWS YOUR FACE.',
    e2 === 'wrecker' ? 'YOU CAME ASHORE A NOBODY. YOU HAVE BECOME THE THING THAT DROWNED YOU.' : 'NO SHIP WILL FOLLOW A FALSE LIGHT ONTO THIS COAST AGAIN.',
    '', 'END OF CHAPTER TWO - THE GREY COAST IS YOURS TO WANDER.',
  ] : [
    e === 'slain' ? 'THE BELL OF SAINT YSOLDE IS SILENT. THE THING BENEATH IT IS DUST.' : 'THE BELL OF SAINT YSOLDE IS SILENT. SIR ALDRIC SLEEPS, HIS OATH RETURNED.',
    e === 'slain' ? 'ON THE ELDER\'S FINGER, A STOLEN RING STILL TURNS. SOME DEBTS ARE ONLY POSTPONED.'
      : e === 'silence' ? 'AN OLD MAN KEEPS HIS CHAIR, AND YOU KEEP HIS SECRET. THE FEN KEEPS EVERYTHING.'
        : 'MOURNSTEAD KNOWS WHAT ITS WALLS WERE BOUGHT WITH. THEY WILL STAND ANYWAY.',
    'YOU CAME ASHORE A NOBODY. THEY KNOW YOUR FACE NOW.', '', 'CHAPTER TWO: THE FALSE LIGHT. OUT TO SEA, SOMETHING GREEN IS BURNING. SPEAK WITH GARRICK.',
  ], t: 0, next: 'play' };
  mode = 'card';
}

// ---------------------------------------------------------------- combat
const ROLL_T = 0.36;
function startAttack() {
  if (P.st < 6) { stFlash = 0.3; return; }
  const rc = wcls();
  if (rc.ranged && !(G.inv[rc.ammo] > 0)) { audio.sfx.deny(); P.lock = 0.4; return toast(`NO ${ITEMS[rc.ammo].name.toUpperCase()}`, BLOOD); }
  let ang = input.dx || input.dy ? Math.atan2(input.dy, input.dx) : P.aim, best = null, bd = rc.ranged ? 190 : 54;
  for (const a of actors) {
    if (a.dead || a.isNpc || dormant(a) || !(hostile(a) || a.team === 'bandit' || a.team === 'wrecker' || a.kind === 'wight')) continue;
    if (!hostile(a) && !(input.dx || input.dy) ) continue;
    const d = Math.hypot(a.x - P.x, a.y - P.y);
    if (d < bd && Math.abs(angDiff(Math.atan2(a.y - P.y, a.x - P.x), ang)) < (rc.ranged ? 0.7 : 1.5)) { bd = d; best = a; }
  }
  if (best && (hostile(best) || rc.ranged)) ang = Math.atan2(best.y - 6 - (P.y - 7), best.x - P.x);
  // combo: each swing chained in rhythm hits harder; with Heavy Hand every third is a crushing blow
  if (P.comboT <= 0) P.combo = 0;
  const c = wcls(), heavy = !!G.p.perks.heavy && P.combo % 3 === 2 && !c.light;
  P.aim = ang;
  P.atk = { t: 0, dur: c.dur * (heavy ? 1.4 : 1), hit: false, heavy, side: P.combo % 2 ? -1 : 1, ang, c, mult: 1 + Math.min(P.combo, 3) * c.ramp };
  P.combo++; P.queue = false;
  P.st -= c.st + (heavy ? 7 : 0); P.stDelay = 0.6;
  if (!c.ranged) audio.sfx[heavy || c.crush ? 'heavy' : 'swing']();
}
function playerStrike() {
  const at = P.atk, c = at.c, reach = weapon().reach + (at.heavy ? 4 : 0);
  if (c.ranged) {
    if (!(G.inv[c.ammo] > 0)) return;
    A.take(c.ammo, 1); audio.sfx.arrow();
    arrows.push({ mine: true, x: P.x + Math.cos(at.ang) * 6, y: P.y - 7 + Math.sin(at.ang) * 6, vx: Math.cos(at.ang) * c.speed, vy: Math.sin(at.ang) * c.speed, life: 1.1, ang: at.ang, c,
      dmg: (weapon().dmg * (buff('oil') ? 1.33 : 1) + G.p.str * 0.8) * rand(0.9, 1.1) });
    return;
  }
  let any = false;
  for (const a of actors) {
    if (a.dead || a.isNpc || dormant(a)) continue;
    const d = Math.hypot(a.x - P.x, a.y - P.y);
    if (d > reach + (a.def.r || 5) + (a.def.boss ? 4 : 0)) continue;
    const toA = Math.atan2(a.y - P.y, a.x - P.x);
    // a thrust hits a narrow lane; up close everything connects
    if (d > 8 && Math.abs(angDiff(toA, at.ang)) > (c.thrust ? Math.max(c.arc, Math.atan2(7, d)) : c.arc)) continue;
    let dmg = damage() * at.mult * (at.heavy ? 1.7 : 1) * rand(0.9, 1.1), tag = null;
    // daggers reward getting behind a foe or catching one off balance
    if (c.light && (a.state === 'stagger' || a.state === 'recover' || Math.abs(angDiff(at.ang, a.ang)) < 1.1)) { dmg *= 2.6; tag = 'BACKSTAB'; }
    // spears punish a foe who is committed to an attack, and stop it cold
    if (c.thrust && (a.state === 'windup' || a.state === 'strike')) { dmg *= 1.7; tag = 'COUNTER'; }
    hitActor(a, Math.round(dmg), c.thrust ? at.ang : toA, { heavy: at.heavy, c, tag });
    any = true;
  }
  if (any) { const big = at.heavy || c.crush; hitstop = big ? 0.11 : c.light ? 0.03 : 0.055; shake = Math.max(shake, big ? 5.5 : c.light ? 1.2 : 2.5); }
}
function hitActor(a, dmg, ang, { heavy = false, c = WCLASS.sword, tag = null } = {}) {
  if (a.team === 'bandit' && !hostile(a)) { G.f.banditWar = 1; G.f.duel = G.f.duel === 'won' ? 'won' : null; toast('THE CROWS DRAW STEEL', BLOOD); }
  if (a.id === 'halvard' && !G.f.halvardWar) { G.f.halvardWar = 1; audio.sfx.moan(); }
  if (a.team === 'wrecker' && !G.f.wreckWar) { G.f.wreckWar = 1; toast('THE WRECKERS REACH FOR THEIR HOOKS', BLOOD); }
  if (a.kind === 'wight' && !G.f.wightWar) { G.f.wightWar = 1; G.f.met_wight = 1; audio.sfx.wail(); }
  const big = heavy || c.crush;
  // a ready foe turns aside blows that come from the front; flank them, wait for an opening, or break the guard
  const ready = a.state === 'chase' || a.state === 'idle' || (a.state === 'windup' && a.t > a.def.wind * 0.5);
  if (a.guard > 0 && ready && tag !== 'BACKSTAB' && Math.abs(angDiff(ang + Math.PI, a.ang)) < 1.25) {
    a.guard -= big ? 3 : 1; a.flash = 0.06; a.state = 'chase'; a.wait = Math.max(a.wait, 0.25);
    burst(a.x - Math.cos(ang) * 6, a.y - 9, 6, { sp: 90, life: 0.25, c: ['#ffffff', '#ffe07a'] });
    if (a.guard <= 0) { a.state = 'stagger'; a.t = 1.0; a.poise = 0; audio.sfx.parry(); floater('GUARD BROKEN', a.x, a.y - 22, '#ffd870'); if (!big) return; }
    else { audio.sfx.block(); floater('PARRIED', a.x, a.y - 20, '#b8bec6'); P.kx = -Math.cos(ang) * 70; P.ky = -Math.sin(ang) * 70; P.st -= 6; P.combo = 0; P.comboT = 0; return; }
  }
  // armoured from the front: get round it, or crack it with something heavy
  if (a.def.shell && !big && tag !== 'BACKSTAB' && Math.abs(angDiff(ang + Math.PI, a.ang)) < 1.3) { dmg = Math.max(1, Math.round(dmg * 0.15)); floater('SHELL', a.x, a.y - 24, '#b8bec6'); audio.sfx.block(); }
  a.hp -= dmg; a.flash = 0.12;
  const kb = (heavy ? 190 : 120) * c.kb * (a.def.boss ? 0.3 : a.def.tough ? 0.5 : 1);
  a.kx = Math.cos(ang) * kb; a.ky = Math.sin(ang) * kb;
  if (a.state === 'idle' || a.state === 'home') { a.state = 'chase'; a.alert = 0.6; }
  const stops = tag === 'COUNTER' || big || (!c.light && !a.def.boss && !(a.def.tough && !c.stun));
  if (stops && (a.poise <= 0 || tag === 'COUNTER') && (a.state !== 'strike' || tag === 'COUNTER' || big) && a.state !== 'stagger') {
    a.state = 'stagger'; a.t = (big ? 0.55 : 0.26) * (c.stun || 1) * (a.def.boss ? 0.6 : 1); a.poise = a.def.boss ? 2.4 : 1.3; a.chain = 0;
  }
  if (tag) floater(tag, a.x, a.y - 27, '#9ff4ff');
  floater(String(dmg), a.x + rand(-3, 3), a.y - 18, big || tag ? '#ffd870' : '#ffffff');
  burst(a.x, a.y - 7, big ? 12 : 7, { sp: 90, life: 0.4, c: a.def.blood, ang, g: 200 });
  audio.sfx[weapon().wood ? 'wood' : 'hit']();
  if (a.id === 'varga' && G.f.duel === 'on' && !G.f.banditWar && a.hp <= a.maxhp * 0.35) {
    a.hp = Math.max(a.hp, 1); a.state = 'idle'; G.f.duel = 'won'; G.f.crateGot = 1;
    dlg = { npc: NPCS.varga, id: 'varga', actor: a, pages: [], pi: 0, chars: 0, options: null, sel: 0 }; mode = 'dialog'; P.atk = null;
    play([['Varga', 'Enough! Enough. Hrrk. You hit like a falling tree.'], ['Varga', 'Take the smith\'s crate. I have no use for a dead man\'s pride. Crows - this one walks free.']], () => {
      A.give('crate'); if (G.q.crate) A.journal('crate', 'I beat Varga in a duel and he gave up the crate. Time to bring it to Hedda.'); A.xp(90); showTopics();
    });
    return;
  }
  if (a.hp <= 0) kill(a);
}
function kill(a) {
  a.dead = true; a.state = 'dead'; a.t = 0.7;
  if (a.id) G.dead[a.id] = 1;
  audio.sfx.kill();
  burst(a.x, a.y - 6, 14, { sp: 80, life: 0.6, c: a.def.blood, g: 160 });
  const roll = Math.random();
  if (a.kind === 'wolf' && roll < 0.75) A.give('pelt');
  if (['cutthroat', 'poacher', 'wrecker', 'ghoul', 'knight'].includes(a.kind)) A.give('gold', Math.floor(rand(5, 16)));
  const r2 = Math.random();
  if (a.kind === 'toad' && roll < 0.6) A.give('gland');
  if (a.kind === 'boar') { if (roll < 0.65) A.give('tusk'); if (r2 < 0.6) A.give('hide'); }
  if (a.kind === 'spider' && roll < 0.7) A.give('silk');
  if (a.kind === 'crab' && roll < 0.75) A.give('shell');
  if (a.kind === 'wisp' && roll < 0.85) A.give('dust');
  if (['skeleton', 'bonebow', 'knight'].includes(a.kind) && r2 < 0.6) A.give('bone', a.kind === 'knight' ? 2 : 1);
  if ((a.kind === 'drowned' || a.kind === 'wrecker') && r2 < 0.45) A.give('saltiron');
  if ((a.kind === 'bandit' || a.kind === 'cutthroat') && r2 < 0.35) A.give('coal', 2);
  if (a.id === 'ox') A.give('ingot', 3);
  if (a.id === 'greymaw') A.give('tusk', 2);
  if (a.id === 'nettle') { A.give('dust', 3); A.give('gland', 3); }
  if (a.id === 'bosun') A.give('saltiron', 3);
  if (a.id === 'carrow') { A.give('steel', 2); A.give('shell', 3); }
  if (a.id === 'ox') { A.give('maul'); A.give('gold', 40); if (G.q.bounty) A.journal('bounty', 'The Ox is dead. Brann owes me for it.'); }
  if (a.id === 'greymaw') { A.give('pelt', 3); if (G.q.bounty) A.journal('bounty', 'Greymaw is dead. Brann owes me for it.'); }
  if (a.id === 'nettle') { A.give('draught', 3); A.give('gold', 50); if (G.q.bounty) A.journal('bounty', 'Old Nettle is dead. Brann owes me for it.'); }
  if (a.id === 'bosun') { A.give('cagekey'); A.give('gold', 30); }
  if (a.id === 'carrow') { A.give('gaff'); A.give('gold', 100); shake = 8; if (G.q.light) A.journal('light', G.f.light ? 'Mother Carrow is dead.' : 'Mother Carrow is dead. The lamp still burns green; with her gone, nothing stops me from simply breaking the green glass - or setting the true signal.'); }
  if (a.kind === 'bandit' || a.kind === 'archer') A.give('gold', Math.floor(rand(5, 14)));
  if (a.kind === 'skeleton' && roll < 0.6) A.give('gold', Math.floor(rand(3, 9)));
  if (a.id === 'halvard') { G.f.halvard = 'slain'; A.give('charm'); if (G.q.brother) A.journal('brother', 'I cut Halvard down on the islet and took the tin charm from his throat. Jorun should have it.'); }
  else if (a.kind === 'drowned') { if (roll < 0.3) A.give('herb'); else if (roll < 0.6) A.give('gold', Math.floor(rand(2, 7))); }
  if (a.kind === 'varga') { A.give('gold', 40); if (!A.has('key')) A.give('key'); toast('THE CROWS\' CHEST IS UNGUARDED NOW', DIM); }
  if (a.kind === 'wight') {
    G.f.wight = 'slain'; shake = 8; audio.sfx.wail(); A.give('oathblade');
    A.journal('bell', 'I destroyed Sir Aldric. The bell hangs silent. Osric owes me 150 gold.');
  }
  A.xp(a.def.xp);
}
function hurtPlayer(a, dmg, ang) {
  if (P.dead || P.inv > 0 || (P.rollT > 0.08)) return;
  if (a && a.def && a.def.beast && G.p.perks.packbane) dmg = Math.round(dmg * 0.75);
  if (P.blocking && Math.abs(angDiff(P.aim, ang + Math.PI)) < 1.6) {
    if (G.p.perks.riposte && P.blockT < 0.22 && a) {
      a.state = 'stagger'; a.t = a.def.boss ? 0.8 : 1.2; a.poise = 0; a.flash = 0.2; a.guard = 0; a.chain = 0;
      audio.sfx.parry(); hitstop = 0.09; shake = 3; floater('RIPOSTE', P.x, P.y - 22, '#9ff4ff');
      burst(P.x + Math.cos(P.aim) * 8, P.y - 8, 10, { sp: 100, life: 0.3, c: ['#ffffff', '#ffe07a'] });
      return;
    }
    P.st -= (16 + dmg * 0.5) * (G.p.perks.steadfast ? 0.5 : 1); P.stDelay = 0.8; audio.sfx.block();
    burst(P.x + Math.cos(P.aim) * 8, P.y - 8, 6, { sp: 80, life: 0.25, c: ['#ffffff', '#ffe07a'] });
    P.kx = Math.cos(ang) * 60; P.ky = Math.sin(ang) * 60;
    if (P.st > 0) { dmg = Math.round(dmg * 0.2); if (dmg < 1) return; } else { P.st = 0; P.blocking = false; floater('GUARD BROKEN', P.x, P.y - 22, BLOOD); }
  }
  // armour takes a share of every blow; the more of it, the less each extra point adds
  dmg = Math.max(1, Math.round(dmg * 30 / (30 + armor() * 3.2)));
  G.p.hp -= dmg; P.hurtT = 0.25; P.inv = 0.45; P.atk = null;
  P.kx = Math.cos(ang) * 130; P.ky = Math.sin(ang) * 130;
  shake = Math.max(shake, 4); hitstop = 0.05; audio.sfx.hurt();
  floater(String(dmg), P.x, P.y - 20, '#ff6a6a');
  burst(P.x, P.y - 7, 8, { sp: 80, life: 0.4, c: '#a8323a', ang, g: 200 });
  if (G.p.hp <= 0) {
    G.p.hp = 0; P.dead = true; mode = 'dead'; card = { t: 0 }; audio.sfx.death();
    if (G.f.duel === 'on') G.f.duel = null;
  }
}
function respawn() {
  P.dead = false; P.x = G.rest.x; P.y = G.rest.y; G.p.hp = maxHp(); P.st = maxSt(); P.inv = 1; P.atk = null; P.kx = P.ky = 0;
  populate(true);
  for (const a of actors) if (!a.isNpc) { a.hp = a.maxhp; a.state = 'idle'; a.x = a.hx; a.y = a.hy; }
  G.seq = G.f.cryptOpen ? G.seq : [];
  arrows = []; zones = []; snapCam(); mode = 'play'; card = null;
}
function usePotion() {
  if (P.potionCd > 0 || G.p.hp >= maxHp()) return;
  const id = A.has('herb') ? 'herb' : A.has('draught') ? 'draught' : null;
  if (!id) { toast('NOTHING TO HEAL WITH', DIM); audio.sfx.deny(); return; }
  consume(id);
}
function consume(id) {
  if (ITEMS[id].buff) {
    const b = ITEMS[id].buff; A.take(id); G.buff = { ...(G.buff || {}), [b]: BUFFS[b].dur }; P.potionCd = 0.8; audio.sfx.drink();
    floater(BUFFS[b].name, P.x, P.y - 20, '#8ff0d8'); burst(P.x, P.y - 6, 10, { sp: 30, life: 0.8, c: ['#8ff0d8', '#ffffff'], up: -30 }); return;
  }
  const heal = ITEMS[id].heal * (id === 'herb' && G.p.perks.herblore ? 2 : 1);
  A.take(id); G.p.hp = Math.min(maxHp(), G.p.hp + heal); P.potionCd = 0.8; audio.sfx.drink();
  floater('+' + heal, P.x, P.y - 20, '#8fe08f');
  burst(P.x, P.y - 6, 10, { sp: 30, life: 0.8, c: ['#8fe08f', '#c8ffc8'], up: -30 });
}

function updatePlayer(dt) {
  if (G.buff) for (const k in G.buff) if (G.buff[k] > 0 && (G.buff[k] -= dt) <= 0) { delete G.buff[k]; toast(`${BUFFS[k].name} HAS WORN OFF`, DIM); }
  const bog = world.tileAt(Math.floor(P.x / TS), Math.floor((P.y - 2) / TS)) === world.BOG;
  let ix = input.dx, iy = input.dy;
  if (dt > 0) { P.vx = (P.x - (P.lx ?? P.x)) / dt; P.vy = (P.y - (P.ly ?? P.y)) / dt; P.lx = P.x; P.ly = P.y; }
  if (ix && iy) { ix *= Math.SQRT1_2; iy *= Math.SQRT1_2; }
  P.inv = Math.max(0, P.inv - dt); P.hurtT = Math.max(0, P.hurtT - dt); P.potionCd = Math.max(0, P.potionCd - dt);
  P.comboT = Math.max(0, P.comboT - dt);
  if (Math.abs(P.kx) + Math.abs(P.ky) > 1) { tryMove(P, P.kx * dt, P.ky * dt); P.kx *= Math.pow(0.002, dt); P.ky *= Math.pow(0.002, dt); }

  if (P.rollT > 0) {
    P.rollT -= dt;
    const sp = (G.p.perks.wolfstep ? 200 : 172) * (0.45 + P.rollT / ROLL_T) * (bog ? 0.75 : 1);
    tryMove(P, P.rollDx * sp * dt, P.rollDy * sp * dt);
    return;
  }
  if (P.atk) {
    const at = P.atk;
    at.t += dt;
    if (!at.hit && at.t >= at.dur * at.c.hitAt) { at.hit = true; playerStrike(); }
    if (at.t < at.dur * 0.4) tryMove(P, Math.cos(at.ang) * at.c.step * dt, Math.sin(at.ang) * at.c.step * dt);
    // rhythm: the next blow must be asked for as this one lands, not before. Mashing breaks the combo.
    const open = at.dur * 0.62;
    if (!at.glint && at.t >= open) { at.glint = true; audio.sfx.tick(); }
    if (input.hit('act') && !at.early) {
      if (at.t < open || P.queue) { at.early = true; P.queue = false; stFlash = 0.3; audio.sfx.deny(); floater('TOO HASTY', P.x, P.y - 22, '#c9a84a'); }
      else P.queue = true;
    }
    if (at.t >= at.dur) {
      P.atk = null;
      if (at.early) {
        P.combo = 0; P.comboT = 0; P.lock = 0.6; P.queue = false;
      } else { P.comboT = 0.34; if (P.queue) startAttack(); }
    }
  }
  P.lock = Math.max(0, (P.lock || 0) - dt);
  if (!P.atk) {
    const wantBlock = input.held('block') && P.st > 0;
    if (wantBlock && !P.blocking) P.blockT = 0;
    P.blocking = wantBlock;
    if (P.blocking) P.blockT += dt;
    P.moving = !!(ix || iy);
    if (P.moving) {
      const sp = 72 * (P.blocking ? 0.4 : 1) * (bog && !G.p.perks.fenwalker ? 0.6 : 1) * (P.slow > 0 ? 0.45 : 1);
      tryMove(P, ix * sp * dt, iy * sp * dt);
      if (!P.blocking) P.aim = Math.atan2(iy, ix);
      P.walkT += dt;
      if (bog && Math.random() < dt * 6) { burst(P.x, P.y, 2, { sp: 20, life: 0.4, c: '#5a6e62', up: -20, g: 120 }); if (Math.random() < 0.3) audio.sfx.splash(); }
    } else P.walkT = 0;
    if (input.hit('act')) { if (P.lock > 0) P.lock = Math.min(0.6, P.lock + 0.12); else startAttack(); }
    else if (input.hit('roll')) {
      const cost = G.p.perks.wolfstep ? 13 : 20;
      if (P.st >= cost) {
        const a = ix || iy ? Math.atan2(iy, ix) : P.aim;
        P.rollT = ROLL_T; P.rollDx = Math.cos(a); P.rollDy = Math.sin(a); P.st -= cost; P.stDelay = 0.5; P.blocking = false; audio.sfx.roll(); burst(P.x, P.y, 6, { sp: 34, life: 0.35, c: ['#6a6258', '#8a8274'] });
        burst(P.x, P.y, 4, { sp: 25, life: 0.35, c: '#6a6258' });
      } else stFlash = 0.3;
    } else if (input.hit('potion')) usePotion();
    else if (input.hit('use')) { const u = nearestUse(); if (u) u.use(); }
  }
  P.stDelay -= dt * (G.p.perks.secondwind ? 1.8 : 1); P.slow = Math.max(0, (P.slow || 0) - dt);
  if (P.stDelay <= 0) P.st = Math.min(maxSt(), P.st + (P.blocking ? 8 : 34) * dt);
}

// Villagers keep hours: work, a meal at home, the hearth in the evening, bed.
const nowEntry = (S) => { const h = (G.time / 60) % 24; let e = S[S.length - 1]; for (const s of S) if (h >= s[0]) e = s; return e; };
function stride(a, x, y, dt) {
  const dd = Math.hypot(x - a.x, y - a.y);
  if (dd < 3) return true;
  // nobody is watching: no need to walk the whole way
  if (Math.abs(a.x - P.x) > W / 2 + 30 || Math.abs(a.y - P.y) > H / 2 + 30) { if (Math.abs(x - P.x) > W / 2 + 30 || Math.abs(y - P.y) > H / 2 + 30) { a.x = x; a.y = y; return true; } }
  let ang = Math.atan2(y - a.y, x - a.x);
  if (a.detourT > 0) { a.detourT -= dt; ang += a.detour * 1.3; }
  a.ang = ang; a.walking = true; a.walkT += dt;
  const sp = 26 * dt, moved = tryMove(a, Math.cos(ang) * sp, Math.sin(ang) * sp);
  if (moved < sp * 0.4) { a.stuck = (a.stuck || 0) + dt; if (!(a.detourT > 0)) { a.detour = Math.random() < 0.5 ? -1 : 1; a.detourT = 0.7; } if (a.stuck > 3) { a.x = x; a.y = y; a.stuck = 0; } }
  else a.stuck = Math.max(0, (a.stuck || 0) - dt * 0.5);
  return false;
}
function routine(a, dt, d) {
  const e = nowEntry(a.sched), here = (world.zoneOf(P.x, P.y).house || { id: 'out' }).id === a.where;
  a.walking = false;
  if (a.wake > 0) a.wake -= dt;
  // the clock jumped (a rest, a new game): everyone is simply where they should be
  if (Math.abs(G.time - a.rt) > 40) { a.where = e[1]; a.x = px(e[2]); a.y = py(e[3]); a.stuck = 0; }
  a.rt = G.time;
  const wantSleep = e[4] === 'sleep' && !(a.wake > 0);
  if (a.sleeping && wantSleep) return;
  a.sleeping = false;
  if (here && d < 24 && !wantSleep) { a.ang = Math.atan2(P.y - a.y, P.x - a.x); return; }
  if (a.where !== e[1]) {
    const Hs = world.HOUSES[a.where === 'out' ? e[1] : a.where], [gx, gy] = a.where === 'out' ? Hs.out : Hs.in;
    if (stride(a, px(gx), py(gy), dt)) {
      if (a.where === 'out') { a.where = Hs.id; a.x = px(Hs.in[0]); a.y = py(Hs.in[1]) - 2; } else { a.where = 'out'; a.x = px(Hs.out[0]); a.y = py(Hs.out[1]) + 2; }
      if (here || (world.zoneOf(P.x, P.y).house || { id: 'out' }).id === a.where) audio.sfx.open();
    }
    return;
  }
  if (e[4] === 'walk' && a.path) return wander(a, dt, d);
  if (stride(a, px(e[2]), py(e[3]), dt)) {
    if (wantSleep) { a.sleeping = true; a.bed = e[5]; }
    else a.ang = here && d < 70 ? Math.atan2(P.y - a.y, P.x - a.x) : Math.PI / 2;
  }
}
function wander(a, dt, d) {
  a.walking = false;
  if (a.hen) {
    a.pause -= dt;
    if (d < 20) { a.tx = a.x + (a.x - P.x) * 2; a.ty = a.y + (a.y - P.y) * 2; }
    else if (a.pause <= 0 && a.tx === undefined) { a.tx = a.hx + rand(-26, 26); a.ty = a.hy + rand(-16, 16); }
    if (a.tx !== undefined) {
      const ang = Math.atan2(a.ty - a.y, a.tx - a.x), sp = d < 26 ? 62 : 20;
      a.face = Math.cos(ang) < 0 ? -1 : 1; a.walking = true; a.walkT += dt;
      if (tryMove(a, Math.cos(ang) * sp * dt, Math.sin(ang) * sp * dt) < sp * dt * 0.3 || Math.hypot(a.tx - a.x, a.ty - a.y) < 3) { a.tx = undefined; a.pause = rand(0.5, 3.5); }
    }
    return;
  }
  if (d < 30 || isNight()) { if (d < 60) a.ang = Math.atan2(P.y - a.y, P.x - a.x); return; }
  a.pause -= dt; if (a.pause > 0) return;
  const [tx, ty] = a.path[a.pi], ang = Math.atan2(ty - a.y, tx - a.x);
  a.ang = ang; a.walking = true; a.walkT += dt;
  const moved = tryMove(a, Math.cos(ang) * 17 * dt, Math.sin(ang) * 17 * dt);
  if (Math.hypot(tx - a.x, ty - a.y) < 4 || moved < 0.01) { a.pi = (a.pi + 1) % a.path.length; a.pause = rand(1.5, 6); }
}
function updateActor(a, dt) {
  if (a.dead) { a.t -= dt; return; }
  a.flash = Math.max(0, a.flash - dt); a.poise = Math.max(0, a.poise - dt); a.alert = Math.max(0, a.alert - dt);
  if (Math.abs(a.kx) + Math.abs(a.ky) > 1) { tryMove(a, a.kx * dt, a.ky * dt); a.kx *= Math.pow(0.002, dt); a.ky *= Math.pow(0.002, dt); }
  const dx = P.x - a.x, dy = P.y - a.y, d = Math.hypot(dx, dy), def = a.def;
  if (a.isNpc || !hostile(a)) {
    if (a.sched) routine(a, dt, d); else if (a.hen || a.path) wander(a, dt, d); else if (d < 60) a.ang = Math.atan2(dy, dx);
    if (!a.isNpc && a.state !== 'idle') a.state = 'idle';
    return;
  }
  const enraged = (def.boss && !def.mini || a.kind === 'greymaw') && a.hp < a.maxhp * 0.5;
  const spd = def.spd * (enraged ? 1.35 : 1), wind = def.wind * (enraged ? 0.78 : 1), toP = Math.atan2(dy, dx);
  const mv = (mx, my) => { if (!def.fly) return tryMove(a, mx, my); a.x += mx; a.y += my; return Math.abs(mx) + Math.abs(my); };
  const walk = (ang, s) => {
    let mx = Math.cos(ang) * s * dt, my = Math.sin(ang) * s * dt;
    if (a.detourT > 0) { a.detourT -= dt; const pa = ang + a.detour * 1.4; mx = Math.cos(pa) * s * dt; my = Math.sin(pa) * s * dt; }
    if (mv(mx, my) < s * dt * 0.4 && !(a.detourT > 0)) { a.detour = Math.random() < 0.5 ? -1 : 1; a.detourT = 0.5; a.orbit = -a.orbit; }
    a.walkT += dt; a.face = Math.cos(ang) < 0 ? -1 : 1;
  };
  // foes take turns: only a couple commit at once, the rest circle and look for your back
  const busy = () => actors.filter((o) => o !== a && !o.dead && o.def && o.def.style !== 'ranged' && (o.state === 'windup' || o.state === 'strike')).length;
  const begin = (kind) => {
    a.state = 'windup'; a.atk = kind; a.t = wind * WK[kind]; a.ang = toP;
    if (kind === 'slam' || kind === 'leap') { a.tx = P.x + (P.vx || 0) * 0.25; a.ty = P.y + (P.vy || 0) * 0.25; if (blocked(a.tx, a.ty)) { a.tx = P.x; a.ty = P.y; } }
    if (kind === 'slam') zones.push({ x: a.tx, y: a.ty, r: 25, warn: a.t, max: a.t, dmg: Math.round(def.dmg * 1.3), src: a });
    if (kind === 'summon') a.sumCd = 16;
    if (kind === 'charge') audio.sfx.growl();
  };
  a.wait = Math.max(0, a.wait - dt); a.dodgeCd = Math.max(0, (a.dodgeCd || 0) - dt); a.sumCd = Math.max(0, (a.sumCd || 0) - dt);
  switch (a.state) {
    case 'idle':
      if (d < def.aggro * (a.kind === 'drowned' && G.p.perks.charm ? 0.5 : 1) && !P.dead) {
        a.state = 'chase'; a.alert = 0.7; a.wait = rand(0.2, 0.7);
        // one howl wakes the pack
        for (const o of actors) if (o !== a && (o.kind === a.kind || def.mini) && !o.isNpc && !o.dead && o.state === 'idle' && hostile(o) && !dormant(o) && Math.hypot(o.x - a.x, o.y - a.y) < 96) { o.state = 'chase'; o.alert = 0.7; o.wait = rand(0.5, 1.4); }
      }
      break;
    case 'chase': {
      // most things face you at once; an armoured crab turns slowly, and that is your opening
      if (def.turn) a.ang += clamp(angDiff(toP, a.ang), -def.turn * dt, def.turn * dt); else a.ang = toP;
      if (P.dead || d > def.aggro * 2.6 || world.zoneOf(a.x, a.y).id !== world.zoneOf(P.x, P.y).id || ((!def.boss || def.mini) && Math.hypot(a.x - a.hx, a.y - a.hy) > 320)) { a.state = 'home'; break; }
      if (def.dodge && P.atk && P.atk.t < 0.1 && d < weapon().reach + 12 && a.dodgeCd <= 0 && Math.random() < def.dodge * 0.5) {
        a.state = 'dodge'; a.t = 0.2; a.dang = toP + Math.PI + a.orbit * 0.7; a.dodgeCd = 1.6; audio.sfx.roll(); break;
      }
      if (a.wait <= 0 && (def.boss || def.style === 'ranged' || busy() < 2)) {
        const ms = def.moves.filter((m) => d >= m[1] && d <= m[2] && !(m[0] === 'summon' && (a.sumCd > 0 || a.hp > a.maxhp * 0.75))
          && !(def.turn && m[0] === 'swing' && Math.abs(angDiff(toP, a.ang)) > 0.9));
        if (ms.length) { let r = Math.random() * ms.reduce((n, m) => n + m[3], 0), pick = ms[0]; for (const m of ms) { r -= m[3]; if (r <= 0) { pick = m; break; } } begin(pick[0]); break; }
      }
      if (def.style === 'ranged' || def.style === 'skirmish') {
        if (d < def.keep - 14) walk(toP + Math.PI + a.orbit * 0.5, spd * 1.15);
        else if (d > def.keep + 22) walk(toP, spd);
        else walk(toP + a.orbit * 1.57, spd * 0.6);
      } else if (def.style === 'pack') {
        const ring = def.ring || 44;
        if (d > ring + 12) walk(toP, spd);
        else if (d < ring - 14) walk(toP + Math.PI + a.orbit * 0.6, spd * 0.8);
        else walk(toP + a.orbit * 1.5, spd * 0.8);
      } else if (d < def.range * 0.85) walk(toP + a.orbit * 1.57, spd * 0.5);
      else if (d < 46 && busy() >= 2 && !def.boss) walk(toP + a.orbit * 1.4, spd * 0.7);
      else walk(toP, spd);
      break;
    }
    case 'dodge':
      mv(Math.cos(a.dang) * 150 * dt, Math.sin(a.dang) * 150 * dt); a.ang = toP;
      a.t -= dt; if (a.t <= 0) { a.state = 'chase'; a.wait = Math.min(a.wait, 0.15); }
      break;
    case 'windup': {
      // tracks you for the first half, then commits: dodge late, not early
      const aimed = a.atk === 'shot' || a.atk === 'volley' || a.atk === 'spit' || a.atk === 'orb' || a.atk === 'hook';
      if (aimed || a.t > wind * WK[a.atk] * 0.45) a.ang = toP;
      a.t -= dt;
      if (a.t > 0) break;
      a.state = 'strike'; a.hitDone = false; a.t = 0.2;
      const k = a.atk, hand = [a.x, a.y - 7];
      if (RUSH[k]) { a.t = RUSH[k][0]; a.lspd = RUSH[k][1] || (k === 'lurch' ? def.lurch : def.lunge) || 220; audio.sfx.swing(); }
      else if (k === 'shot' || k === 'volley') {
        audio.sfx.arrow();
        // leads a moving target
        const tt = d / 185 * 0.75, aa = Math.atan2(P.y + (P.vy || 0) * tt - a.y, P.x + (P.vx || 0) * tt - a.x);
        for (const off of k === 'volley' ? [-0.24, 0, 0.24] : [rand(-0.04, 0.04)]) arrows.push({ x: hand[0], y: hand[1], vx: Math.cos(aa + off) * 185, vy: Math.sin(aa + off) * 185, life: 1.4, dmg: def.dmg, ang: aa + off });
      } else if (k === 'hook') {
        audio.sfx.arrow();
        arrows.push({ kind: 'hook', x: hand[0], y: hand[1], vx: Math.cos(toP) * 235, vy: Math.sin(toP) * 235, life: 0.6, dmg: Math.round(def.dmg * 0.5), ang: toP, src: a });
      } else if (k === 'orb') {
        audio.sfx.wail();
        arrows.push({ kind: 'orb', x: hand[0], y: hand[1], vx: Math.cos(toP) * 60, vy: Math.sin(toP) * 60, life: 4.5, dmg: def.dmg, ang: toP, col: def.glow || '110,230,200' });
      } else if (k === 'spit') {
        audio.sfx.splash();
        arrows.push({ kind: 'glob', x: a.x, y: a.y - 6, sx: a.x, sy: a.y - 6, tx: P.x + (P.vx || 0) * 0.3, ty: P.y + (P.vy || 0) * 0.3, t: 0, dur: 0.62, life: 1, dmg: def.dmg, pool: def.pool });
      } else if (k === 'toll') {
        a.t = 0.3; audio.bell(0.7); shake = Math.max(shake, 5); a.ring = 0.35;
        burst(a.x, a.y - 10, 30, { sp: 150, life: 0.35, c: ['#9ff4ff', '#d8faff'] });
        if (d < def.toll && P.rollT <= 0) { P.blocking = false; hurtPlayer(a, Math.round(def.dmg * 1.15), toP); }
      } else if (k === 'slam') { a.t = 0.35; }
      else if (k === 'leap') { a.t = 0.42; a.sx = a.x; a.sy = a.y; audio.sfx.roll(); }
      else if (k === 'spin') {
        a.t = 0.32; audio.sfx.heavy();
        if (d < def.range + 10) hurtPlayer(a, Math.round(def.dmg * 1.1), toP);
      } else if (k === 'summon') {
        audio.sfx[def.summon === 'wolf' ? 'growl' : def.summon === 'skeleton' ? 'rattle' : 'wail'](); shake = Math.max(shake, 3);
        for (let i = 0; i < 2; i++) { const o = spawn(def.summon, a.x + rand(-50, 50), a.y + rand(-40, 40), { temp: true }); o.state = 'chase'; o.alert = 0.7; o.wait = rand(0.4, 1); burst(o.x, o.y - 6, 10, { sp: 50, life: 0.5, c: def.blood }); }
      } else if (k === 'blink') {
        burst(a.x, a.y - 8, 12, { sp: 60, life: 0.4, c: ['#8ff0d8', '#ffffff'] });
        for (let i = 0; i < 8; i++) { const an = rand(0, 6.28), nx = P.x + Math.cos(an) * rand(62, 84), ny = P.y + Math.sin(an) * rand(50, 70); if (!blocked(nx, ny)) { a.x = nx; a.y = ny; break; } }
        burst(a.x, a.y - 8, 12, { sp: 60, life: 0.4, c: ['#8ff0d8', '#ffffff'] }); a.t = 0.1; a.wait = 0;
      } else {
        a.t = 0.16; audio.sfx[def.boss ? 'heavy' : 'swing']();
        mv(Math.cos(a.ang) * 6, Math.sin(a.ang) * 6);
        const d2 = Math.hypot(P.x - a.x, P.y - a.y);
        if (d2 < def.range + 7 && Math.abs(angDiff(Math.atan2(P.y - a.y, P.x - a.x), a.ang)) < (def.arc || 1.15)) {
          const hp0 = G.p.hp; hurtPlayer(a, k === 'grab' ? Math.round(def.dmg * 0.7) : def.dmg, a.ang);
          // cold hands that do not let go: you can barely move until you tear free
          if (k === 'grab' && G.p.hp < hp0 && !P.dead) { P.slow = 1.5; P.kx = 0; P.ky = 0; a.wait = 0; floater('SEIZED', P.x, P.y - 24, '#7fb89a'); }
        }
      }
      break;
    }
    case 'strike': {
      a.t -= dt;
      const rush = RUSH[a.atk];
      if (rush) {
        const moved = mv(Math.cos(a.ang) * a.lspd * dt, Math.sin(a.ang) * a.lspd * dt);
        a.face = Math.cos(a.ang) < 0 ? -1 : 1; a.walkT += dt;
        if (!a.hitDone && Math.hypot(P.x - a.x, P.y - a.y) < rush[3]) { a.hitDone = true; hurtPlayer(a, Math.round(def.dmg * rush[2]), a.ang); }
        // a charge that meets a tree instead of you ends badly for the charger
        if (a.atk === 'charge' && moved < a.lspd * dt * 0.35 && a.t < 0.7) { a.state = 'stagger'; a.t = 1.5; a.poise = 0; shake = Math.max(shake, 4); audio.sfx.wood(); floater('STUNNED', a.x, a.y - 22, '#9ff4ff'); burst(a.x, a.y - 6, 10, { sp: 70, life: 0.4, c: '#6a5444' }); break; }
      } else if (a.atk === 'leap') {
        const k = clamp(1 - a.t / 0.42, 0, 1); a.x = a.sx + (a.tx - a.sx) * k; a.y = a.sy + (a.ty - a.sy) * k; a.z = Math.sin(k * Math.PI) * 14; a.face = a.tx < a.sx ? -1 : 1;
        if (a.t <= 0) { a.z = 0; burst(a.x, a.y, 8, { sp: 60, life: 0.3, c: '#6a6258' }); if (Math.hypot(P.x - a.x, P.y - a.y) < 15) hurtPlayer(a, def.dmg, Math.atan2(P.y - a.y, P.x - a.x)); }
      }
      if (a.t <= 0) {
        const more = def.combo && a.chain < def.combo - 1 && a.atk === 'swing' && d < def.range * 1.9 && Math.random() < (enraged ? 0.9 : 0.7);
        if (more) { a.chain++; a.state = 'windup'; a.atk = 'swing'; a.t = wind * 0.55; a.ang = toP; mv(Math.cos(toP) * 5, Math.sin(toP) * 5); }
        else {
          a.chain = 0; a.orbit = Math.random() < 0.5 ? -1 : 1; a.wait = rand(0.5, 1.5) * (enraged ? 0.5 : 1);
          if (def.guard && a.guard <= 0) a.guard = def.guard;
          if (a.atk === 'dash' || a.atk === 'blink') { a.state = 'chase'; a.wait = 0.2; }
          else if (def.style === 'pack') { a.state = 'recover'; a.t = 0.3; a.flee = rand(0.5, 0.9); }
          else { a.state = 'recover'; a.t = def.rec * (enraged ? 0.7 : 1) * (a.atk === 'charge' || a.atk === 'slam' ? 1.4 : 1); }
        }
      }
      break;
    }
    case 'retreat':
      walk(toP + Math.PI + a.orbit * 0.6, spd * 1.15); a.ang = toP;
      a.t -= dt; if (a.t <= 0) a.state = 'chase';
      break;
    case 'recover': case 'stagger':
      a.t -= dt; a.z = 0;
      if (a.t <= 0) {
        if (a.state === 'stagger' && def.guard) a.guard = def.guard;
        if (a.state === 'recover' && a.flee) { a.state = 'retreat'; a.t = a.flee; a.flee = 0; } else a.state = 'chase';
      }
      break;
    case 'home': {
      const hd = Math.hypot(a.hx - a.x, a.hy - a.y);
      if (d < def.aggro * 0.7 && !P.dead) { a.state = 'chase'; break; }
      if (hd < 6) { a.state = 'idle'; a.hp = a.maxhp; a.guard = def.guard || 0; break; }
      a.ang = Math.atan2(a.hy - a.y, a.hx - a.x); walk(a.ang, spd);
      break;
    }
  }
}
// things in flight, and things on the ground you should not stand in
function updateHazards(dt) {
  for (const ar of arrows) {
    ar.life -= dt;
    if (ar.kind === 'glob') {
      ar.t += dt; const k = Math.min(1, ar.t / ar.dur);
      ar.x = ar.sx + (ar.tx - ar.sx) * k; ar.y = ar.sy + (ar.ty - ar.sy) * k; ar.z = Math.sin(k * Math.PI) * 18;
      if (k >= 1) { ar.life = 0; audio.sfx.splash(); zones.push({ x: ar.tx, y: ar.ty, r: 15, life: ar.pool === 'web' ? 6 : 5, max: 5, pool: ar.pool, tick: 0 }); if (Math.hypot(P.x - ar.tx, P.y - ar.ty) < 11) hurtPlayer(null, ar.dmg, Math.atan2(P.y - ar.sy, P.x - ar.sx)); }
      continue;
    }
    if (ar.kind === 'orb') {
      // drifts after you; it cannot turn sharply, so sidestep at the last moment
      const want = Math.atan2(P.y - 7 - ar.y, P.x - ar.x); ar.ang += clamp(angDiff(want, ar.ang), -1.5 * dt, 1.5 * dt);
      const sp = 62 + (4.5 - ar.life) * 9; ar.vx = Math.cos(ar.ang) * sp; ar.vy = Math.sin(ar.ang) * sp;
      if (Math.random() < dt * 20) particles.push({ x: ar.x, y: ar.y, vx: rand(-6, 6), vy: rand(-6, 6), g: 0, life: 0.4, max: 0.4, c: `rgb(${ar.col})`, s: 1, fade: true });
    }
    ar.x += ar.vx * dt; ar.y += ar.vy * dt;
    if (ar.kind !== 'orb' && world.solid(Math.floor(ar.x / TS), Math.floor((ar.y + 6) / TS)) && ![world.DEEP, world.SEA].includes(world.tileAt(Math.floor(ar.x / TS), Math.floor((ar.y + 6) / TS)))) ar.life = 0;
    if (ar.mine) {
      for (const a of actors) {
        if (a.dead || a.isNpc || dormant(a) || Math.hypot(ar.x - a.x, ar.y - (a.y - 6 - (a.def.fly ? 9 : 0))) > (a.def.r || 5) + 4) continue;
        // an arrow out of nowhere is worth two in a fight
        const unseen = a.state === 'idle' || a.state === 'home';
        hitActor(a, Math.round(ar.dmg * (unseen ? 2 : 1)), ar.ang, { c: ar.c, tag: unseen ? 'AMBUSH' : null });
        if (unseen && !a.dead && hostile(a)) { a.state = 'chase'; a.alert = 0.7; }
        ar.life = 0; hitstop = 0.03; break;
      }
      continue;
    }
    if (Math.hypot(ar.x - P.x, ar.y - (P.y - 7)) < (ar.kind === 'orb' ? 7 : 6)) {
      const open = !(P.dead || P.inv > 0 || P.rollT > 0.08);
      hurtPlayer(ar.src || null, ar.dmg, ar.ang); ar.life = 0;
      // a wrecker's hook drags you to them
      if (ar.kind === 'hook' && open && ar.src && !ar.src.dead) { const back = Math.atan2(ar.src.y - P.y, ar.src.x - P.x); P.kx = Math.cos(back) * 300; P.ky = Math.sin(back) * 300; ar.src.wait = 0; floater('HOOKED', P.x, P.y - 24, '#b8bec6'); }
      if (ar.kind === 'orb') burst(ar.x, ar.y, 12, { sp: 70, life: 0.4, c: `rgb(${ar.col})` });
    }
  }
  arrows = arrows.filter((ar) => ar.life > 0);
  for (const z of zones) {
    const inside = Math.hypot(P.x - z.x, P.y - z.y) < z.r;
    if (z.warn > 0) {
      z.warn -= dt;
      if (z.warn <= 0) {
        z.life = 0.3; audio.sfx.heavy(); audio.sfx.wood(); shake = Math.max(shake, 6);
        burst(z.x, z.y - 2, 22, { sp: 120, life: 0.45, c: ['#8a7a6a', '#55463a', '#c8c0a8'], g: 160 });
        if (inside && P.rollT <= 0) { P.blocking = false; hurtPlayer(z.src, z.dmg, Math.atan2(P.y - z.y, P.x - z.x)); }
      }
    } else {
      z.life -= dt;
      if (z.pool && inside && P.rollT <= 0) {
        P.slow = 0.25; z.tick -= dt;
        if (z.pool === 'poison' && z.tick <= 0) { z.tick = 0.6; const n = 4; G.p.hp = Math.max(1, G.p.hp - n); floater(String(n), P.x, P.y - 20, '#9fe060'); P.hurtT = 0.12; }
      }
    }
  }
  zones = zones.filter((z) => z.warn > 0 || z.life > 0);
}

// ---------------------------------------------------------------- interaction & events
function nearestUse() {
  let best = null, bd = 1e9;
  for (const a of actors) {
    if (!a.npc || a.dead || hostile(a) || (a.id === 'varga' && G.f.duel === 'on')) continue;
    if (a.kind === 'wight' && G.f.wight) continue;
    const d = Math.hypot(a.x - P.x, a.y - P.y);
    if (d < 26 && d < bd) { bd = d; best = { label: a.sleeping ? 'WAKE' : 'TALK', x: a.x, y: a.y - 25, use: () => { if (a.sleeping) { a.sleeping = false; toast(`${NPCS[a.npc].name.toUpperCase()} WAKES, NOT GLADLY`, DIM); } a.wake = 40; openDialog(a.npc, a); } }; }
  }
  for (const th of things) {
    const d = Math.hypot(th.x - P.x, th.y - 6 - (P.y - 4));
    if (d < th.r && d < bd) { const l = th.label(); if (l) { bd = d; best = { label: l, x: th.x, y: th.y - (th.flat ? 12 : 24), use: () => th.use() }; } }
  }
  return best;
}
function onHour(h) {
  if (G.f.wight) return;
  if (h >= 21 || h <= 4) {
    const d = Math.hypot(P.x - px(PL.chapel[0]), P.y - py(PL.chapel[1]));
    const vol = world.zoneOf(P.x, P.y).id === 'crypt' ? 1 : clamp(1.15 - d / 900, 0.25, 1);
    audio.bell(vol);
    if (h === 0) { setTimeout(() => audio.bell(vol), 2400); setTimeout(() => audio.bell(vol), 4800); }
  }
  if (h === 0 && !G.f.cryptOpen) {
    for (const [ox, oy] of [[0, 2], [-1, 3], [1, 3]]) { const a = spawn('skeleton', px(PL.door[0] + ox), py(PL.door[1] + oy), { temp: true }); a.def = { ...a.def, aggro: 150 }; }
    if (region === 'chapel') toast('MIDNIGHT. THE CRYPT DOOR GRINDS OPEN.', '#9ff4ff');
  }
}
function worldEvents(dt) {
  const prev = G.time;
  G.time += dt * 2;
  if (G.time >= 1440) { G.time -= 1440; G.day++; G.weather = Math.random() < 0.3 ? 'rain' : 'clear'; audio.setRain(G.weather === 'rain'); }
  const h = hour();
  if (h !== lastHour) { if (lastHour >= 0 && Math.floor(prev / 60) !== Math.floor(G.time / 60)) onHour(h); lastHour = h; }

  const open = !!G.f.entered;
  if (open !== gatesOpen) { gatesOpen = open; for (const [gx, gy] of world.GATES) world.setSolid(gx, gy, !open); }
  if (!G.f.entered && world.regionAt(P.x, P.y) === 'village') {
    G.f.entered = 'sneak';
    A.journal('gate', 'I slipped into Mournstead through the rotten palisade on the fen side. Nobody stopped me.', 'done'); A.xp(50);
  }
  const near = (id, r) => { const a = actors.find((o) => o.id === id && !o.dead); return a && Math.hypot(a.x - P.x, a.y - P.y) < r ? a : null; };
  if (!G.f.met_sentry && !G.f.banditWar) { const a = near('sentry', 44); if (a) openDialog('sentry', a); }
  if (!G.f.met_lookout && !G.f.wreckWar) { const a = near('lookout', 46); if (a) openDialog('lookout', a); }
  // past the skull-pikes without the password, anyone who sees you raises the camp. They see less at night.
  if (region === 'rock' && !G.f.wreckIn && !G.f.wreckWar && P.y < py(19) && actors.some((a) => a.team === 'wrecker' && !a.dead && Math.hypot(a.x - P.x, a.y - P.y) < (isNight() ? 34 : 92))) {
    G.f.wreckWar = 1; toast('"STRANGER IN THE CAMP!"', BLOOD); audio.sfx.growl();
  }
  if (!G.f.met_wight && !G.f.wightWar && !G.f.wight) { const a = near('wight', 60); if (a) { audio.sfx.wail(); openDialog('wight', a); } }
  if (G.f.wight === 'rest') { const a = actors.find((o) => o.kind === 'wight' && !o.dead); if (a) { a.dead = true; a.state = 'dead'; a.t = 2.5; G.dead.wight = 1; burst(a.x, a.y - 14, 40, { sp: 40, life: 2, c: ['#9ff4ff', '#d8faff'], up: -25 }); } }

  const r = world.regionAt(P.x, P.y);
  if (r !== region) { regionT += dt; if (regionT > 0.6) { region = r; regionT = 0; areaShow = 4; } } else regionT = 0;
}

// ---------------------------------------------------------------- menu
const TABS = ['CHARACTER', 'PACK', 'JOURNAL', 'PERKS'];
const PERK_IDS = Object.keys(PERKS);
const STATS = [['str', 'STRENGTH', 'Harder blows.'], ['vit', 'VITALITY', 'More health.'], ['end', 'ENDURANCE', 'More stamina.']];
const packList = () => Object.keys(G.inv).filter((k) => k !== 'gold' && G.inv[k] > 0);
function updateMenu() {
  if (input.hit('menu') || input.hit('back')) { mode = 'play'; menu = null; audio.sfx.select(); return; }
  if (input.hit('left')) { menu.tab = (menu.tab + TABS.length - 1) % TABS.length; menu.sel = 0; audio.sfx.select(); }
  if (input.hit('right')) { menu.tab = (menu.tab + 1) % TABS.length; menu.sel = 0; audio.sfx.select(); }
  const n = menu.tab === 0 ? 3 : menu.tab === 1 ? packList().length : menu.tab === 2 ? G.qorder.length : PERK_IDS.length;
  if (n) {
    if (input.hit('up')) { menu.sel = (menu.sel + n - 1) % n; audio.sfx.select(); }
    if (input.hit('down')) { menu.sel = (menu.sel + 1) % n; audio.sfx.select(); }
  }
  if (!(input.hit('act') || input.hit('use'))) return;
  if (menu.tab === 0) {
    if (G.p.lp > 0) { G.p[STATS[menu.sel][0]]++; G.p.lp--; if (menu.sel === 1) G.p.hp += 10; audio.sfx.pick(); } else audio.sfx.deny();
  } else if (menu.tab === 1 && n) {
    const id = packList()[menu.sel], it = ITEMS[id];
    if (it.type === 'weapon' || it.type === 'armor' || it.type === 'head') { A.equip(id); audio.sfx.open(); }
    else if (it.type === 'use' && (it.buff || G.p.hp < maxHp())) { consume(id); menu.sel = Math.min(menu.sel, packList().length - 1); }
    else audio.sfx.deny();
  }
}

// ---------------------------------------------------------------- trades
const recipesOf = (t) => RECIPES.filter((r) => r[0] === t);
const canMake = (r) => G.p.craft[r[0]] >= r[1] && Object.keys(r[4]).every((k) => (G.inv[k] || 0) >= r[4][k]);
function openCraft(t) {
  if (actors.some((a) => !a.isNpc && !a.dead && a.state !== 'idle' && hostile(a) && Math.hypot(a.x - P.x, a.y - P.y) < 120)) return toast('NOT WHILE ENEMIES ARE NEAR', BLOOD);
  if (!G.p.craft[t]) return showText(`You do not know this trade. ${TRADES[t].who} could teach you.`);
  craft = { t, sel: 0, flash: 0 }; mode = 'craft'; P.atk = null; P.blocking = false; audio.sfx.open();
}
function updateCraft() {
  const list = recipesOf(craft.t), n = list.length;
  if (input.hit('menu') || input.hit('back')) { mode = 'play'; craft = null; audio.sfx.select(); save(); return; }
  if (input.hit('up')) { craft.sel = (craft.sel + n - 1) % n; audio.sfx.select(); }
  if (input.hit('down')) { craft.sel = (craft.sel + 1) % n; audio.sfx.select(); }
  if (!(input.hit('act') || input.hit('use'))) return;
  const r = list[craft.sel], t = craft.t;
  if (!canMake(r)) return audio.sfx.deny();
  for (const k in r[4]) { G.inv[k] -= r[4][k]; if (G.inv[k] <= 0) delete G.inv[k]; }
  audio.sfx[t === 'smith' ? 'block' : t === 'alch' ? 'drink' : 'wood'](); if (t === 'smith') audio.sfx.parry();
  A.give(r[2], r[3]);
  G.p.cpts[t] = (G.p.cpts[t] || 0) + r[5];
  while (G.p.craft[t] < 3 && G.p.cpts[t] >= RANK_AT[G.p.craft[t] + 1]) { G.p.craft[t]++; toast(`${TRADES[t].name}: YOU ARE NOW A ${RANKS[G.p.craft[t]]}`, GOLD); audio.sfx.level(); }
}
function drawCraft() {
  const w = 288, h = 156, x = (W - w) >> 1, y = (H - h) >> 1, t = craft.t, T = TRADES[t], rank = G.p.craft[t], list = recipesOf(t);
  ctx.fillStyle = 'rgba(5,4,10,0.6)'; ctx.fillRect(0, 0, W, H);
  panel(x, y, w, h);
  drawText(ctx, T.name, x + 10, y + 7, GOLD);
  drawText(ctx, rank < 3 ? `${RANKS[rank]} · ${G.p.cpts[t] || 0} / ${RANK_AT[rank + 1]} TO ${RANKS[rank + 1]}` : 'MASTER', x + w - 10, y + 7, BONE, { align: 'right' });
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, y + 17, w - 12, 1);
  const cy0 = y + 24, top = clamp(craft.sel - 5, 0, Math.max(0, list.length - 12));
  list.slice(top, top + 12).forEach((r, j) => {
    const i = top + j, it = ITEMS[r[2]], sel = i === craft.sel, locked = rank < r[1], ok = canMake(r);
    if (sel) { ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, cy0 + j * 10 - 2, 134, 9); }
    ctx.globalAlpha = locked ? 0.35 : 1; ctx.drawImage(art.icon[it.icon], x + 9, cy0 + j * 10 - 1); ctx.globalAlpha = 1;
    drawText(ctx, it.name + (r[3] > 1 ? ` X${r[3]}` : ''), x + 21, cy0 + j * 10, locked ? '#5a5262' : ok ? (sel ? '#ffffff' : GOLD) : sel ? BONE : DIM);
  });
  const r = list[craft.sel], it = ITEMS[r[2]], rx = x + 150, locked = rank < r[1];
  drawText(ctx, it.name, rx, cy0, locked ? BONE : GOLD);
  if (locked) {
    drawText(ctx, `REQUIRES ${RANKS[r[1]]}`, rx, cy0 + 10, BLOOD);
    wrap('You are not yet good enough to attempt this. Make other things first; the trade teaches itself.', 124).forEach((ln, i) => drawText(ctx, ln, rx, cy0 + 24 + i * 8, '#5a5262'));
  } else {
    const stat = it.type === 'weapon' ? `${(WCLASS[it.cls] || WCLASS.sword).label} · DAMAGE ${it.dmg} · REACH ${it.reach}` : it.type === 'armor' || it.type === 'head' ? `ARMOUR ${it.def}` : it.buff ? `LASTS ${BUFFS[it.buff].dur} SECONDS` : it.heal ? `HEALS ${it.heal}` : 'MATERIAL';
    drawText(ctx, stat, rx, cy0 + 10, BONE);
    // how it compares with what you carry
    const cur = it.type === 'weapon' ? weapon().dmg : it.type === 'armor' ? ITEMS[G.p.armor].def : it.type === 'head' ? (G.p.head ? ITEMS[G.p.head].def : 0) : null, val = it.type === 'weapon' ? it.dmg : it.def;
    if (cur !== null) drawText(ctx, val > cur ? `+${val - cur} OVER WHAT YOU CARRY` : val < cur ? `${val - cur} UNDER WHAT YOU CARRY` : 'EQUAL TO WHAT YOU CARRY', rx, cy0 + 19, val > cur ? '#9fc8a0' : DIM);
    wrap(it.desc || '', 124).slice(0, 4).forEach((ln, i) => drawText(ctx, ln, rx, cy0 + 31 + i * 8, DIM));
    drawText(ctx, 'NEEDS', rx, cy0 + 68, '#8a7a4a');
    Object.keys(r[4]).forEach((k, i) => {
      const have = G.inv[k] || 0, need = r[4][k], yy = cy0 + 78 + i * 9;
      ctx.drawImage(art.icon[ITEMS[k].icon], rx, yy - 1);
      drawText(ctx, ITEMS[k].name, rx + 12, yy, have >= need ? BONE : DIM);
      drawText(ctx, `${have}/${need}`, x + w - 10, yy, have >= need ? '#9fc8a0' : BLOOD, { align: 'right' });
    });
  }
  drawText(ctx, canMake(r) ? `[SPACE] ${T.verb}` : locked ? '' : 'YOU LACK THE MATERIALS', x + 10, y + h - 12, canMake(r) ? GOLD : DIM);
  drawText(ctx, '[ESC] LEAVE', x + w - 10, y + h - 12, DIM, { align: 'right' });
}

// ---------------------------------------------------------------- update
// a room smaller than the screen sits in the middle of it
const camAt = (z) => [z.w < W ? z.x + z.w / 2 - W / 2 : clamp(P.x - W / 2, z.x, z.x + z.w - W), z.h < H ? z.y + z.h / 2 - H / 2 : clamp(P.y - 8 - H / 2, z.y, z.y + z.h - H)];
function snapCam() { [cam.x, cam.y] = camAt(world.zoneOf(P.x, P.y)); }
function startGame(fresh) {
  if (fresh) { G = newState(); localStorage.removeItem(SAVE_KEY); }
  const at = fresh ? G.rest : G.pos || G.rest;
  P.x = at.x; P.y = at.y; P.dead = false; P.st = maxSt(); P.atk = null; P.rollT = 0; P.hpLag = G.p.hp;
  if (G.p.hp <= 0) G.p.hp = maxHp();
  gatesOpen = null; lastHour = hour(); region = ''; toasts = [];
  buildThings(); populate(false); snapCam();
  audio.setRain(G.weather === 'rain');
  if (fresh) {
    card = { lines: ['THE SHIP WENT DOWN OFF THE GREY COAST.', 'YOU WASHED ASHORE WITH NOTHING. NO COIN. NO BLADE.', 'NO NAME THAT ANYONE HERE WOULD KNOW.', '', 'SOMEWHERE INLAND, A BELL IS TOLLING.'], t: 0, next: 'play' };
    mode = 'card'; hintT = 30;
  } else mode = 'play';
}

function update(dt) {
  t += dt;
  input.poll();
  if (input.hit('mute')) audio.toggleMute();
  if (input.hit('voice')) toast('VOICES: ' + (voice.toggle() ? 'ON' : 'OFF'), GOLD);
  if (fade) {
    const before = fade.t; fade.t += dt;
    if (before < 0.4 && fade.t >= 0.4) fade.mid();
    if (fade.t >= 0.8) fade = null;
  }
  if (mode === 'title') {
    cam.x = 600 + Math.sin(t * 0.05) * 240; cam.y = 790 + Math.cos(t * 0.04) * 110;
    if (input.hit('act') || input.hit('tap') || input.hit('use')) { audio.sfx.open(); startGame(!hasSave); }
    else if (hasSave && input.hit('new')) { audio.sfx.open(); startGame(true); }
  } else if (mode === 'card') {
    card.t += dt;
    if (card.t > 1 && (input.hit('act') || input.hit('tap') || input.hit('use'))) { mode = card.next; card = null; }
  } else if (mode === 'dead') {
    card.t += dt;
    if (card.t > 3.2) respawn();
  } else if (mode === 'dialog') updateDialog(dt);
  else if (mode === 'menu') updateMenu();
  else if (mode === 'craft') updateCraft();
  else if (mode === 'play' && !fade) {
    if (hitstop > 0) hitstop -= dt;
    else {
      updatePlayer(dt);
      for (const a of actors) if (a.isNpc || a.dead || Math.abs(a.x - P.x) < W * 0.75 && Math.abs(a.y - P.y) < H * 0.9 || a.state !== 'idle') updateActor(a, dt);
      const live = actors.filter((a) => !a.dead && !a.isNpc && a.state !== 'idle');
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        if (d < 11) { const push = (11 - d) / 2; tryMove(a, -dx / d * push, -dy / d * push); tryMove(b, dx / d * push, dy / d * push); }
      }
      actors = actors.filter((a) => !(a.dead && a.t <= 0));
      updateHazards(dt);
      if (mode === 'play') worldEvents(dt);
    }
    if (mode === 'play' && input.hit('menu')) { mode = 'menu'; menu = { tab: 0, sel: 0 }; audio.sfx.open(); }
    saveT += dt; if (saveT > 20) { saveT = 0; save(); }
  }

  if (mode !== 'title') {
    const z = world.zoneOf(P.x, P.y);
    const [tx, ty] = camAt(z), k = Math.min(1, dt * 7);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  }
  P.hpLag += (G.p.hp - P.hpLag) * Math.min(1, dt * 3);
  shake = Math.max(0, shake - dt * 18); stFlash = Math.max(0, stFlash - dt); areaShow = Math.max(0, areaShow - dt); hintT = Math.max(0, hintT - (mode === 'play' ? dt : 0));
  const reg = mode === 'title' ? 'fen' : region || 'shore';
  fogAmt += ((FOG[reg] || 0.2) + nightAmt() * 0.14 + (G.weather === 'rain' ? 0.1 : 0) - fogAmt) * Math.min(1, dt * 0.8);
  audio.setMood(nightAmt());
  if (mode !== 'title') {
    audio.setArea(reg);
    if (reg.startsWith('h_') && !AREA[reg]) { AREA[reg] = world.HOUSES[reg.slice(2)].name; FOG[reg] = 0.001; }
    audio.setDanger(mode === 'play' ? actors.filter((a) => !a.isNpc && !a.dead && a.state !== 'idle' && a.state !== 'home' && hostile(a)).length : 0);
    let fire = 0;
    for (const th of things) if (th.kind === 'fire') fire = Math.max(fire, 1 - Math.hypot(th.x - P.x, th.y - P.y) / 80);
    audio.ambience(reg, nightAmt(), dt, fire);
  }

  for (const w of wisps) { w.x += Math.cos(t * 0.3 + w.ph) * 9 * dt; w.y += Math.sin(t * 0.23 + w.ph * 2) * 7 * dt; }
  for (const th of things) if (th.kind === 'fire' && Math.random() < dt * 5 && Math.abs(th.x - cam.x - W / 2) < 200)
    particles.push({ x: th.x + rand(-3, 3), y: th.y - 8, vx: rand(-6, 6), vy: rand(-30, -14), g: 0, life: 1.2, max: 1.2, c: Math.random() < 0.5 ? '#f29b2c' : '#ffe07a', s: 1, fade: true });
  if (G.weather === 'rain') for (const d of drops) { d.y += d.v * dt; d.x -= d.v * 0.28 * dt; if (d.y > H) { d.y = -4; d.x = rand(0, W + 50); } }
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
  particles = particles.filter((p) => p.life > 0);
  for (const f of floaters) f.t += dt;
  floaters = floaters.filter((f) => f.t < 0.9);
  for (const ts of toasts) ts.t += dt;
  toasts = toasts.filter((ts) => ts.t < 4.5);
  input.endFrame();
}

// ---------------------------------------------------------------- light & sky
const SKY = [[0, [10, 14, 34, 0.8]], [4.5, [10, 14, 34, 0.8]], [6, [84, 60, 84, 0.42]], [8, [42, 52, 72, 0.2]], [16.5, [42, 52, 72, 0.2]], [19, [86, 46, 62, 0.42]], [21, [10, 14, 34, 0.8]], [24, [10, 14, 34, 0.8]]];
function sky() {
  if (mode !== 'title' && world.zoneOf(P.x, P.y).id === 'crypt') return [8, 10, 24, 0.86];
  if (mode !== 'title' && world.zoneOf(P.x, P.y).house) return [20, 12, 8, 0.4];
  const h = mode === 'title' ? 19.4 : G.time / 60;
  let i = 0;
  while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++;
  const [h0, c0] = SKY[i], [h1, c1] = SKY[i + 1], k = clamp((h - h0) / (h1 - h0), 0, 1);
  const c = c0.map((v, j) => v + (c1[j] - v) * k);
  if (G.weather === 'rain' && mode !== 'title') c[3] = Math.min(0.86, c[3] + 0.1);
  return c;
}
const nightAmt = () => clamp((sky()[3] - 0.2) / 0.55, 0, 1);

function collectLights() {
  const L = [], fl = Math.sin(t * 11) * 2 + Math.sin(t * 23) * 1.2;
  for (const l of world.lights) { if (l.night && nightAmt() < 0.3) continue; L.push({ x: l.x, y: l.y, r: l.r + (l.night ? 0 : fl), s: 0.9, col: l.beacon ? (G.f.light === 'true' || G.f.light === 'smashed' ? '255,236,190' : '70,255,150') : l.cold ? '90,200,230' : '255,160,70' }); }
  for (const ar of arrows) if (ar.kind === 'orb') L.push({ x: ar.x, y: ar.y, r: 16, s: 0.8, col: ar.col });
  for (const a of actors) if (a.def && a.def.glow && !a.dead && !dormant(a)) L.push({ x: a.x, y: a.y - 8, r: 20, s: 0.7, col: a.def.glow });
  for (const th of things) {
    if (th.kind === 'fire') L.push({ x: th.x, y: th.y - 6, r: 58 + fl * 1.5, s: 1, col: '255,150,60' });
    else if (th.kind === 'brazier' && th.lit()) L.push({ x: th.x, y: th.y - 10, r: 40 + fl, s: 0.95, col: '255,150,60' });
    else if (th.kind === 'flower' && isNight() && !G.taken[th.id]) L.push({ x: th.x, y: th.y - 5, r: 16, s: 0.7, col: '150,210,255' });
  }
  for (const w of wisps) L.push({ x: w.x, y: w.y, r: 13, s: 0.55 * (0.6 + 0.4 * Math.sin(t * 1.3 + w.ph)), col: '110,230,200' });
  for (const a of actors) if (a.kind === 'wight' && !a.dead) L.push({ x: a.x, y: a.y - 14, r: 34, s: 0.7, col: '90,200,230' });
  if (mode !== 'title') L.push({ x: P.x, y: P.y - 7, r: G.p.perks.lightkeeper ? 50 : 30, s: G.p.perks.lightkeeper ? 0.7 : 0.5 });
  return L;
}
function drawLighting(cx, cy) {
  const [r, g, b, a] = sky(), n = nightAmt();
  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, W, H);
  lctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${a})`; lctx.fillRect(0, 0, W, H);
  const L = collectLights().filter((l) => l.x - cx > -l.r && l.x - cx < W + l.r && l.y - cy > -l.r && l.y - cy < H + l.r);
  lctx.globalCompositeOperation = 'destination-out';
  for (const l of L) {
    const x = l.x - cx, y = l.y - cy, gr = lctx.createRadialGradient(x, y, 0, x, y, l.r);
    gr.addColorStop(0, `rgba(0,0,0,${l.s * (0.35 + n * 0.65)})`); gr.addColorStop(0.5, `rgba(0,0,0,${l.s * 0.5 * (0.35 + n * 0.65)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = gr; lctx.fillRect(x - l.r, y - l.r, l.r * 2, l.r * 2);
  }
  ctx.drawImage(lightC, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  for (const l of L) {
    if (!l.col) continue;
    const x = l.x - cx, y = l.y - cy, gr = ctx.createRadialGradient(x, y, 0, x, y, l.r * 0.85);
    gr.addColorStop(0, `rgba(${l.col},${0.3 * l.s * (0.3 + n * 0.7)})`); gr.addColorStop(1, `rgba(${l.col},0)`);
    ctx.fillStyle = gr; ctx.fillRect(x - l.r, y - l.r, l.r * 2, l.r * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const w of wisps) { const k = 0.5 + 0.5 * Math.sin(t * 1.3 + w.ph); ctx.fillStyle = `rgba(170,255,230,${0.3 + k * 0.6})`; ctx.fillRect(Math.round(w.x - cx), Math.round(w.y - cy + Math.sin(t * 2 + w.ph) * 2), 1, 1); }
}

// ---------------------------------------------------------------- drawing: world
function shadow(x, y, w) { ctx.fillStyle = 'rgba(8,8,14,0.3)'; ctx.fillRect(x - w / 2 + 1, y - 1, w - 2, 3); ctx.fillRect(x - w / 2, y, w, 1); }
function blade(x, y, ang, len, col, kind, drawn = 0) {
  const c = Math.cos(ang), s = Math.sin(ang), dot = (r, o = 0) => ctx.fillRect(Math.round(x + c * r - s * o), Math.round(y + s * r + c * o), 1, 1);
  if (kind === 'bow' || kind === 'xbow') {
    // a stave across the line of fire, the string behind it, and whatever is nocked
    const xb = kind === 'xbow', hw = xb ? 4 : 6;
    if (xb) { ctx.fillStyle = '#6a4a30'; for (let r = 0; r <= 8; r++) dot(r); }
    ctx.fillStyle = xb ? '#b8bec6' : '#8a6a4a'; for (let o = -hw; o <= hw; o++) dot(7 - Math.round(o * o / (xb ? 8 : 9)), o);
    ctx.fillStyle = '#d8d0b8'; for (let o = -hw + 1; o < hw; o++) dot(7 - Math.round(hw * hw / (xb ? 8 : 9)) - (drawn ? Math.round((hw - Math.abs(o)) * 0.7) : 0), o);
    if (drawn) { ctx.fillStyle = '#e8e8f0'; for (let r = 2; r <= 9; r++) dot(r); }
    return;
  }
  for (let r = 2; r <= len; r++) {
    if (kind === 'spear') ctx.fillStyle = r > len - 4 ? (r === len ? '#ffffff' : col) : '#6a4a30';
    else if (kind === 'axe') ctx.fillStyle = '#6a4a30';
    else ctx.fillStyle = r < 4 ? '#4a3628' : r === 4 && col !== '#7a5a3a' ? '#8a7a4a' : r === len ? '#ffffff' : col;
    dot(r);
    if (kind === 'spear' && r === len - 3) { dot(r, 1); dot(r, -1); }
    if (kind === 'axe' && r >= len - 4) { ctx.fillStyle = r === len - 4 || r === len ? '#8a929a' : col; dot(r, 1); dot(r, 2); if (r > len - 4 && r < len) { ctx.fillStyle = '#ffffff'; dot(r, 3); } }
    if (!kind && r > 4 && col === '#7a5a3a' && r > len - 4) dot(r, 1);
  }
}
function slash(x, y, a0, a1, len, alpha, col = '255,255,255') {
  const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * len / 1.5));
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, k = i / n;
    ctx.fillStyle = `rgba(${col},${alpha * k})`;
    ctx.fillRect(Math.round(x + Math.cos(a) * len), Math.round(y + Math.sin(a) * len), 1, 1);
    if (k > 0.4) ctx.fillRect(Math.round(x + Math.cos(a) * (len - 2)), Math.round(y + Math.sin(a) * (len - 2)), 1, 1);
    if (k > 0.7) ctx.fillRect(Math.round(x + Math.cos(a) * (len - 4)), Math.round(y + Math.sin(a) * (len - 4)), 1, 1);
  }
}
const bladeCol = () => (weapon().wood ? '#7a5a3a' : weapon().cold ? '#9fe8ff' : '#cfd6dc');

function drawPlayer(cx, cy) {
  const x = Math.round(P.x - cx), y = Math.round(P.y - cy), dir = dirOf(P.aim);
  shadow(x, y, 10);
  const fr = myFrames()[dir];
  let f = 0;
  if (P.moving && !P.atk) { const s = Math.floor(P.walkT * 9) % 4; f = fr.length === 3 ? [1, 0, 2, 0][s] : [1, 0, 1, 0][s]; }
  const img = fr[f];
  if (P.rollT > 0) {
    // a low, fast lunge: the body drops and leans into it, a short trail behind, back on its feet at the end
    const k = 1 - P.rollT / ROLL_T, horiz = Math.abs(P.rollDx) > Math.abs(P.rollDy);
    const rf = myFrames()[horiz ? (P.rollDx < 0 ? 'left' : 'right') : (P.rollDy < 0 ? 'up' : 'down')];
    const im = rf[horiz ? 1 : 1 + (Math.floor(k * 4) % 2)];
    const low = Math.sin(Math.min(1, k * 1.25) * Math.PI), sq = 1 - 0.34 * low, lean = horiz ? Math.sign(P.rollDx) * 0.42 * low : 0;
    const sp = (0.45 + P.rollT / ROLL_T) * 15;
    for (let n = 3; n >= 0; n--) {
      const ox = Math.round(-P.rollDx * sp * n * 0.55), oy = Math.round(-P.rollDy * sp * n * 0.55);
      ctx.save(); ctx.translate(x + ox, y + oy); ctx.rotate(lean); ctx.scale(1, sq);
      ctx.globalAlpha = n ? 0.26 - n * 0.06 : 1;
      ctx.drawImage(n ? art.tinted(im, '#aeb6c4') : im, -7, -20);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    return;
  }
  const len = weapon().reach - 7, wk = ['spear', 'axe', 'bow', 'xbow'].includes(weapon().cls) ? weapon().cls : null;
  const weaponDraw = () => {
    if (P.atk && P.atk.c.ranged) { blade(x, y - 9, P.atk.ang, len, bladeCol(), wk, P.atk.t < P.atk.dur * P.atk.c.hitAt ? 1 : 0); return; }
    if (P.atk) {
      const at = P.atk, c = at.c, k = clamp(at.t / (at.dur * (c.hitAt + 0.3)), 0, 1), e = 1 - Math.pow(1 - k, 3);
      let cur = at.ang, L = len + (at.heavy ? 3 : 0), bx = x, by = y - 9;
      if (c.thrust) {
        // draw back, then drive the point straight out
        const out = k < 0.35 ? -5 * (k / 0.35) : -5 + 13 * ((k - 0.35) / 0.65), back = 9;
        bx = Math.round(x + Math.cos(cur) * (out - back)); by = Math.round(y - 9 + Math.sin(cur) * (out - back));
        if (k > 0.35 && at.t < at.dur * 0.75) for (let i = 0; i < 9; i++) { ctx.fillStyle = `rgba(255,255,255,${0.5 - i * 0.05})`; ctx.fillRect(Math.round(bx + Math.cos(cur) * (L - i * 2)), Math.round(by + Math.sin(cur) * (L - i * 2)) + (i % 2 ? 1 : -1), 1, 1); }
      } else {
        const sw = c.sweep * (at.heavy ? 1.25 : 1), a0 = at.ang - at.side * sw;
        cur = a0 + at.side * sw * 2 * e;
        slash(x, y - 9, cur - at.side * Math.min(c.crush ? 2.6 : 1.6, sw * 2 * e), cur, L + 1, (1 - at.t / at.dur) * 0.9, at.heavy || c.crush ? '255,216,112' : weapon().cold ? '160,240,255' : '255,255,255');
      }
      blade(bx, by, cur, L, bladeCol(), wk);
      const gl = at.t - at.dur * 0.62;
      if (gl >= 0 && gl < 0.1 && !at.early) {
        const gx = Math.round(bx + Math.cos(cur) * L), gy = Math.round(by + Math.sin(cur) * L);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(gx - 2, gy, 5, 1); ctx.fillRect(gx, gy - 2, 1, 5);
      }
    } else if (P.blocking) blade(x + Math.round(Math.cos(P.aim) * 3), y - 9 + Math.round(Math.sin(P.aim) * 3), P.aim + 1.35, Math.min(len, 16) * 0.8, bladeCol(), wk);
    else if (wk === 'spear') blade(x + (dir === 'left' ? -4 : 4), y + 1, -1.45 + (dir === 'left' ? -0.2 : 0.2), len * 0.7, bladeCol(), wk);
    else blade(x + (dir === 'left' ? -3 : 3), y - 6, dir === 'left' ? 2.2 : 0.95, Math.min(len, 16) * 0.75, bladeCol(), wk);
  };
  if (dir === 'up') weaponDraw();
  ctx.drawImage(img, x - 7, y - 20 + (P.moving && f === 0 ? -1 : 0));
  if (P.hurtT > 0 || (P.inv > 0 && Math.floor(t * 20) % 2)) { ctx.globalAlpha = 0.6; ctx.drawImage(art.tinted(img, P.hurtT > 0 ? '#ff5a5a' : '#ffffff'), x - 7, y - 20); ctx.globalAlpha = 1; }
  if (dir !== 'up') weaponDraw();
}

function drawActor(a, cx, cy) {
  if (dormant(a)) return;
  const x = Math.round(a.x - cx), y = Math.round(a.y - cy), def = a.def, sc = (def && def.scale) || 1;
  let img, ox, oy;
  const moving = a.isNpc ? a.walking : a.state === 'chase' || a.state === 'home' || a.state === 'retreat' || a.state === 'dodge';
  if (a.hen) { img = art.hen[a.face < 0 ? 'l' : 'r'][a.walking ? Math.floor(a.walkT * 9) % 2 : 0]; ctx.drawImage(img, x - 4, y - 6); return; }
  if (a.sleeping && a.bed) {
    // only a head on the pillow
    const bx = Math.round(px(a.bed[0]) - cx), by = Math.round(py(a.bed[1]) - cy), fr = a.frames.down[0];
    ctx.drawImage(fr, 0, 0, fr.width, 6, bx - 7, by - 9, fr.width, 6);
    drawText(ctx, 'Z', bx + 6 + Math.round(Math.sin(t * 2) * 2), by - 18 - Math.round((t * 4) % 6), '#8a8298', { outline: art.INK });
    return;
  }
  const lift = def && def.fly ? 9 + Math.round(Math.sin(t * 5 + a.x) * 2) : Math.round(a.z || 0);
  if (def && def.beast) {
    const set = art.beast[def.beast][a.face < 0 ? 'l' : 'r'];
    img = a.state === 'strike' ? set[2] : moving || def.fly ? set[Math.floor((def.fly ? t : a.walkT) * 10) % 2] : set[0];
    ox = -Math.round(img.width / 2); oy = -img.height + 2 + (a.state === 'windup' ? 1 : 0) - lift;
  } else if (a.kind === 'wight') { img = art.wight; ox = -12; oy = -32 + Math.round(Math.sin(t * 2) * 1.5); }
  else {
    const fr = a.frames[dirOf(a.ang)];
    const s = Math.floor(a.walkT * 8) % 4;
    img = fr[moving ? (fr.length === 3 ? [1, 0, 2, 0][s] : [1, 0, 1, 0][s]) : 0];
    ox = -7; oy = -20 - lift;
  }
  const put = (im) => { if (sc === 1) ctx.drawImage(im, x + ox, y + oy); else ctx.drawImage(im, x + Math.round(ox * sc), y + Math.round(oy * sc) + Math.round(lift * (sc - 1)), Math.round(im.width * sc), Math.round(im.height * sc)); };
  const fadeA = a.dead ? clamp(a.t / 0.7, 0, 1) : 1;
  ctx.globalAlpha = fadeA;
  shadow(x, y, a.kind === 'wight' ? 16 : def && def.beast ? Math.min(16, img.width - 6) : Math.round(10 * sc));
  const hand = a.kind === 'wight' ? y - 15 : y - Math.round(9 * sc) - lift, top = y + Math.round(oy * sc);
  const wpn = () => {
    if (!def || !def.blade || a.dead) return;
    const col = a.kind === 'wight' ? '#9fe8ff' : '#b8bec6', len = Math.round(def.blade * (sc > 1 ? 1.15 : 1)), kind = def.look === 'brute' ? 'axe' : null;
    if (a.state === 'windup' && a.atk === 'spin') blade(x, hand, a.ang + Math.PI + Math.sin(t * 40) * 0.08, len, col, kind);
    else if (a.state === 'windup' && a.atk === 'slam') blade(x, hand - 3, -1.57 + Math.sin(t * 40) * 0.06, len, col, kind);
    else if (a.state === 'windup') blade(x, hand, a.ang - 2.2 + Math.sin(t * 40) * 0.05, len, col, kind);
    else if (a.state === 'strike' && a.atk === 'spin') { const cur = a.ang + Math.PI + (1 - a.t / 0.32) * 6.283; slash(x, hand, cur - 2.2, cur, len + 2, 0.85, '255,200,200'); blade(x, hand, cur, len, col, kind); }
    else if (a.state === 'strike' && a.atk !== 'swing') blade(x, hand, a.ang + (a.atk === 'toll' ? -1.57 : a.atk === 'slam' ? 0.6 : 0), len, col, kind);
    else if (a.state === 'strike') { const k = 1 - a.t / 0.16, cur = a.ang - 1.9 + 3 * k; slash(x, hand, a.ang - 1.9, cur, len + 1, 0.8, a.kind === 'wight' ? '160,240,255' : '255,200,200'); blade(x, hand, cur, len, col, kind); }
    else if (a.state === 'recover') blade(x, hand, a.ang + 1.1, len, col, kind);
    else if (hostile(a) && a.guard > 0 && a.state === 'chase') blade(x + Math.round(Math.cos(a.ang) * 4), hand + Math.round(Math.sin(a.ang) * 4), a.ang + 1.4, len * 0.85, col, kind);
    else if (hostile(a)) blade(x + 3, hand + 1, 0.95, len * 0.8, col, kind);
  };
  if (def && def.toll && a.atk === 'toll' && (a.state === 'windup' || a.ring > 0)) {
    const k = a.state === 'windup' ? 1 : 1.25, n = 40; if (a.ring > 0 && a.state !== 'windup') a.ring -= 1 / 60;
    for (let i = 0; i < n; i++) { const an = i / n * 6.283 + t * 2; ctx.fillStyle = `rgba(159,244,255,${a.state === 'windup' ? 0.35 + 0.3 * Math.sin(t * 24) : a.ring * 2})`; ctx.fillRect(Math.round(x + Math.cos(an) * def.toll * k), Math.round(y - 4 + Math.sin(an) * def.toll * k * 0.8), 1, 1); }
  }
  // a rush is announced by a line on the ground: that is where it will go
  if (a.state === 'windup' && RUSH[a.atk] && a.atk !== 'lunge') {
    const L = RUSH[a.atk][0] * (RUSH[a.atk][1] || (a.atk === 'lurch' ? def.lurch : def.lunge) || 220), n = Math.floor(L / 5);
    for (let i = 1; i < n; i++) { ctx.fillStyle = `rgba(255,90,70,${0.5 * (1 - i / n)})`; ctx.fillRect(Math.round(x + Math.cos(a.ang) * i * 5), Math.round(y - 2 + Math.sin(a.ang) * i * 5), 2, 1); }
  }
  if (a.state === 'windup' && a.atk === 'grab') { ctx.fillStyle = def.blood; for (const o of [-0.5, 0.5]) for (let r = 4; r < 9; r++) ctx.fillRect(Math.round(x + Math.cos(a.ang + o) * r), Math.round(y - 8 + Math.sin(a.ang + o) * r), 1, 1); }
  const up = def && !def.beast && dirOf(a.ang) === 'up';
  if (up) wpn();
  put(img);
  if (a.flash > 0) { ctx.globalAlpha = 0.85; put(art.tinted(img)); ctx.globalAlpha = fadeA; }
  else if (a.state === 'windup' && Math.floor(t * 14) % 2) { ctx.globalAlpha = 0.5; put(art.tinted(img, a.atk === 'summon' || a.atk === 'blink' || a.atk === 'orb' ? '#8ff0d8' : '#ff4a3a')); ctx.globalAlpha = 1; }
  else if (a.state === 'stagger' && a.t > 0.5) { ctx.globalAlpha = 0.4; put(art.tinted(img, '#9ff4ff')); ctx.globalAlpha = 1; }
  if (!up) wpn();
  if (a.kind === 'wight' && !a.dead) { ctx.fillStyle = '#d8faff'; ctx.fillRect(x - 2, y - 25 + Math.round(Math.sin(t * 2) * 1.5), 1, 1); ctx.fillRect(x + 1, y - 25 + Math.round(Math.sin(t * 2) * 1.5), 1, 1); }
  ctx.globalAlpha = 1;
  if (a.dead || a.isNpc) return;
  if (a.alert > 0) drawText(ctx, '!', x, top - 8 - Math.round((0.7 - a.alert) * 6), '#ff5a4a', { align: 'center', outline: art.INK });
  if (a.hp < a.maxhp && !def.boss) {
    ctx.fillStyle = art.INK; ctx.fillRect(x - 8, top - 4, 16, 3);
    ctx.fillStyle = BLOOD; ctx.fillRect(x - 7, top - 3, Math.max(0, Math.round(14 * a.hp / a.maxhp)), 1);
  }
}
function drawHazards(cx, cy, ground) {
  if (ground) {
    for (const z of zones) {
      const x = Math.round(z.x - cx), y = Math.round(z.y - cy);
      if (z.warn > 0) {
        // where the blow will land, filling as it comes
        const k = 1 - z.warn / z.max;
        ctx.fillStyle = `rgba(255,70,50,${0.1 + k * 0.22})`; ctx.beginPath(); ctx.ellipse(x, y, z.r * k, z.r * 0.8 * k, 0, 0, 6.283); ctx.fill();
        for (let i = 0; i < 36; i++) { const an = i / 36 * 6.283 + t; ctx.fillStyle = `rgba(255,110,80,${0.5 + 0.4 * Math.sin(t * 22)})`; ctx.fillRect(Math.round(x + Math.cos(an) * z.r), Math.round(y + Math.sin(an) * z.r * 0.8), 1, 1); }
      } else if (z.pool) {
        const al = clamp(z.life / 1.2, 0, 1) * 0.5, web = z.pool === 'web';
        ctx.fillStyle = web ? `rgba(220,220,230,${al * 0.5})` : `rgba(110,160,60,${al})`;
        ctx.beginPath(); ctx.ellipse(x, y, z.r, z.r * 0.75, 0, 0, 6.283); ctx.fill();
        for (let i = 0; i < 9; i++) { const an = i * 0.7 + (web ? 0 : t * 0.4), rr = z.r * (0.3 + (i % 3) * 0.3); ctx.fillStyle = web ? `rgba(240,240,250,${al})` : `rgba(170,220,90,${al})`; ctx.fillRect(Math.round(x + Math.cos(an) * rr), Math.round(y + Math.sin(an) * rr * 0.75), web ? 3 : 1, 1); }
      }
    }
    return;
  }
  for (const ar of arrows) {
    const x = Math.round(ar.x - cx), y = Math.round(ar.y - cy);
    if (ar.kind === 'orb') { ctx.fillStyle = `rgba(${ar.col},0.35)`; ctx.fillRect(x - 3, y - 2, 7, 5); ctx.fillRect(x - 2, y - 3, 5, 7); ctx.fillStyle = `rgb(${ar.col})`; ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillRect(x - 1, y - 2, 3, 5); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 2, 2); }
    else if (ar.kind === 'glob') { ctx.fillStyle = 'rgba(8,8,14,0.3)'; ctx.fillRect(x - 2, y + 6, 4, 2); ctx.fillStyle = ar.pool === 'web' ? '#e0e0ea' : '#8fc850'; ctx.fillRect(x - 2, y - Math.round(ar.z) - 1, 4, 3); ctx.fillRect(x - 1, y - Math.round(ar.z) - 2, 2, 5); }
    else if (ar.kind === 'hook') {
      if (ar.src) { const sx = ar.src.x - cx, sy = ar.src.y - 7 - cy, n = Math.floor(Math.hypot(x - sx, y - sy) / 3); ctx.fillStyle = '#8a7a5a'; for (let i = 0; i < n; i++) ctx.fillRect(Math.round(sx + (x - sx) * i / n), Math.round(sy + (y - sy) * i / n), 1, 1); }
      ctx.fillStyle = '#d8dce2'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillRect(x + Math.round(Math.cos(ar.ang + 1.9) * 3), y + Math.round(Math.sin(ar.ang + 1.9) * 3), 2, 2);
    } else for (let i = 0; i < 6; i++) { ctx.fillStyle = i ? '#8a7a5a' : '#e8e8f0'; ctx.fillRect(Math.round(x - Math.cos(ar.ang) * i), Math.round(y - Math.sin(ar.ang) * i), 1, 1); }
  }
}

function drawWorld() {
  const sx = shake > 0 ? Math.round(rand(-shake, shake) * 0.5) : 0, sy = shake > 0 ? Math.round(rand(-shake, shake) * 0.5) : 0;
  const cx = Math.round(cam.x) + sx, cy = Math.round(cam.y) + sy;
  ctx.fillStyle = '#07060a'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(ground, cx, cy, W, H, 0, 0, W, H);
  drawHazards(cx, cy, true);
  const list = [];
  const vis = (x, y, w, h) => x - w / 2 - cx < W && x + w / 2 - cx > 0 && y - cy > 0 && y - h - cy < H;
  const behind = mode === 'title' ? [] : [P, ...actors.filter((a) => !a.isNpc && !a.dead && a.state !== 'idle')];
  for (const p of world.props) {
    const img = art.prop[p.k];
    if (!vis(p.x, p.y, img.width, img.height)) continue;
    // anything tall fades when someone stands behind it
    let hide = false;
    if (img.height > 18) for (const o of behind) if (o.y < p.y && o.y > p.y - img.height + 2 && Math.abs(o.x - p.x) < img.width / 2 + 3) { hide = true; break; }
    p.fade = clamp((p.fade ?? 1) + (hide ? -0.12 : 0.08), 0.3, 1);
    list.push({ y: p.y, d: () => { if (p.fade < 1) ctx.globalAlpha = p.fade; ctx.drawImage(img, Math.round(p.x - img.width / 2) - cx, p.y - img.height - cy + 1); ctx.globalAlpha = 1; } });
  }
  if (!gatesOpen) for (const [gx, gy] of world.GATES) list.push({ y: py(gy), d: () => ctx.drawImage(art.prop.gate, gx * TS - cx, py(gy) - 29 - cy) });
  for (const th of things) {
    if (!vis(th.x, th.y, 30, 40)) continue;
    if (th.kind === 'fire') list.push({ y: th.y, d: () => { ctx.drawImage(art.prop.logs, th.x - 7 - cx, th.y - 6 - cy); ctx.drawImage(art.flame[Math.floor(t * 9 + th.x) % 4], th.x - 5 - cx, th.y - 17 - cy); } });
    else if (th.spr) list.push({ y: th.flat ? th.y - 14 : th.y, d: () => {
      const img = th.spr(); if (!img) return;
      ctx.drawImage(img, Math.round(th.x - img.width / 2) - cx, th.y - img.height - cy + 1);
      if (th.kind === 'brazier' && th.lit()) ctx.drawImage(art.flame[Math.floor(t * 9 + th.x) % 4], th.x - 5 - cx, th.y - 24 - cy);
    } });
  }
  for (const l of world.lights) {
    if (l.win) { if (nightAmt() > 0.3 && vis(l.x, l.y, 20, 20)) list.push({ y: l.win.y + 16, d: () => { ctx.fillStyle = '#e8a84a'; ctx.fillRect(l.win.x - cx, l.win.y - cy, 6, 5); ctx.fillStyle = '#ffd88a'; ctx.fillRect(l.win.x + 1 - cx, l.win.y + 1 - cy, 2, 2); ctx.fillStyle = '#5a3a20'; ctx.fillRect(l.win.x + 3 - cx, l.win.y - cy, 1, 5); } }); }
    else if (vis(l.x, l.y + 14, 12, 30)) list.push({ y: l.y + 13, d: () => ctx.drawImage((l.cold ? art.coldFlame : art.flame)[Math.floor(t * 9 + l.x) % 4], l.x - 5 - cx, l.y - 14 - cy) });
  }
  for (const a of actors) if (vis(a.x, a.y, 30, 40)) list.push({ y: a.y, d: () => drawActor(a, cx, cy) });
  if (mode !== 'title' && !P.dead) list.push({ y: P.y, d: () => drawPlayer(cx, cy) });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) o.d();

  drawHazards(cx, cy, false);
  for (const p of particles) {
    if (p.fade) ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), p.s, p.s);
    ctx.globalAlpha = 1;
  }
  // fog, rain
  if (fogAmt > 0.02) {
    ctx.globalAlpha = Math.min(0.75, fogAmt);
    for (const [sp, oy, sc] of [[7, 0, 1], [-4, 60, 1]]) {
      const ox = ((cx + t * sp) % 256 + 256) % 256, yy = ((cy * sc + oy + t * 1.5) % 128 + 128) % 128;
      for (let x = -ox; x < W; x += 256) for (let y = -yy; y < H; y += 128) ctx.drawImage(fogC, x, y);
    }
    ctx.globalAlpha = 1;
  }
  if (G.weather === 'rain' && mode !== 'title' && world.zoneOf(P.x, P.y).id === 'main') {
    ctx.fillStyle = 'rgba(170,190,215,0.5)';
    for (const d of drops) { const x = Math.round(d.x), y = Math.round(d.y); ctx.fillRect(x, y, 1, 2); ctx.fillRect(x - 1, y + 2, 1, 2); }
  }
  drawLighting(cx, cy);
  ctx.drawImage(vignette, 0, 0);
  return [cx, cy];
}

// ---------------------------------------------------------------- drawing: UI
function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 1, y + 2, w, h);
  ctx.fillStyle = EDGE; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = PANEL; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 2, y + 2, w - 4, 1);
}
const blink = (rate = 2) => Math.floor(t * rate) % 2 === 0;
function bar(x, y, w, v, lag, col, colLag) {
  ctx.fillStyle = art.INK; ctx.fillRect(x - 1, y - 1, w + 2, 5);
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x, y, w, 3);
  if (lag > v) { ctx.fillStyle = colLag; ctx.fillRect(x, y, Math.round(w * clamp(lag, 0, 1)), 3); }
  ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * clamp(v, 0, 1)), 3);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, Math.round(w * clamp(v, 0, 1)), 1);
}
function drawHUD(cx, cy) {
  if (wcls().ranged) { const n = G.inv[wcls().ammo] || 0; ctx.drawImage(art.icon.arrow, W - 14, 35); drawText(ctx, String(n), W - 17, 36, n ? GOLD : BLOOD, { align: 'right', outline: art.INK }); }
  if (G.buff) Object.keys(G.buff).forEach((k, i) => drawText(ctx, `${BUFFS[k].name} ${Math.ceil(G.buff[k])}`, 6, 25 + i * 8, '#8ff0d8', { outline: art.INK }));
  for (const f of floaters) {
    ctx.globalAlpha = f.t > 0.6 ? (0.9 - f.t) / 0.3 : 1;
    drawText(ctx, f.text, Math.round(f.x - cx), Math.round(f.y - cy - f.t * 16), f.col, { align: 'center', outline: art.INK });
    ctx.globalAlpha = 1;
  }
  if (mode === 'play' && !P.atk && P.rollT <= 0) {
    const u = nearestUse();
    if (u) drawText(ctx, `${IS_TOUCH ? '' : 'E: '}${u.label}`, Math.round(u.x - cx), Math.max(4, Math.round(u.y - cy - 4)), '#ffffff', { align: 'center', outline: art.INK });
  }
  const hw = 40 + G.p.vit * 4, sw = 34 + G.p.end * 4;
  bar(6, 6, hw, G.p.hp / maxHp(), P.hpLag / maxHp(), BLOOD, '#e8c0a0');
  bar(6, 12, sw, P.st / maxSt(), 0, stFlash > 0 && blink(12) ? '#ff5a4a' : '#c9a84a', '');
  ctx.fillStyle = art.INK; ctx.fillRect(5, 17, 42, 3); ctx.fillStyle = '#6a8a9a'; ctx.fillRect(6, 18, Math.round(40 * G.p.xp / xpNeed()), 1);
  drawText(ctx, `LV ${G.p.lvl}`, 50, 16, G.p.lp > 0 && blink() ? GOLD : DIM, { outline: art.INK });

  const gs = String(G.inv.gold);
  ctx.drawImage(art.icon.gold, W - 14, 5);
  drawText(ctx, gs, W - 17, 6, GOLD, { align: 'right', outline: art.INK });
  const heals = (G.inv.herb || 0) + (G.inv.draught || 0);
  ctx.drawImage(G.inv.herb ? art.icon.herb : art.icon.potion, W - 14, 15);
  drawText(ctx, heals, W - 17, 16, heals ? BONE : DIM, { align: 'right', outline: art.INK });
  const h = hour();
  drawText(ctx, `${String(h).padStart(2, '0')}:${String(Math.floor(G.time % 60 / 10) * 10).padStart(2, '0')}`, W - 5, 26, DIM, { align: 'right', outline: art.INK });

  bossRef = actors.find((a) => a.def && a.def.boss && hostile(a) && Math.hypot(a.x - P.x, a.y - P.y) < 190) || null;
  if (bossRef) {
    drawText(ctx, bossRef.def.name, W / 2, H - 22, BONE, { align: 'center', outline: art.INK });
    bar(W / 2 - 70, H - 14, 140, bossRef.hp / bossRef.maxhp, 0, bossRef.kind === 'wight' ? '#5fc8e0' : bossRef.def.mini ? '#b8742e' : BLOOD, '');
  }
  if (areaShow > 0 && region) {
    ctx.globalAlpha = clamp(Math.min(areaShow, 4 - areaShow) * 1.5, 0, 1);
    const name = AREA[region], w = textWidth(name, 2);
    drawText(ctx, name, W / 2, 34, BONE, { align: 'center', scale: 2, outline: art.INK });
    ctx.fillStyle = EDGE; ctx.fillRect(W / 2 - w / 2, 48, w, 1);
    ctx.globalAlpha = 1;
  }
  toasts.forEach((ts, i) => {
    ctx.globalAlpha = clamp(Math.min(ts.t * 4, (4.5 - ts.t) * 2), 0, 1);
    drawText(ctx, ts.text, W / 2, 56 + i * 9, ts.col, { align: 'center', outline: art.INK });
    ctx.globalAlpha = 1;
  });
  if (hintT > 0 && mode === 'play' && !IS_TOUCH && !bossRef) {
    ctx.globalAlpha = clamp(hintT, 0, 1);
    drawText(ctx, 'WASD MOVE · SPACE ATTACK IN RHYTHM · K ROLL · L BLOCK', W / 2, H - 20, BONE, { align: 'center', outline: art.INK });
    drawText(ctx, 'E USE/TALK · Q HEAL · TAB CHARACTER & JOURNAL · V VOICES', W / 2, H - 11, BONE, { align: 'center', outline: art.INK });
    ctx.globalAlpha = 1;
  }
}
function drawDialog() {
  const bx = 8, bw = W - 16;
  if (dlg.options) {
    const n = dlg.options.length, bh = n * 9 + 12, by = H - bh - 6;
    panel(bx, by, bw, bh);
    dlg.options.forEach((o, i) => {
      const y = by + 7 + i * 9, sel = i === dlg.sel;
      if (sel) { ctx.fillStyle = '#2a2230'; ctx.fillRect(bx + 3, y - 2, bw - 6, 9); ctx.fillStyle = GOLD; ctx.fillRect(bx + 6, y, 1, 5); ctx.fillRect(bx + 7, y + 1, 1, 3); ctx.fillRect(bx + 8, y + 2, 1, 1); }
      drawText(ctx, o.label, bx + 13, y, sel ? '#ffffff' : o.leave ? DIM : BONE);
    });
    if (dlg.npc.name) { const w = textWidth(dlg.npc.name) + 10; panel(bx + 6, by - 9, w, 11); drawText(ctx, dlg.npc.name, bx + 11, by - 6, GOLD); }
    return;
  }
  const page = dlg.pages[dlg.pi];
  if (!page) return;
  const bh = 40, by = H - bh - 6;
  panel(bx, by, bw, bh);
  if (page.name) { const w = textWidth(page.name) + 10; panel(bx + 6, by - 9, w, 11); drawText(ctx, page.name, bx + 11, by - 6, page.name === 'You' ? '#9fc8e0' : GOLD); }
  let left = Math.floor(dlg.chars);
  page.lines.forEach((ln, i) => {
    if (left <= 0) return;
    drawText(ctx, ln.slice(0, left), bx + 9, by + 8 + i * 9, page.name ? BONE : '#b8b0c8');
    left -= ln.length + 1;
  });
  if (dlg.chars >= page.lines.join(' ').length && blink()) { ctx.fillStyle = GOLD; ctx.fillRect(bx + bw - 12, by + bh - 9, 5, 1); ctx.fillRect(bx + bw - 11, by + bh - 8, 3, 1); ctx.fillRect(bx + bw - 10, by + bh - 7, 1, 1); }
}
function drawMenu() {
  const w = 288, h = 156, x = (W - w) >> 1, y = (H - h) >> 1;
  ctx.fillStyle = 'rgba(5,4,10,0.6)'; ctx.fillRect(0, 0, W, H);
  panel(x, y, w, h);
  let tx = x + 10;
  TABS.forEach((name, i) => { const sel = i === menu.tab; drawText(ctx, name, tx, y + 7, sel ? GOLD : DIM); if (sel) { ctx.fillStyle = GOLD; ctx.fillRect(tx, y + 14, textWidth(name), 1); } tx += textWidth(name) + 14; });
  drawText(ctx, '< >', x + w - 10, y + 7, DIM, { align: 'right' });
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, y + 17, w - 12, 1);
  const cy0 = y + 24, row = (i, sel) => { if (sel) { ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, cy0 + i * 10 - 2, 130, 9); } };
  if (menu.tab === 0) {
    drawText(ctx, `LEVEL ${G.p.lvl}`, x + 10, cy0, BONE); drawText(ctx, `XP ${G.p.xp} / ${xpNeed()}`, x + 60, cy0, DIM);
    drawText(ctx, `LEARNING POINTS: ${G.p.lp}`, x + 10, cy0 + 10, G.p.lp ? GOLD : DIM);
    STATS.forEach(([k, name, desc], i) => {
      const sel = i === menu.sel; row(i + 2.4, sel);
      drawText(ctx, name, x + 10, cy0 + 24 + i * 10, sel ? '#ffffff' : BONE); drawText(ctx, G.p[k], x + 76, cy0 + 24 + i * 10, GOLD);
      if (sel) drawText(ctx, G.p.lp ? '[SPACE] +1' : desc, x + 90, cy0 + 24 + i * 10, DIM);
    });
    const rx = x + 150;
    [['HEALTH', `${Math.ceil(G.p.hp)} / ${maxHp()}`], ['STAMINA', maxSt()], ['DAMAGE', damage().toFixed(1)], ['ARMOUR', armor()], ['WEAPON', weapon().name], ['WEARING', ITEMS[G.p.armor].name], ['HEAD', G.p.head ? ITEMS[G.p.head].name : '-']]
      .forEach(([a, b], i) => { drawText(ctx, a, rx, cy0 + i * 9, DIM); drawText(ctx, b, rx + 38, cy0 + i * 9, BONE); });
    const known = PERK_IDS.filter((p) => G.p.perks[p]).length;
    drawText(ctx, `PERKS LEARNED: ${known} / ${PERK_IDS.length}`, x + 10, cy0 + 64, known ? GOLD : DIM);
    Object.keys(TRADES).forEach((t, i) => { const r = G.p.craft[t] || 0; drawText(ctx, TRADES[t].name, x + 10, cy0 + 76 + i * 9, r ? BONE : '#5a5262'); drawText(ctx, r ? `${RANKS[r]}${r < 3 ? ` · ${G.p.cpts[t] || 0}/${RANK_AT[r + 1]}` : ''}` : 'NOT LEARNED', x + 60, cy0 + 76 + i * 9, r ? GOLD : '#5a5262'); });
  } else if (menu.tab === 1) {
    const list = packList(), top = clamp(menu.sel - 5, 0, Math.max(0, list.length - 11));
    list.slice(top, top + 11).forEach((id, j) => {
      const i = top + j, it = ITEMS[id], sel = i === menu.sel, eq = G.p.weapon === id || G.p.armor === id || G.p.head === id; row(j, sel);
      ctx.drawImage(art.icon[it.icon], x + 9, cy0 + j * 10 - 1);
      drawText(ctx, it.name + (G.inv[id] > 1 ? ` X${G.inv[id]}` : ''), x + 21, cy0 + j * 10, sel ? '#ffffff' : BONE);
      if (eq) drawText(ctx, 'E', x + 131, cy0 + j * 10, GOLD, { align: 'right' });
    });
    const id = list[menu.sel];
    if (id) {
      const it = ITEMS[id], rx = x + 146;
      drawText(ctx, it.name, rx, cy0, GOLD);
      if (it.made) drawText(ctx, 'MADE BY YOUR HAND', rx, y + h - 22, '#8a7a4a');
      const stat = it.type === 'weapon' ? `${(WCLASS[it.cls] || WCLASS.sword).label} · DAMAGE ${it.dmg} · REACH ${it.reach}` : it.type === 'armor' || it.type === 'head' ? `ARMOUR ${it.def}` : it.type === 'use' ? (it.buff ? `LASTS ${BUFFS[it.buff].dur} SECONDS` : `HEALS ${it.heal}`) : it.type === 'mat' ? 'MATERIAL' : it.type === 'ammo' ? 'AMMUNITION' : '';
      if (stat) drawText(ctx, stat, rx, cy0 + 10, BONE);
      wrap(it.desc || '', 128).forEach((ln, i) => drawText(ctx, ln, rx, cy0 + 22 + i * 8, DIM));
      const act = it.type === 'head' ? (G.p.head === id ? '[SPACE] TAKE OFF' : '[SPACE] PUT ON') : it.type === 'weapon' || it.type === 'armor' ? '[SPACE] EQUIP' : it.type === 'use' ? '[SPACE] USE' : '';
      if (act) drawText(ctx, act, rx, y + h - 12, DIM);
    }
    drawText(ctx, `GOLD: ${G.inv.gold}`, x + 10, y + h - 12, GOLD);
  } else if (menu.tab === 3) {
    const known = PERK_IDS.filter((p) => G.p.perks[p]).length;
    PERK_IDS.forEach((p, i) => {
      const sel = i === menu.sel, has = !!G.p.perks[p]; row(i, sel);
      // a filled diamond for what you know, an empty one for what you do not
      const dx = x + 12, dy = cy0 + i * 10 + 2; ctx.fillStyle = has ? GOLD : '#4a4252';
      ctx.fillRect(dx, dy - 2, 1, 5); ctx.fillRect(dx - 1, dy - 1, 3, 3); ctx.fillRect(dx - 2, dy, 5, 1);
      if (!has) { ctx.fillStyle = sel ? '#2a2230' : '#15111a'; ctx.fillRect(dx, dy - 1, 1, 3); ctx.fillRect(dx - 1, dy, 3, 1); }
      drawText(ctx, PERKS[p].name, x + 20, cy0 + i * 10, has ? (sel ? '#ffffff' : GOLD) : sel ? BONE : '#6a6272');
    });
    const p = PERK_IDS[menu.sel], rx = x + 146, has = !!G.p.perks[p];
    drawText(ctx, PERKS[p].name, rx, cy0, has ? GOLD : BONE);
    drawText(ctx, has ? 'LEARNED' : 'NOT YET LEARNED', rx, cy0 + 10, has ? '#9fc8a0' : '#6a6272');
    wrap(has ? PERKS[p].desc : 'You do not know what this does. Someone on the Grey Coast can teach it, or it must be earned.', 128).forEach((ln, i) => drawText(ctx, ln, rx, cy0 + 24 + i * 8, has ? BONE : '#5a5262'));
    drawText(ctx, `KNOWN: ${known} / ${PERK_IDS.length}`, rx, y + h - 12, GOLD);
    drawText(ctx, `LEARNING POINTS: ${G.p.lp}`, x + 10, y + h - 12, G.p.lp ? GOLD : DIM);
  } else {
    if (!G.qorder.length) drawText(ctx, 'NOTHING WRITTEN YET.', x + 10, cy0, DIM);
    G.qorder.forEach((q, i) => { const sel = i === menu.sel, done = G.q[q].state === 'done'; row(i, sel); drawText(ctx, QUESTS[q], x + 10, cy0 + i * 10, sel ? '#ffffff' : done ? '#5a5262' : BONE); if (done) drawText(ctx, 'DONE', x + 133, cy0 + i * 10, '#5a8a5a', { align: 'right' }); });
    const q = G.qorder[menu.sel];
    if (q) {
      const rx = x + 144, lines = [];
      G.q[q].log.forEach((e, i) => { if (i) lines.push(''); lines.push(...wrap(e, 134)); });
      const max = 15, show = lines.slice(Math.max(0, lines.length - max));
      show.forEach((ln, i) => drawText(ctx, ln, rx, cy0 - 2 + i * 8, i >= show.length - wrap(G.q[q].log[G.q[q].log.length - 1], 134).length ? BONE : DIM));
    }
  }
}
function drawCard() {
  ctx.fillStyle = mode === 'dead' ? `rgba(20,4,8,${clamp(card.t / 1.2, 0, 0.92)})` : 'rgba(6,5,10,0.94)'; ctx.fillRect(0, 0, W, H);
  if (mode === 'dead') {
    ctx.globalAlpha = clamp((card.t - 0.6) / 1, 0, 1);
    drawText(ctx, 'THE FEN TAKES YOU', W / 2, 78, BLOOD, { align: 'center', scale: 2, outline: art.INK });
    drawText(ctx, 'YOU WAKE BY THE LAST FIRE YOU RESTED AT.', W / 2, 100, DIM, { align: 'center' });
    ctx.globalAlpha = 1; return;
  }
  const y0 = H / 2 - card.lines.length * 6;
  card.lines.forEach((ln, i) => { ctx.globalAlpha = clamp(card.t * 1.2 - i * 0.8, 0, 1); drawText(ctx, ln, W / 2, y0 + i * 12, i === card.lines.length - 1 ? GOLD : BONE, { align: 'center' }); });
  ctx.globalAlpha = 1;
  if (card.t > 1 && blink()) drawText(ctx, IS_TOUCH ? 'TAP' : 'SPACE', W / 2, H - 16, DIM, { align: 'center' });
}
function drawTitle() {
  ctx.fillStyle = 'rgba(6,5,12,0.35)'; ctx.fillRect(0, 0, W, H);
  drawText(ctx, 'RÜESTELI', W / 2, 46, BONE, { align: 'center', scale: 3, outline: art.INK });
  ctx.fillStyle = EDGE; ctx.fillRect(W / 2 - 50, 70, 100, 1);
  drawText(ctx, 'A DARK TALE OF THE GREY FEN', W / 2, 76, GOLD, { align: 'center', outline: art.INK });
  if (hasSave) {
    if (blink()) drawText(ctx, IS_TOUCH ? 'TAP TO CONTINUE' : 'SPACE: CONTINUE', W / 2, 112, '#ffffff', { align: 'center', outline: art.INK });
    if (!IS_TOUCH) drawText(ctx, 'N: NEW GAME', W / 2, 123, DIM, { align: 'center', outline: art.INK });
  } else if (blink()) drawText(ctx, IS_TOUCH ? 'TAP TO BEGIN' : 'PRESS SPACE TO BEGIN', W / 2, 114, '#ffffff', { align: 'center', outline: art.INK });
  if (!IS_TOUCH) drawText(ctx, 'KEYBOARD OR GAMEPAD · NO MOUSE NEEDED · M MUTES · V VOICES', W / 2, H - 12, DIM, { align: 'center', outline: art.INK });
}

// ---------------------------------------------------------------- boot
const ground = world.buildGround();
const lightC = art.canvas(W, H), lctx = lightC.getContext('2d');
const vignette = art.canvas(W, H);
(() => { const x = vignette.getContext('2d'), g = x.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56); g.addColorStop(0, 'rgba(5,4,10,0)'); g.addColorStop(1, 'rgba(5,4,10,0.42)'); x.fillStyle = g; x.fillRect(0, 0, W, H); })();
const fogC = art.canvas(256, 128);
(() => {
  const x = fogC.getContext('2d'), img = x.createImageData(256, 128), d = img.data;
  const lat = (i, j, m, n, s) => art.hash(((i % m) + m) % m, ((j % n) + n) % n, s);
  const pn = (u, v, m, n, s) => { const xi = Math.floor(u), yi = Math.floor(v), fx = u - xi, fy = v - yi, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
    const p = lat(xi, yi, m, n, s), q = lat(xi + 1, yi, m, n, s), r = lat(xi, yi + 1, m, n, s), w = lat(xi + 1, yi + 1, m, n, s); return p + (q - p) * a + (r - p) * b + (p - q - r + w) * a * b; };
  for (let y = 0; y < 128; y++) for (let xx = 0; xx < 256; xx++) {
    const v = pn(xx / 64, y / 32, 4, 4, 1) * 0.65 + pn(xx / 16, y / 12.8, 16, 10, 2) * 0.35, a = clamp((v - 0.42) * 2.4, 0, 1), i = (y * 256 + xx) * 4;
    d[i] = 150; d[i + 1] = 165; d[i + 2] = 175; d[i + 3] = a * a * 210;
  }
  x.putImageData(img, 0, 0);
})();

function render() {
  const [cx, cy] = drawWorld();
  const zn = mode === 'title' ? null : world.zoneOf(P.x, P.y);
  if (zn && zn.house) { const x0 = Math.round(zn.x - cx), y0 = Math.round(zn.y - cy), x1 = x0 + zn.w - 0, y1 = y0 + zn.h - 10; ctx.fillStyle = '#07060a'; ctx.fillRect(0, 0, W, y0); ctx.fillRect(0, y1, W, H); ctx.fillRect(0, 0, x0 + 14, H); ctx.fillRect(x1 - 14, 0, W, H); }
  if (mode === 'title') drawTitle();
  else {
    if (mode !== 'card') drawHUD(cx, cy);
    if (mode === 'dialog') drawDialog();
    else if (mode === 'menu') drawMenu();
    else if (mode === 'craft') drawCraft();
    else if (mode === 'card' || mode === 'dead') drawCard();
  }
  if (fade) { ctx.fillStyle = `rgba(4,3,8,${clamp(1 - Math.abs(fade.t - 0.4) / 0.4, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
  sctx.drawImage(buffer, 0, 0, screen.width, screen.height);
}

buildThings(); populate(false);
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

window.__game = { get dlg() { return dlg; }, get card() { return card; }, get G() { return G; }, P, A, get actors() { return actors; }, get mode() { return mode; }, startGame, save, world,
  tp(tx, ty) { P.x = px(tx); P.y = py(ty); snapCam(); } };
