// Ruesteli – a dark little action RPG. Engine: combat, actors, dialogue, quests, UI.

import { input } from './input.js';
import * as audio from './audio.js';
import { voice } from './voice.js';
import { drawText, textWidth, wrap } from './font.js';
import * as art from './art.js';
import * as world from './world.js';
import './art2.js';
import { ITEMS, PERKS, TRADES, RECIPES, RANKS, RANK_AT, BUFFS, FACTIONS, SKILLS, CATS, worth } from './data.js';
import { NPCS, QUESTS, CH, ORDER, headOf, snowOf, ENDINGS, SHUN, GREET, THINGS, CHESTS, EXTRA, ONKILL, WATCH, GATE, FIRES, STATIONS, LOOT, PURSE, HLOCK, HLOOT, isUndead, nightPlan, rankOf, rankName } from './story.js';
import { STATUE_TEXT, BRAZIER_ORDER } from './quests.js';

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
  drowned: { name: 'Drowned', look: 'drowned', hp: 84, dmg: 19, spd: 30, range: 21, wind: 0.66, rec: 0.9, aggro: 80, xp: 22, blade: 0, blood: '#3f6a55', claw: '143,176,154', tough: true, combo: 2, lurch: 150, moves: [['grab', 0, 22, 3], ['swing', 0, 20, 3], ['lurch', 26, 52, 2]] },
  ghoul: { name: 'Ghoul', look: 'ghoul', hp: 60, dmg: 16, spd: 66, range: 19, wind: 0.3, rec: 0.5, aggro: 124, xp: 28, combo: 2, dodge: 0.3, blood: '#5a2a2c', claw: '200,192,176', moves: [['grab', 0, 21, 2], ['swing', 0, 19, 3], ['leap', 56, 104, 0.8]] },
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
  // the court of Mourn
  steward: { name: 'Osric, Steward of Mourn', look: 'steward', hp: 300, dmg: 20, spd: 48, wind: 0.55, rec: 0.7, aggro: 140, xp: 180, boss: true, mini: true, style: 'skirmish', keep: 78, pool: 'poison', summon: 'drowned', blood: '#3f6a55', glow: '120,220,160', moves: [['orb', 30, 150, 3], ['blink', 0, 70, 2], ['summon', 0, 220, 1.2], ['spit', 40, 120, 2]] },
  king: { name: 'The King Below', look: 'kingB', scale: 1.6, hp: 760, dmg: 28, spd: 46, range: 31, wind: 0.6, rec: 0.65, aggro: 220, xp: 600, blade: 18, boss: true, blood: '#3f8a7a', glow: '90,230,190', arc: 1.6, r: 8, combo: 2, toll: 54, summon: 'drowned', moves: [['swing', 0, 30, 4], ['spin', 0, 34, 1.5], ['slam', 26, 110, 2.5], ['toll', 0, 54, 1.5], ['orb', 60, 170, 1.5], ['summon', 0, 220, 0.8]] },
};
// the High Valley's own names for them, and its own dead
const RENAME = { spider: 'Bannwald spider', toad: 'Lake toad', wisp: 'Irrlicht', gull: 'Chough', crab: 'Stone-back', bandit: 'Toll-man', archer: 'Toll-man archer', drowned: 'Belled', ghoul: 'Frostbitten', skeleton: 'Old dead',
  bonebow: 'Belled hunter', knight: 'Frozen landsknecht', ox: 'The Steer', bosun: 'The Overseer', carrow: 'Kathrin, the Dairymaid', wight: 'Brother Fintan, the Ringer', king: 'The Senn', nettle: 'The Lake-Wife' };
for (const k in RENAME) MON[k].name = RENAME[k];
Object.assign(MON.drowned, { look: 'belled', blood: '#8fc0d8', claw: '170,200,220', bell: true });
Object.assign(MON.ghoul, { look: 'frostbit', blood: '#b8dcec' });
Object.assign(MON.bonebow, { look: 'icehunter', blood: '#b8dcec', bell: true });
Object.assign(MON.knight, { look: 'icelands', blood: '#b8dcec', bell: true });
Object.assign(MON.bosun, { look: 'overseer', team: 'mon', blood: '#8fc0d8', bell: true, summon: 'drowned', moves: [['slam', 22, 86, 2], ['swing', 0, 26, 3], ['summon', 0, 220, 1], ['spin', 0, 30, 1]] });
Object.assign(MON.carrow, { look: 'maid', team: 'mon', blood: '#b8dcec', glow: '150,220,255', summon: 'wisp', bell: true, moves: [['hook', 50, 142, 3], ['swing', 0, 24, 4], ['spin', 0, 28, 1], ['summon', 0, 220, 1], ['orb', 60, 150, 1.5]] });
Object.assign(MON.king, { look: 'senn', scale: 1.5, blood: '#b8dcec', glow: '255,220,120', bell: true });
MON.marshal = { name: 'The Drover', look: 'icelands', scale: 1.35, hp: 340, dmg: 24, spd: 40, range: 26, wind: 0.55, rec: 0.7, aggro: 200, xp: 200, blade: 16, boss: true, mini: true, guard: 4, tough: true, combo: 2, blood: '#b8dcec', vox: 'knight', bell: true, r: 7, moves: [['swing', 0, 25, 3], ['spin', 0, 29, 1], ['slam', 24, 90, 2]] };
MON.guardsman = { name: 'Hochstadt guard', look: 'guard', hp: 90, dmg: 18, spd: 48, range: 22, wind: 0.42, rec: 0.6, aggro: 110, xp: 40, blade: 12, team: 'guard', guard: 3, combo: 2, vox: 'bandit' };
MON.vogtB = { name: 'Konrad, Vogt of Kaltbruck', look: 'vogt', hp: 420, dmg: 24, spd: 56, range: 24, wind: 0.36, rec: 0.5, aggro: 160, xp: 300, blade: 14, boss: true, team: 'guard', guard: 3, combo: 3, dodge: 0.5, vox: 'varga', moves: [['dash', 56, 112, 2], ['swing', 0, 24, 4], ['spin', 0, 27, 1]] };
MON.steward = undefined; delete MON.steward; delete MON.wrecker; delete MON.varga;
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
const AREA = { slide: 'The Avalanche', valley: 'The High Valley', village: 'Ruesteli', lowalp: 'The Lower Alp', upalp: 'The Upper Alp', high: 'The Heights', wood: 'The Bannwald', lake: 'The Stillsee', abbey: 'Abbey of Saint Joder',
  sust: 'The Sust', toll: 'The Devil\'s Bridge', town: 'Kaltbruck', hoch: 'The Hochstadt', camp: 'The Knappen Camp', farms: 'The Lower Farms', firn: 'The Firn', mine: 'The Silver Mine', alp: 'The Schoenalp', crypt: 'Crypt of the Ringers' };
const FOG = { slide: 0.3, valley: 0.12, village: 0.07, lowalp: 0.16, upalp: 0.3, high: 0.3, wood: 0.28, lake: 0.4, abbey: 0.2, sust: 0.1, toll: 0.2, town: 0.08, hoch: 0.04, camp: 0.14, farms: 0.14, firn: 0.5, mine: 0.12, alp: 0.001, crypt: 0.22 };
// which music and which air each place has
const TUNE = { slide: 'shore', valley: 'heath', village: 'village', lowalp: 'heath', upalp: 'shore', high: 'shore', wood: 'wood', lake: 'fen', abbey: 'chapel', sust: 'roost', toll: 'roost', town: 'town', hoch: 'town', camp: 'roost', farms: 'heath', firn: 'rock', mine: 'crypt', alp: 'village', crypt: 'crypt' };
const SAVE_KEY = 'ruesteli-rpg-v3';
const chap = () => CH[G.ch] || CH[ORDER[0]];

function newState() {
  return {
    ch: ORDER[0], time: 15 * 60, day: 1, weather: 'clear', f: {}, q: {}, qorder: [], taken: {}, dead: {}, seq: [], fac: null, rep: { ringers: 0, knappen: 0, saumer: 0 }, seen: {},
    inv: { gold: 0, branch: 1, rags: 1 },
    p: { lvl: 1, xp: 0, lp: 0, str: 3, vit: 3, end: 3, hp: 80, weapon: 'branch', armor: 'rags', perks: {}, craft: {}, cpts: {}, cap: {} },
    rest: { x: px(PL.start[0]), y: py(PL.start[1]) }, pos: null,
  };
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.p && CH[s.ch]) { const d = newState(); return { ...d, ...s, p: { ...d.p, ...s.p }, rep: { ...d.rep, ...s.rep } }; }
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
const damage = () => weapon().dmg * (buff('oil') ? 1.33 : 1) * (buff('warm') ? 1.15 : 1) + G.p.str * 1.5;
const vsDead = (a) => (G.p.perks.consecrate && isUndead(a.kind) ? 1.25 : 1);
const armor = () => ITEMS[G.p.armor].def + (G.p.head ? ITEMS[G.p.head].def : 0) + (G.p.perks.oath ? 1 : 0) + (G.p.perks.ironskin ? 2 : 0) + (G.p.perks.bulwark ? 3 : 0) + (buff('bark') ? 4 : 0);
const xpNeed = (l = G.p.lvl) => Math.round(40 * Math.pow(l, 1.6));
const hour = () => Math.floor(G.time / 60) % 24;
const isNight = () => hour() >= 21 || hour() < 5;

// ---------------------------------------------------------------- runtime
const P = { x: 0, y: 0, aim: Math.PI / 2, st: 100, stDelay: 0, atk: null, combo: 0, comboT: 0, queue: false, rollT: 0, rollDx: 0, rollDy: 1,
  blocking: false, blockT: 0, hurtT: 0, inv: 0, walkT: 0, moving: false, dead: false, kx: 0, ky: 0, potionCd: 0, hpLag: 80 };
let actors = [], things = [], particles = [], floaters = [], arrows = [], toasts = [], zones = [];
const cam = { x: 0, y: 0 };
let mode = 'title', t = 0, hitstop = 0, shake = 0, fade = null, saveT = 0, stFlash = 0, hintT = 0;
let dlg = null, menu = null, card = null, pendingEnd = false, pendingCraft = null, craft = null, shop = null, pause = null, pendingSiege = false, siege = null, watchT = 0, skillCd = 0, hidden = 0;
let region = '', regionT = 0, areaShow = 0, fogAmt = 0.3, lastHour = -1, bossRef = null;
// where the places under the ground sit on the map of the valley
const ZONE_AT = { mine: PL.mouth, firn: PL.firnmouth, alp: PL.firnmouth, crypt: PL.door };
const wisps = Array.from({ length: 16 }, (_, i) => ({ x: rand(74, 120) * TS, y: rand(120, 142) * TS, ph: i * 1.7 }));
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
    const Q = QUESTS[q], kind = Q.main ? 'MAIN QUEST' : 'SIDE QUEST';
    toast(state === 'done' ? `${kind} COMPLETE: ${Q.name}` : state === 'failed' ? `${kind} FAILED: ${Q.name}` : isNew ? `NEW ${kind}: ${Q.name}` : `JOURNAL: ${Q.name}`, state === 'failed' ? BLOOD : Q.main ? GOLD : '#9fc8e0');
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
  end(kind) { pendingEnd = kind; },
  trade(t) { G.p.craft[t] = 1; G.p.cpts[t] = 0; G.p.cap[t] = Math.max(G.p.cap[t] || 0, 1); toast(`TRADE LEARNED: ${TRADES[t].name}`, GOLD); toast(`WORK AT ${TRADES[t].place}`, DIM); audio.sfx.level(); },
  cap(t, to) { G.p.cap[t] = Math.max(G.p.cap[t] || 1, to); toast(`${TRADES[t].name}: YOU MAY NOW BECOME A ${RANKS[to]}`, GOLD); audio.sfx.level(); rankUp(t); },
  craft(t) { pendingCraft = t; },
  hurt: () => G.p.hp < maxHp(),
  heal() { G.p.hp = maxHp(); audio.sfx.drink(); burst(P.x, P.y - 6, 12, { sp: 30, life: 0.8, c: ['#8fe08f', '#c8ffc8'], up: -30 }); },
  // standing with a calling, and swearing to one
  rep(f, n = 1) {
    const r0 = rankOf(G, f); G.rep[f] = (G.rep[f] || 0) + n;
    toast(`${FACTIONS[f].name.toUpperCase()}: STANDING ${n > 0 ? '+' : ''}${n}`, '#9fc8e0');
    if (G.fac === f && rankOf(G) > r0) { toast(`YOU ARE NOW A ${rankName(G)}`, GOLD); audio.sfx.level(); }
  },
  join(f) { G.fac = f; G.rep[f] = Math.max(G.rep[f] || 0, 1); toast(`SWORN TO ${FACTIONS[f].name.toUpperCase()}`, GOLD); toast(`NEW SKILL: ${SKILLS[FACTIONS[f].skill].name} (${IS_TOUCH ? 'SKILL' : 'R'})`, GOLD); audio.bell(0.5); },
  rank: (f) => rankOf(G, f),
  tp(tx, ty, aim = Math.PI / 2) { teleport(px(tx), py(ty), aim); },
  spawn(kind, tx, ty, o = {}) { const a = spawn(kind, px(tx), py(ty), { temp: !o.id, ...o }); if (o.chase) { a.state = 'chase'; a.alert = 0.7; a.wait = rand(0.3, 0.9); } return a; },
  repopulate() { populate(false); },
  siege() { pendingSiege = true; },
  toast: (text, col) => toast(text, col),
  text: (text, after) => showText(text, after),
  talk: (id) => { const a = actors.find((o) => o.npc === id && !o.dead); openDialog(id, a); },
  near(id, r = 40) { const a = actors.find((o) => (o.id === id || o.npc === id) && !o.dead); return a && Math.hypot(a.x - P.x, a.y - P.y) < r ? a : null; },
  dist: (tx, ty) => Math.hypot(P.x - px(tx), P.y - py(ty)) / TS,
  night: () => isNight(), hour: () => hour(), region: () => region, zone: () => world.zoneOf(P.x, P.y).id,
  bell: (v = 0.6) => audio.bell(v), shake: (n = 5) => { shake = n; }, sfx: (k) => audio.sfx[k]?.(),
  chapter: (id) => setChapter(id),
  // a unique creature leaves the world without a fight
  vanish(id) { const a = actors.find((o) => (o.id === id || o.npc === id) && !o.dead); G.dead[id] = 1; if (a) { a.dead = true; a.state = 'dead'; a.t = 2.2; burst(a.x, a.y - 8, 30, { sp: 35, life: 1.8, c: ['#b8dcec', '#e8f8ff'], up: -20 }); } },
  // every bell in the valley goes quiet at once
  felldead() { for (const o of actors) if (!o.dead && !o.isNpc && isUndead(o.kind)) { o.dead = true; o.state = 'dead'; o.t = 1.4; } },
};

// ---------------------------------------------------------------- actors
// a creature's voice, fainter with distance
const cryOf = (a, ev) => { const v = clamp(1.3 - Math.hypot(a.x - P.x, a.y - P.y) / 160, 0, 1); audio.creature(a.def.vox || a.kind, ev, v);
  // the Belled are heard before they are seen
  if (a.def.bell && (ev === 'see' || ev === 'growl' || ev === 'atk')) audio.clank(v * (ev === 'see' ? 1 : 0.6)); };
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
  // every chapter the coast is less forgiving
  const [kh, kd] = chap().scale;
  if (kh !== 1 && kind !== 'king' && kind !== 'vogtB') { a.hp = a.maxhp = Math.round(def.hp * kh); a.def = { ...def, dmg: Math.round(def.dmg * kd), xp: Math.round(def.xp * kh) }; }
  actors.push(a);
  return a;
}
function populate(keepUnique) {
  actors = actors.filter((a) => keepUnique && (a.isNpc || a.siege || a.ally || (a.id && !a.dead)));
  const C = chap();
  for (const [kind, tx, ty, id, flag, on] of [...world.spawns, ...C.spawns, ...(C.more ? C.more(G) : []), ...EXTRA]) {
    if (on && !on(G)) continue;
    if (id && (G.dead[id] || actors.some((a) => a.id === id))) continue;
    if (C.absent && C.absent(G, kind, id)) continue;
    const a = spawn(kind, px(tx), py(ty), { id, night: flag === 'night' });
    const n = id && NPCS[id];
    if (n && n.actor) { a.npc = id; n.onSpawn?.(a, G); }
  }
  if (!keepUnique) for (const id in NPCS) {
    const n = NPCS[id];
    // people move, hide and die as the chapters turn
    const moved = n.place ? n.place(G) : undefined;
    if (n.actor || moved === null || (!moved && !n.at)) continue;
    const [tx, ty] = moved || (typeof n.at === 'string' ? PL[n.at] : n.at);
    const [nx, ny] = freeSpot(px(tx), py(ty));
    actors.push({ isNpc: true, npc: id, x: nx, y: ny, frames: frames[n.look] || frames.man, ang: Math.PI / 2, walkT: 0, team: 'town', pi: 0, pause: rand(0, 4), sched: moved || n.still ? null : world.ROUTINES[id] || null, where: 'out', rt: -1e9,
      path: n.walk && !moved ? world.WALKS[n.walk].map(([x, y]) => [px(x), py(y)]) : null });
  }
  if (!keepUnique) for (const [tx, ty] of world.HENS) actors.push({ isNpc: true, hen: true, x: px(tx), y: py(ty), hx: px(tx), hy: py(ty), face: 1, walkT: 0, pause: rand(0, 3), ang: 0, team: 'town' });
}
const WARCRY = { bandit: 'THE TOLL-MEN DRAW STEEL', guard: '"TO ARMS! TO ARMS!"' };
function hostile(a) {
  if (a.dead || a.isNpc || a.ally) return false;
  const n = a.npc && NPCS[a.npc];
  if (n && n.foe) return !!n.foe(G);
  if (a.team !== 'mon') return !!G.f['war_' + a.team];
  // the herd does not raise a hand against the one who carries its bell
  if (G.f.crowned && isUndead(a.kind)) return false;
  if (dormant(a)) return false;
  return true;
}
// things of the night sleep by day - until there is no day to speak of
function dormant(a) { return !!a.night && a.state === 'idle' && !isNight() && !chap().day; }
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
  const xy = (at) => (typeof at === 'string' ? PL[at] : at), val = (v) => (typeof v === 'function' ? v(G, A) : v);
  const fire = (key) => { const [tx, ty] = PL[key]; world.setSolid(tx, ty, 1);
    add({ kind: 'fire', x: px(tx), y: py(ty), r: 24, label: () => 'REST', use: () => openDialog('fire') }); };
  FIRES.forEach(fire);
  const chest = (c) => { const [tx, ty] = xy(c.at), on = () => !c.on || c.on(G); world.setSolid(tx, ty, 1);
    add({ kind: 'chest', id: c.id, x: px(tx), y: py(ty), r: 22, spr: () => (on() ? art.prop[G.taken[c.id] ? 'chestOpen' : 'chest'] : null),
      label: () => (G.taken[c.id] || !on() ? null : 'OPEN'), use() {
        if (c.guard && c.guard(G, A) === false) return;
        G.taken[c.id] = 1; audio.sfx.open();
        for (const k in c.loot) A.give(k, c.loot[k]);
        c.then?.(G, A);
      } }); };
  CHESTS.forEach(chest);
  // signs, traces, levers, things lying about: whatever the story has put in the world
  for (const T of THINGS) {
    const [tx, ty] = xy(T.at), on = () => !T.on || T.on(G);
    if (T.solid) world.setSolid(Math.floor(tx), Math.floor(ty), 1);
    add({ kind: T.kind || 'sign', x: px(tx) + (T.dx || 0), y: py(ty) + (T.dy || 0), r: T.r || 22, flat: T.flat, glow: T.glow,
      spr: T.spr ? () => { if (!on()) return null; const k = val(T.spr); return k ? art.prop[k] : null; } : null,
      label: () => (on() ? val(T.label === undefined ? 'LOOK' : T.label) : null),
      use: () => { const tx2 = val(T.text); if (tx2) showText(tx2, () => T.use?.(G, A)); else T.use?.(G, A); } });
  }
  // homes: a door outside, a mat inside, a hearth to rest at, and a chest that is not yours
  for (const id in world.HOUSES) {
    const Hs = world.HOUSES[id], owner = NPCS[Hs.owner] ? NPCS[Hs.owner].name : null, lock = HLOCK[id];
    fire('hf_' + id);
    add({ kind: 'sign', x: px(Hs.out[0]), y: py(Hs.out[1]) - 6, r: 17, label: () => `ENTER ${Hs.name.toUpperCase()}`, use: () => {
      const no = lock && lock(G, A); if (no) return showText(no);
      audio.sfx.open(); teleport(px(Hs.in[0]), py(Hs.in[1]) - 2, -Math.PI / 2); } });
    add({ kind: 'sign', x: px(Hs.in[0]), y: py(Hs.in[1]) + 8, r: 15, flat: true, label: () => 'LEAVE', use: () => { audio.sfx.open(); teleport(px(Hs.out[0]), py(Hs.out[1]) + 4, Math.PI / 2); } });
    if (HLOOT[id]) chest({ id: 'c_h_' + id, at: 'hc_' + id, loot: HLOOT[id], guard: () => {
      // nobody minds what they do not see
      const watching = actors.find((a) => a.isNpc && a.where === id && !a.sleeping && a.npc);
      if (watching) { toast(`"THAT IS NOT YOURS." - ${NPCS[watching.npc].name.toUpperCase()}`, BLOOD); audio.sfx.deny(); return false; }
      if (owner) toast(`STOLEN FROM ${owner.toUpperCase()}`, DIM);
    } });
  }
  // gathering: nodes grow back when you rest, like the roots do
  world.ores.forEach(([tx, ty], i) => add({ kind: 'herb', id: 'h_o' + i, x: px(tx), y: py(ty) - 2, r: 16, spr: () => (G.taken['h_o' + i] ? null : art.prop.ore),
    label: () => (G.taken['h_o' + i] ? null : 'DIG IRON ORE'), use() { G.taken['h_o' + i] = 1; audio.sfx.wood(); burst(px(tx), py(ty) - 4, 8, { sp: 60, life: 0.4, c: ['#6a6a74', '#c8703a'], g: 160 }); A.give('ore', G.p.perks.orelore ? 4 : 2); } }));
  world.woods.forEach(([tx, ty], i) => add({ kind: 'herb', id: 'h_w' + i, x: px(tx), y: py(ty) - 2, r: 16, spr: () => (G.taken['h_w' + i] ? null : art.prop.deadfall),
    label: () => (G.taken['h_w' + i] ? null : 'GATHER ASH WOOD'), use() { G.taken['h_w' + i] = 1; audio.sfx.wood(); A.give('wood'); } }));
  for (const [t, key] of STATIONS) add({ kind: 'sign', x: px(PL[key][0]), y: py(PL[key][1]), r: 28, label: () => TRADES[t].place, use: () => openCraft(t) });
  world.herbs.forEach(([tx, ty], i) => add({ kind: 'herb', id: 'h' + i, x: px(tx), y: py(ty) - 3, r: 16, spr: () => (G.taken['h' + i] ? null : art.prop.herb),
    label: () => (G.taken['h' + i] ? null : 'PICK ROOT'), use() { G.taken['h' + i] = 1; A.give('herb'); } }));
  world.FLOWERS.forEach(([tx, ty], i) => add({ kind: 'flower', id: 'f' + i, x: px(tx), y: py(ty) - 2, r: 16,
    spr: () => (G.taken['f' + i] ? null : isNight() ? art.prop.flowerOpen : art.prop.flowerShut),
    label: () => (G.taken['f' + i] ? null : isNight() ? 'PICK MOONFLOWER' : 'LOOK'),
    use() { if (!isNight()) return showText('A pale bud at the water\'s edge, shut tight as a fist. It is waiting for something.'); G.taken['f' + i] = 1; A.give('moonflower'); } }));
  for (const s of world.STATUES) {
    add({ kind: 'statue', x: px(s.t[0]), y: py(s.t[1]), r: 24, spr: () => art.statue[s.kind], label: () => 'READ', use: () => showText(STATUE_TEXT[s.kind]) });
    add({ kind: 'brazier', who: s.kind, x: px(s.b[0]), y: py(s.b[1]), r: 22, spr: () => art.prop.brazier,
      lit: () => G.f.cryptOpen || G.seq.includes(s.kind),
      label() { return this.lit() ? null : 'LIGHT'; }, use() { lightBrazier(s.kind); } });
  }
}

function lightBrazier(kind) {
  G.seq.push(kind); audio.sfx.flame();
  if (G.seq.length < 4) return;
  if (G.seq.every((k, i) => k === BRAZIER_ORDER[i])) {
    G.f.cryptOpen = 1; shake = 6; audio.sfx.stone();
    showText('The fourth flame catches. Somewhere beneath the yard, stone grinds on stone. The crypt door stands open.', () => {
      A.journal('mourners', 'I lit the Mourners in the right order: the fool, the king, the knight, the maiden. The crypt of the Ringers is open.', 'done'); A.xp(120);
    });
  } else {
    G.seq = []; audio.sfx.rattle(); shake = 4;
    const n = isNight() ? 3 : 2;
    for (let i = 0; i < n; i++) { const a = spawn('skeleton', px(PL.abbey[0]) + rand(-70, 70), py(PL.abbey[1]) + rand(20, 60), { temp: true }); a.state = 'chase'; a.alert = 0.8; }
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
  if (id === 'fire' && (anyHostileNear(130) || siege)) return toast('NOT WHILE ENEMIES ARE NEAR', BLOOD);
  const npc = NPCS[id];
  if (G.f.crowned && actor && actor.isNpc) return showText(SHUN);
  dlg = { npc, id, actor, pages: [], pi: 0, chars: 0, options: null, sel: 0, after: null };
  mode = 'dialog'; P.atk = null; P.blocking = false;
  const first = !G.f['met_' + id];
  G.f['met_' + id] = 1;
  // everyone has something new to say when the world has changed
  let news = GREET[G.ch] && GREET[G.ch][id]; if (typeof news === 'function') news = news(G);
  const fresh = news && !G.f['met_' + id + G.ch];
  if (news) G.f['met_' + id + G.ch] = 1;
  if (fresh) play(news, showTopics);
  else if (first || !availTopics().length) play(news || (typeof npc.greet === 'function' ? npc.greet(G) : npc.greet), showTopics); else showTopics();
}
const availTopics = () => dlg.npc.topics.filter((tp) => !tp.shop && !tp.lesson && !(tp.once && G.f['t_' + dlg.id + '_' + tp.id]) && (!tp.cond || tp.cond(G, A)));
const goodsOf = (npc) => npc.topics.filter((tp) => tp.shop && (!tp.cond || tp.cond(G, A))).map((tp) => tp.shop);
const lessonsOf = (npc) => npc.topics.filter((tp) => tp.lesson && (!tp.cond || tp.cond(G, A))).map((tp) => tp.lesson);
function showTopics() {
  const ts = availTopics();
  const goods = goodsOf(dlg.npc).length, less = lessonsOf(dlg.npc).length;
  if (!ts.length && !goods && !less) return closeDialog();
  dlg.options = [...ts.map((tp) => ({ label: typeof tp.label === 'function' ? tp.label(G) : tp.label, tp, main: tp.main })), ...(goods ? [{ label: 'Show me what you have.', icon: 'buy', shop: 0 }] : []), ...(less ? [{ label: 'Teach me.', icon: 'learn', shop: 2 }] : []), { label: 'Leave.', leave: true }];
  dlg.sel = 0; dlg.pages = [];
}
function play(lines, after) { dlg.pages = pagesOf(lines); dlg.pi = 0; dlg.chars = 0; dlg.options = null; dlg.after = after; speakPage(); }
function speakPage() {}
function choose(o) {
  if (o.leave) return closeDialog();
  if (o.shop !== undefined) return openShop(dlg.id, dlg.actor, o.shop);
  const tp = o.tp;
  G.f['t_' + dlg.id + '_' + tp.id] = 1;
  play(typeof tp.say === 'function' ? tp.say(G, A) : tp.say, () => { tp.then?.(G, A); if (!dlg) return; if (tp.end) closeDialog(); else showTopics(); });
}
function closeDialog() {
  dlg = null; mode = 'play';
  if (pendingCraft) { const t = pendingCraft; pendingCraft = null; openCraft(t); }
  if (pendingEnd) { const n = pendingEnd; pendingEnd = false; showEnding(n); }
  if (mode === 'play') save();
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
      if (h * 60 <= G.time) { G.day++; G.weather = Math.random() < (chap().rain ?? 0.3) ? 'rain' : 'clear'; }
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
function showEnding(kind) {
  audio.bell(0.8);
  card = { lines: ENDINGS[kind](G), t: 0, then: () => setChapter(ORDER[ORDER.length - 1]) };
  mode = 'card';
}
// a new chapter: the card, and behind it a different world
function chapterCard(id) {
  const C = CH[id];
  card = { head: headOf(id), title: typeof C.title === 'function' ? C.title(G) : C.title, lines: C.lines(G).filter((l, i, arr) => !(l === '' && arr[i - 1] === '')), t: 0 };
  mode = 'card'; audio.bell(0.6);
}
function setChapter(id) {
  if (fade) return;
  fade = { t: 0, mid: () => {
    G.ch = id;
    const C = CH[id], last = id === ORDER[ORDER.length - 1];
    if (C.hour !== undefined) G.time = C.hour * 60;
    G.weather = Math.random() < (C.rain ?? 0.3) ? 'rain' : 'clear';
    if (last) { const [tx, ty] = G.f.crowned ? [PL.firngate[0], PL.firngate[1] + 3] : [PL.vfire[0], PL.vfire[1] + 1]; P.x = px(tx); P.y = py(ty); }
    lastHour = hour(); G.p.hp = maxHp(); P.st = maxSt(); G.rest = { x: P.x, y: P.y };
    arrows = []; zones = zones.filter((z) => z.salt); toasts = [];
    populate(false); C.enter?.(G, A); snapCam(); audio.setRain(G.weather === 'rain'); region = '';
    chapterCard(id); save();
  } };
}

// ---------------------------------------------------------------- the long night
// You stand on the road before the west gate. What you made ready decides how long the night is.
const GATE_AT = [27, 74];
function armSiege() {
  const plan = nightPlan(G);
  G.f.night = 'on';
  fade = { t: 0, mid: () => {
    G.time = 22 * 60; lastHour = 22; G.weather = 'rain'; audio.setRain(true);
    P.x = px(GATE_AT[0]); P.y = py(GATE_AT[1]); P.aim = Math.PI; G.rest = { x: P.x, y: P.y }; G.p.hp = maxHp(); P.st = maxSt(); snapCam();
    actors = actors.filter((a) => !a.siege && !a.ally);
    const spots = [[28, 72], [28, 76], [29, 71], [29, 77], [27, 71], [27, 77], [26, 72], [26, 76]];
    plan.archers.forEach((look, i) => { const [tx, ty] = spots[i % spots.length];
      actors.push({ isNpc: true, ally: true, x: px(tx), y: py(ty), frames: frames[look] || frames.man, ang: Math.PI, walkT: 0, team: 'town', shotT: rand(1, 3) }); });
    zones = zones.filter((z) => !z.salt); arrows = [];
    if (plan.salt) zones.push({ x: px(27), y: py(66), r: 34, life: 1e9, max: 1, pool: 'salt', salt: true, tick: 0 });
    siege = { plan, wave: -1, t: 3.5, bellT: 5 };
    toast('NIGHTFALL. HOLD THE GATE.', GOLD); region = ''; save();
  } };
}
function siegeSpawn(list, [x0, y0]) {
  list.forEach((k, i) => {
    const a = spawn(k, px(x0 + (i % 3) * 1.6 + rand(-0.4, 0.4)), py(y0 - Math.floor(i / 3) * 1.6 + rand(-0.4, 0.4)), { temp: true, siege: true });
    a.state = 'chase'; a.alert = 0.7; a.wait = rand(0.5, 2.5); a.def = { ...a.def, aggro: 3000 }; a.hx = px(GATE_AT[0]); a.hy = py(GATE_AT[1]);
  });
}
function updateSiege(dt) {
  const S = siege, foes = actors.filter((a) => a.siege && !a.dead);
  // the bows on the wall
  for (const al of actors) {
    if (!al.ally) continue;
    al.shotT -= dt; if (al.shotT > 0) continue;
    al.shotT = rand(2.2, 3.4);
    let tg = null, bd = 180;
    for (const f of foes) { const d = Math.hypot(f.x - al.x, f.y - al.y); if (d < bd) { bd = d; tg = f; } }
    if (!tg) continue;
    const ang = Math.atan2(tg.y - 6 - (al.y - 7), tg.x - al.x); al.ang = ang;
    arrows.push({ mine: true, ally: true, x: al.x, y: al.y - 7, vx: Math.cos(ang) * 240, vy: Math.sin(ang) * 240, life: 1.1, ang, c: WCLASS.bow, dmg: 9 + G.p.lvl });
    if (Math.hypot(al.x - P.x, al.y - P.y) < 200) audio.sfx.arrow();
  }
  // a bell rung by a living hand: some of them turn and walk toward it instead
  if (S.plan.bell) { S.bellT -= dt; if (S.bellT <= 0) { S.bellT = rand(7, 10); audio.bell(0.45); const f = foes[Math.floor(Math.random() * foes.length)]; if (f && !f.def.boss) { f.state = 'stagger'; f.t = 2.4; floater('LISTENING', f.x, f.y - 24, '#ffe8b0'); } } }
  if (foes.length) return;
  S.t -= dt; if (S.t > 0) return;
  S.wave++;
  if (S.wave >= S.plan.waves.length) return endSiege();
  const w = S.plan.waves[S.wave];
  toast(w.say, BLOOD); audio.clank(1); audio.sfx.moan?.();
  siegeSpawn(w.foes, [27, 62]);
  if (S.plan.flank && S.wave === 2) { toast(S.plan.flank.say, BLOOD); siegeSpawn(S.plan.flank.foes, [22, 86]); }
  S.t = 4;
}
function endSiege() {
  siege = null; G.f.night = 'won';
  actors = actors.filter((a) => !a.ally); zones = zones.filter((z) => !z.salt);
  G.time = 6 * 60; lastHour = 6; audio.bell(0.8);
  toast('DAWN. RUESTELI STANDS.', GOLD); A.xp(500);
}

// ---------------------------------------------------------------- what your calling taught you
function useSkill() {
  const k = G.fac && FACTIONS[G.fac].skill;
  if (!k) return;
  if (skillCd > 0) { audio.sfx.deny(); return; }
  if (P.st < 15) { stFlash = 0.3; return; }
  P.st -= 15; P.stDelay = 0.6; skillCd = SKILLS[k].cd * (rankOf(G) >= 3 ? 0.7 : 1);
  if (k === 'toll') {
    const R = G.p.perks.resonance ? 80 : 58;
    audio.bell(0.7); shake = 5; P.ring = 0.45; P.ringR = R;
    burst(P.x, P.y - 10, 30, { sp: 150, life: 0.35, c: ['#ffe8b0', '#fff8e0'] });
    for (const a of actors) {
      if (a.dead || a.isNpc || !hostile(a) || Math.hypot(a.x - P.x, a.y - P.y) > R) continue;
      const dead = isUndead(a.kind);
      hitActor(a, Math.round((8 + G.p.lvl * 2) * (dead ? 2.2 : 0.6)), Math.atan2(a.y - P.y, a.x - P.x), { heavy: true, c: WCLASS.blunt, tag: dead ? 'TOLLED' : null });
      if (!a.dead && !a.def.boss) { a.state = 'stagger'; a.t = dead ? 1.6 : 0.8; }
    }
    if (G.p.perks.resonance) { G.p.hp = Math.min(maxHp(), G.p.hp + 12); floater('+12', P.x, P.y - 20, '#8fe08f'); }
  } else if (k === 'charge') {
    const big = !!G.p.perks.longfuse;
    let x = P.x + Math.cos(P.aim) * 60, y = P.y + Math.sin(P.aim) * 60;
    if (blocked(x, y)) { x = P.x + Math.cos(P.aim) * 30; y = P.y + Math.sin(P.aim) * 30; }
    const dmg = Math.round((34 + G.p.lvl * 4) * (big ? 1.5 : 1));
    zones.push({ x, y, r: big ? 40 : 30, warn: 0.9, max: 0.9, dmg: Math.round(dmg * 0.4), mine: dmg, src: null });
    audio.sfx.roll(); floater('FIRE IN THE HOLE', P.x, P.y - 24, '#ffd870');
  } else {
    hidden = G.p.perks.lightfoot ? 5.5 : 3.4; audio.sfx.roll();
    burst(P.x, P.y - 8, 40, { sp: 46, life: 1.3, c: ['#8a8294', '#5a5262', '#b8b0c8'], up: -14, fade: true });
    for (const a of actors) if (!a.dead && !a.isNpc && hostile(a) && a.state !== 'idle' && !a.def.boss && !a.siege) { a.state = 'home'; a.alert = 0; }
  }
}

// ---------------------------------------------------------------- combat
const ROLL_T = 0.36;
function startAttack() {
  if (P.st < 6) { stFlash = 0.3; return; }
  const rc = wcls();
  if (rc.ranged && !(G.inv[rc.ammo] > 0)) { audio.sfx.deny(); P.lock = 0.4; return toast(`NO ${ITEMS[rc.ammo].name.toUpperCase()}`, BLOOD); }
  let ang = input.dx || input.dy ? Math.atan2(input.dy, input.dx) : P.aim, best = null, bd = rc.ranged ? 190 : 54;
  for (const a of actors) {
    if (a.dead || a.isNpc || dormant(a) || !(hostile(a) || a.team !== 'mon' || (a.npc && NPCS[a.npc].foe))) continue;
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
      dmg: (weapon().dmg * (buff('oil') ? 1.33 : 1) + G.p.str * 0.8) * rand(0.9, 1.1) * (hidden > 0 ? 2 : 1) });
    hidden = 0;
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
    let dmg = damage() * at.mult * (at.heavy ? 1.7 : 1) * rand(0.9, 1.1) * vsDead(a), tag = null;
    // out of the smoke: the first blow is the one they never saw
    if (hidden > 0) { dmg *= 2.5; tag = 'AMBUSH'; }
    // daggers reward getting behind a foe or catching one off balance
    if (c.light && (a.state === 'stagger' || a.state === 'recover' || Math.abs(angDiff(at.ang, a.ang)) < 1.1)) { dmg *= 2.6; tag = 'BACKSTAB'; }
    // spears punish a foe who is committed to an attack, and stop it cold
    if (c.thrust && (a.state === 'windup' || a.state === 'strike')) { dmg *= 1.7; tag = 'COUNTER'; }
    hitActor(a, Math.round(dmg), c.thrust ? at.ang : toA, { heavy: at.heavy, c, tag });
    any = true;
  }
  hidden = 0;
  if (any) { const big = at.heavy || c.crush; hitstop = big ? 0.11 : c.light ? 0.03 : 0.055; shake = Math.max(shake, big ? 5.5 : c.light ? 1.2 : 2.5); }
}
function hitActor(a, dmg, ang, { heavy = false, c = WCLASS.sword, tag = null } = {}) {
  const n = a.npc && NPCS[a.npc];
  if (n && n.immune && n.immune(G)) return;
  if (!hostile(a) && !dormant(a)) {
    if (n && n.foe) { G.f['war_' + a.npc] = 1; G.f['met_' + a.npc] = 1; n.provoked?.(G, A); audio.sfx.wail(); }
    else if (a.team !== 'mon') { G.f['war_' + a.team] = 1; toast(WARCRY[a.team] || 'THEY DRAW STEEL', BLOOD); }
  }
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
  a.hp -= dmg; a.flash = 0.12; if (a.hp > 0) cryOf(a, 'hurt');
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
  // some will not fight to the death, if that was the bargain
  if (n && n.yields && n.yields(G) && a.hp <= a.maxhp * 0.35) {
    a.hp = Math.max(a.hp, 1); a.state = 'idle'; a.kx = a.ky = 0; n.onYield(G, A); P.atk = null;
    if (mode === 'play') openDialog(a.npc, a);
    return;
  }
  if (a.hp <= 0) kill(a);
}
function kill(a) {
  a.dead = true; a.state = 'dead'; a.t = 0.7;
  if (a.id) G.dead[a.id] = 1;
  audio.sfx.kill(); cryOf(a, 'die');
  burst(a.x, a.y - 6, 14, { sp: 80, life: 0.6, c: a.def.blood, g: 160 });
  for (const [it, ch, n] of [...(LOOT[a.kind] || []), ...((a.id && LOOT[a.id]) || [])]) if (Math.random() < ch) A.give(it, n || 1);
  const pu = PURSE[a.kind];
  if (pu) { const g = Math.floor(rand(pu[0], pu[1] + 1)); if (g > 0) A.give('gold', g); }
  if (a.def.boss) shake = 8;
  ONKILL[a.kind]?.(G, A, a);
  if (a.id) ONKILL[a.id]?.(G, A, a);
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
  shake = Math.max(shake, 4); hitstop = 0.05; audio.sfx.hurt(); if (a && a.kind && a.state === 'strike') cryOf(a, 'bite');
  floater(String(dmg), P.x, P.y - 20, '#ff6a6a');
  burst(P.x, P.y - 7, 8, { sp: 80, life: 0.4, c: '#a8323a', ang, g: 200 });
  if (G.p.hp <= 0) {
    G.p.hp = 0; P.dead = true; mode = 'dead'; card = { t: 0 }; audio.sfx.death();
  }
}
function respawn() {
  P.dead = false; P.x = G.rest.x; P.y = G.rest.y; G.p.hp = maxHp(); P.st = maxSt(); P.inv = 1; P.atk = null; P.kx = P.ky = 0;
  populate(true);
  for (const a of actors) if (!a.isNpc) { a.hp = a.maxhp; a.state = 'idle'; a.x = a.hx; a.y = a.hy; }
  G.seq = G.f.cryptOpen ? G.seq : [];
  arrows = []; zones = []; snapCam(); mode = 'play'; card = null; hidden = 0;
  if (siege || G.f.night === 'on') { actors = actors.filter((a) => !a.siege && !a.ally); siege = null; pendingSiege = true; }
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
  const heal = Math.round(ITEMS[id].heal * (id === 'herb' && G.p.perks.herblore ? 2 : 1) * (G.p.perks.vigil ? 1.33 : 1));
  A.take(id); G.p.hp = Math.min(maxHp(), G.p.hp + heal); P.potionCd = 0.8; audio.sfx.drink();
  floater('+' + heal, P.x, P.y - 20, '#8fe08f');
  burst(P.x, P.y - 6, 10, { sp: 30, life: 0.8, c: ['#8fe08f', '#c8ffc8'], up: -30 });
}

function updatePlayer(dt) {
  if (G.buff) for (const k in G.buff) if (G.buff[k] > 0 && (G.buff[k] -= dt) <= 0) { delete G.buff[k]; toast(`${BUFFS[k].name} HAS WORN OFF`, DIM); }
  const tileHere = world.tileAt(Math.floor(P.x / TS), Math.floor((P.y - 2) / TS)), bog = tileHere === world.BOG, sure = G.p.perks.surefoot || G.p.perks.straw;
  const cold = (tileHere === world.SNOW || tileHere === world.ICE) && !sure && !buff('warm');
  skillCd = Math.max(0, skillCd - dt); hidden = Math.max(0, hidden - dt); P.ring = Math.max(0, (P.ring || 0) - dt);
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
      const sp = 72 * (P.blocking ? 0.4 : 1) * (bog && !sure ? 0.6 : 1) * (cold ? 0.86 : 1) * (G.p.perks.lightfoot ? 1.1 : 1) * (P.slow > 0 ? 0.45 : 1);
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
    else if (input.hit('skill')) useSkill();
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
    if (kind !== 'summon' && kind !== 'blink') cryOf(a, 'atk');
  };
  a.wait = Math.max(0, a.wait - dt); a.dodgeCd = Math.max(0, (a.dodgeCd || 0) - dt); a.sumCd = Math.max(0, (a.sumCd || 0) - dt);
  switch (a.state) {
    case 'idle':
      if (d < def.aggro * (def.bell && (G.p.perks.belldeaf || G.p.perks.straw) ? 0.6 : 1) && !P.dead && !(hidden > 0)) {
        a.state = 'chase'; a.alert = 0.7; a.wait = rand(0.2, 0.7); a.growlT = rand(1.6, 3); cryOf(a, 'see');
        // one howl wakes the pack
        for (const o of actors) if (o !== a && (o.kind === a.kind || def.mini) && !o.isNpc && !o.dead && o.state === 'idle' && hostile(o) && !dormant(o) && Math.hypot(o.x - a.x, o.y - a.y) < 96) { o.state = 'chase'; o.alert = 0.7; o.wait = rand(0.5, 1.4); }
      }
      break;
    case 'chase': {
      // most things face you at once; an armoured crab turns slowly, and that is your opening
      a.growlT = (a.growlT ?? rand(0.5, 2.5)) - dt; if (a.growlT <= 0) { a.growlT = rand(2.2, 5); cryOf(a, 'growl'); }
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
      if (d < def.aggro * 0.7 && !P.dead && !(hidden > 0)) { a.state = 'chase'; break; }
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
        if (ar.ally && !a.siege) continue;
        hitActor(a, Math.round(ar.dmg * (unseen ? 2 : 1) * (ar.ally ? 1 : vsDead(a))), ar.ang, { c: ar.c, tag: unseen ? 'AMBUSH' : null });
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
        // your own powder does not care whose side it is on, but it likes them better
        if (z.mine) { burst(z.x, z.y - 4, 30, { sp: 160, life: 0.5, c: ['#ffd870', '#f29b2c', '#55463a'], g: 120 }); for (const a of actors) if (!a.dead && !a.isNpc && Math.hypot(a.x - z.x, a.y - z.y) < z.r + (a.def.r || 5)) hitActor(a, z.mine, Math.atan2(a.y - z.y, a.x - z.x), { heavy: true, c: WCLASS.axe, tag: 'BLAST' }); }
      }
    } else {
      z.life -= dt;
      if (z.pool === 'salt') { z.tick -= dt; if (z.tick <= 0) { z.tick = 0.5; for (const a of actors) if (!a.dead && !a.isNpc && isUndead(a.kind) && Math.hypot(a.x - z.x, a.y - z.y) < z.r) { a.hp -= 7; a.flash = 0.1; floater('7', a.x, a.y - 18, '#ffffff'); if (a.hp <= 0) kill(a); } } }
      else if (z.pool && inside && P.rollT <= 0) {
        P.slow = 0.25; z.tick -= dt;
        if (z.pool === 'poison' && z.tick <= 0) { z.tick = 0.6; const n = G.p.perks.straw ? 2 : 4; G.p.hp = Math.max(1, G.p.hp - n); floater(String(n), P.x, P.y - 20, '#9fe060'); P.hurtT = 0.12; }
      }
    }
  }
  zones = zones.filter((z) => z.warn > 0 || z.life > 0);
}

// ---------------------------------------------------------------- interaction & events
function nearestUse() {
  let best = null, bd = 1e9;
  for (const a of actors) {
    if (!a.npc || a.dead || hostile(a) || siege) continue;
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
  if (chap().quiet) return;
  // the abbey rings the hours, as long as there is someone left to ring them
  if (h === 6 || h === 12 || h === 18 || h === 0) { const d = Math.hypot(P.x - px(PL.abbey[0]), P.y - py(PL.abbey[1])); if (world.zoneOf(P.x, P.y).id === 'main') audio.bell(clamp(1.1 - d / 1400, 0.15, 1)); }
}
function worldEvents(dt) {
  const prev = G.time, C = chap();
  if (!siege) G.time += dt * 2;
  if (G.time >= 1440) { G.time -= 1440; G.day++; G.weather = Math.random() < (C.rain ?? 0.3) ? 'rain' : 'clear'; audio.setRain(G.weather === 'rain'); }
  const h = hour();
  if (h !== lastHour) { if (lastHour >= 0 && Math.floor(prev / 60) !== Math.floor(G.time / 60)) onHour(h); lastHour = h; }

  // every gate has its own price
  for (const d of world.DOORS) { const open = !!GATE[d.id]?.(G); if (d.open !== open) { d.open = open; for (const [gx, gy] of d.tiles) world.setSolid(gx, gy, !open); } }
  // some people speak first
  for (const a of actors) {
    if (!a.npc || a.dead || a.sleeping || G.f['met_' + a.npc]) continue;
    const n = NPCS[a.npc];
    if (n.hail && !hostile(a) && (!n.hailIf || n.hailIf(G)) && Math.hypot(a.x - P.x, a.y - P.y) < n.hail) { openDialog(a.npc, a); return; }
  }
  watchT += dt;
  if (watchT > 0.2) {
    watchT = 0;
    for (const w of WATCH) {
      if (!w.repeat && G.f['w_' + w.id]) continue;
      if (!w.when(G, A)) continue;
      if (!w.repeat) G.f['w_' + w.id] = 1;
      w.run(G, A);
      if (mode !== 'play' || fade) return;
    }
  }
  if (pendingEnd && mode === 'play' && !fade) { const n = pendingEnd; pendingEnd = false; return showEnding(n); }
  if (pendingSiege && mode === 'play' && !fade) { pendingSiege = false; armSiege(); return; }
  if (siege) updateSiege(dt);
  // the chapters turn by themselves, when their time has come
  if (mode === 'play' && !fade && !siege) { const nx = C.next(G); if (nx) return setChapter(nx); }

  const r = world.regionAt(P.x, P.y);
  if (r !== region) { regionT += dt; if (regionT > 0.6) { region = r; regionT = 0; areaShow = 4; G.seen[r] = 1; } } else regionT = 0;
}

// ---------------------------------------------------------------- menu
const TABS = [['STATUS', 'tabChar'], ['PACK', 'tabPack'], ['QUESTS', 'tabQuest'], ['SKILLS', 'tabSkill'], ['MAP', 'tabMap']];
const STATS = [['str', 'STRENGTH', 'Harder blows.', 'sword'], ['vit', 'VITALITY', 'More health.', 'heart'], ['end', 'ENDURANCE', 'More stamina.', 'bolt']];
const QGROUPS = [['MAIN', 'main'], ['SIDE', 'side'], ['DONE', 'done']], SGROUPS = [['PERKS', 'star'], ['CALLING', 'tabFac'], ['TRADES', 'ingot']];
const packList = (cat = 0) => Object.keys(G.inv).filter((k) => k !== 'gold' && G.inv[k] > 0 && ITEMS[k] && CATS[cat][2](ITEMS[k]));
const isDone = (q) => G.q[q].state === 'done' || G.q[q].state === 'failed';
const questList = (g) => G.qorder.filter((q) => QUESTS[q] && (g === 2 ? isDone(q) : !isDone(q) && (g === 0) === !!QUESTS[q].main));
const perkList = (g) => Object.keys(PERKS).filter((p) => (g === 0 ? !PERKS[p].fac : PERKS[p].fac === G.fac));
const groupsOf = (tab) => (tab === 1 ? CATS.map(([n, ic]) => [n, ic]) : tab === 2 ? QGROUPS : tab === 3 ? SGROUPS : null);
const menuCount = () => (menu.tab === 0 ? 3 : menu.tab === 1 ? packList(menu.grp).length : menu.tab === 2 ? questList(menu.grp).length : menu.tab === 3 ? (menu.grp === 2 ? 3 : perkList(menu.grp).length) : 0);
function openMenu(tab = 0) { mode = 'menu'; menu = { tab, sel: 0, grp: 0 }; pause = null; audio.sfx.open(); }
function updateMenu() {
  if (input.hit('menu') || input.hit('back')) { mode = 'play'; menu = null; audio.sfx.select(); return; }
  const tabTo = (d) => { menu.tab = (menu.tab + TABS.length + d) % TABS.length; menu.sel = 0; menu.grp = 0; audio.sfx.select(); };
  if (input.hit('roll')) tabTo(-1);
  if (input.hit('block')) tabTo(1);
  const gs = groupsOf(menu.tab), ng = gs ? gs.length : 0;
  if (input.hit('left')) { if (ng) { menu.grp = (menu.grp + ng - 1) % ng; menu.sel = 0; audio.sfx.select(); } else tabTo(-1); }
  if (input.hit('right')) { if (ng) { menu.grp = (menu.grp + 1) % ng; menu.sel = 0; audio.sfx.select(); } else tabTo(1); }
  const n = menuCount();
  if (n) {
    if (input.hit('up')) { menu.sel = (menu.sel + n - 1) % n; audio.sfx.select(); }
    if (input.hit('down')) { menu.sel = (menu.sel + 1) % n; audio.sfx.select(); }
  }
  if (!(input.hit('act') || input.hit('use'))) return;
  if (menu.tab === 0) {
    if (G.p.lp > 0) { G.p[STATS[menu.sel][0]]++; G.p.lp--; if (menu.sel === 1) G.p.hp += 10; audio.sfx.pick(); } else audio.sfx.deny();
  } else if (menu.tab === 1 && n) {
    const id = packList(menu.grp)[menu.sel], it = ITEMS[id];
    if (it.type === 'weapon' || it.type === 'armor' || it.type === 'head') { A.equip(id); audio.sfx.open(); }
    else if (it.type === 'use' && (it.buff || G.p.hp < maxHp())) { consume(id); menu.sel = Math.max(0, Math.min(menu.sel, packList(menu.grp).length - 1)); }
    else audio.sfx.deny();
  }
}

// ---------------------------------------------------------------- pause (Esc)
const PAUSE = ['RESUME', 'CHARACTER & PACK', 'JOURNAL', 'MAP', 'SOUND', 'VOICES', 'SAVE GAME', 'QUIT TO TITLE'];
function updatePause() {
  const n = PAUSE.length;
  if (input.hit('back') || input.hit('menu')) { mode = 'play'; pause = null; audio.sfx.select(); return; }
  if (input.hit('up')) { pause.sel = (pause.sel + n - 1) % n; audio.sfx.select(); }
  if (input.hit('down')) { pause.sel = (pause.sel + 1) % n; audio.sfx.select(); }
  if (!(input.hit('act') || input.hit('use'))) return;
  audio.sfx.select();
  const k = PAUSE[pause.sel];
  if (k === 'RESUME') { mode = 'play'; pause = null; }
  else if (k === 'CHARACTER & PACK') openMenu(0);
  else if (k === 'JOURNAL') openMenu(2);
  else if (k === 'MAP') openMenu(4);
  else if (k === 'SOUND') audio.toggleMute();
  else if (k === 'VOICES') voice.toggle();
  else if (k === 'SAVE GAME') { save(); pause.msg = anyHostileNear(150) ? 'SAVED (YOU WILL WAKE AT YOUR LAST FIRE)' : 'SAVED'; }
  else if (k === 'QUIT TO TITLE') { save(); hasSave = true; mode = 'title'; pause = null; siege = null; }
}
function drawPause() {
  const w = 300, h = 132, x = (W - w) >> 1, y = (H - h) >> 1;
  ctx.fillStyle = 'rgba(5,4,10,0.66)'; ctx.fillRect(0, 0, W, H);
  panel(x, y, w, h);
  drawText(ctx, 'RUESTELI', x + 12, y + 9, GOLD, { scale: 2 });
  drawText(ctx, `${headOf(G.ch)} · DAY ${G.day}`, x + 12, y + 27, DIM);
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, y + 37, w - 12, 1); ctx.fillRect(x + 128, y + 42, 1, h - 50);
  PAUSE.forEach((k, i) => {
    const sel = i === pause.sel, yy = y + 44 + i * 10;
    if (sel) { ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, yy - 2, 118, 9); ctx.fillStyle = GOLD; ctx.fillRect(x + 9, yy, 1, 5); ctx.fillRect(x + 10, yy + 1, 1, 3); ctx.fillRect(x + 11, yy + 2, 1, 1); }
    const state = k === 'SOUND' ? (audio.isMuted() ? ': OFF' : ': ON') : k === 'VOICES' ? (voice.on ? ': ON' : ': OFF') : '';
    drawText(ctx, k + state, x + 16, yy, sel ? '#ffffff' : BONE);
  });
  const keys = [['WASD / ARROWS', 'MOVE'], ['SPACE', 'ATTACK (IN RHYTHM)'], ['K / SHIFT', 'ROLL'], ['L / C', 'BLOCK'], ['E', 'USE, TALK'], ['Q', 'HEAL'], ['R', 'CALLING SKILL'], ['TAB', 'CHARACTER, PACK, MAP']];
  keys.forEach(([a, b], i) => { drawText(ctx, a, x + 136, y + 44 + i * 9, GOLD); drawText(ctx, b, x + 198, y + 44 + i * 9, DIM); });
  if (pause.msg) drawText(ctx, pause.msg, x + 136, y + h - 12, '#9fc8a0');
}

// ---------------------------------------------------------------- trade and teaching: not talk, a counter
const SHOPTABS = [['BUY', 'buy'], ['SELL', 'sell'], ['LEARN', 'learn']];
const shopTabs = () => [...(goodsOf(shop.npc).length ? [0, 1] : []), ...(lessonsOf(shop.npc).length ? [2] : [])];
const priceOf = (p) => Math.max(1, Math.round(p * (G.p.perks.haggler ? 0.8 : 1)));
const sellFor = (id) => Math.max(1, Math.round(worth(id) * (G.p.perks.haggler ? 1.2 : 1)));
const sellList = () => Object.keys(G.inv).filter((k) => G.inv[k] > 0 && ITEMS[k] && worth(k) > 0 && !((k === G.p.weapon || k === G.p.armor || k === G.p.head) && G.inv[k] < 2));
const isGear = (it) => it.type === 'weapon' || it.type === 'armor' || it.type === 'head';
const shopRows = () => (shop.tab === 0 ? goodsOf(shop.npc) : shop.tab === 1 ? sellList() : lessonsOf(shop.npc));
function openShop(id, actor, tab) {
  shop = { id, npc: NPCS[id], actor, tab, sel: 0, msg: '', msgT: 0 };
  if (!shopTabs().includes(tab)) shop.tab = shopTabs()[0];
  dlg = null; mode = 'shop'; audio.sfx.open();
}
// a calling teaches its own for nothing
const goldOf = (L) => (!L.gold || (L.own && G.fac === L.own) ? 0 : L.half && L.half(G) ? Math.round(L.gold / 2) : L.gold);
function lessonState(L) {
  if (L.fac && G.fac !== L.fac) return [false, `ONLY FOR ${FACTIONS[L.fac].name.toUpperCase()}`];
  if (L.rank && rankOf(G) < L.rank) return [false, `REQUIRES THE RANK OF ${FACTIONS[G.fac].ranks[L.rank]}`];
  if (L.need && !L.need(G)) return [false, L.needText || 'NOT YET'];
  if ((L.cost || 0) > G.p.lp) return [false, `NEEDS ${L.cost} LEARNING POINT${L.cost > 1 ? 'S' : ''} (YOU HAVE ${G.p.lp})`];
  if (goldOf(L) > G.inv.gold) return [false, 'NOT ENOUGH BATZEN'];
  return [true, ''];
}
function updateShop(dt) {
  shop.msgT = Math.max(0, shop.msgT - dt);
  const tabs = shopTabs();
  if (input.hit('back') || input.hit('menu') || !tabs.length) { const { id, actor } = shop; shop = null; audio.sfx.select(); openDialog(id, actor); return; }
  if (!tabs.includes(shop.tab)) { shop.tab = tabs[0]; shop.sel = 0; }
  const step = (d) => { shop.tab = tabs[(tabs.indexOf(shop.tab) + tabs.length + d) % tabs.length]; shop.sel = 0; audio.sfx.select(); };
  if (input.hit('left')) step(-1);
  if (input.hit('right')) step(1);
  const rows = shopRows(), n = rows.length;
  shop.sel = clamp(shop.sel, 0, Math.max(0, n - 1));
  if (n && input.hit('up')) { shop.sel = (shop.sel + n - 1) % n; audio.sfx.select(); }
  if (n && input.hit('down')) { shop.sel = (shop.sel + 1) % n; audio.sfx.select(); }
  if (!n || !(input.hit('act') || input.hit('use'))) return;
  const r = rows[shop.sel], say = (m, bad) => { shop.msg = m; shop.msgT = 2.2; shop.bad = bad; audio.sfx[bad ? 'deny' : 'coin'](); };
  if (shop.tab === 0) {
    const it = ITEMS[r.item], p = priceOf(r.price);
    if (isGear(it) && G.inv[r.item]) return say('YOU ALREADY OWN ONE', true);
    if (G.inv.gold < p) return say('NOT ENOUGH BATZEN', true);
    G.inv.gold -= p; G.inv[r.item] = (G.inv[r.item] || 0) + (r.n || 1); say(`BOUGHT: ${it.name.toUpperCase()}${r.n > 1 ? ' X' + r.n : ''}`);
  } else if (shop.tab === 1) {
    const p = sellFor(r); G.inv[r]--; if (G.inv[r] <= 0) delete G.inv[r]; G.inv.gold += p; say(`SOLD FOR ${p}`);
  } else {
    const [ok, why] = lessonState(r);
    if (!ok) return say(why, true);
    G.inv.gold -= goldOf(r);
    if (r.perk) A.learn(r.perk, r.cost || 0); else if (r.trade) A.trade(r.trade); else if (r.cap) A.cap(r.cap, r.to);
    r.then?.(G, A); shop.msg = ''; toasts = toasts.slice(-1);
  }
}
const statLine = (it) => (it.type === 'weapon' ? `${(WCLASS[it.cls] || WCLASS.sword).label} · DAMAGE ${it.dmg} · REACH ${it.reach}` : it.type === 'armor' || it.type === 'head' ? `ARMOUR ${it.def}` : it.type === 'use' ? (it.buff ? `LASTS ${BUFFS[it.buff].dur} SECONDS` : `HEALS ${it.heal}`) : it.type === 'mat' ? 'MATERIAL' : it.type === 'ammo' ? 'AMMUNITION' : it.type === 'quest' ? 'YOU CANNOT SELL OR LOSE THIS' : '');
function compare(it) {
  const cur = it.type === 'weapon' ? weapon().dmg : it.type === 'armor' ? ITEMS[G.p.armor].def : it.type === 'head' ? (G.p.head ? ITEMS[G.p.head].def : 0) : null, v = it.type === 'weapon' ? it.dmg : it.def;
  return cur === null ? null : v > cur ? [`+${v - cur} OVER WHAT YOU CARRY`, '#9fc8a0'] : v < cur ? [`${v - cur} UNDER WHAT YOU CARRY`, '#c88a6a'] : ['EQUAL TO WHAT YOU CARRY', DIM];
}
function itemCard(it, rx, y0, wd, id) {
  ctx.drawImage(art.icon[it.icon], rx, y0 - 1, 16, 16);
  drawText(ctx, it.name, rx + 21, y0, GOLD);
  drawText(ctx, statLine(it), rx + 21, y0 + 9, BONE);
  let yy = y0 + 22;
  const cmp = isGear(it) && !(id === G.p.weapon || id === G.p.armor || id === G.p.head) ? compare(it) : null;
  if (cmp) { drawText(ctx, cmp[0], rx, yy, cmp[1]); yy += 11; }
  wrap(it.desc || '', wd).forEach((ln, i) => drawText(ctx, ln, rx, yy + i * 8, DIM));
}
function chips(list, sel, x, y, counts) {
  let tx = x;
  list.forEach(([name, ic], i) => {
    const on = i === sel, label = on ? name + (counts ? ` ${counts[i]}` : '') : (counts && counts[i] ? String(counts[i]) : ''), tw = 13 + (label ? textWidth(label) + 3 : 0);
    ctx.fillStyle = on ? '#3a3040' : '#1e1824'; ctx.fillRect(tx, y, tw, 12);
    if (on) { ctx.fillStyle = GOLD; ctx.fillRect(tx, y + 11, tw, 1); }
    ctx.globalAlpha = on ? 1 : counts && !counts[i] ? 0.25 : 0.6; ctx.drawImage(art.icon[ic] || art.icon.catAll, tx + 2, y + 2); ctx.globalAlpha = 1;
    if (label) drawText(ctx, label, tx + 12, y + 3, on ? '#ffffff' : DIM);
    tx += tw + 3;
  });
}
function listRows(rows, sel, x, y, wd, max, draw) {
  const top = clamp(sel - (max >> 1), 0, Math.max(0, rows.length - max));
  rows.slice(top, top + max).forEach((r, j) => {
    const i = top + j, on = i === sel, yy = y + j * 10;
    if (on) { ctx.fillStyle = '#2a2230'; ctx.fillRect(x, yy - 2, wd, 9); ctx.fillStyle = GOLD; ctx.fillRect(x, yy - 2, 1, 9); }
    draw(r, x + 4, yy, on, i);
  });
  if (top > 0) drawText(ctx, '^', x + wd - 6, y - 7, DIM);
  if (top + max < rows.length) drawText(ctx, 'V', x + wd - 6, y + max * 10 - 2, DIM);
}
function coin(x, y, n, col = GOLD) { ctx.drawImage(art.icon.gold, x - 7, y - 1); drawText(ctx, String(n), x - 10, y, col, { align: 'right' }); }
function drawShop() {
  const w = 404, h = 206, x = (W - w) >> 1, y = (H - h) >> 1, tabs = shopTabs(), rows = shopRows();
  ctx.fillStyle = 'rgba(5,4,10,0.66)'; ctx.fillRect(0, 0, W, H);
  panel(x, y, w, h);
  drawText(ctx, shop.npc.name.toUpperCase(), x + 10, y + 8, GOLD);
  coin(x + w - 10, y + 8, G.inv.gold);
  drawText(ctx, `LEARNING POINTS ${G.p.lp}`, x + w - 60, y + 8, G.p.lp ? '#9fc8e0' : '#5a5262', { align: 'right' });
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, y + 19, w - 12, 1);
  chips(tabs.map((t) => SHOPTABS[t]), tabs.indexOf(shop.tab), x + 8, y + 23);
  const y0 = y + 42, lw = 190, rx = x + lw + 18, rw = w - lw - 28;
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x + lw + 10, y0 - 4, 1, h - 62);
  if (!rows.length) drawText(ctx, shop.tab === 1 ? 'YOU CARRY NOTHING THEY WOULD PAY FOR.' : 'NOTHING.', x + 12, y0, DIM);
  if (shop.tab === 0) {
    listRows(rows, shop.sel, x + 8, y0, lw, 14, (r, lx, yy, on) => {
      const it = ITEMS[r.item], own = isGear(it) && G.inv[r.item], p = priceOf(r.price), can = G.inv.gold >= p && !own;
      ctx.globalAlpha = own ? 0.4 : 1; ctx.drawImage(art.icon[it.icon], lx, yy - 1); ctx.globalAlpha = 1;
      drawText(ctx, it.name + (r.n > 1 ? ` X${r.n}` : ''), lx + 12, yy, own ? '#5a5262' : on ? '#ffffff' : BONE);
      if (own) drawText(ctx, 'OWNED', x + lw + 2, yy, '#5a5262', { align: 'right' }); else coin(x + lw + 4, yy, p, can ? GOLD : BLOOD);
    });
    const r = rows[shop.sel]; if (r) { itemCard(ITEMS[r.item], rx, y0, rw, r.item); if (G.inv[r.item]) drawText(ctx, `YOU CARRY ${G.inv[r.item]}`, rx, y + h - 34, DIM); }
  } else if (shop.tab === 1) {
    listRows(rows, shop.sel, x + 8, y0, lw, 14, (id, lx, yy, on) => {
      const it = ITEMS[id];
      ctx.drawImage(art.icon[it.icon], lx, yy - 1);
      drawText(ctx, it.name + (G.inv[id] > 1 ? ` X${G.inv[id]}` : ''), lx + 12, yy, on ? '#ffffff' : BONE); coin(x + lw + 4, yy, sellFor(id));
    });
    const id = rows[shop.sel]; if (id) itemCard(ITEMS[id], rx, y0, rw, id);
  } else {
    listRows(rows, shop.sel, x + 8, y0, lw, 14, (L, lx, yy, on) => {
      const [ok] = lessonState(L), ic = L.perk ? PERKS[L.perk].icon : TRADES[L.trade || L.cap].icon, name = L.perk ? PERKS[L.perk].name : L.trade ? TRADES[L.trade].name : `${TRADES[L.cap].name}: ${RANKS[L.to]}`;
      ctx.globalAlpha = ok ? 1 : 0.45; ctx.drawImage(art.icon[ic] || art.icon.star, lx, yy - 1); ctx.globalAlpha = 1;
      drawText(ctx, name, lx + 12, yy, !ok ? '#6a6272' : on ? '#ffffff' : BONE);
      if (goldOf(L)) coin(x + lw + 4, yy, goldOf(L), G.inv.gold >= goldOf(L) ? GOLD : BLOOD); else if (L.cost) drawText(ctx, `${L.cost} LP`, x + lw + 2, yy, G.p.lp >= L.cost ? '#9fc8e0' : BLOOD, { align: 'right' });
    });
    const L = rows[shop.sel];
    if (L) {
      const [ok, why] = lessonState(L), ic = L.perk ? PERKS[L.perk].icon : TRADES[L.trade || L.cap].icon;
      ctx.drawImage(art.icon[ic] || art.icon.star, rx, y0 - 1, 16, 16);
      drawText(ctx, L.perk ? PERKS[L.perk].name : L.trade ? TRADES[L.trade].name : `${TRADES[L.cap].name}: ${RANKS[L.to]}`, rx + 21, y0, GOLD);
      drawText(ctx, L.perk ? 'A SKILL, FOR GOOD' : L.trade ? 'A TRADE: MAKE YOUR OWN GEAR' : 'THE NEXT STEP IN YOUR TRADE', rx + 21, y0 + 9, BONE);
      const desc = L.perk ? PERKS[L.perk].desc : L.trade ? (L.line || '') + ` You will work at ${TRADES[L.trade].place.toLowerCase()}.` : L.line || `Lets you rise to ${RANKS[L.to].toLowerCase()} and make what a ${RANKS[L.to].toLowerCase()} makes.`;
      let yy = y0 + 24; wrap(desc, rw).forEach((ln) => { drawText(ctx, ln, rx, yy, DIM); yy += 8; });
      yy += 6; drawText(ctx, 'COSTS', rx, yy, '#8a7a4a');
      drawText(ctx, [L.cost ? `${L.cost} LEARNING POINT${L.cost > 1 ? 'S' : ''}` : '', goldOf(L) ? `${goldOf(L)} BATZEN` : ''].filter(Boolean).join(' AND ') || (L.gold ? 'NOTHING: YOU ARE OF THE CALLING' : 'NOTHING'), rx + 34, yy, BONE);
      if (!ok) drawText(ctx, why, rx, yy + 11, BLOOD);
    }
  }
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, y + h - 17, w - 12, 1);
  if (shop.msgT > 0) drawText(ctx, shop.msg, x + 10, y + h - 11, shop.bad ? BLOOD : '#9fc8a0');
  else drawText(ctx, rows.length ? `[SPACE] ${SHOPTABS[shop.tab][0]}` : '', x + 10, y + h - 11, GOLD);
  drawText(ctx, (tabs.length > 1 ? '[A/D] SWITCH · ' : '') + '[ESC] BACK', x + w - 10, y + h - 11, DIM, { align: 'right' });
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
  rankUp(t);
}
// a trade teaches itself up to a point; past that, somebody has to show you
function rankUp(t) { while (G.p.craft[t] < Math.min(3, G.p.cap[t] || 1) && (G.p.cpts[t] || 0) >= RANK_AT[G.p.craft[t] + 1]) { G.p.craft[t]++; toast(`${TRADES[t].name}: YOU ARE NOW A ${RANKS[G.p.craft[t]]}`, GOLD); audio.sfx.level(); } }
const capped = (t) => G.p.craft[t] < 3 && G.p.craft[t] >= (G.p.cap[t] || 1) && (G.p.cpts[t] || 0) >= RANK_AT[G.p.craft[t] + 1];
function drawCraft() {
  const w = 288, h = 156, x = (W - w) >> 1, y = (H - h) >> 1, t = craft.t, T = TRADES[t], rank = G.p.craft[t], list = recipesOf(t);
  ctx.fillStyle = 'rgba(5,4,10,0.6)'; ctx.fillRect(0, 0, W, H);
  panel(x, y, w, h);
  drawText(ctx, T.name, x + 10, y + 7, GOLD);
  drawText(ctx, rank >= 3 ? 'MASTER' : capped(t) ? `${RANKS[rank]} · ${TRADES[t].master.toUpperCase()} CAN TEACH YOU MORE` : `${RANKS[rank]} · ${G.p.cpts[t] || 0} / ${RANK_AT[rank + 1]} TO ${RANKS[rank + 1]}`, x + w - 10, y + 7, capped(t) ? GOLD : BONE, { align: 'right' });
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
    wrap(capped(t) ? `You have gone as far as you can alone. ${TRADES[t].master} keep the rest of this trade.` : 'You are not yet good enough to attempt this. Make other things first; the trade teaches itself.', 124).forEach((ln, i) => drawText(ctx, ln, rx, cy0 + 24 + i * 8, '#5a5262'));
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
  for (const d of world.DOORS) d.open = undefined;
  lastHour = hour(); region = ''; toasts = []; siege = null; shop = null; pause = null; hidden = 0; skillCd = 0; arrows = []; zones = [];
  if (G.f.night === 'on') pendingSiege = true;
  buildThings(); populate(false); snapCam();
  audio.setRain(G.weather === 'rain');
  if (fresh) {
    chapterCard(ORDER[0]); hintT = 30;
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
    cam.x = 380 + Math.sin(t * 0.05) * 200; cam.y = 1090 + Math.cos(t * 0.04) * 90;
    if (input.hit('act') || input.hit('tap') || input.hit('use')) { audio.sfx.open(); startGame(!hasSave); }
    else if (input.hit('new')) { audio.sfx.open(); startGame(true); }
  } else if (mode === 'card') {
    card.t += dt;
    if (card.t > 1 && !fade && (input.hit('act') || input.hit('tap') || input.hit('use'))) { const then = card.then; mode = 'play'; card = null; then?.(); }
  } else if (mode === 'dead') {
    card.t += dt;
    if (card.t > 3.2) respawn();
  } else if (mode === 'dialog') updateDialog(dt);
  else if (mode === 'menu') updateMenu();
  else if (mode === 'craft') updateCraft();
  else if (mode === 'shop') updateShop(dt);
  else if (mode === 'pause') updatePause();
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
    if (mode === 'play' && input.hit('menu')) openMenu(0);
    else if (mode === 'play' && input.hit('back')) { mode = 'pause'; pause = { sel: 0 }; audio.sfx.open(); }
    saveT += dt; if (saveT > 20) { saveT = 0; save(); }
  }

  if (mode !== 'title') {
    const z = world.zoneOf(P.x, P.y);
    const [tx, ty] = camAt(z), k = Math.min(1, dt * 7);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  }
  P.hpLag += (G.p.hp - P.hpLag) * Math.min(1, dt * 3);
  shake = Math.max(0, shake - dt * 18); stFlash = Math.max(0, stFlash - dt); areaShow = Math.max(0, areaShow - dt); hintT = Math.max(0, hintT - (mode === 'play' ? dt : 0));
  const reg = mode === 'title' ? 'village' : region || 'valley', tune = reg.startsWith('h_') ? reg : TUNE[reg] || 'heath';
  fogAmt += ((FOG[reg] || 0.2) + nightAmt() * 0.14 + (G.weather === 'rain' ? 0.1 : 0) + (mode === 'title' || FOG[reg] < 0.01 ? 0 : chap().fog || 0) - fogAmt) * Math.min(1, dt * 0.8);
  audio.setMood(nightAmt());
  if (mode !== 'title') {
    audio.setArea(siege ? 'rock' : tune);
    if (reg.startsWith('h_') && !AREA[reg]) { AREA[reg] = world.HOUSES[reg.slice(2)].name; FOG[reg] = 0.001; }
    audio.setDanger(mode === 'play' ? actors.filter((a) => !a.isNpc && !a.dead && a.state !== 'idle' && a.state !== 'home' && hostile(a)).length : 0);
    let fire = 0;
    for (const th of things) if (th.kind === 'fire') fire = Math.max(fire, 1 - Math.hypot(th.x - P.x, th.y - P.y) / 80);
    audio.ambience(tune, nightAmt(), dt, fire);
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
  const zid = mode === 'title' ? 'main' : world.zoneOf(P.x, P.y).id;
  if (zid === 'crypt') return [8, 10, 24, 0.86];
  if (zid === 'mine') return [10, 8, 16, 0.84];
  if (zid === 'firn') return [14, 40, 70, 0.6];
  if (zid === 'alp') return [70, 60, 20, 0.08];   // a hundred summers, kept under glass
  if (zid !== 'main') return [20, 12, 8, 0.4];
  const h = mode === 'title' ? 19.4 : G.time / 60;
  let i = 0;
  while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++;
  const [h0, c0] = SKY[i], [h1, c1] = SKY[i + 1], k = clamp((h - h0) / (h1 - h0), 0, 1);
  const c = c0.map((v, j) => v + (c1[j] - v) * k);
  if (mode === 'title') return c;
  if (G.weather === 'rain') c[3] = Math.min(0.86, c[3] + 0.1);
  // when the ice is at the door, the day never quite comes
  if (chap().dusk) { c[0] = c[0] * 0.6 + 10; c[1] = c[1] * 0.7 + 22; c[2] = c[2] * 0.7 + 34; c[3] = Math.max(c[3], 0.5); }
  return c;
}
const nightAmt = () => clamp((sky()[3] - 0.2) / 0.55, 0, 1);

function collectLights() {
  const L = [], fl = Math.sin(t * 11) * 2 + Math.sin(t * 23) * 1.2;
  for (const l of world.lights) { if (l.night && nightAmt() < 0.3) continue; L.push({ x: l.x, y: l.y, r: l.r + (l.night ? 0 : fl), s: 0.9, col: l.cold ? '90,200,230' : '255,160,70' }); }
  for (const ar of arrows) if (ar.kind === 'orb') L.push({ x: ar.x, y: ar.y, r: 16, s: 0.8, col: ar.col });
  for (const a of actors) if (a.def && a.def.glow && !a.dead && !dormant(a)) L.push({ x: a.x, y: a.y - 8, r: 20, s: 0.7, col: a.def.glow });
  for (const th of things) {
    if (th.kind === 'fire') L.push({ x: th.x, y: th.y - 6, r: 58 + fl * 1.5, s: 1, col: '255,150,60' });
    else if (th.kind === 'brazier' && th.lit()) L.push({ x: th.x, y: th.y - 10, r: 40 + fl, s: 0.95, col: '255,150,60' });
    else if (th.kind === 'flower' && isNight() && !G.taken[th.id]) L.push({ x: th.x, y: th.y - 5, r: 16, s: 0.7, col: '150,210,255' });
  }
  for (const w of wisps) L.push({ x: w.x, y: w.y, r: 13, s: 0.55 * (0.6 + 0.4 * Math.sin(t * 1.3 + w.ph)), col: '110,230,200' });
  for (const a of actors) if (a.kind === 'wight' && !a.dead) L.push({ x: a.x, y: a.y - 14, r: 34, s: 0.7, col: '90,200,230' });
  if (mode !== 'title') L.push({ x: P.x, y: P.y - 7, r: G.p.perks.lantern ? 54 : 30, s: G.p.perks.lantern ? 0.75 : 0.5, col: G.p.perks.lantern ? '255,190,110' : null });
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
    if (!kind && r === 4 && col !== '#7a5a3a') { dot(r, 1); dot(r, -1); if (len > 11) { dot(r, 2); dot(r, -2); } }
    if (kind === 'spear' && r === len - 3) { dot(r, 1); dot(r, -1); }
    if (kind === 'axe' && r >= len - 4) { ctx.fillStyle = r === len - 4 || r === len ? '#8a929a' : col; dot(r, 1); dot(r, 2); if (r > len - 4 && r < len) { ctx.fillStyle = '#ffffff'; dot(r, 3); } }
    if (!kind && r > 4 && col === '#7a5a3a' && r > len - 4) dot(r, 1);
  }
}
function slash(x, y, a0, a1, len, alpha, col = '255,255,255', w = 5) {
  const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * len / 1.2));
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, k = i / n, c = Math.cos(a), sn = Math.sin(a), wd = 1 + Math.floor(k * k * w);
    for (let j = 0; j < wd; j++) {
      ctx.fillStyle = `rgba(${col},${alpha * k * (j ? 0.5 - j * 0.05 : 1)})`;
      ctx.fillRect(Math.round(x + c * (len - j)), Math.round(y + sn * (len - j)), 1, 1);
    }
  }
}
const bladeCol = () => (weapon().wood ? '#7a5a3a' : weapon().cold ? '#9fe8ff' : '#cfd6dc');

function drawPlayer(cx, cy) {
  let x = Math.round(P.x - cx), y = Math.round(P.y - cy);
  const dir = dirOf(P.aim);
  shadow(x, y, 10);
  // the whole body goes into a blow: a short lean toward the target as the weapon comes round
  if (P.atk && !P.atk.c.ranged && P.rollT <= 0) { const lk = Math.sin(clamp(P.atk.t / P.atk.dur * 1.5, 0, 1) * Math.PI) * (P.atk.heavy ? 3 : 2); x += Math.round(Math.cos(P.atk.ang) * lk); y += Math.round(Math.sin(P.atk.ang) * lk); }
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
  const sh = y - 11;   // shoulder height: the arm swings from here, not from the belt
  const weaponDraw = () => {
    if (P.atk && P.atk.c.ranged) { blade(x, y - 9, P.atk.ang, len, bladeCol(), wk, P.atk.t < P.atk.dur * P.atk.c.hitAt ? 1 : 0); return; }
    if (P.atk) {
      const at = P.atk, c = at.c, u = at.t / at.dur;
      let cur = at.ang, L = len + (at.heavy ? 3 : 0), bx = x, by = sh;
      if (c.thrust) {
        // draw back, then drive the point straight out
        const k = clamp(u / (c.hitAt + 0.3), 0, 1), out = k < 0.35 ? -5 * (k / 0.35) : -5 + 13 * ((k - 0.35) / 0.65), back = 9;
        bx = Math.round(x + Math.cos(cur) * (out - back)); by = Math.round(sh + Math.sin(cur) * (out - back));
        if (k > 0.35 && at.t < at.dur * 0.75) for (let i = 0; i < 9; i++) { ctx.fillStyle = `rgba(255,255,255,${0.5 - i * 0.05})`; ctx.fillRect(Math.round(bx + Math.cos(cur) * (L - i * 2)), Math.round(by + Math.sin(cur) * (L - i * 2)) + (i % 2 ? 1 : -1), 1, 1); }
      } else {
        // cock the weapon back, whip it through so it crosses the target as the blow lands, then let it carry on round
        const sw = c.sweep * (at.heavy ? 1.25 : 1), cock = 0.45, w0 = c.hitAt * 0.45, w1 = c.hitAt + 0.24, span = sw * 2 + cock;
        const s = clamp((u - w0) / (w1 - w0), 0, 1), e = s * s * (3 - 2 * s);
        cur = at.ang - at.side * (sw + cock * (u < w0 ? Math.sin(u / w0 * Math.PI / 2) : 1)) + at.side * span * e;
        // the arm reaches out through the middle of the swing
        const hr = 3 + 3 * Math.sin(e * Math.PI);
        bx = Math.round(x + Math.cos(cur) * hr); by = Math.round(sh + Math.sin(cur) * hr * 0.8);
        const al = u < w1 ? 0.9 : 0.9 * (1 - (u - w1) / 0.3);
        if (e > 0 && al > 0) slash(x, sh, cur - at.side * Math.min(c.crush ? 2.4 : 1.8, span * e), cur, hr + L, al, at.heavy || c.crush ? '255,216,112' : weapon().cold ? '160,240,255' : '255,255,255', c.crush || at.heavy ? 7 : c.light ? 3 : 5);
      }
      blade(bx, by, cur, L, bladeCol(), wk);
      const gl = at.t - at.dur * 0.62;
      if (gl >= 0 && gl < 0.1 && !at.early) {
        const gx = Math.round(bx + Math.cos(cur) * L), gy = Math.round(by + Math.sin(cur) * L);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(gx - 2, gy, 5, 1); ctx.fillRect(gx, gy - 2, 1, 5);
      }
    } else if (P.blocking) blade(x + Math.round(Math.cos(P.aim) * 4), sh + 1 + Math.round(Math.sin(P.aim) * 3), P.aim + 1.35, Math.min(len, 16) * 0.8, bladeCol(), wk);
    else if (wk === 'spear') blade(x + (dir === 'left' ? -4 : 4), y + 1, -1.45 + (dir === 'left' ? -0.2 : 0.2), len * 0.7, bladeCol(), wk);
    else if (wk === 'bow' || wk === 'xbow') blade(x + (dir === 'left' ? -3 : 3), y - 6, dir === 'left' ? 2.2 : 0.95, Math.min(len, 16) * 0.75, bladeCol(), wk);
    // at rest the weapon is carried upright in the fist, point to the sky
    else blade(x + (dir === 'left' ? -5 : 5), y - 6 + (P.moving && f === 0 ? -1 : 0), dir === 'left' ? -1.82 : -1.32, Math.min(len, 16) * 0.8, bladeCol(), wk);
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
    else if (a.state === 'windup') blade(x + Math.round(Math.cos(a.ang - 2.2) * 3), hand - 2 + Math.round(Math.sin(a.ang - 2.2) * 3), a.ang - 2.2 + Math.sin(t * 40) * 0.05, len, col, kind);
    else if (a.state === 'strike' && a.atk === 'spin') { const cur = a.ang + Math.PI + (1 - a.t / 0.32) * 6.283; slash(x, hand, cur - 2.2, cur, len + 2, 0.85, '255,200,200'); blade(x, hand, cur, len, col, kind); }
    else if (a.state === 'strike' && a.atk !== 'swing') blade(x, hand, a.ang + (a.atk === 'toll' ? -1.57 : a.atk === 'slam' ? 0.6 : 0), len, col, kind);
    else if (a.state === 'strike') { const k = clamp(1 - a.t / 0.16, 0, 1), cur = a.ang - 1.9 + 3.2 * (1 - (1 - k) * (1 - k)), hr = 2 + 3 * Math.sin(k * Math.PI); slash(x, hand - 2, a.ang - 1.9, cur, len + hr + 1, 0.85, a.kind === 'wight' ? '160,240,255' : '255,200,200', kind ? 7 : 5); blade(x + Math.round(Math.cos(cur) * hr), hand - 2 + Math.round(Math.sin(cur) * hr * 0.8), cur, len, col, kind); }
    else if (a.state === 'recover') blade(x, hand, a.ang + 1.1, len, col, kind);
    else if (hostile(a) && a.guard > 0 && a.state === 'chase') blade(x + Math.round(Math.cos(a.ang) * 4), hand + Math.round(Math.sin(a.ang) * 4), a.ang + 1.4, len * 0.85, col, kind);
    else if (hostile(a)) { const lf = dirOf(a.ang) === 'left'; blade(x + Math.round((lf ? -5 : 5) * sc), hand + 3, lf ? -1.82 : -1.32, len * 0.8, col, kind); }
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
  // bare hands: arms that reach, rake and close
  const claws = [];
  if (def && def.claw && !a.dead) {
    const arm = (ang, r0, r1) => claws.push(() => { ctx.fillStyle = `rgb(${def.claw})`; for (let r = r0; r <= r1; r++) ctx.fillRect(Math.round(x + Math.cos(ang) * r), Math.round(y - 10 - lift + Math.sin(ang) * r * 0.85), 1, 1); ctx.fillRect(Math.round(x + Math.cos(ang) * r1) - 1, Math.round(y - 10 - lift + Math.sin(ang) * r1 * 0.85), 2, 2); });
    const sh2 = Math.sin(t * 38) * 0.06;
    if (a.state === 'windup' && a.atk === 'grab') for (const o of [-0.95, 0.95]) arm(a.ang + o + sh2, 3, 9);
    else if (a.state === 'windup' && a.atk === 'swing') { const sd = a.chain % 2 ? 1 : -1; arm(a.ang + sd * (2.1 + sh2), 3, 10); arm(a.ang - sd * 0.5, 3, 6); }
    else if (a.state === 'windup' && a.atk === 'lurch') for (const o of [-0.35, 0.35]) arm(a.ang + o + sh2, 3, 7);
    else if (a.state === 'strike' && a.atk === 'grab') { const k = clamp(1 - a.t / 0.16, 0, 1); for (const o of [-0.95, 0.95]) arm(a.ang + o * (1 - k), 3, def.range - 8); }
    else if (a.state === 'strike' && a.atk === 'swing') {
      const sd = a.chain % 2 ? 1 : -1, k = clamp(1 - a.t / 0.16, 0, 1), e = 1 - (1 - k) * (1 - k), cur = a.ang + sd * (2.1 - 3.3 * e);
      // three furrows in the air where the nails went
      claws.push(() => { for (const o of [0, 3, 6]) slash(x, y - 10 - lift, cur + sd * Math.min(1.7, 3.3 * e), cur, def.range - 4 - o, 0.85, '255,236,220', 1); });
      arm(cur, 3, 10);
    }
    else if (a.state === 'strike' && a.atk === 'lurch') for (const o of [-0.3, 0.3]) arm(a.ang + o, 3, 10);
    else if (a.state === 'recover') for (const o of [-1.2, 1.2]) arm(Math.PI / 2 + o * 0.5, 3, 7);
  }
  // teeth and tusks: a snap of jaws where the bite lands
  if (def && def.beast && a.state === 'strike' && !a.dead && (a.atk === 'swing' || a.hitDone)) {
    const k = a.atk === 'swing' ? clamp(1 - a.t / 0.16, 0, 1) : 1, jx = x + Math.cos(a.ang) * ((def.r || 5) + 5), jy = y - 6 - lift + Math.sin(a.ang) * ((def.r || 5) + 4);
    claws.push(() => { for (const sd of [-1, 1]) slash(jx, jy, a.ang + sd * 2.3, a.ang + sd * (2.3 - 1.7 * k), 6, 0.95, '255,250,240', 2); });
  }
  const up = def && !def.beast && dirOf(a.ang) === 'up';
  if (up) { wpn(); for (const fn of claws) fn(); }
  put(img);
  if (a.flash > 0) { ctx.globalAlpha = 0.85; put(art.tinted(img)); ctx.globalAlpha = fadeA; }
  else if (a.state === 'windup' && Math.floor(t * 14) % 2) { ctx.globalAlpha = 0.5; put(art.tinted(img, a.atk === 'summon' || a.atk === 'blink' || a.atk === 'orb' ? '#8ff0d8' : '#ff4a3a')); ctx.globalAlpha = 1; }
  else if (a.state === 'stagger' && a.t > 0.5) { ctx.globalAlpha = 0.4; put(art.tinted(img, '#9ff4ff')); ctx.globalAlpha = 1; }
  if (!up) wpn();
  if (!up) for (const fn of claws) fn();
  if (a.kind === 'king' && !a.dead) {
    // a crown gone green with three hundred years of sea
    const ty2 = y + Math.round(oy * sc) - 1; ctx.fillStyle = '#7a9a4a'; ctx.fillRect(x - 6, ty2 + 2, 12, 2);
    ctx.fillStyle = '#b8c860'; for (const o of [-6, -2, 2, 5]) ctx.fillRect(x + o, ty2 - 1, 1, 3); ctx.fillStyle = '#9ff4ff'; ctx.fillRect(x - 1, ty2 + 2, 2, 1);
  }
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
  // the frost: every chapter it has come further down the valley
  if (mode !== 'title' && cx < world.MW * TS) {
    const snow = snowOf(G), tx0 = Math.floor(cx / TS), ty0 = Math.floor(cy / TS);
    for (let ty = ty0; ty <= ty0 + Math.ceil(H / TS); ty++) for (let tx = tx0; tx <= Math.min(world.MW - 1, tx0 + Math.ceil(W / TS)); tx++) {
      const edge = snow - 5 * art.hash(tx >> 1, 7, 91) - 3 * art.hash(tx, ty, 92);
      if (ty >= edge) continue;
      const tl = world.tileAt(tx, ty);
      if (!FROSTS[tl]) continue;
      const deep = clamp((edge - ty) / 6, 0.25, 1) * FROSTS[tl], hh = art.hash(tx, ty, 93);
      // the leading edge is patches, not a line
      if (edge - ty < 2.2) { ctx.fillStyle = `rgba(226,236,246,${0.5 * FROSTS[tl]})`; for (let k = 0; k < 5; k++) { const a = art.hash(tx * 7 + k, ty, 96), b = art.hash(tx, ty * 7 + k, 97); ctx.fillRect(tx * TS - cx + Math.floor(a * 12), ty * TS - cy + Math.floor(b * 13), 3 + Math.floor(a * 4), 2 + Math.floor(b * 2)); } continue; }
      ctx.fillStyle = `rgba(226,236,246,${0.62 * deep})`; ctx.fillRect(tx * TS - cx, ty * TS - cy, TS, TS);
      ctx.fillStyle = `rgba(255,255,255,${0.5 * deep})`; ctx.fillRect(tx * TS - cx + Math.floor(hh * 12), ty * TS - cy + Math.floor(art.hash(tx, ty, 94) * 12), 3, 1);
      ctx.fillStyle = `rgba(150,180,205,${0.4 * deep})`; ctx.fillRect(tx * TS - cx + Math.floor(art.hash(tx, ty, 95) * 11), ty * TS - cy + Math.floor(hh * 13), 4, 1);
    }
  }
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
  for (const d of world.DOORS) if (!d.open) for (const [gx, gy] of d.tiles) { const img = art.prop[d.id === 'breach' ? (G.f.wallMended ? 'pal' : 'none') : d.spr || 'gate']; if (!img) continue; if (vis(px(gx), py(gy) + 8, 16, img.height)) list.push({ y: gy * TS + TS, d: () => ctx.drawImage(img, gx * TS - cx, gy * TS + TS - img.height - cy) }); }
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
const FROSTS = { [world.GRASS]: 1, [world.MEADOW]: 1, [world.FOREST]: 0.8, [world.DIRT]: 0.55, [world.SAND]: 0.7, [world.BOG]: 0.6, [world.SCREE]: 0.6, [world.COBBLE]: 0.3, [world.STONE]: 0.35 };
function bar(x, y, w, v, lag, col, colLag) {
  ctx.fillStyle = art.INK; ctx.fillRect(x - 1, y - 1, w + 2, 5);
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x, y, w, 3);
  if (lag > v) { ctx.fillStyle = colLag; ctx.fillRect(x, y, Math.round(w * clamp(lag, 0, 1)), 3); }
  ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * clamp(v, 0, 1)), 3);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, Math.round(w * clamp(v, 0, 1)), 1);
}
function drawHUD(cx, cy) {
  if (wcls().ranged) { const n = G.inv[wcls().ammo] || 0; ctx.drawImage(art.icon.arrow, W - 14, 35); drawText(ctx, String(n), W - 17, 36, n ? GOLD : BLOOD, { align: 'right', outline: art.INK }); }
  if (G.buff) Object.keys(G.buff).forEach((k, i) => drawText(ctx, `${BUFFS[k].name} ${Math.ceil(G.buff[k])}`, 6, 39 + i * 8, '#8ff0d8', { outline: art.INK }));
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
  // what the story wants of you, always in sight
  const goal = mode === 'play' && !bossRef ? chap().goal?.(G) : '';
  if (goal) { const gw = textWidth(goal); ctx.drawImage(art.icon.main, Math.round(W / 2 - gw / 2) - 11, 4); drawText(ctx, goal, W / 2 + 5, 5, '#e8c070', { align: 'center', outline: art.INK }); }
  if (G.fac) {
    const sk = SKILLS[FACTIONS[G.fac].skill], k = skillCd > 0 ? 1 - skillCd / sk.cd : 1;
    ctx.fillStyle = art.INK; ctx.fillRect(5, 24, 12, 12); ctx.fillStyle = k >= 1 ? '#3a3040' : '#1e1824'; ctx.fillRect(6, 25, 10, 10);
    ctx.globalAlpha = k >= 1 ? 1 : 0.4; ctx.drawImage(art.icon[sk.icon] || art.icon.star, 7, 26); ctx.globalAlpha = 1;
    if (k < 1) { ctx.fillStyle = GOLD; ctx.fillRect(6, 34, Math.round(10 * clamp(k, 0, 1)), 1); } else if (!IS_TOUCH) drawText(ctx, 'R', 19, 28, DIM, { outline: art.INK });
  }
  if (hidden > 0) drawText(ctx, 'UNSEEN', W / 2, H - 34, '#b8b0c8', { align: 'center', outline: art.INK });
  if (siege) drawText(ctx, `WAVE ${Math.max(1, siege.wave + 1)} OF ${siege.plan.waves.length}`, W / 2, 15, BLOOD, { align: 'center', outline: art.INK });

  bossRef = actors.find((a) => a.def && a.def.boss && hostile(a) && Math.hypot(a.x - P.x, a.y - P.y) < 190) || null;
  if (bossRef) {
    drawText(ctx, bossRef.def.name, W / 2, H - 22, BONE, { align: 'center', outline: art.INK });
    bar(W / 2 - 70, H - 14, 140, bossRef.hp / bossRef.maxhp, 0, bossRef.kind === 'wight' ? '#5fc8e0' : bossRef.def.mini ? '#b8742e' : BLOOD, '');
  }
  if (areaShow > 0 && region) {
    ctx.globalAlpha = clamp(Math.min(areaShow, 4 - areaShow) * 1.5, 0, 1);
    const name = AREA[region] || '', w = textWidth(name, 2);
    drawText(ctx, name, W / 2, 26, BONE, { align: 'center', scale: 2, outline: art.INK });
    ctx.fillStyle = EDGE; ctx.fillRect(W / 2 - w / 2, 40, w, 1);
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
    drawText(ctx, 'E USE/TALK · Q HEAL · TAB PACK, QUESTS, MAP · ESC MENU', W / 2, H - 11, BONE, { align: 'center', outline: art.INK });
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
      if (o.icon || o.main) ctx.drawImage(art.icon[o.icon || 'main'], bx + 12, y - 1);
      drawText(ctx, o.label, bx + (o.icon || o.main ? 23 : 13), y, sel ? '#ffffff' : o.leave ? DIM : o.icon ? '#9fc8e0' : o.main ? '#e8c070' : BONE);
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
let mapC = null;
const MAPNAMES = [['RUESTELI', 'village', 39, 64], ['KALTBRUCK', 'town', 163, 119], ['BANNWALD', 'wood', 92, 70], ['STILLSEE', 'lake', 96, 132], ['ABBEY', 'abbey', 96, 104], ['SUST', 'sust', 122, 88], ['KNAPPEN', 'camp', 168, 40], ['THE FIRN', 'firn', 104, 14], ['LOWER ALP', 'lowalp', 42, 40], ['FARMS', 'farms', 164, 138]];
function drawMenu() {
  const w = 404, h = 206, x = (W - w) >> 1, y = (H - h) >> 1;
  ctx.fillStyle = 'rgba(5,4,10,0.66)'; ctx.fillRect(0, 0, W, H);
  panel(x, y, w, h);
  // the tabs: every one an icon and a word
  let tx = x + 8;
  TABS.forEach(([name, ic], i) => {
    const on = i === menu.tab, tw = textWidth(name) + 19;
    ctx.fillStyle = on ? '#3a3040' : '#1e1824'; ctx.fillRect(tx, y + 5, tw, 13);
    if (on) { ctx.fillStyle = GOLD; ctx.fillRect(tx, y + 17, tw, 1); }
    ctx.globalAlpha = on ? 1 : 0.55; ctx.drawImage(art.icon[ic], tx + 3, y + 7); ctx.globalAlpha = 1;
    drawText(ctx, name, tx + 14, y + 9, on ? '#ffffff' : DIM);
    tx += tw + 3;
  });
  coin(x + w - 10, y + 9, G.inv.gold);
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, y + 21, w - 12, 1); ctx.fillRect(x + 6, y + h - 17, w - 12, 1);
  const gs = groupsOf(menu.tab), y0 = y + (gs ? 44 : 30), lw = 178, rx = x + lw + 18, rw = w - lw - 28;
  let hint = '';
  if (gs) {
    const counts = menu.tab === 1 ? CATS.map((_, i) => packList(i).length) : menu.tab === 2 ? [0, 1, 2].map((g) => questList(g).length) : null;
    chips(gs, menu.grp, x + 8, y + 26, counts);
    ctx.fillStyle = '#2a2230'; ctx.fillRect(x + lw + 10, y0 - 4, 1, h - 62);
  }
  if (menu.tab === 0) {
    // who you are
    drawText(ctx, `LEVEL ${G.p.lvl}`, x + 12, y0, BONE);
    ctx.fillStyle = art.INK; ctx.fillRect(x + 59, y0 + 1, 82, 5); ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 60, y0 + 2, 80, 3); ctx.fillStyle = '#6a8a9a'; ctx.fillRect(x + 60, y0 + 2, Math.round(80 * G.p.xp / xpNeed()), 3);
    drawText(ctx, `${G.p.xp} / ${xpNeed()}`, x + 146, y0, DIM);
    drawText(ctx, G.p.lp ? `${G.p.lp} LEARNING POINT${G.p.lp > 1 ? 'S' : ''} TO SPEND` : 'NO LEARNING POINTS', x + 12, y0 + 11, G.p.lp ? GOLD : '#5a5262');
    STATS.forEach(([k, name, desc, ic], i) => {
      const sel = i === menu.sel, yy = y0 + 28 + i * 12;
      if (sel) { ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 8, yy - 3, lw, 11); ctx.fillStyle = GOLD; ctx.fillRect(x + 8, yy - 3, 1, 11); }
      ctx.drawImage(art.icon[ic], x + 12, yy - 1);
      drawText(ctx, name, x + 24, yy, sel ? '#ffffff' : BONE); drawText(ctx, String(G.p[k]), x + 92, yy, GOLD);
      drawText(ctx, desc.toUpperCase(), x + 108, yy, sel ? DIM : '#5a5262');
    });
    hint = G.p.lp ? '[SPACE] RAISE' : 'LEARNING POINTS COME WITH EACH LEVEL';
    const yq = y0 + 72;
    drawText(ctx, 'CARRYING', x + 12, yq, '#8a7a4a');
    [['sword', weapon().name, `DAMAGE ${damage().toFixed(0)}`], ['shield', ITEMS[G.p.armor].name + (G.p.head ? ' + ' + ITEMS[G.p.head].name : ''), `ARMOUR ${armor()}`], ['heart', 'HEALTH', `${Math.ceil(G.p.hp)} / ${maxHp()}`], ['bolt', 'STAMINA', String(maxSt())]]
      .forEach(([ic, a, b], i) => { ctx.drawImage(art.icon[ic], x + 12, yq + 10 + i * 10); drawText(ctx, a, x + 24, yq + 11 + i * 10, BONE); drawText(ctx, b, x + lw + 4, yq + 11 + i * 10, GOLD, { align: 'right' }); });
    // where you stand
    ctx.fillStyle = '#2a2230'; ctx.fillRect(x + lw + 10, y0 - 4, 1, h - 48);
    drawText(ctx, 'CALLING', rx, y0, '#8a7a4a');
    if (G.fac) {
      const F = FACTIONS[G.fac], r = rankOf(G);
      ctx.drawImage(art.icon[F.icon], rx, y0 + 10, 16, 16);
      drawText(ctx, F.name.toUpperCase(), rx + 21, y0 + 11, GOLD); drawText(ctx, rankName(G), rx + 21, y0 + 20, BONE);
      const sk = SKILLS[F.skill]; ctx.drawImage(art.icon[sk.icon] || art.icon.star, rx, y0 + 33);
      drawText(ctx, `${sk.name} [R]`, rx + 12, y0 + 34, '#9fc8e0');
      wrap(sk.desc, rw).forEach((ln, i) => drawText(ctx, ln, rx, y0 + 44 + i * 8, DIM));
    } else wrap(ORDER.indexOf(G.ch) < 2 ? 'You belong to nobody. Three callings work this valley: the Ringers of the abbey, the Knappen of the mine, the Saumer of the pass road.' : 'You have sworn to no one yet. The Ringers, the Knappen and the Saumer would each have you. You may swear to one.', rw).forEach((ln, i) => drawText(ctx, ln, rx, y0 + 11 + i * 8, DIM));
    drawText(ctx, 'STANDING', rx, y0 + 80, '#8a7a4a');
    Object.keys(FACTIONS).forEach((f, i) => {
      const F = FACTIONS[f], yy = y0 + 91 + i * 11, v = G.rep[f] || 0, mine = G.fac === f;
      ctx.globalAlpha = mine || !G.fac ? 1 : 0.5; ctx.drawImage(art.icon[F.icon], rx, yy - 1); ctx.globalAlpha = 1;
      drawText(ctx, F.name.toUpperCase(), rx + 12, yy, mine ? GOLD : BONE);
      for (let k = 0; k < 8; k++) { ctx.fillStyle = k < v ? (mine ? GOLD : '#9fc8e0') : '#2a2230'; ctx.fillRect(rx + 92 + k * 6, yy + 1, 4, 4); }
    });
    drawText(ctx, `${headOf(G.ch)} · DAY ${G.day}`, rx, y + h - 30, '#5a5262');
  } else if (menu.tab === 1) {
    const list = packList(menu.grp);
    if (!list.length) drawText(ctx, 'NOTHING OF THIS KIND.', x + 12, y0, DIM);
    listRows(list, menu.sel, x + 8, y0, lw, 14, (id, lx, yy, on) => {
      const it = ITEMS[id], eq = G.p.weapon === id || G.p.armor === id || G.p.head === id;
      ctx.drawImage(art.icon[it.icon], lx, yy - 1);
      drawText(ctx, it.name + (G.inv[id] > 1 ? ` X${G.inv[id]}` : ''), lx + 12, yy, on ? '#ffffff' : BONE);
      if (eq) { ctx.fillStyle = GOLD; ctx.fillRect(x + lw - 2, yy + 1, 4, 4); drawText(ctx, 'WORN', x + lw - 5, yy, GOLD, { align: 'right' }); }
    });
    const id = list[menu.sel];
    if (id) {
      const it = ITEMS[id];
      itemCard(it, rx, y0, rw, id);
      if (it.made) drawText(ctx, 'MADE BY YOUR HAND', rx, y + h - 40, '#8a7a4a');
      if (worth(id) > 0) drawText(ctx, `WORTH ${sellFor(id)}`, rx, y + h - 30, '#5a5262');
      hint = it.type === 'head' ? (G.p.head === id ? '[SPACE] TAKE OFF' : '[SPACE] PUT ON') : it.type === 'weapon' || it.type === 'armor' ? '[SPACE] EQUIP' : it.type === 'use' ? '[SPACE] USE' : '';
    }
  } else if (menu.tab === 2) {
    const list = questList(menu.grp);
    if (!list.length) drawText(ctx, menu.grp === 2 ? 'NOTHING FINISHED YET.' : 'NOTHING WRITTEN HERE.', x + 12, y0, DIM);
    listRows(list, menu.sel, x + 8, y0, lw, 14, (q, lx, yy, on) => {
      const Q = QUESTS[q], st = G.q[q].state;
      ctx.drawImage(art.icon[st === 'done' ? 'done' : st === 'failed' ? 'lock' : Q.fac ? FACTIONS[Q.fac].icon : Q.main ? 'main' : 'side'], lx, yy - 1);
      drawText(ctx, Q.name, lx + 12, yy, on ? '#ffffff' : st ? '#8a8294' : Q.main ? GOLD : BONE);
    });
    const q = list[menu.sel];
    if (q) {
      const Q = QUESTS[q], st = G.q[q].state, lines = [];
      drawText(ctx, Q.name, rx, y0, GOLD);
      drawText(ctx, st === 'done' ? 'DONE' : st === 'failed' ? 'FAILED' : Q.main ? 'MAIN QUEST' : Q.fac ? `${FACTIONS[Q.fac].name.toUpperCase()} · SIDE QUEST` : 'SIDE QUEST', rx, y0 + 9, st === 'done' ? '#9fc8a0' : st === 'failed' ? BLOOD : Q.main ? '#e8c070' : '#9fc8e0');
      G.q[q].log.forEach((e, i) => { if (i) lines.push(null); lines.push(...wrap(e, rw).map((s) => [s, i === G.q[q].log.length - 1])); });
      const max = 15, show = lines.slice(Math.max(0, lines.length - max));
      show.forEach((ln, i) => { if (ln) drawText(ctx, ln[0], rx, y0 + 22 + i * 8, ln[1] ? BONE : '#6a6272'); });
    }
    hint = 'THE LAST ENTRY IS WHAT TO DO NEXT';
  } else if (menu.tab === 3) {
    if (menu.grp === 2) {
      const ts = Object.keys(TRADES);
      listRows(ts, menu.sel, x + 8, y0, lw, 14, (t, lx, yy, on) => {
        const r = G.p.craft[t] || 0;
        ctx.globalAlpha = r ? 1 : 0.4; ctx.drawImage(art.icon[TRADES[t].icon] || art.icon.star, lx, yy - 1); ctx.globalAlpha = 1;
        drawText(ctx, TRADES[t].name, lx + 12, yy, r ? (on ? '#ffffff' : BONE) : '#6a6272'); drawText(ctx, r ? RANKS[r] : 'UNLEARNED', x + lw + 2, yy, r ? GOLD : '#5a5262', { align: 'right' });
      });
      const t = ts[menu.sel], T = TRADES[t], r = G.p.craft[t] || 0;
      ctx.drawImage(art.icon[T.icon] || art.icon.star, rx, y0 - 1, 16, 16);
      drawText(ctx, T.name, rx + 21, y0, GOLD); drawText(ctx, r ? RANKS[r] : 'NOT LEARNED', rx + 21, y0 + 9, r ? BONE : '#6a6272');
      let yy = y0 + 24;
      if (r && r < 3) { const need = RANK_AT[r + 1], v = Math.min(need, G.p.cpts[t] || 0);
        ctx.fillStyle = '#2a2230'; ctx.fillRect(rx, yy, 100, 3); ctx.fillStyle = GOLD; ctx.fillRect(rx, yy, Math.round(100 * v / need), 3); drawText(ctx, `${v} / ${need}`, rx + 106, yy - 2, DIM); yy += 10; }
      const txt = !r ? `Nobody has shown you this. ${T.first || 'Somebody in the valley teaches the beginnings of it.'}` : r >= 3 ? `You are a master. You work at ${T.place.toLowerCase()}.` : capped(t) ? `You have gone as far as you can alone. ${T.master} keep the rest of this trade.` : `You work at ${T.place.toLowerCase()}. Every piece you make teaches you. Past ${RANKS[Math.max(1, G.p.cap[t] || 1)].toLowerCase()}, ${T.master} must show you more.`;
      wrap(txt, rw).forEach((ln, i) => drawText(ctx, ln, rx, yy + i * 8, DIM));
    } else {
      const list = perkList(menu.grp), F = G.fac && FACTIONS[G.fac];
      if (menu.grp === 1 && !G.fac) wrap('What a calling teaches, it teaches only to its own. Swear to one in Kaltbruck.', lw - 8).forEach((ln, i) => drawText(ctx, ln, x + 12, y0 + i * 8, DIM));
      listRows(list, menu.sel, x + 8, y0, lw, 14, (p, lx, yy, on) => {
        const has = !!G.p.perks[p];
        ctx.globalAlpha = has ? 1 : 0.35; ctx.drawImage(art.icon[PERKS[p].icon] || art.icon.star, lx, yy - 1); ctx.globalAlpha = 1;
        drawText(ctx, PERKS[p].name, lx + 12, yy, has ? (on ? '#ffffff' : GOLD) : on ? BONE : '#6a6272');
        if (has) ctx.drawImage(art.icon.done, x + lw - 6, yy - 1);
      });
      const p = list[menu.sel];
      if (p) {
        const has = !!G.p.perks[p], K = PERKS[p];
        ctx.globalAlpha = has ? 1 : 0.5; ctx.drawImage(art.icon[K.icon] || art.icon.star, rx, y0 - 1, 16, 16); ctx.globalAlpha = 1;
        drawText(ctx, K.name, rx + 21, y0, has ? GOLD : BONE); drawText(ctx, has ? 'LEARNED' : 'NOT YET LEARNED', rx + 21, y0 + 9, has ? '#9fc8a0' : '#6a6272');
        wrap(K.desc, rw).forEach((ln, i) => drawText(ctx, ln, rx, y0 + 24 + i * 8, has ? BONE : DIM));
        if (!has && K.from) wrap(K.from, rw).forEach((ln, i) => drawText(ctx, ln, rx, y0 + 62 + i * 8, '#8a7a4a'));
      }
      if (menu.grp === 1 && F) { const sk = SKILLS[F.skill]; ctx.drawImage(art.icon[sk.icon] || art.icon.star, rx, y + h - 50); drawText(ctx, `${sk.name} [R]`, rx + 12, y + h - 49, '#9fc8e0'); wrap(sk.desc, rw).slice(0, 3).forEach((ln, i) => drawText(ctx, ln, rx, y + h - 40 + i * 8, DIM)); }
      hint = `${Object.keys(PERKS).filter((k) => G.p.perks[k]).length} KNOWN · ${G.p.lp} LEARNING POINTS`;
    }
  } else {
    // the valley, the frost on it, and where the story wants you
    mapC ||= world.buildMap();
    const mx = x + 10, my = y + 28, MWd = world.MW, snow = snowOf(G);
    ctx.fillStyle = art.INK; ctx.fillRect(mx - 1, my - 1, MWd + 2, world.ROWS + 2);
    ctx.drawImage(mapC, mx, my);
    ctx.fillStyle = 'rgba(225,238,248,0.42)'; ctx.fillRect(mx, my, MWd, clamp(snow, 0, world.ROWS));
    ctx.fillStyle = 'rgba(160,215,240,0.9)'; if (snow < world.ROWS) for (let i = 0; i < MWd; i += 3) ctx.fillRect(mx + i, my + snow, 2, 1);
    for (const [name, reg, tx2, ty2] of MAPNAMES) if (G.seen[reg]) drawText(ctx, name, mx + tx2, my + ty2, '#ffffff', { align: 'center', outline: art.INK });
    const z = world.zoneOf(P.x, P.y), out = z.id === 'main', me = out ? [P.x / TS, P.y / TS] : z.house ? world.HOUSES[z.id.slice(2)].out : ZONE_AT[z.id] || PL.start;
    const goal = chap().where?.(G);
    if (goal && blink(3)) { const gx = mx + Math.round(goal[0]), gy = my + Math.round(goal[1]); ctx.fillStyle = art.INK; ctx.fillRect(gx - 3, gy - 3, 7, 7); ctx.fillStyle = GOLD; ctx.fillRect(gx - 2, gy, 5, 1); ctx.fillRect(gx, gy - 2, 1, 5); ctx.fillRect(gx - 1, gy - 1, 3, 3); }
    { const ux = mx + Math.round(me[0]), uy = my + Math.round(me[1]); ctx.fillStyle = art.INK; ctx.fillRect(ux - 2, uy - 2, 5, 5); ctx.fillStyle = blink(4) ? '#ffffff' : '#ff5a4a'; ctx.fillRect(ux - 1, uy - 1, 3, 3); }
    const lx = mx + MWd + 12, lwd = w - MWd - 32;
    drawText(ctx, headOf(G.ch), lx, my, '#8a7a4a');
    const C = chap(); wrap(typeof C.title === 'function' ? C.title(G) : C.title, lwd).forEach((ln, i) => drawText(ctx, ln, lx, my + 10 + i * 9, GOLD));
    const g = C.goal?.(G) || '';
    drawText(ctx, 'MAIN QUEST', lx, my + 34, '#8a7a4a');
    wrap(g || 'THE VALLEY IS YOURS.', lwd).forEach((ln, i) => drawText(ctx, ln, lx, my + 44 + i * 8, BONE));
    const ky = my + 84;
    ctx.fillStyle = '#ff5a4a'; ctx.fillRect(lx + 1, ky + 1, 3, 3); drawText(ctx, 'YOU', lx + 10, ky, DIM);
    ctx.fillStyle = GOLD; ctx.fillRect(lx, ky + 12, 5, 1); ctx.fillRect(lx + 2, ky + 10, 1, 5); drawText(ctx, 'MAIN QUEST', lx + 10, ky + 10, DIM);
    ctx.fillStyle = 'rgba(160,215,240,0.9)'; ctx.fillRect(lx, ky + 22, 5, 1); drawText(ctx, 'THE FROST LINE', lx + 10, ky + 20, DIM);
    wrap(out ? AREA[region] || '' : `${AREA[region] || ''} (inside)`, lwd).forEach((ln, i) => drawText(ctx, ln.toUpperCase(), lx, ky + 38 + i * 8, '#9fc8e0'));
    hint = 'PLACES ARE NAMED ONCE YOU HAVE BEEN THERE';
  }
  drawText(ctx, hint, x + 10, y + h - 11, hint.startsWith('[') ? GOLD : '#6a6272');
  drawText(ctx, (gs ? '[A/D] GROUP · ' : '') + '[K/L] TAB · [ESC] CLOSE', x + w - 10, y + h - 11, DIM, { align: 'right' });
}
function drawCard() {
  ctx.fillStyle = mode === 'dead' ? `rgba(20,4,8,${clamp(card.t / 1.2, 0, 0.92)})` : 'rgba(6,5,10,0.94)'; ctx.fillRect(0, 0, W, H);
  if (mode === 'dead') {
    ctx.globalAlpha = clamp((card.t - 0.6) / 1, 0, 1);
    drawText(ctx, 'THE COLD TAKES YOU', W / 2, 78, BLOOD, { align: 'center', scale: 2, outline: art.INK });
    drawText(ctx, 'YOU WAKE BY THE LAST FIRE YOU RESTED AT.', W / 2, 100, DIM, { align: 'center' });
    ctx.globalAlpha = 1; return;
  }
  let y0 = H / 2 - card.lines.length * 6;
  if (card.head) {
    ctx.globalAlpha = clamp(card.t * 1.5, 0, 1);
    drawText(ctx, card.head, W / 2, y0 - 34, DIM, { align: 'center' });
    drawText(ctx, card.title, W / 2, y0 - 22, GOLD, { align: 'center', scale: 2, outline: art.INK });
    const w = Math.round(60 * clamp(card.t, 0, 1)); ctx.fillStyle = EDGE; ctx.fillRect(W / 2 - w, y0 - 2, w * 2, 1);
    y0 += 14;
  }
  card.lines.forEach((ln, i) => { ctx.globalAlpha = clamp(card.t * 1.2 - i * 0.8 - (card.head ? 0.8 : 0), 0, 1); drawText(ctx, ln, W / 2, y0 + i * 12, i === card.lines.length - 1 ? GOLD : BONE, { align: 'center' }); });
  ctx.globalAlpha = 1;
  if (card.t > 1 && blink()) drawText(ctx, IS_TOUCH ? 'TAP' : 'SPACE', W / 2, H - 16, DIM, { align: 'center' });
}
function drawTitle() {
  ctx.fillStyle = 'rgba(6,5,12,0.35)'; ctx.fillRect(0, 0, W, H);
  drawText(ctx, 'RUESTELI', W / 2, 46, BONE, { align: 'center', scale: 3, outline: art.INK });
  ctx.fillStyle = EDGE; ctx.fillRect(W / 2 - 50, 70, 100, 1);
  drawText(ctx, 'A DARK TALE OF THE HIGH VALLEY', W / 2, 76, GOLD, { align: 'center', outline: art.INK });
  if (hasSave) {
    if (blink()) drawText(ctx, IS_TOUCH ? 'TAP TO CONTINUE' : 'SPACE: CONTINUE', W / 2, 112, '#ffffff', { align: 'center', outline: art.INK });
    if (!IS_TOUCH) drawText(ctx, 'N: NEW GAME', W / 2, 123, DIM, { align: 'center', outline: art.INK });
  } else if (blink()) drawText(ctx, IS_TOUCH ? 'TAP TO BEGIN' : 'PRESS SPACE OR N TO BEGIN', W / 2, 114, '#ffffff', { align: 'center', outline: art.INK });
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
    else if (mode === 'shop') drawShop();
    else if (mode === 'pause') drawPause();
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

window.__game = { get shop() { return shop; }, get menu() { return menu; }, get siege() { return siege; }, get things() { return things; }, hostile, kill, CH, NPCS, QUESTS, GATE, setChapter, openMenu, openShop, get dlg() { return dlg; }, get card() { return card; }, get G() { return G; }, P, A, get actors() { return actors; }, get mode() { return mode; }, startGame, save, world,
  tp(tx, ty) { P.x = px(tx); P.y = py(ty); snapCam(); },
  // test hooks: say a topic as if chosen, use the nearest thing whose label matches, click through whatever opened
  skip() { let n = 0; while (mode === 'dialog' && dlg && n++ < 60) { if (dlg.options) closeDialog(); else dlg.after(); } },
  talk(id, tid) { const n = NPCS[id], tp = n.topics.find((x) => x.id === tid); if (!tp) return 'NO TOPIC ' + id + '.' + tid; if (tp.cond && !tp.cond(G, A)) return 'COND FAILS ' + id + '.' + tid;
    G.f['met_' + id] = 1; G.f['t_' + id + '_' + tid] = 1; if (typeof tp.say === 'function') tp.say(G, A); tp.then?.(G, A); this.skip(); return 'ok'; },
  topics(id) { dlg = { npc: NPCS[id], id }; const r = availTopics().map((x) => x.id); dlg = null; return r; },
  use(sub) { let best = null, bd = 80; for (const th of things) { const l = th.label && th.label(); if (!l || !l.includes(sub)) continue; const d = Math.hypot(th.x - P.x, th.y - P.y); if (d < bd) { bd = d; best = th; } }
    if (!best) return 'NO THING ' + sub; best.use(); this.skip(); return 'ok'; },
  killId(id) { const a = actors.find((o) => o.id === id && !o.dead); if (!a) return 'NO ACTOR ' + id; kill(a); return 'ok'; },
  killSiege() { let n = 0; for (const a of actors) if (a.siege && !a.dead) { kill(a); n++; } return n; },
  blocked, get fade() { return fade; }, get toasts() { return toasts.map((x) => x.text); } };
