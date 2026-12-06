// The story's skeleton: chapters, gates, and the registries every quest file writes into.
// Under the glacier lies the Schoenalp, the Fair Alp, buried a hundred years ago with its herdsman still on it.
// He is called the Senn. His herd is the Belled: the frozen dead, each with a cow-bell at the throat.
// This summer the ice began to walk downhill, and the herd with it.
//
//   G = saved state (G.ch chapter id, G.f flags, G.inv items, G.p player, G.q quests, G.dead, G.fac, G.rep)
//   A = engine API (give take has journal xp learn rep join tp spawn text toast near repopulate siege end ...)
//
// ADDING A CHAPTER: give it an entry in CH and a place in ORDER. Nothing in the engine knows chapter names.
// Story conditions never compare numbers: use  G.ch === 'herd'  or  since(G, 'herd').
import { ITEMS, FACTIONS, REP_AT } from './data.js';
import { PL } from './world.js';

export const ORDER = ['slide', 'herd', 'town', 'high', 'straw', 'bells', 'night', 'vogt', 'firn', 'alp', 'thaw'];
const idx = (id) => ORDER.indexOf(id);
export const since = (G, id) => idx(G.ch) >= idx(id);
export const before = (G, id) => idx(G.ch) < idx(id);
export const during = (G, a, b) => idx(G.ch) >= idx(a) && idx(G.ch) <= idx(b);

// ---------------------------------------------------------------- registries
export const NPCS = {};       // id -> { name, look, at: [tx, ty] | 'placeName', place(G), greet, topics, hail, foe(G), walk, actor }
export const QUESTS = {};     // id -> { name, main?: true, fac?: 'ringers' }
export const THINGS = [];     // { at, on(G), spr, label, text, use(G, A), r, flat, solid }: signs, traces, levers, things to pick up
export const CHESTS = [];     // { id, at, loot, on(G), guard(G, A) -> false to refuse, then(G, A) }
export const EXTRA = [];      // [kind, tx, ty, id, flag, on(G)]: creatures that are there only while a quest wants them
export const ONKILL = {};     // id or kind -> (G, A, a)
export const WATCH = [];      // { id, when(G, A), run(G, A), repeat? }: things that happen by themselves
export const GATE = {};       // door id -> (G) => open?
export const GREET = {};
export const HLOCK = {};      // house id -> (G, A) => why the door will not open, or nothing
export const HLOOT = {};      // house id -> what is in the chest that is not yours      // chapter id -> npc id -> lines | (G) => lines
export const FIRES = ['fireU', 'fireL', 'fireUp', 'vfire', 'mfire', 'kfire', 'hfire', 'tfire', 'sfire', 'afire', 'kfireN', 'alpfire'];
export const STATIONS = [['smith', 'anvil'], ['smith', 'tanvil'], ['smith', 'kanvil'], ['tanner', 'rack'], ['tanner', 'rackS'], ['alch', 'cauldron'], ['alch', 'acauldron'], ['alch', 'tcauldron']];

export const quest = (id, name, o = {}) => { QUESTS[id] = { name, ...o }; };
export const npc = (id, def) => { NPCS[id] = { topics: [], ...def }; return NPCS[id]; };
export const say = (id, ...topics) => { NPCS[id].topics.push(...topics); };
export const first = (id, ...topics) => { NPCS[id].topics.unshift(...topics); };
export const greet = (ch, id, lines) => { for (const c of [].concat(ch)) (GREET[c] ||= {})[id] = lines; };
export const thing = (o) => { THINGS.push(o); return o; };
export const item = (id, def) => { ITEMS[id] = def; };
// what a person sells or teaches is not talk: it opens the trade screen ([Trade] / [Learn] in a conversation)
export const sells = (itemId, price, n = 1, cond) => ({ id: 'buy_' + itemId, shop: { item: itemId, price, n }, cond });
export const teaches = (perk, cost, o = {}) => ({ id: 'teach_' + perk, lesson: { perk, cost, ...o }, cond: (G) => !G.p.perks[perk] && (!o.cond || o.cond(G)) });
export const trains = (trade, gold, line) => ({ id: 'trade_' + trade, lesson: { trade, gold, line }, cond: (G) => !G.p.craft[trade] });
// a master raises how far a trade can take you: the calling that owns the trade teaches its own, and others for a price and a reason
export const masters = (trade, to, gold, o = {}) => ({ id: 'cap_' + trade + to, lesson: { cap: trade, to, gold, ...o }, cond: (G) => G.p.craft[trade] && (G.p.cap[trade] || 1) === to - 1 && (!o.cond || o.cond(G)) });
export const works = (trade, label, who, line) => ({ id: 'work_' + trade, label, cond: (G) => G.p.craft[trade], end: true, say: [[who, line]], then: (G, A) => A.craft(trade) });

export const rankOf = (G, f = G.fac) => { if (!f || G.fac !== f) return 0; const r = G.rep[f] || 0; return r >= REP_AT[3] ? 3 : r >= REP_AT[2] ? 2 : 1; };
export const member = (G, f) => G.fac === f;
export const rankName = (G) => (G.fac ? FACTIONS[G.fac].ranks[rankOf(G)] : '');

const UNDEAD = ['drowned', 'ghoul', 'skeleton', 'bonebow', 'knight', 'wisp', 'bosun', 'carrow', 'king', 'marshal', 'wight'];
export const isUndead = (kind) => UNDEAD.includes(kind);

// what the dead leave: kind (or unique id) -> [[item, chance, how many]], and a purse for those who carry one
export const LOOT = {
  wolf: [['pelt', 0.75]], boar: [['tusk', 0.65], ['hide', 0.6]], spider: [['silk', 0.7]], toad: [['gland', 0.6]], crab: [['shell', 0.75]], wisp: [['dust', 0.85]],
  skeleton: [['bone', 0.6]], bonebow: [['bone', 0.6], ['arrow', 0.5, 4]], knight: [['bone', 0.7, 2], ['saltiron', 0.5]], drowned: [['saltiron', 0.4], ['herb', 0.2]], ghoul: [['saltiron', 0.3]],
  bandit: [['coal', 0.35, 2]], cutthroat: [['coal', 0.3, 2]], archer: [['arrow', 0.6, 5]], poacher: [['arrow', 0.6, 5], ['pelt', 0.4]], guardsman: [['bolt', 0.5, 4]],
  greymaw: [['pelt', 1, 3], ['tusk', 1, 2]], ox: [['maul', 1], ['ingot', 1, 3]], bosun: [['saltiron', 1, 4], ['pick', 1]], carrow: [['gaff', 1], ['steel', 1, 2]], nettle: [['dust', 1, 3], ['gland', 1, 3], ['draught', 1, 3]],
  marshal: [['saltiron', 1, 3], ['katzbalger', 1]], vogtB: [['steel', 1, 2]],
};
export const PURSE = { bandit: [5, 14], archer: [5, 14], cutthroat: [5, 16], poacher: [5, 16], guardsman: [6, 14], ghoul: [3, 10], knight: [6, 18], skeleton: [0, 6], drowned: [0, 5],
  ox: [40, 40], bosun: [30, 30], carrow: [100, 100], nettle: [50, 50], marshal: [60, 60], vogtB: [150, 150] };

// ---------------------------------------------------------------- the chapters
//   title/lines: the card       hour: time of day it opens at      rain: chance of bad weather each day
//   snow: how far down the valley the frost has come (a tile row; bigger is further)
//   fog: thicker or thinner air      scale: [health, damage] of everything that walks
//   day: night things walk by day    dusk: the sky never clears     quiet: no bell tolls
//   spawns: [kind, tx, ty, id?, 'night'?] on top of the world's own     more(G): further spawns that depend on what you did
//   absent(G, kind, id): what is missing     next(G): the chapter that follows, once its time has come
//   goal(G): one line for the top of the screen     where(G): a place for the map to point at
//   enter(G, A): what happens as it opens
const herdNight = (pts) => pts.map(([x, y, k]) => [k || 'drowned', x, y, null, 'night']);
const herdDay = (pts) => pts.map(([x, y, k]) => [k || 'drowned', x, y]);
const ALP_HERD = [[40, 48], [44, 44], [37, 42], [47, 49], [52, 40], [55, 33]];
const VALLEY_HERD = [[26, 62], [34, 62], [22, 70], [54, 72], [56, 78], [24, 84], [52, 86], [62, 76], [20, 58]];
const ROAD_HERD = [[72, 78], [86, 80], [98, 86], [110, 90], [116, 84], [100, 96], [128, 96], [64, 92]];
const WOOD_HERD = [[70, 60], [82, 56], [94, 68], [104, 74], [88, 88], [112, 66], [76, 72], [100, 52]];
const LAKE_HERD = [[78, 118], [108, 118], [118, 124], [72, 126], [124, 112]];
const FARM_HERD = [[160, 130], [166, 126], [172, 134], [154, 124], [180, 128], [176, 136], [148, 132]];
const HIGH_HERD = [[66, 36], [80, 38], [92, 40], [116, 40], [140, 46], [156, 52], [30, 38], [74, 30]];
const TOWN_HERD = [[146, 100], [152, 101], [158, 100], [166, 102], [174, 100], [180, 104], [150, 108], [162, 110], [172, 108], [156, 96], [170, 96], [178, 112], [148, 112], [164, 106]];
const FIRN_HERD = [[96, 26], [104, 24], [112, 26], [100, 18], [110, 16], [92, 20], [118, 20], [104, 30], [98, 32], [110, 32]];

export const CH = {
  slide: {
    title: 'THE AVALANCHE', snow: 30, scale: [1, 1], spawns: [],
    lines: () => ['THE PASS CAME DOWN ON THE PACK TRAIN IN ONE WHITE BREATH.', 'YOU DUG YOURSELF OUT WITH YOUR HANDS. NO MULE. NO LOAD.', 'NO NAME THAT YOU CAN FIND WHEN YOU REACH FOR IT.', '', 'BELOW YOU, IN THE VALLEY, CHIMNEY SMOKE. ABOVE YOU, THE ICE.'],
    goal: (G) => (!G.f.entered ? 'GET INTO RUESTELI' : !G.q.alp ? 'SPEAK TO THE AMMANN' : !G.f.sawHut ? 'FIND THE HERDSMEN ON THE LOWER ALP' : !G.inv.herdbell && !G.f.bellBrought ? 'TAKE THE BELL FROM THE POST' : 'BRING THE BELL TO THE AMMANN'),
    where: (G) => (!G.f.entered ? PL.wendel : !G.q.alp ? PL.aloys : !G.inv.herdbell ? PL.lowbell : PL.aloys),
    next: (G) => (G.f.bellBrought ? 'herd' : null),
  },
  herd: {
    title: 'THE HERD COMES DOWN', hour: 5, rain: 0.4, snow: 46, fog: 0.05, scale: [1.15, 1.08],
    lines: () => ['THAT NIGHT THE BELL RANG ON THE AMMANN\'S TABLE WITH NOBODY NEAR IT,', 'AND FROM THE HIGH PASTURE, ONE BY ONE, OTHER BELLS ANSWERED.', 'BY MORNING THERE WAS FROST ON THE HAY. IT IS THE MIDDLE OF SUMMER.', '', 'THE AMMANN WANTS WORD CARRIED TO KALTBRUCK.', 'KALTBRUCK DOES NOT OPEN ITS GATE TO NOBODIES.'],
    spawns: [...herdNight(ALP_HERD), ...herdNight(VALLEY_HERD.slice(0, 5)), ['drowned', 44, 46], ['drowned', 39, 49], ['wolf', 56, 70], ['wolf', 58, 72], ['wolf', 60, 80]],
    goal: (G) => (!G.q.pass ? 'SPEAK TO THE AMMANN' : !G.f.triedGate && !G.f.pass ? 'TAKE THE VALLEY ROAD EAST TO KALTBRUCK' : !G.f.pass ? 'EARN A PASS: THE ABBEY, THE SUST OR THE MINE' : 'ENTER KALTBRUCK'),
    where: (G) => (!G.q.pass ? PL.aloys : PL.tgate),
    next: (G) => (G.f.inTown ? 'town' : null),
  },
  town: {
    title: 'KALTBRUCK', hour: 10, rain: 0.4, snow: 52, fog: 0.05, scale: [1.3, 1.15],
    lines: () => ['A TOWN OF STONE ON A COLD RIVER, FAT ON SILVER AND SALT.', 'IT HAS HEARD ABOUT THE FROST. IT HAS DECIDED THE FROST IS A PEASANT MATTER.', 'THE VOGT SITS IN THE HOCHSTADT, BEHIND A SECOND WALL,', 'AND RECEIVES ONLY SWORN GUILDSMEN AND THEIR BETTERS.', '', 'THREE CALLINGS WOULD HAVE YOU. YOU MAY SWEAR TO ONE.'],
    spawns: [...herdNight(ALP_HERD), ...herdNight(VALLEY_HERD), ...herdNight(ROAD_HERD.slice(0, 4)), ...herdDay(ALP_HERD.slice(0, 3)), ['ghoul', 50, 42, null, 'night'], ['wolf', 56, 70], ['wolf', 58, 72], ['wolf', 96, 80], ['wolf', 98, 82],
      ['cutthroat', 112, 92, 'road1'], ['poacher', 114, 93, 'road2']],
    goal: (G) => (!G.fac ? 'SWEAR TO A CALLING: RINGERS, KNAPPEN OR SAUMER' : !G.f.writ ? 'EARN YOUR CALLING\'S WRIT' : 'SHOW THE WRIT AT THE HOCHSTADT GATE'),
    where: (G) => (!G.fac ? PL.square : !G.f.writ ? PL[{ ringers: 'ida', knappen: 'hartmann', saumer: 'madlen' }[G.fac]] : PL.hgate),
    next: (G) => (G.f.inHoch ? 'high' : null),
  },
  high: {
    title: 'THE HOCHSTADT', hour: 11, rain: 0.5, snow: 60, fog: 0.07, scale: [1.45, 1.2],
    lines: () => ['SWEPT STONE. TALL HOUSES. A FOUNTAIN NOBODY DRINKS FROM.', 'UP HERE THEY BURN CEDAR, AND WEAR SILVER THAT NEVER WARMS ON THE SKIN.', '', 'THE VOGT WILL SEE YOU NOW.'],
    spawns: [...herdNight(VALLEY_HERD), ...herdNight(ROAD_HERD), ...herdNight(WOOD_HERD.slice(0, 4)), ...herdDay(ALP_HERD), ...herdDay(HIGH_HERD.slice(0, 5)), ['ghoul', 50, 42], ['ghoul', 62, 38], ['wolf', 50, 76], ['wolf', 52, 78], ['wolf', 54, 74], ['wolf', 96, 80], ['wolf', 98, 82],
      ['drowned', 232, 28, 'm1'], ['drowned', 240, 30, 'm2'], ['crab', 236, 22, 'm3'], ['drowned', 220, 18, 'm4'], ['drowned', 224, 22, 'm5'], ['ghoul', 218, 14, 'm6'], ['crab', 226, 20, 'm7'],
      ['ghoul', 248, 14, 'm8'], ['drowned', 252, 20, 'm9'], ['skeleton', 250, 12, 'm10'], ['drowned', 236, 15, 'm11'], ['bosun', 236, 8, 'overseer'], ['drowned', 232, 6, 'm12'], ['drowned', 240, 6, 'm13']],
    goal: (G) => (!G.q.silver ? 'SEEK AUDIENCE IN THE VOGT\'S HALL' : !G.f.mine ? 'GO DOWN INTO THE SILVER MINE' : 'CLIMB OUT OF THE MINE'),
    where: (G) => (!G.q.silver ? PL.vogt : PL.mouth),
    next: (G) => (G.f.mine ? 'straw' : null),
  },
  straw: {
    title: 'STRAW AND RAGS', hour: 16, rain: 0.6, snow: 74, fog: 0.09, scale: [1.6, 1.25],
    lines: (G) => ['THE THING IN THE MINE KNEW YOU. IT CALLED YOU HOME.', 'IT IS SNOWING IN THE BANNWALD, IN AUGUST.', G.f.wallMended ? 'RUESTELI WAS TRIED IN THE NIGHT, AND ITS WALL HELD.' : 'RUESTELI WAS TRIED IN THE NIGHT. THE WALL DID NOT HOLD EVERYWHERE.',
      '', 'THE HERDSMEN ON THE ALP KEPT THREE BUNKS, AND THERE WERE ONLY TWO OF THEM.', 'THE DRIFT ON THE UPPER PATH HAS BLOWN CLEAR.'],
    spawns: [...herdNight(VALLEY_HERD), ...herdNight(ROAD_HERD), ...herdNight(WOOD_HERD), ...herdNight(LAKE_HERD.slice(0, 2)), ...herdDay(ALP_HERD), ...herdDay(HIGH_HERD), ['ghoul', 50, 42], ['ghoul', 62, 38], ['ghoul', 52, 34], ['knight', 54, 31, 'upguard'],
      ['wolf', 50, 76], ['wolf', 52, 78], ['wolf', 54, 74], ['wolf', 22, 78], ['wolf', 24, 80], ['bonebow', 60, 34], ['ghoul', 34, 64, null, 'night'], ['ghoul', 50, 68, null, 'night']],
    goal: (G) => (!G.f.strawKnown ? 'CLIMB TO THE UPPER ALP HUT' : 'GO BACK DOWN'),
    where: (G) => (!G.f.strawKnown ? PL.uphut : PL.aloys),
    next: (G) => (G.f.strawKnown && G.f.leftAlp ? 'bells' : null),
  },
  bells: {
    title: 'THREE KEYS', hour: 9, rain: 0.7, snow: 92, fog: 0.1, scale: [1.75, 1.3],
    lines: () => ['YOU CAME DOWN THE MOUNTAIN KNOWING WHAT YOU ARE.', 'THE VALLEY IS WHITE TO THE VILLAGE WALL. THE FARMS BELOW THE TOWN STAND EMPTY.', '',
      'THE ICE HAS A DOOR. IT WANTS A BELL TO WAKE IT, POWDER TO BREAK IT,', 'AND A LINE TO COME BACK BY. NO ONE CALLING HOLDS ALL THREE.'],
    spawns: [...herdNight(VALLEY_HERD), ...herdNight(ROAD_HERD), ...herdNight(LAKE_HERD), ...herdDay(WOOD_HERD), ...herdDay(ALP_HERD), ...herdDay(HIGH_HERD), ...herdDay(FARM_HERD), ['ghoul', 50, 42], ['ghoul', 62, 38], ['ghoul', 164, 130], ['ghoul', 170, 128],
      ['knight', 90, 44], ['bonebow', 98, 48], ['knight', 104, 40, 'gatewarden'], ['ghoul', 100, 44], ['wolf', 22, 78], ['wolf', 24, 80], ['wolf', 50, 90], ['wolf', 142, 118], ['wolf', 144, 120]],
    absent: (G, kind) => kind === 'boar',
    goal: (G) => { const n = (G.f.keyBell ? 1 : 0) + (G.f.keyPowder ? 1 : 0) + (G.f.keyRope ? 1 : 0); return !G.q.keys ? 'SPEAK TO SISTER IDA AT THE ABBEY' : n < 3 ? `GATHER THE KEYS: ${n} OF 3` : 'TELL SISTER IDA YOU ARE READY'; },
    where: () => PL.ida,
    next: (G) => (G.f.nightCalled ? 'night' : null),
  },
  night: {
    title: 'THE LONG NIGHT', hour: 8, rain: 0.8, snow: 104, fog: 0.1, scale: [1.9, 1.35],
    lines: () => ['SAINT JODER\'S EVE. THE OLD PEOPLE CALL IT THE NIGHT THE ALP COMES HOME.', 'HE KNOWS WHAT YOU CARRY, AND WHERE YOU SLEEP.', 'TONIGHT THE HERD COMES DOWN FOR RUESTELI. ALL OF IT.', '',
      'IRON IN THE GATE. BOWS ON THE WALL. SALT ON THE ROAD.', 'A BELL RUNG BY A LIVING HAND. AND NO DOOR OPENED FROM WITHIN.'],
    spawns: [...herdNight(ROAD_HERD), ...herdNight(LAKE_HERD), ...herdDay(WOOD_HERD), ...herdDay(ALP_HERD), ...herdDay(HIGH_HERD), ...herdDay(FARM_HERD), ['ghoul', 50, 42], ['ghoul', 62, 38], ['knight', 90, 44], ['bonebow', 98, 48], ['wolf', 22, 86], ['wolf', 24, 88]],
    absent: (G, kind) => kind === 'boar',
    goal: (G) => (G.f.night === 'on' ? 'HOLD THE GATE' : G.f.night === 'won' ? 'DAWN' : 'MAKE RUESTELI READY, THEN TELL WENDEL TO BAR THE GATE'),
    where: () => PL.wendel,
    next: (G) => (G.f.night === 'won' ? 'vogt' : null),
  },
  vogt: {
    title: 'THE PRICE OF THE HOCHSTADT', hour: 7, rain: 1, snow: 124, fog: 0.13, scale: [2.05, 1.4], day: true,
    lines: (G) => ['RUESTELI STOOD. ' + (G.f.stayGate && G.f.traitor === 'zilla' ? 'EVERY ONE OF ITS PEOPLE SAW THE MORNING.' : 'NOT ALL OF ITS PEOPLE SAW THE MORNING.'),
      'KALTBRUCK DID NOT. SOMEONE RAISED THE RIVER GATE AT MIDNIGHT,', 'AND THE HERD WALKED INTO THE LOWER TOWN LIKE CATTLE INTO A BYRE.', 'THE HOCHSTADT IS UNTOUCHED. ITS GATE IS SHUT. ITS LAMPS ARE LIT.', '',
      G.f.vogtLetter ? 'YOU HAVE HIS SEAL ON A LETTER. GO AND ASK HIM ABOUT IT.' : 'ONE MAN HOLDS THE KEYS TO BOTH GATES. GO AND ASK HIM ABOUT IT.'],
    spawns: [...herdDay(TOWN_HERD), ...herdDay(ROAD_HERD), ...herdDay(WOOD_HERD), ...herdDay(HIGH_HERD), ...herdDay(FARM_HERD), ...herdDay(LAKE_HERD), ['ghoul', 150, 100], ['ghoul', 168, 104], ['ghoul', 176, 98], ['knight', 160, 96, 'tk1'], ['knight', 164, 94, 'tk2'], ['bonebow', 158, 94], ['bonebow', 170, 94],
      ['knight', 139, 100, 'tk3'], ['bonebow', 144, 104], ['ghoul', 128, 98]],
    absent: (G, kind, id) => kind === 'boar' || (kind === 'wolf' && !id) || /^(toll|cut|road)/.test(id || ''),
    goal: (G) => (!G.f.inHoch2 ? 'FIND A WAY INTO THE HOCHSTADT' : !G.f.vogt ? 'CONFRONT THE VOGT IN HIS HALL' : 'GO TO THE ICE GATE, NORTH OF THE BANNWALD'),
    where: (G) => (!G.f.vogt ? PL.vogt : PL.firngate),
    next: (G) => (G.f.vogt && G.f.firnOpen ? 'firn' : null),
  },
  firn: {
    title: 'THE FIRN', hour: 12, rain: 1, snow: 200, fog: 0.16, scale: [2.2, 1.45], day: true, dusk: true,
    lines: () => ['THE BELL WOKE IT. THE POWDER BROKE IT. THE LINE IS TIED BEHIND YOU.', 'UNDER YOUR FEET THE ICE IS FULL OF FACES, ALL TURNED THE SAME WAY.', '', 'THEY ARE LOOKING AT WHERE YOU ARE GOING.'],
    spawns: [...herdDay(FIRN_HERD), ...herdDay(TOWN_HERD.slice(0, 8)), ...herdDay(ROAD_HERD), ...herdDay(WOOD_HERD), ...herdDay(HIGH_HERD), ...herdDay(FARM_HERD), ['wisp', 98, 22], ['wisp', 108, 20], ['wisp', 114, 28], ['knight', 104, 33, 'fk1'], ['knight', 100, 28], ['bonebow', 108, 28], ['ghoul', 96, 18], ['ghoul', 112, 22],
      ['drowned', 232, 64], ['drowned', 240, 62], ['ghoul', 236, 57], ['knight', 224, 53], ['bonebow', 220, 48], ['drowned', 218, 56], ['ghoul', 226, 50], ['wisp', 222, 54], ['knight', 246, 53], ['drowned', 240, 53],
      ['carrow', 249, 51, 'maid'], ['knight', 233, 47, 'fk2'], ['knight', 239, 47, 'fk3']],
    absent: (G, kind, id) => kind === 'boar' || (kind === 'wolf' && !id) || /^(toll|cut|road|poach|tow)/.test(id || ''),
    goal: (G) => (!G.dead.maid ? 'GO DOWN THROUGH THE ICE' : 'TAKE THE STAIR BEYOND THE CHURNING HALL'),
    where: () => PL.firnmouth,
    next: (G) => (G.f.inAlp ? 'alp' : null),
  },
  alp: {
    title: 'THE FAIR ALP', hour: 12, rain: 1, snow: 200, fog: -0.2, scale: [2.3, 1.5], day: true, dusk: true,
    lines: () => ['GRASS. WARM WIND. A HUNDRED SUMMERS OLD, AND NOT ONE BLADE OF IT BROWN.', 'THE ICE IS THE SKY HERE, AND IT IS FULL OF LIGHT.', 'CATTLE BELLS, FAR OFF, COMING HOME.', '', 'HE IS SITTING ON THE BENCH BY THE DOOR, WHITTLING. HE HAS KEPT A PLACE FOR YOU.'],
    spawns: [...herdDay(TOWN_HERD.slice(0, 8)), ...herdDay(ROAD_HERD), ...herdDay(WOOD_HERD), ...herdDay(HIGH_HERD), ...herdDay(FIRN_HERD), ['king', 234, 81, 'senn']],
    absent: (G, kind, id) => kind === 'boar' || (kind === 'wolf' && !id),
    goal: (G) => (G.f.senn ? '' : 'SPEAK TO THE SENN'),
    where: () => PL.firnmouth,
    next: () => null,   // it ends with an ending
  },
  thaw: {
    head: 'EPILOGUE', title: (G) => (G.f.crowned ? 'THE NEW SENN' : 'THAW'), hour: 7, rain: 0, snow: 28, fog: -0.05, scale: [1.6, 1.3], quiet: true, spawns: [],
    snowOf: (G) => (G.f.crowned ? 200 : 28),
    lines: (G) => (G.f.crowned ? ['THE BELL IS HEAVY, AND IT FITS YOUR HAND.', 'THE HERD TURNS ITS FACES TO YOU, LIKE CATTLE TO A SALT LICK.', 'IT WILL NOT BE SUMMER IN THE VALLEY AGAIN.', '', 'BUT NOTHING IN IT WILL EVER BE COLD.'] :
      ['THE ICE WENT BACK UP THE MOUNTAIN IN A WEEK, LIKE A TIDE GOING OUT.', 'WHERE THE BELLED LAY DOWN, THEY BURIED THEM, AND HUNG THE BELLS IN THE CHURCH.', 'NOBODY IN RUESTELI HAS ASKED WHAT YOU ARE MADE OF. THEY SET A PLACE FOR YOU.', '', 'THE HIGH VALLEY IS YOURS TO WANDER.']),
    absent: (G, kind) => (!G.f.crowned && isUndead(kind)),
    goal: () => '',
    next: () => null,
  },
};
const NUM = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE'];
export const headOf = (id) => CH[id].head || 'CHAPTER ' + NUM[idx(id)];
export const snowOf = (G) => { const C = CH[G.ch]; return C.snowOf ? C.snowOf(G) : C.snow; };
export const ENDINGS = {
  free: (G) => [
    'THE SENN OF THE SCHOENALP LOSES THE ONE THING HE NEVER HAD TO HERD: AN ENDING.',
    'ALL DOWN THE VALLEY THE BELLED STOP WHERE THEY STAND,', 'AND THE BELLS AT THEIR THROATS GO QUIET ONE BY ONE.',
    G.f.wight === 'sworn' ? 'IN THE CRYPT OF SAINT JODER A DEAD MONK LETS GO OF A ROPE.' : 'UNDER THE ABBEY, NOTHING STIRS.',
    '', 'HE MADE YOU TO BE THE THING THAT COULD NOT FREEZE. HE FORGOT THAT STRAW BURNS.'],
  crowned: () => [
    'YOU TAKE THE BELL FROM HIS HAND, AND HE SIGHS LIKE A MAN SETTING DOWN A YOKE.',
    'THE ICE ABOVE YOU GROANS, AND BEGINS TO WALK AGAIN.', 'YOU DO NOT FEEL THE COLD. YOU NEVER DID.', '', 'COME, THEN. THERE IS A HERD TO BRING HOME.'],
};
export const SHUN = 'They will not look at you. When you move, they hear a bell.';

// ---------------------------------------------------------------- gates: every way in has to be earned
GATE.village = (G) => !!G.f.entered && G.f.night !== 'on';
GATE.town = (G) => (since(G, 'vogt') ? true : !!G.f.pass);
GATE.hoch = (G) => (since(G, 'vogt') ? !!G.f.inHoch2 : !!G.f.hoch);
GATE.grate = (G) => !!G.f.grate;
GATE.toll = (G) => !!(G.f.toll || G.dead.steer || G.f.war_bandit);
GATE.drift = (G) => since(G, 'straw') || !!G.f.driftOpen;
GATE.firn = (G) => !!G.f.firnOpen;

// ---------------------------------------------------------------- the long night: what it will be, given what was made ready
export function nightPlan(G) {
  const more = G.f.stayBell ? [] : ['drowned', 'drowned'];   // nobody is calling them away
  const waves = [
    { say: 'BELLS ON THE ALP ROAD. THEY ARE COMING DOWN.', foes: ['drowned', 'drowned', 'drowned', 'drowned', ...more] },
    { say: 'THE BANNWALD EMPTIES', foes: ['drowned', 'drowned', 'skeleton', 'skeleton', 'ghoul', ...more] },
    { say: 'THE OLD DEAD OF THE BATTLEFIELD HAVE HEARD THE BELLS', foes: ['knight', 'ghoul', 'ghoul', 'bonebow', 'skeleton', ...more] },
  ];
  if (!G.f.staySalt) waves.splice(1, 0, { say: 'NOTHING ON THE ROAD TURNS THEM. MORE COME.', foes: ['drowned', 'drowned', 'drowned', 'ghoul', ...more] });
  if (!G.f.stayGate) waves.splice(waves.length - 1, 0, { say: 'THE GATE IS GIVING. THEY CAN HEAR IT.', foes: ['drowned', 'drowned', 'drowned', 'ghoul', 'skeleton', 'skeleton'] });
  waves.push({ say: 'THE SENN\'S OWN DROVER WALKS BEHIND THE HERD', foes: ['marshal', 'knight', 'bonebow'] });
  const BOWS = { toll: ['archer', 'bandit', 'archer'], knappen: ['knappe', 'knappin', 'knappe'], saumer: ['saumer', 'saumerin', 'saumer'], ringers: ['monk', 'monk', 'sister'] };
  return {
    waves,
    // through the gap somebody cleared, and round behind you
    flank: G.f.traitor === 'zilla' ? null : { say: 'THE SOUTH GAP IS OPEN. THEY ARE BEHIND YOU.', foes: ['ghoul', 'ghoul', 'drowned', 'drowned'] },
    archers: ['garrick', ...(G.f.stayJost ? ['man'] : []), ...(BOWS[G.f.stayBows] || [])],
    salt: !!G.f.staySalt, bell: !!G.f.stayBell,
  };
}
