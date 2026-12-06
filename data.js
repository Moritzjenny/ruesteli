// Things, skills and trades. No story in here: only what can be carried, learned and made.

export const ITEMS = {
  gold: { name: 'Batzen', icon: 'gold', type: 'misc' },
  // weapons you find or buy
  branch: { name: 'Cart spoke', icon: 'weapon', type: 'weapon', cls: 'blunt', dmg: 6, reach: 17, wood: true, desc: 'A spoke from the wrecked pack cart. Better than fists. Barely.' },
  club: { name: 'Herdsman\'s cudgel', icon: 'weapon', type: 'weapon', cls: 'blunt', dmg: 9, reach: 18, wood: true, desc: 'Ash, iron-shod. Clubs daze what they hit, even the Belled.' },
  knife: { name: 'Skinning knife', icon: 'weapon', type: 'weapon', cls: 'dagger', dmg: 6, reach: 13, desc: 'Fast and cheap to swing, but it staggers nothing. Strikes from behind or on a reeling foe cut deep.' },
  stiletto: { name: 'Toll-man\'s stiletto', icon: 'weapon', type: 'weapon', cls: 'dagger', dmg: 11, reach: 14, desc: 'A needle for the gap in the mail. Get behind them.' },
  spear: { name: 'Boar spear', icon: 'weapon', type: 'weapon', cls: 'spear', dmg: 11, reach: 33, desc: 'A long, narrow thrust. Aim it well. Catch a foe mid-attack and it stops them dead.' },
  pike: { name: 'Kaltbruck pike', icon: 'weapon', type: 'weapon', cls: 'spear', dmg: 18, reach: 36, desc: 'Eighteen feet of ash cut down to nine. Nothing reaches you first.' },
  axe: { name: 'Woodcutter\'s axe', icon: 'weapon', type: 'weapon', cls: 'axe', dmg: 19, reach: 20, desc: 'Slow and hungry for stamina. Sweeps everything around you, breaks any guard, staggers anything.' },
  waraxe: { name: 'Mordaxt', icon: 'weapon', type: 'weapon', cls: 'axe', dmg: 29, reach: 22, desc: 'A murder-axe out of the town armoury. It ends arguments.' },
  shortsword: { name: 'Short sword', icon: 'weapon', type: 'weapon', cls: 'sword', dmg: 14, reach: 21, desc: 'Plain valley steel. Balanced: chained blows grow stronger faster than with anything else.' },
  ironsword: { name: 'Regula\'s iron sword', icon: 'weapon', type: 'weapon', cls: 'sword', dmg: 20, reach: 23, desc: 'Forged in Ruesteli. Heavy, honest, sharp.' },
  katzbalger: { name: 'Katzbalger', icon: 'weapon', type: 'weapon', cls: 'sword', dmg: 25, reach: 23, desc: 'A landsknecht\'s brawling sword. Short, broad, and bad-tempered.' },
  oathblade: { name: 'The Ringer\'s Sword', icon: 'weapon', type: 'weapon', cls: 'sword', dmg: 30, reach: 26, cold: true, desc: 'Brother Fintan\'s sword. Cold to the touch, two hundred years on.' },
  maul: { name: 'The Steer\'s maul', icon: 'weapon', type: 'weapon', cls: 'axe', dmg: 25, reach: 21, desc: 'A lump of iron on an ash haft. He took toll with it.' },
  gaff: { name: 'The Dairymaid\'s ladle-hook', icon: 'weapon', type: 'weapon', cls: 'spear', dmg: 27, reach: 35, desc: 'A long iron cream-ladle, bent into a hook. It has been skimming something other than milk.' },
  pick: { name: 'Knappen pick', icon: 'weapon', type: 'weapon', cls: 'axe', dmg: 22, reach: 20, desc: 'Made for rock. Flesh is an easier seam.' },
  bellhammer: { name: 'Bell-hammer', icon: 'weapon', type: 'weapon', cls: 'blunt', dmg: 18, reach: 19, desc: 'The Ringers strike the hours with these, and other things when they must.' },
  saumerknife: { name: 'Packman\'s long knife', icon: 'weapon', type: 'weapon', cls: 'dagger', dmg: 15, reach: 15, desc: 'For cutting loads loose in a hurry. And drovers who will not pay.' },
  // armour
  rags: { name: 'A dead man\'s coat', icon: 'armor', type: 'armor', def: 0, look: 'rags', desc: 'A packman\'s coat, stiff with snowmelt. It fits you strangely well.' },
  leather: { name: 'Leather jerkin', icon: 'armor', type: 'armor', def: 3, look: 'leather', desc: 'Boiled leather. Turns teeth, mostly.' },
  chain: { name: 'Watch mail', icon: 'armor', type: 'armor', def: 6, look: 'chain', desc: 'A Kaltbruck watchman\'s shirt of rings with a tabard over it.' },
  habit: { name: 'Ringer\'s habit', icon: 'armor', type: 'armor', def: 4, look: 'monk', desc: 'Felted wool, quilted thick against the cold of belfries. Lighter than it looks.' },
  knappcoat: { name: 'Knappen leathers', icon: 'armor', type: 'armor', def: 7, look: 'knappe', desc: 'Arse-leather, shoulder plates, and soot. A falling rock would think twice.' },
  packcoat: { name: 'Saumer\'s coat', icon: 'armor', type: 'armor', def: 5, look: 'saumer', desc: 'Oiled and many-pocketed. Quiet when you move.' },
  // helmets
  cap: { name: 'Leather cap', icon: 'helm', type: 'head', def: 1, wear: { head: 'helm', metal: '#6a4a30', helmStyle: 'cap' }, desc: 'Boiled leather. It has turned one blow already, by the look of it.' },
  kettle: { name: 'Kettle helm', icon: 'helm', type: 'head', def: 2, wear: { head: 'helm', metal: '#8a8f98', helmStyle: 'kettle' }, desc: 'An iron hat with a wide brim. Arrows and sleet run off it.' },
  // things to eat and drink
  moonflower: { name: 'Moonflower', type: 'mat', icon: 'flower', desc: 'Opens only after dark, at the edge of still water. The Ringers make a frost-salve of it.' },
  herb: { name: 'Healing root', icon: 'herb', type: 'use', heal: 25, desc: 'Masterwort. Bitter. Chew it and the bleeding slows.' },
  draught: { name: 'Root-wife\'s draught', icon: 'potion', type: 'use', heal: 65, desc: 'Tastes of moss and iron. Closes wounds fast.' },
  stew: { name: 'Vreni\'s barley soup', icon: 'potion', type: 'use', heal: 45, desc: 'Hot, grey, and better than it looks. Mostly.' },
  cheese: { name: 'Alp cheese', icon: 'cheese', type: 'use', heal: 35, desc: 'Last summer\'s. There will not be any of this summer\'s.' },
  schnaps: { name: 'Gentian schnaps', icon: 'potion', type: 'use', buff: 'warm', desc: 'Root spirit. For a while the cold cannot find you and your blows land harder.' },
  // ammunition
  arrow: { name: 'Arrows', icon: 'arrow', type: 'ammo', desc: 'Ash shafts, goose fletching. A bow is a stick without them.' },
  bolt: { name: 'Bolts', icon: 'arrow', type: 'ammo', desc: 'Short, heavy, iron-headed. For a crossbow.' },
  huntbow: { name: 'Hunting bow', icon: 'bow', type: 'weapon', cls: 'bow', dmg: 10, reach: 15, desc: 'Urs\'s spare. Quick to draw. A foe that has not seen you takes the arrow far worse.' },
  crossbow: { name: 'Town crossbow', icon: 'bow', type: 'weapon', cls: 'xbow', dmg: 24, reach: 15, desc: 'Slow to span, and the bolt goes through a raised guard as if it were not there.' },
  // what the country gives up
  pelt: { name: 'Wolf pelt', icon: 'pelt', type: 'mat', desc: 'Two of them make one good piece of leather.' },
  ore: { name: 'Iron ore', icon: 'ore', type: 'mat', desc: 'Red lumps out of the scree. Two, and charcoal, make a bar.' },
  coal: { name: 'Charcoal', icon: 'coal', type: 'mat', desc: 'The burners in the south wood make it and sell it by the scoop.' },
  wood: { name: 'Seasoned ash', icon: 'wood', type: 'mat', desc: 'Deadfall from the Bannwald - the only wood you may take from it.' },
  bone: { name: 'Old bone', icon: 'bone', type: 'mat', desc: 'From things that should have stayed buried. Hard as horn.' },
  silk: { name: 'Spider silk', icon: 'silk', type: 'mat', desc: 'Stronger than gut, and it never rots.' },
  gland: { name: 'Toad gland', icon: 'gland', type: 'mat', desc: 'Do not squeeze it.' },
  tusk: { name: 'Boar tusk', icon: 'tusk', type: 'mat', desc: 'Curved, yellow, and sharper than most village steel.' },
  hide: { name: 'Boar hide', icon: 'pelt', type: 'mat', desc: 'Thick as a thumb. Needs curing.' },
  shell: { name: 'Stone-back plate', icon: 'shell', type: 'mat', desc: 'From the things that live under the scree. You have seen what bounces off it.' },
  dust: { name: 'Cold-light ash', icon: 'dust', type: 'mat', desc: 'What an Irrlicht leaves. It is still faintly cold.' },
  saltiron: { name: 'Firn-silver', icon: 'saltiron', type: 'mat', desc: 'Silver that has lain in the ice. It never warms in the hand. Somebody in Kaltbruck pays far too much for it.' },
  ingot: { name: 'Iron bar', icon: 'ingot', type: 'mat', desc: 'Smelted at the anvil. The start of anything worth carrying.' },
  steel: { name: 'Cold steel bar', icon: 'steel', type: 'mat', desc: 'Iron folded with Firn-silver. Nobody sells this.' },
  cured: { name: 'Cured leather', icon: 'cured', type: 'mat', desc: 'Scraped, stretched and smoked on the rack.' },
  // made at the anvil
  falchion: { name: 'Valley falchion', icon: 'weapon', type: 'weapon', cls: 'sword', dmg: 21, reach: 22, made: true, desc: 'Your own first blade. Ugly, and better than anything on Regula\'s wall.' },
  fang: { name: 'Tusk-hilt fang', icon: 'weapon', type: 'weapon', cls: 'dagger', dmg: 13, reach: 14, made: true, desc: 'A short blade on a boar-tusk grip. Made for someone\'s back.' },
  tuskspear: { name: 'Tusk spear', icon: 'weapon', type: 'weapon', cls: 'spear', dmg: 18, reach: 35, made: true, desc: 'Ash, iron, and two tusks lashed below the point so it cannot go too deep.' },
  bonemace: { name: 'Bone-studded mace', icon: 'weapon', type: 'weapon', cls: 'blunt', dmg: 15, reach: 19, made: true, desc: 'The dead helped make it. It dazes whatever it lands on.' },
  longsword: { name: 'Cold steel longsword', icon: 'weapon', type: 'weapon', cls: 'sword', dmg: 28, reach: 25, made: true, desc: 'Folded steel, leather grip. It rings when it leaves the scabbard.' },
  bearded: { name: 'Bearded axe', icon: 'weapon', type: 'weapon', cls: 'axe', dmg: 33, reach: 22, made: true, desc: 'A long beard on the blade to hook a shield down.' },
  reefpike: { name: 'Halberd', icon: 'weapon', type: 'weapon', cls: 'spear', dmg: 26, reach: 37, made: true, desc: 'Cold steel point, stone-back langets. The weapon this country is known for.' },
  needle: { name: 'Widow\'s needle', icon: 'weapon', type: 'weapon', cls: 'dagger', dmg: 19, reach: 15, made: true, desc: 'Silk-wrapped, quenched in toad gall. From behind it is the end of the argument.' },
  gravehammer: { name: 'Luzern hammer', icon: 'weapon', type: 'weapon', cls: 'blunt', dmg: 24, reach: 20, made: true, desc: 'A steel head packed with bone. Armoured things fall down when it speaks.' },
  ghostblade: { name: 'Cold-light blade', icon: 'weapon', type: 'weapon', cls: 'sword', dmg: 35, reach: 26, cold: true, made: true, desc: 'Quenched in cold ash. It glows a little when the Belled are near.' },
  blackaxe: { name: 'The Black Answer', icon: 'weapon', type: 'weapon', cls: 'axe', dmg: 40, reach: 23, made: true, desc: 'There was an argument. You made what ends it.' },
  tidelance: { name: 'Firn-lance', icon: 'weapon', type: 'weapon', cls: 'spear', dmg: 32, reach: 38, made: true, desc: 'Steel and Firn-silver, plated to the grip. The glacier\'s own spear.' },
  ironhelm: { name: 'Iron helm', icon: 'helm', type: 'head', def: 3, made: true, wear: { head: 'helm', metal: '#7a7a84' }, desc: 'A plain nasal helm, hammered out of your own bars.' },
  greathelm: { name: 'Cold steel great helm', icon: 'helm', type: 'head', def: 4, made: true, wear: { head: 'helm', metal: '#a8b8c8', helmStyle: 'great' }, desc: 'A steel bucket with a slit to see by. Nothing much gets in.' },
  arbalest: { name: 'Cold steel arbalest', icon: 'bow', type: 'weapon', cls: 'xbow', dmg: 40, reach: 15, made: true, desc: 'A steel prod on an ash tiller. One bolt, and the matter is usually closed.' },
  // made on the rack
  wolfcoat: { name: 'Wolfhide coat', icon: 'armor', type: 'armor', def: 4, look: 'wolfcoat', made: true, desc: 'Cured hide with the fur left on. Warmer and tougher than a bought jerkin.' },
  brigandine: { name: 'Boarhide brigandine', icon: 'armor', type: 'armor', def: 8, look: 'brigandine', made: true, desc: 'Boar leather riveted over iron plates. It turns more than mail does.' },
  shellmail: { name: 'Stone-back harness', icon: 'armor', type: 'armor', def: 11, look: 'shellmail', made: true, desc: 'Scree plate on steel rings. You have become hard to open.' },
  hornbow: { name: 'Horn bow', icon: 'bow', type: 'weapon', cls: 'bow', dmg: 17, reach: 15, made: true, desc: 'Ash backed with boar tusk and strung with spider silk.' },
  warbow: { name: 'Bone-backed warbow', icon: 'bow', type: 'weapon', cls: 'bow', dmg: 25, reach: 15, made: true, desc: 'It takes a grown back to draw. The dead helped make it and do not like facing it.' },
  wolfhood: { name: 'Wolf-skull hood', icon: 'helm', type: 'head', def: 2, made: true, wear: { head: 'hood', hair: '#6e6e7a', helmStyle: 'wolf' }, desc: 'The pelt, the skull, the teeth. The pack looks twice before it comes at you.' },
  shellhelm: { name: 'Stone-crest helm', icon: 'helm', type: 'head', def: 5, made: true, wear: { head: 'helm', metal: '#8a8684', helmStyle: 'great' }, desc: 'Scree plate over steel. It looks like something that crawled out of the mountain, which is fair.' },
  // brewed
  poultice: { name: 'Root poultice', icon: 'herb', type: 'use', heal: 60, made: true, desc: 'Three roots boiled down to one that works.' },
  elixir: { name: 'Black elixir', icon: 'potion', type: 'use', heal: 130, made: true, desc: 'Thick, cold, and it mends nearly anything.' },
  oil: { name: 'Gall oil', icon: 'potion', type: 'use', buff: 'oil', made: true, desc: 'Wipe it down the edge. For a while your weapon bites a third deeper.' },
  barktonic: { name: 'Ironbark tonic', icon: 'potion', type: 'use', buff: 'bark', made: true, desc: 'Your skin goes hard and grey for a while. Armour +4.' },
};

export const PERKS = {
  // anyone can learn these, from the right person
  wolfstep: { name: 'Wolf\'s Step', icon: 'bolt', desc: 'Rolling costs less stamina and carries you further.' },
  heavy: { name: 'Heavy Hand', icon: 'sword', desc: 'A third strike ends your combo: a crushing blow.' },
  riposte: { name: 'Riposte', icon: 'shield', desc: 'Block just before a blow lands to stagger your foe.' },
  herblore: { name: 'Herb Lore', icon: 'herb', desc: 'Healing roots mend twice as much.' },
  secondwind: { name: 'Second Wind', icon: 'bolt', desc: 'Stamina starts returning sooner after you spend it.' },
  steadfast: { name: 'Steadfast', icon: 'shield', desc: 'Blocking a blow costs far less stamina.' },
  packbane: { name: 'Packbane', icon: 'pelt', desc: 'Beasts deal a quarter less damage to you.' },
  ironskin: { name: 'Iron Skin', icon: 'armor', desc: 'Two points of armour, whatever you wear.' },
  surefoot: { name: 'Sure Foot', icon: 'bolt', desc: 'Snow, ice and cold water no longer slow you.' },
  lantern: { name: 'Lantern Eye', icon: 'star', desc: 'You carry more light with you in the dark.' },
  // earned, not taught
  belldeaf: { name: 'Bell-deaf', icon: 'bell', desc: 'The Belled are slow to notice you.' },
  oath: { name: 'Fintan\'s Blessing', icon: 'heart', desc: 'The dead ringer\'s thanks. You are harder to kill.' },
  straw: { name: 'Straw Heart', icon: 'straw', desc: 'You know what you are. Cold does not slow you, and poison finds little to work on.' },
  // the Ringers
  consecrate: { name: 'Consecrated Edge', icon: 'ringers', fac: 'ringers', desc: 'Your blows bite a quarter deeper into the dead.' },
  resonance: { name: 'Resonance', icon: 'ringers', fac: 'ringers', desc: 'Your Toll carries further, and mends you a little each time it sounds.' },
  vigil: { name: 'Vigil', icon: 'ringers', fac: 'ringers', desc: 'Whatever you eat or drink heals a third more.' },
  // the Knappen
  bulwark: { name: 'Bulwark', icon: 'knappen', fac: 'knappen', desc: 'Three points of armour, and a broken guard costs you nothing.' },
  longfuse: { name: 'Double Charge', icon: 'knappen', fac: 'knappen', desc: 'Your powder charge is packed twice as heavy: a wider blast, and worse.' },
  orelore: { name: 'Ore Lore', icon: 'knappen', fac: 'knappen', desc: 'Every vein gives you twice the ore.' },
  // the Saumer
  haggler: { name: 'Haggler', icon: 'saumer', fac: 'saumer', desc: 'You buy a fifth cheaper and sell a fifth dearer.' },
  lightfoot: { name: 'Light Foot', icon: 'saumer', fac: 'saumer', desc: 'You walk faster, and your smoke hides you longer.' },
  quickdraw: { name: 'Quick Draw', icon: 'saumer', fac: 'saumer', desc: 'Bows and crossbows are ready a third sooner.' },
};

// the three callings of the valley. You may do all of them a favour; you may swear to only one.
export const FACTIONS = {
  ringers: { name: 'The Ringers', icon: 'ringers', home: 'the Abbey of Saint Joder', ranks: ['', 'POSTULANT', 'RINGER', 'BELL-WARDEN'], trade: 'alch', skill: 'toll',
    blurb: 'Monks who ring the weather down and the dead back. Bells, brewing, and blows that tell on the Belled.' },
  knappen: { name: 'The Knappen', icon: 'knappen', home: 'the silver mine above the Devil\'s Bridge', ranks: ['', 'HAUER', 'KNAPPE', 'STEIGER'], trade: 'smith', skill: 'charge',
    blurb: 'The miners\' brotherhood. Steel, heavy harness, crossbows, and black powder for what steel cannot move.' },
  saumer: { name: 'The Saumer', icon: 'saumer', home: 'the Sust on the valley road', ranks: ['', 'DROVER', 'SAUMER', 'PACKMASTER'], trade: 'tanner', skill: 'smoke',
    blurb: 'The packmen who own the roads. Leather, bows, long knives, a full purse and a way out of everything.' },
};
export const REP_AT = [0, 0, 3, 6];
export const SKILLS = {
  toll: { name: 'TOLL', icon: 'bell', cd: 14, desc: 'Ring the hand-bell. Everything near you staggers; the dead are burned by it.' },
  charge: { name: 'POWDER CHARGE', icon: 'powder', cd: 16, desc: 'Throw a charge where you are facing. Stand clear.' },
  smoke: { name: 'SMOKE', icon: 'smoke', cd: 18, desc: 'Vanish. Foes lose you; your next blow lands as an ambush.' },
};

export const BUFFS = { oil: { name: 'GALL OIL', dur: 100 }, bark: { name: 'IRONBARK', dur: 100 }, warm: { name: 'SCHNAPS', dur: 80 } };
export const TRADES = {
  smith: { name: 'SMITHING', icon: 'ingot', place: 'THE ANVIL', verb: 'FORGE', who: 'Regula, the smith of Ruesteli', master: 'the Knappen' },
  tanner: { name: 'TANNING', icon: 'cured', place: 'THE DRYING RACK', verb: 'MAKE', who: 'Urs the hunter, outside Ruesteli', master: 'the Saumer' },
  alch: { name: 'BREWING', icon: 'potion', place: 'THE CAULDRON', verb: 'BREW', who: 'the root-wife Marei, in the Bannwald', master: 'the Ringers' },
};
export const RANKS = ['', 'APPRENTICE', 'JOURNEYMAN', 'MASTER'];
export const RANK_AT = [0, 0, 6, 16];
// [trade, rank needed, makes, how many, materials, skill gained]
export const RECIPES = [
  ['smith', 1, 'ingot', 1, { ore: 2, coal: 1 }, 1],
  ['smith', 1, 'falchion', 1, { ingot: 3, wood: 1, pelt: 1 }, 3],
  ['smith', 1, 'fang', 1, { ingot: 1, tusk: 1 }, 2],
  ['smith', 1, 'tuskspear', 1, { ingot: 1, wood: 2, tusk: 2 }, 3],
  ['smith', 1, 'bonemace', 1, { ingot: 1, wood: 2, bone: 3 }, 3],
  ['smith', 1, 'arrow', 12, { ingot: 1, wood: 1 }, 1],
  ['smith', 1, 'bolt', 10, { ingot: 1, wood: 1 }, 1],
  ['smith', 1, 'ironhelm', 1, { ingot: 2, pelt: 1 }, 3],
  ['smith', 2, 'steel', 1, { ingot: 2, coal: 1, saltiron: 1 }, 2],
  ['smith', 2, 'longsword', 1, { steel: 3, wood: 1, cured: 1 }, 4],
  ['smith', 2, 'bearded', 1, { steel: 3, wood: 2, cured: 1 }, 4],
  ['smith', 2, 'reefpike', 1, { steel: 2, wood: 2, shell: 2 }, 4],
  ['smith', 2, 'needle', 1, { steel: 1, silk: 3, gland: 1 }, 4],
  ['smith', 2, 'gravehammer', 1, { steel: 2, wood: 1, bone: 4 }, 4],
  ['smith', 2, 'greathelm', 1, { steel: 3, cured: 1 }, 4],
  ['smith', 2, 'arbalest', 1, { steel: 2, wood: 2, silk: 2 }, 4],
  ['smith', 3, 'ghostblade', 1, { steel: 4, dust: 5, bone: 3 }, 5],
  ['smith', 3, 'blackaxe', 1, { steel: 5, wood: 2, tusk: 3, cured: 2 }, 5],
  ['smith', 3, 'tidelance', 1, { steel: 4, wood: 2, shell: 4, saltiron: 2 }, 5],
  ['tanner', 1, 'cured', 1, { pelt: 2 }, 2],
  ['tanner', 1, 'cured', 2, { hide: 1 }, 2],
  ['tanner', 1, 'wolfcoat', 1, { cured: 2, pelt: 2 }, 3],
  ['tanner', 1, 'wolfhood', 1, { pelt: 2, bone: 1 }, 3],
  ['tanner', 1, 'hornbow', 1, { wood: 2, tusk: 2, silk: 1 }, 3],
  ['tanner', 2, 'warbow', 1, { wood: 3, cured: 2, silk: 3, bone: 3 }, 5],
  ['tanner', 2, 'brigandine', 1, { cured: 4, ingot: 2, tusk: 2 }, 6],
  ['tanner', 3, 'shellhelm', 1, { shell: 4, steel: 1, cured: 1 }, 5],
  ['tanner', 3, 'shellmail', 1, { cured: 4, shell: 6, steel: 2 }, 6],
  ['alch', 1, 'poultice', 1, { herb: 3 }, 2],
  ['alch', 1, 'draught', 1, { herb: 2, gland: 1 }, 2],
  ['alch', 2, 'oil', 1, { gland: 1, silk: 1 }, 3],
  ['alch', 2, 'schnaps', 1, { herb: 2, wood: 1 }, 2],
  ['alch', 2, 'elixir', 1, { herb: 2, gland: 1, dust: 1 }, 4],
  ['alch', 3, 'barktonic', 1, { herb: 2, shell: 2, bone: 1 }, 4],
];

// what things fetch when you sell them: anyone who trades will buy
const MATW = { pelt: 8, hide: 10, tusk: 9, silk: 7, gland: 6, shell: 9, dust: 12, bone: 4, saltiron: 16, ore: 3, coal: 2, wood: 2, ingot: 10, steel: 30, cured: 14, arrow: 0, bolt: 0 };
export function worth(id) {
  const it = ITEMS[id];
  if (!it || it.type === 'quest' || id === 'gold') return 0;
  if (MATW[id] !== undefined) return MATW[id];
  if (it.type === 'weapon') return Math.round(it.dmg * 2.2);
  if (it.type === 'armor' || it.type === 'head') return Math.max(1, it.def * 9);
  if (it.type === 'use') return it.heal ? Math.round(it.heal / 6) : 8;
  return 0;
}
// how the pack is sorted
export const CATS = [['ALL', 'catAll', () => true], ['WEAPONS', 'catWeapon', (it) => it.type === 'weapon'], ['ARMOUR', 'catArmor', (it) => it.type === 'armor' || it.type === 'head'],
  ['SUPPLIES', 'catUse', (it) => it.type === 'use' || it.type === 'ammo'], ['MATERIALS', 'catMat', (it) => it.type === 'mat' || it.type === 'misc'], ['QUEST', 'catQuest', (it) => it.type === 'quest']];
