// Items, perks, people and their words. Dialogue works like a list of topics:
// each topic shows up when its condition holds, plays its lines, then runs its effect.
//   G = saved game state (G.f flags, G.inv items, G.p player)   A = engine API

export const ITEMS = {
  gold: { name: 'Gold', icon: 'gold', type: 'misc' },
  branch: { name: 'Driftwood club', icon: 'weapon', type: 'weapon', dmg: 6, reach: 17, wood: true, desc: 'A length of ship\'s rib. Better than fists. Barely.' },
  club: { name: 'Hunter\'s cudgel', icon: 'weapon', type: 'weapon', dmg: 9, reach: 18, wood: true, desc: 'Oak, iron-studded. Garrick has broken fingers with it.' },
  shortsword: { name: 'Short sword', icon: 'weapon', type: 'weapon', dmg: 14, reach: 21, desc: 'Plain village steel. It holds an edge.' },
  ironsword: { name: 'Hedda\'s iron sword', icon: 'weapon', type: 'weapon', dmg: 20, reach: 23, desc: 'Forged from fen iron. Heavy, honest, sharp.' },
  oathblade: { name: 'The Oathblade', icon: 'weapon', type: 'weapon', dmg: 30, reach: 26, cold: true, desc: 'Sir Aldric\'s sword. Cold to the touch, forty years on.' },
  rags: { name: 'Salt-stiff rags', icon: 'armor', type: 'armor', def: 0, look: 'rags', desc: 'All the sea left you.' },
  leather: { name: 'Leather jerkin', icon: 'armor', type: 'armor', def: 3, look: 'leather', desc: 'Boiled leather. Turns teeth, mostly.' },
  chain: { name: 'Guard\'s chain shirt', icon: 'armor', type: 'armor', def: 6, look: 'chain', desc: 'Mournstead mail with a red tabard.' },
  herb: { name: 'Healing root', icon: 'herb', type: 'use', heal: 25, desc: 'Bitter. Chew it and the bleeding slows.' },
  draught: { name: 'Mirna\'s draught', icon: 'potion', type: 'use', heal: 65, desc: 'Tastes of moss and iron. Closes wounds fast.' },
  pelt: { name: 'Wolf pelt', icon: 'pelt', type: 'misc', desc: 'Garrick pays for these. So does respect.' },
  moonflower: { name: 'Moonflower', icon: 'flower', type: 'quest', desc: 'Opens only at night, when the bell tolls.' },
  crate: { name: 'Hedda\'s iron crate', icon: 'crate', type: 'quest', desc: 'Bog iron bars, stamped with the smith\'s mark.' },
  key: { name: 'Sexton\'s key', icon: 'key', type: 'quest', desc: 'Opens the iron hatch behind the chapel.' },
  ring: { name: 'Oath-ring of Sir Aldric', icon: 'ring', type: 'quest', desc: 'A knight\'s signet. It is never quite warm.' },
  verse1: { name: 'Sexton\'s verse (first half)', icon: 'scroll', type: 'quest', desc: '"Light first for her who wept the flood, then him who sleeps and kept his word."' },
  verse2: { name: 'Sexton\'s verse (second half)', icon: 'scroll', type: 'quest', desc: '"The crown comes third, for gold is slow; and last the fool, who laughed at woe."' },
};

export const PERKS = {
  wolfstep: { name: 'Wolf\'s Step', desc: 'Rolling costs less stamina and carries you further.' },
  heavy: { name: 'Heavy Hand', desc: 'A third strike ends your combo: a crushing blow.' },
  riposte: { name: 'Riposte', desc: 'Block just before a blow lands to stagger your foe.' },
  herblore: { name: 'Herb Lore', desc: 'Healing roots mend twice as much.' },
  oath: { name: 'Aldric\'s Blessing', desc: 'The dead knight\'s thanks. You are harder to kill.' },
};

export const QUESTS = {
  gate: 'A Nobody at the Gate',
  bell: 'The Bell of Saint Ysolde',
  mourners: 'The Four Mourners',
  crate: 'Hedda\'s Iron',
  flowers: 'Moonflowers for Mirna',
};

export const STATUE_TEXT = {
  maiden: 'A woman of stone, her face buried in her hands. Moss runs from her fingers like tears. The plaque reads: "SHE WEPT UNTIL THE RIVER ROSE."',
  knight: 'A knight asleep on his feet, leaning on his shield. The plaque reads: "HE KEPT HIS WORD, AND SLEEPS."',
  king: 'A crowned figure clutching a coffer to its chest. The plaque reads: "GOLD WEIGHS MORE THAN GRIEF."',
  fool: 'A jester with his mouth wide open, the bells long broken from his cap. The plaque reads: "HE LAUGHED LAST, AND ALONE."',
};
export const BRAZIER_ORDER = ['maiden', 'knight', 'king', 'fool'];

const knowsRing = (G) => G.f.wightSpoke || G.f.readTomb || G.f.vargaHint;
const teach = (perk, cost, who, yes, no) => ({
  id: 'teach_' + perk, label: `Teach me. (${PERKS[perk].name}, ${cost} learning points)`,
  cond: (G) => !G.p.perks[perk],
  say: (G) => (G.p.lp >= cost ? [[who, yes]] : [[who, no]]),
  then: (G, A) => { if (G.p.lp >= cost) A.learn(perk, cost); },
});
const sell = (item, price, who) => ({
  id: 'buy_' + item, label: `Buy: ${ITEMS[item].name} (${price} gold)`,
  cond: (G) => ITEMS[item].type === 'use' || !G.inv[item],
  say: (G) => (G.inv.gold >= price ? [[who, 'Done. Don\'t make me regret it.']] : [[who, 'Come back when your purse is heavier.']]),
  then: (G, A) => { if (G.inv.gold >= price) { A.take('gold', price); A.give(item); } },
});

export const NPCS = {
  // ------------------------------------------------------------ the hunter on the shore
  garrick: {
    name: 'Garrick', look: 'garrick', at: 'garrick',
    greet: [['Garrick', 'Easy. Another one the sea spat out? You are the third this month. The first still breathing.']],
    topics: [
      { id: 'where', label: 'Where am I?', once: true,
        say: [['Garrick', 'The Grey Coast. East along the road lies Mournstead, the last village before the fen. They will not let you in, mind. A nobody is one more mouth to feed.']],
        then: (G, A) => A.journal('gate', 'I washed ashore on the Grey Coast. The village of Mournstead lies east along the road, but they do not open the gate for strangers.') },
      { id: 'weapon', label: 'I have nothing. Not even a blade.', once: true,
        say: [['Garrick', 'Hm. Take the cudgel. Strike, step away, strike again. Never swing until you are winded - and when a wolf crouches, roll.'],
          ['Garrick', 'Chew healing root when you bleed. It grows wild out here. And rest at a fire when you find one. The dark is not empty any more.']],
        then: (G, A) => { A.give('club'); A.equip('club'); A.give('herb', 2); } },
      { id: 'gatehow', label: 'How do I get into the village?', once: true, cond: (G) => !G.f.entered,
        say: [['Garrick', 'Brann at the gate respects two things: coin, and proof you can fight. Bring him wolf pelts. The wood north of the road is thick with wolves.'],
          ['me', 'And if I have neither?'],
          ['Garrick', 'Smugglers say the palisade rots where it meets the fen, on the south side. Behind a thicket. You did not hear it from me.']],
        then: (G, A) => A.journal('gate', 'Garrick knows three ways in: pay the guard Brann, bring him wolf pelts as proof I can fight - or find the rotten gap in the palisade on the fen side, to the south.') },
      { id: 'bell', label: 'What is that bell?', once: true,
        say: [['Garrick', 'Saint Ysolde\'s chapel, out in the fen. No hand has pulled that rope in forty years. It tolls anyway, at night.'],
          ['Garrick', 'Since it started, the drowned do not stay down. Keep out of the fen after dark unless you want to join them.']] },
      { id: 'pelts', label: 'I have wolf pelts to sell. (8 gold each)', cond: (G) => G.inv.pelt > 0,
        say: (G) => [['Garrick', `${G.inv.pelt} pelt${G.inv.pelt > 1 ? 's' : ''}. Good skinning, for a castaway. Here.`]],
        then: (G, A) => { const n = G.inv.pelt; A.take('pelt', n); A.give('gold', n * 8); } },
      teach('wolfstep', 2, 'Garrick', 'Low, loose, and never where the teeth are. Again. Again. ...Good. You will live longer.', 'You have not seen enough to learn it. Come back when you have more fights behind you.'),
    ],
  },

  // ------------------------------------------------------------ the gate
  brann: {
    name: 'Brann', look: 'brann', at: 'brann',
    greet: [['Brann', 'Halt. Mournstead takes no strays. State your business, or walk back into the sea.']],
    topics: [
      { id: 'in', label: 'I need shelter. Let me in.', once: true, cond: (G) => !G.f.entered,
        say: [['Brann', 'Everyone needs shelter. Winter needs it too, and it is not getting in either.'],
          ['Brann', 'Prove you are worth the stew: three wolf pelts. Or twenty-five gold, for the gate tax I just invented.']],
        then: (G, A) => { G.f.gateAsked = 1; A.journal('gate', 'Brann, the gate guard, wants three wolf pelts or 25 gold before he opens the gate.'); } },
      { id: 'pelts', label: 'Three wolf pelts. Still warm.', cond: (G) => G.f.gateAsked && !G.f.entered && G.inv.pelt >= 3,
        say: [['Brann', 'Hm. Clean kills. You will do. Welcome to Mournstead - cause trouble and I will feed you to the fen myself.']],
        then: (G, A) => { A.take('pelt', 3); G.f.entered = 'pelts'; A.journal('gate', 'I proved myself with three wolf pelts. The gate of Mournstead is open to me.', 'done'); A.xp(60); } },
      { id: 'bribe', label: 'Twenty-five gold. For your tax.', cond: (G) => G.f.gateAsked && !G.f.entered && G.inv.gold >= 25,
        say: [['Brann', 'A pleasure doing business with the nameless. In you go. Keep your hands where honest folk can see them.']],
        then: (G, A) => { A.take('gold', 25); G.f.entered = 'bribe'; A.journal('gate', 'I paid Brann\'s "gate tax". The gate of Mournstead is open to me.', 'done'); A.xp(30); } },
      { id: 'sneak', label: 'I found my own way in.', once: true, cond: (G) => G.f.entered === 'sneak',
        say: [['Brann', 'The fen side. Hah! Three years I have told Osric that wall is rotten.'],
          ['Brann', 'Fine. You are in, and I never saw you. Anyone that stubborn can stay.']] },
      { id: 'wrong', label: 'What is wrong with this place?', once: true,
        say: [['Brann', 'The bell. Every night the chapel bell tolls out in the fen, and every night the dead get up and walk to it.'],
          ['Brann', 'Elder Osric offers silver to whoever silences it. Three have tried. None came back worth burying.']] },
      { id: 'elder', label: 'Mournstead needs a new elder.', once: true, cond: (G) => G.f.ending === 'exposed',
        say: [['Brann', 'So it was true. Forty years behind a wall bought with grave gold.'],
          ['Brann', 'Osric left before dawn. They have asked me to sit in his chair. I would rather stand at the gate, but someone must.'],
          ['Brann', 'Take this mail. You have a place by our fire for as long as you want it, nameless one.']],
        then: (G, A) => { A.give('chain'); A.xp(100); } },
      { ...teach('riposte', 3, 'Brann', 'Wait for the blow. Not before - AS it falls. Catch it, turn it, and he is open like a door. Good!', 'You are too green. Get some scars first.'), cond: (G) => G.f.entered && !G.p.perks.riposte },
    ],
  },

  // ------------------------------------------------------------ the elder
  osric: {
    name: 'Elder Osric', look: 'osric', at: 'osric',
    greet: [['Elder Osric', 'So Brann let you through - or failed to stop you. I am Osric, elder of Mournstead. You have the look of someone who needs work. Good. We have a dead man\'s worth of it.']],
    topics: [
      { id: 'work', label: 'What work?', once: true,
        say: [['Elder Osric', 'At night the bell of Saint Ysolde tolls, and the dead of the fen rise to it. Something beneath that chapel is awake.'],
          ['Elder Osric', 'Go down into the crypt and end it. One hundred and fifty gold when the bell is silent.'],
          ['me', 'How do I get into the crypt?'],
          ['Elder Osric', 'The old sexton sealed it with his riddle of the four Mourners. He is dead. His man Tobin drinks by our fire; he may remember. The herb-witch Mirna knows the old verses too - north-east, in the Wolfwood.']],
        then: (G, A) => A.journal('bell', 'Elder Osric will pay 150 gold if I silence the chapel bell in the fen, south-east of Mournstead. The crypt beneath it is sealed by a riddle. Tobin (by the village fire) and the witch Mirna (north-east, in the Wolfwood) may know more.') },
      { id: 'finering', label: 'That is a fine ring you wear.', once: true, cond: (G) => G.q.bell && !knowsRing(G),
        say: [['Elder Osric', 'A family piece. (He folds his hands.) Was there something else?']] },
      { id: 'ring', label: 'Sir Aldric wants his ring back.', once: true, cond: (G) => knowsRing(G) && !G.inv.ring && !G.f.wight,
        say: [['Elder Osric', '...Lower your voice.'], ['Elder Osric', 'I do not know what you think you know. That ring has been in my family for-'], ['me', 'For forty years. Since his tomb was opened.']],
        then: (G) => { G.f.confronted = 1; } },
      { id: 'evidence', label: 'Tobin saw you come back from the grave with a spade.', cond: (G) => G.f.confronted && G.f.tobinSaw && !G.inv.ring && !G.f.wight,
        say: [['Elder Osric', '...'], ['Elder Osric', 'We were starving. One ring from a dead man, and Mournstead had a wall. Forty winters that wall has held.'],
          ['Elder Osric', 'Take it. Put it back on his cold hand. And I beg you - say nothing.']],
        then: (G, A) => { A.give('ring'); G.f.ringHow = 'evidence'; A.journal('bell', 'Faced with Tobin\'s account, Osric gave up the oath-ring. I could return it to Sir Aldric in the crypt.'); A.xp(60); } },
      { id: 'threat', label: '[Strength 8] Give me the ring, old man, or I take the hand with it.', cond: (G) => G.f.confronted && G.p.str >= 8 && !G.inv.ring && !G.f.wight,
        say: [['Elder Osric', 'You would not- (He looks at your hands. He believes you.)'], ['Elder Osric', 'Take it, then, and may it weigh on you as it has on me.']],
        then: (G, A) => { A.give('ring'); G.f.ringHow = 'threat'; A.journal('bell', 'I frightened Osric into giving me the oath-ring. I could return it to Sir Aldric in the crypt.'); A.xp(40); } },
      { id: 'price', label: 'Name your price for it.', once: true, cond: (G) => G.f.confronted && !G.inv.ring && !G.f.wight,
        say: [['Elder Osric', 'So that is what you are. Good; I understand merchants. One hundred gold. It is worth ten times that.']],
        then: (G) => { G.f.ringPrice = 1; } },
      { id: 'buyring', label: 'One hundred gold for the ring.', cond: (G) => G.f.ringPrice && G.inv.gold >= 100 && !G.inv.ring && !G.f.wight,
        say: [['Elder Osric', 'Then it is yours, and the dead man is your trouble now.']],
        then: (G, A) => { A.take('gold', 100); A.give('ring'); G.f.ringHow = 'bought'; A.journal('bell', 'I bought the oath-ring from Osric. I could return it to Sir Aldric in the crypt.'); } },
      { id: 'slain', label: 'The thing in the crypt is destroyed.', cond: (G) => G.f.wight === 'slain' && !G.f.bellDone,
        say: [['Elder Osric', '(He turns the ring on his finger, round and round.)'], ['Elder Osric', 'Then it is over. It is over. Here - one hundred and fifty, as promised. Mournstead thanks you.']],
        then: (G, A) => { A.give('gold', 150); G.f.bellDone = 1; G.f.ending = 'slain'; A.journal('bell', 'I destroyed Sir Aldric and Osric paid me. The bell is silent. But the elder never stopped turning that ring on his finger...', 'done'); A.xp(150); A.end(); } },
      { id: 'rest', label: 'Sir Aldric rests. With his ring.', cond: (G) => G.f.wight === 'rest' && !G.f.bellDone,
        say: [['Elder Osric', 'Then... the bell is silent. And you know what I did.'], ['Elder Osric', 'What will you do with it?']],
        then: (G) => { G.f.judge = 1; } },
      { id: 'silence', label: 'Your secret stays in the fen. (Take 80 gold.)', cond: (G) => G.f.judge && !G.f.bellDone,
        say: [['Elder Osric', 'Thank you. Thank you. I will spend what years I have left deserving it.']],
        then: (G, A) => { A.give('gold', 80); G.f.bellDone = 1; G.f.ending = 'silence'; A.journal('bell', 'Sir Aldric rests, and I kept Osric\'s secret. The bell of Saint Ysolde is silent.', 'done'); A.xp(150); A.end(); } },
      { id: 'expose', label: 'Mournstead will hear of it.', cond: (G) => G.f.judge && !G.f.bellDone,
        say: [['Elder Osric', '(He says nothing. He only nods, slowly, like a man setting down something heavy.)'], ['', 'By morning, the elder\'s chair will be empty. You should speak with Brann.']],
        then: (G, A) => { G.f.bellDone = 1; G.f.ending = 'exposed'; A.journal('bell', 'Sir Aldric rests, and the village knows what Osric did. The bell of Saint Ysolde is silent. I should speak with Brann.', 'done'); A.xp(150); A.end(); } },
    ],
  },

  // ------------------------------------------------------------ the smith
  hedda: {
    name: 'Hedda', look: 'hedda', at: 'hedda',
    greet: [['Hedda', 'If you are buying, buy. If you are begging, the fire is that way.']],
    topics: [
      { id: 'trouble', label: 'You look troubled.', once: true,
        say: [['Hedda', 'Varga\'s crows took my iron. A whole crate, on the north road. No iron, no blades - and with the dead walking, we need blades.'],
          ['Hedda', 'Their roost is north, deep in the Wolfwood. Bring my crate back and I will forge you a sword worth carrying.']],
        then: (G, A) => A.journal('crate', 'Bandits - "Varga\'s crows" - stole the smith Hedda\'s iron. Their camp lies north in the Wolfwood, up the trail from the crossroads west of the village. Hedda will forge me a sword if I bring the crate back.') },
      { id: 'crate', label: 'Your iron. Every bar.', cond: (G) => G.inv.crate > 0,
        say: [['Hedda', 'Well. I will be damned. I thought the crows would be picking your bones.'], ['Hedda', 'Here - I made it while I waited, hoping to be wrong about you. Fen iron. It will not fail you.']],
        then: (G, A) => { A.take('crate'); A.give('ironsword'); A.equip('ironsword'); A.journal('crate', 'I returned the iron. Hedda gave me a sword of fen iron.', 'done'); A.xp(100); } },
      sell('shortsword', 60, 'Hedda'), sell('leather', 70, 'Hedda'), sell('chain', 180, 'Hedda'),
      teach('heavy', 3, 'Hedda', 'Swinging is nothing. Any child swings. Put your back foot into the third blow, like a hammer on the anvil. There. Feel that?', 'You have the arms of a clerk. Earn some strength first.'),
    ],
  },

  // ------------------------------------------------------------ the gravedigger
  tobin: {
    name: 'Tobin', look: 'tobin', at: 'tobin',
    greet: [['Tobin', '*hic* Do not mind me. I only dig the holes. Dug. Nobody wants holes dug where the dug-up walk about.']],
    topics: [
      { id: 'sexton', label: 'You worked for the sexton?', once: true,
        say: [['Tobin', 'Old Wyll. Aye. He sealed the crypt with the Mourners when the first one climbed out. Four statues, four braziers.'],
          ['Tobin', 'Light them in the right order and the door opens. Light them wrong and... well. Bring a weapon.']],
        then: (G, A) => { G.f.riddle = 1; A.journal('mourners', 'The crypt door at the chapel is sealed by four statues - the Mourners - each with a brazier. They must be lit in the right order. A wrong order wakes something.'); } },
      { id: 'order', label: 'What is the right order?', once: true, cond: (G) => G.f.riddle,
        say: [['Tobin', 'Wyll had a verse for it. I have half of it in my head and half in a cup. Buy me an ale - ten gold - and we shall see which half comes out.']],
        then: (G) => { G.f.aleAsked = 1; } },
      { id: 'ale', label: 'Buy Tobin an ale. (10 gold)', cond: (G) => G.f.aleAsked && !G.inv.verse1 && G.inv.gold >= 10,
        say: [['Tobin', 'Bless you. Now: "Light first for her who wept the flood, then him who sleeps and kept his word."'],
          ['Tobin', 'That is all I have. Wyll gave the rest to the witch Mirna, years back, for a poultice.']],
        then: (G, A) => { A.take('gold', 10); A.give('verse1'); A.journal('mourners', 'Tobin gave me the first half of the sexton\'s verse (it is in my pack). The witch Mirna has the second half. The plaques on the statues should tell me who is who.'); } },
      { id: 'other', label: 'Is there no other way into the crypt?', once: true, cond: (G) => G.f.riddle,
        say: [['Tobin', 'Wyll kept a key to the sexton\'s hatch, round the back of the chapel. But Varga\'s crows robbed his body on the north road.'],
          ['Tobin', 'And... *hic* ...at the midnight toll the door opens by itself. I have seen it. They walk out. I would not stand in front of it.']],
        then: (G, A) => { G.f.knowKey = 1; A.journal('mourners', 'Other ways into the crypt: the sexton\'s key opens a hatch behind the chapel - the bandit chief Varga has it. And at midnight the crypt door opens by itself, when the dead walk out.'); } },
      { id: 'who', label: 'Who else went to the chapel, back then?', once: true, cond: (G) => knowsRing(G),
        say: [['Tobin', '...You did not hear it from me.'],
          ['Tobin', 'The night Sir Aldric\'s tomb was broken, I saw Osric come back across the planks. Spade on his shoulder, face like tallow. Next spring Mournstead had coin for a palisade.']],
        then: (G, A) => { G.f.tobinSaw = 1; A.journal('bell', 'Tobin saw Elder Osric return from the chapel with a spade the night Sir Aldric\'s tomb was robbed. Osric wears the dead knight\'s ring.'); } },
    ],
  },

  // ------------------------------------------------------------ the witch
  mirna: {
    name: 'Mirna', look: 'mirna', at: 'mirna',
    greet: [['Mirna', 'The crows said someone new had washed up. Come closer. I do not bite. The things in my garden do.']],
    topics: [
      { id: 'who', label: 'Who are you?', once: true,
        say: [['Mirna', 'Mirna. I sell what grows, and I remember what others bury.']] },
      { id: 'bell', label: 'What do you know about the bell?', once: true,
        say: [['Mirna', 'Bells do not ring themselves, and the dead do not rise for nothing. Something was taken from that crypt.'],
          ['Mirna', 'Give it back and the fen will sleep. Or kill what guards the tomb - men do love the simple way.']],
        then: (G, A) => { if (G.q.bell) A.journal('bell', 'Mirna says the dead rise because something was taken from the crypt. Returning it might end the haunting without a fight.'); } },
      { id: 'verse', label: 'Do you know the sexton\'s verse?', once: true, cond: (G) => G.f.riddle && !G.inv.verse2,
        say: [['Mirna', 'Half of it. But I do nothing for nothing. Bring me three moonflowers from the fen.'],
          ['Mirna', 'They open only at night, when the bell tolls - you will see them glow. Mind the drowned. They like the same pools.']],
        then: (G, A) => { G.f.flowersAsked = 1; A.journal('flowers', 'Mirna will trade her half of the verse for three moonflowers. They grow in the fen pools and open only at night.'); } },
      { id: 'flowers', label: 'Three moonflowers.', cond: (G) => G.f.flowersAsked && !G.inv.verse2 && G.inv.moonflower >= 3,
        say: [['Mirna', 'Still wet. Good. Here is Wyll\'s second half: "The crown comes third, for gold is slow; and last the fool, who laughed at woe."'],
          ['Mirna', 'Read the plaques beneath the Mourners. And take these - you look like someone who bleeds often.']],
        then: (G, A) => { A.take('moonflower', 3); A.give('verse2'); A.give('draught', 2); A.journal('flowers', 'Mirna gave me the second half of the verse, and two draughts.', 'done'); A.journal('mourners', 'I have the second half of the sexton\'s verse from Mirna.'); A.xp(80); } },
      sell('draught', 15, 'Mirna'),
      teach('herblore', 2, 'Mirna', 'Do not swallow it whole like a goat. Chew, hold it under the tongue, then swallow. There - twice the good from every root.', 'You would not know a root from a rat tail yet. Live a little longer first.'),
    ],
  },

  // ------------------------------------------------------------ the crows
  sentry: {
    name: 'Crow sentry', look: 'bandit', actor: 'sentry',
    greet: [['Crow sentry', 'That is far enough. This is the Crow\'s Roost. Turn around - or tell me why Varga should care that you exist.']],
    topics: [
      { id: 'varga', label: 'I want to speak with Varga.', once: true,
        say: [['Crow sentry', 'Your funeral. He is by the fire. Keep your hands where I can see them.']] },
    ],
  },
  varga: {
    name: 'Varga', look: 'varga', actor: 'varga',
    greet: [['Varga', 'A drowned rat walks into my camp on its own legs. I am almost impressed. Speak.']],
    topics: [
      { id: 'iron', label: 'You took the smith\'s iron.', once: true, cond: (G) => G.q.crate && !G.inv.crate && G.q.crate.state !== 'done',
        say: [['Varga', 'Took. Found. Liberated. It is mine now. Fifty gold makes it yours.'],
          ['Varga', 'Or we settle it the old way: you and me, steel, and my crows keep their beaks out of it.']],
        then: (G) => { G.f.crateAsked = 1; } },
      { id: 'pay', label: 'Fifty gold for the crate.', cond: (G) => G.f.crateAsked && !G.f.crateGot && G.inv.gold >= 50,
        say: [['Varga', 'Sold. Tell the smith her iron is safer with me than on that road.']],
        then: (G, A) => { A.take('gold', 50); A.give('crate'); G.f.crateGot = 1; A.journal('crate', 'I bought the crate back from Varga. Time to bring it to Hedda.'); } },
      { id: 'duel', label: 'Steel, then. You and me.', cond: (G) => G.f.crateAsked && !G.f.crateGot && G.f.duel !== 'won', end: true,
        say: [['Varga', 'Hah! Stand back, crows. This one is mine.']],
        then: (G) => { G.f.duel = 'on'; } },
      { id: 'mournstead', label: 'What do you know of Mournstead?', once: true,
        say: [['Varga', 'That their good elder was a poor man once. Then the old knight\'s tomb was broken open, and Osric had gold for walls.'],
          ['Varga', 'Ask him where he got that pretty ring. We crows are thieves, but we never robbed the dead.']],
        then: (G, A) => { G.f.vargaHint = 1; if (G.q.bell) A.journal('bell', 'Varga claims Elder Osric paid for the palisade with gold from Sir Aldric\'s tomb - and wears the dead knight\'s ring.'); } },
      { id: 'key', label: 'That key on your belt. The sexton\'s.', once: true, cond: (G) => G.f.knowKey && !G.inv.key,
        say: (G) => (G.f.duel === 'won'
          ? [['Varga', 'The gravedigger\'s key? You earned it. Take the cursed thing - I have no wish to go where it leads.']]
          : [['Varga', 'Opens some hole behind the chapel. I have no wish to go where it leads. Forty gold.']]),
        then: (G, A) => { if (G.f.duel === 'won') { A.give('key'); A.journal('mourners', 'Varga gave me the sexton\'s key. It opens the hatch behind the chapel.'); } else G.f.keyPrice = 1; } },
      { id: 'buykey', label: 'Forty gold for the key.', cond: (G) => G.f.keyPrice && !G.inv.key && G.inv.gold >= 40,
        say: [['Varga', 'Pleasure. Do give the dead my regards.']],
        then: (G, A) => { A.take('gold', 40); A.give('key'); A.journal('mourners', 'I bought the sexton\'s key from Varga. It opens the hatch behind the chapel.'); } },
      { id: 'war', label: 'I will take what I want. All of it.', end: true, cond: (G) => G.f.duel !== 'won',
        say: [['Varga', 'Brave. Stupid, but brave. Crows! Dinner!']],
        then: (G) => { G.f.banditWar = 1; } },
    ],
  },

  // ------------------------------------------------------------ the dead
  wight: {
    name: 'Sir Aldric', actor: 'wight',
    greet: [['', 'The thing before the tomb lifts its head. Its voice is the voice of the bell.'], ['Sir Aldric', '...RETURN... WHAT WAS... TAKEN.']],
    topics: [
      { id: 'what', label: 'What was taken?', once: true,
        say: [['Sir Aldric', 'THE RING OF MY OATH. I SWORE TO WATCH THE FEN... UNTIL IT IS RETURNED, I CANNOT STOP WATCHING.'],
          ['Sir Aldric', 'THE THIEF WEARS IT STILL. BEHIND YOUR WALLS. BRING THE RING... OR BE BONE.']],
        then: (G, A) => { G.f.wightSpoke = 1; A.journal('bell', 'The wight is Sir Aldric, a knight sworn to watch the fen. His oath-ring was stolen from his tomb, and the thief wears it in Mournstead. If I bring the ring, he may rest. Or I could simply destroy him.'); } },
      { id: 'give', label: '[Give him the oath-ring.]', cond: (G) => G.inv.ring > 0, end: true,
        say: [['', 'The dead knight closes his fist around the ring. Far above, for the first time in forty years, the bell hangs silent.'],
          ['Sir Aldric', '...MY WATCH... IS ENDED. TAKE MY BLESSING, NAMELESS ONE. AND MY THANKS.']],
        then: (G, A) => { A.take('ring'); G.f.wight = 'rest'; A.learn('oath', 0); A.journal('bell', 'I returned the oath-ring. Sir Aldric rests at last, and the bell is silent. I should tell Osric.'); A.xp(250); } },
      { id: 'fight', label: 'I came to end you.', end: true,
        say: [['Sir Aldric', 'THEN COME. I HAVE NOT SLEPT IN FORTY YEARS.']],
        then: (G) => { G.f.wightWar = 1; } },
    ],
  },

  woman: { name: 'Villager', look: 'woman', tx: 38, ty: 52,
    greet: [['Villager', 'You are the one the sea gave back? Stay near the fire tonight. Do not look toward the fen when it tolls.']], topics: [] },
  man: { name: 'Villager', look: 'man', tx: 49, ty: 51,
    greet: [['Villager', 'My brother went to silence that bell. He came back last week. Walking. We had to bar the gate against him.']], topics: [] },
};
