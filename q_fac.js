// THE THREE CALLINGS. You may work for all of them; you may swear to one.
//   RINGERS  the abbey on the Stillsee: bells, brewing, and blows that tell on the dead. Skill: TOLL.
//   KNAPPEN  the miners above the Devil's Bridge: steel, harness, crossbows, powder. Skill: POWDER CHARGE.
//   SAUMER   the packmen at the Sust: leather, bows, long knives, money and ways round. Skill: SMOKE.
// Each has a trial (chapter two: it earns a town pass), an oath (chapter three), a first mission (it earns the writ),
// two side quests of its own, perks only its own may learn, and the upper ranks of one trade.
import { PL } from './world.js';
import { NPCS, CHESTS, EXTRA, ONKILL, WATCH, quest, npc, say, greet, thing, item, sells, teaches, masters, works, since, before, during, rankOf } from './story.js';
import { inside, keys } from './q_main.js';

quest('r_trial', 'Ringers: Flowers that Open at Night', { fac: 'ringers' });
quest('r_bell', 'Ringers: A Bell Recast', { fac: 'ringers' });
quest('r_lights', 'Ringers: Lights on the Water', { fac: 'ringers' });
quest('r_beat', 'Ringers: The Novice', { fac: 'ringers' });
quest('k_trial', 'Knappen: The Ore Road', { fac: 'knappen' });
quest('k_keg', 'Knappen: The Missing Keg', { fac: 'knappen' });
quest('k_ore', 'Knappen: Ore for the Stamps', { fac: 'knappen' });
quest('k_tower', 'Knappen: The Broken Tower', { fac: 'knappen' });
quest('s_trial', 'Saumer: The Lost Load', { fac: 'saumer' });
quest('s_debts', 'Saumer: Three Debts', { fac: 'saumer' });
quest('s_stash', 'Saumer: Poachers\' Tithe', { fac: 'saumer' });
quest('s_luzi', 'Saumer: Gian\'s Brother', { fac: 'saumer' });

item('saltload', { name: 'Mule load of salt', type: 'quest', icon: 'salt', desc: 'Two sealed panniers with the Sust\'s brand on them. Heavy. Somebody cut the mule out from under it.' });
item('bronze', { name: 'Bell bronze', type: 'quest', icon: 'bell', desc: 'Shards of the old watch-bell from the broken tower. Good metal, and it remembers being a bell.' });
item('stolenkeg', { name: 'Branded keg', type: 'quest', icon: 'powder', desc: 'Powder, with the crossed hammers of the Knappen burned into the lid. The toll-men had plans for it.' });
item('keg2', { name: 'Blasting keg', type: 'quest', icon: 'powder', desc: 'A small keg with a short fuse. Fridli says: wedge it under the hinge, light it, and do not look back to admire it.' });
item('furs', { name: 'Bale of poached furs', type: 'quest', icon: 'pelt', desc: 'Marten, fox, one lynx. None of it carries the Sust\'s lead seal, which is the Saumer\'s whole objection.' });
item('lovering', { name: 'Widow\'s ring', type: 'quest', icon: 'ring', desc: 'Thin gold, worn thinner. It is worth about what she owes.' });

const swear = (f, gear, weapon) => (G, A) => { A.join(f); A.give(gear); A.give(weapon); A.xp(150);
  A.journal('hoch', `I have sworn to ${{ ringers: 'the Ringers', knappen: 'the Knappen', saumer: 'the Saumer' }[f]}. Now I must earn their writ: my master has a task for me.`); };
const canSwear = (f) => (G) => since(G, 'town') && !G.fac && (G.rep[f] || 0) >= 1;
const noPass = (G) => G.ch === 'herd' && !G.f.pass;
const givePass = (G, A, f) => { if (!G.f.pass && !G.inv.pass) { A.give('pass'); A.journal('pass', `I have a pass, signed by ${f}. Kaltbruck gate is east along the valley road, over the river.`); } };
const writ = (G, A) => { A.give('writ'); G.f.writ = 1; A.rep(G.fac, 2); A.xp(250); A.journal('hoch', 'I have my calling\'s writ. The Hochstadt gate is at the north end of Kaltbruck\'s square.'); };

// ================================================================= THE RINGERS
say('ida',
  { id: 'who', label: 'Who are the Ringers?', once: true, say: [['Sister Ida', 'A bell is a prayer with a hammer in it. We ring, and the hail goes round the valley. We ring, and what should lie still lies still.'],
    ['Sister Ida', 'We brew, too. Brother Notker can make a salve out of anything, including, on one occasion, the Abbot\'s patience.'], ['Sister Ida', 'A Ringer hits harder against the dead than against the living. Lately that has become a practical skill.']] },
  { id: 'trial', label: 'I need a pass for Kaltbruck.', cond: (G) => noPass(G) && !G.q.r_trial, say: [['Sister Ida', 'And I need a salve that will hold frost-burn, for the farmers who keep arriving with black fingers. Notker says it wants moonflower.'],
    ['Sister Ida', 'They grow on the Stillsee shore, just south of our wall, and they open only after dark. Bring me two. Mind the lights on the water: they are not lanterns, and what carries them is not fishing.']],
    then: (G, A) => A.journal('r_trial', 'Sister Ida will sign a pass for two moonflowers. They grow at the edge of the Stillsee, south of the abbey, and can only be picked at night (rest at a fire until dark).') },
  { id: 'trial2', label: 'Two moonflowers.', cond: (G, A) => G.q.r_trial && G.q.r_trial.state !== 'done' && A.has('moonflower', 2), say: [['Sister Ida', 'Still open. You picked them by the stem, not the head. Somebody raised you properly.'], ['You', '...I do not think anybody raised me.'], ['Sister Ida', 'Then you managed it yourself, which is better.']],
    then: (G, A) => { A.take('moonflower', 2); A.rep('ringers', 1); A.xp(120); A.journal('r_trial', 'I brought Sister Ida her moonflowers.', 'done'); givePass(G, A, 'the Abbey of Saint Joder'); } },
  { id: 'swear', label: 'I would swear to the Ringers.', cond: canSwear('ringers'), say: [['Sister Ida', 'You would wear the cord? Then hear the whole of the rule: ring for the living. That is all of it. The rest is commentary and laundry.'],
    ['Sister Ida', 'Here is a habit, here is a hammer, here is a hand-bell. When you ring it, the dead will know you are there. That is rather the point.']], then: swear('ringers', 'habit', 'bellhammer') },
  { id: 'mission', label: 'What must I do for the writ?', cond: (G) => G.fac === 'ringers' && !G.f.writ && !G.q.r_bell, say: [['Sister Ida', 'Our second bell cracked on Tuesday, ringing against the frost. I want it recast before there is nothing left to ring.'],
    ['Sister Ida', 'Notker needs bell bronze: there is an old watch-bell lying in the broken tower across the river, north of the town, and the men squatting there have no use for it.'],
    ['Sister Ida', 'And two measures of Firn-silver for the voice. The Belled carry it in them. I do not ask how you will get it out.']],
    then: (G, A) => A.journal('r_bell', 'To earn the Ringers\' writ: bring Brother Notker the bell bronze from the broken tower (north of Kaltbruck, east of the Devil\'s Bridge; robbers camp there) and two pieces of Firn-silver, which the Belled carry.') },
  { id: 'elsnote', label: 'Is there a way into the Hochstadt?', cond: (G) => G.ch === 'vogt' && !G.f.inHoch2 && !G.inv.note && !G.f.gotNote,
    say: (G) => (G.fac === 'ringers' || (G.rep.ringers || 0) >= 3 ? [['Sister Ida', 'The Lady Elsbeth has confessed to me for eleven years. She keeps a servant by the postern, for exactly this sort of night.'], ['Sister Ida', 'I wrote her at dawn. This came back by pigeon. Hold it to the grille of the Hochstadt gate.']] :
      [['Sister Ida', 'There is a lady inside who would open for the abbey. But I will not spend her on someone the abbey does not know. The Saumer have a tunnel; the Knappen have powder. Ask them, or earn more of our trust.']]),
    then: (G, A) => { if (G.fac === 'ringers' || (G.rep.ringers || 0) >= 3) { G.f.gotNote = 1; A.give('note'); A.journal('vogt', 'Sister Ida gave me a note from Lady Elsbeth. If I show it at the Hochstadt gate, the postern will open.'); } } },
  sells('draught', 14), sells('poultice', 10), sells('herb', 4, 1));

npc('notker', { name: 'Brother Notker', look: 'monk', at: 'notker', still: true, place: (G) => (since(G, 'firn') && before(G, 'thaw') ? [106, 39] : undefined),
  greet: [['Brother Notker', 'Shh. ...No. Lost it. There was a note in the wind just then, a low one. It has been there all week. It is not weather.'], ['Brother Notker', 'Notker. Bell-founder, brewer, and the only man here who can read the founder\'s hand.']] });
say('notker',
  { id: 'bell', label: 'Bronze and Firn-silver.', cond: (G, A) => G.q.r_bell && G.q.r_bell.state !== 'done' && A.has('bronze') && A.has('saltiron', 2), say: [['Brother Notker', 'Oh, that is old metal. Hear it? Even the shards hum. And the silver... cold, cold. It will give her a voice like a knife.'],
    ['Brother Notker', 'Ida said to give you this when you came. Sealed this morning. She had more faith than I did.']],
    then: (G, A) => { A.take('bronze'); A.take('saltiron', 2); A.journal('r_bell', 'Notker has his bronze and silver. The second bell will ring again.', 'done'); writ(G, A); } },
  { id: 'lights', label: 'Have you other work?', cond: (G) => since(G, 'herd') && !G.q.r_lights, say: [['Brother Notker', 'The Irrlichter. The lights on the lake. When one goes out it leaves a pinch of dust, and with that dust I can make a bell-metal that the dead cannot bear to hear.'], ['Brother Notker', 'Four pinches. They come out at night on the Stillsee shore. Do not follow one. You go to it; you never follow it.']],
    then: (G, A) => A.journal('r_lights', 'Brother Notker wants four pinches of Irrlicht dust. The lights drift over the Stillsee shore at night.') },
  { id: 'lights2', label: 'Four pinches of Irrlicht dust.', cond: (G, A) => G.q.r_lights && G.q.r_lights.state !== 'done' && A.has('dust', 4), say: [['Brother Notker', 'Do not sneeze. Do NOT sneeze. ...There. Into the crucible.'], ['Brother Notker', 'Take the hatch key. If you are going to work for the abbey you should be able to visit its dead without solving a riddle first.']],
    then: (G, A) => { A.take('dust', 4); G.f.hatch = 1; A.rep('ringers', 1); A.give('gold', 35); A.xp(150); A.journal('r_lights', 'Notker has his dust. He gave me the key to the iron hatch behind the abbey: the ringers\' own way down to the crypt.', 'done'); } },
  { id: 'riddle', label: 'What are the four statues in the yard?', once: true, say: [['Brother Notker', 'The Mourners. The founder\'s puzzle-lock on the crypt. Light their braziers in the order death takes them and the door opens.'],
    ['Brother Notker', 'What order is that? Read what is cut on each plinth. Death is not polite, but he is consistent about who goes first.'], ['Brother Notker', 'Get it wrong and the graveyard objects. You will want a weapon in your hand before you start guessing.']] },
  { id: 'firn', label: 'What does the founder say about the ice?', cond: (G) => since(G, 'straw'), once: true, say: [['Brother Notker', '"In the year of the great cold the Schoenalp was covered, and its herdsman with it, living. I, Joder, sealed the mouth of the ice with a bell, and set a rule on this house to keep ringing."'],
    ['Brother Notker', '"For he cannot die who was cursed to keep his herd, and he will come down for a new one when the bells stop."'], ['Brother Notker', 'We never stopped. I have checked the ringing-book back three hundred years. He came anyway. Something changed that the founder did not write down.']] },
  { id: 'smithfavor', label: 'Can a Ringer learn the Knappen\'s steel?', cond: (G) => G.fac === 'ringers' && !G.f.fav_smith && since(G, 'town'), once: true, say: [['Brother Notker', 'Ilse at the mine owes me for a salve that saved her brother\'s hand. Tell her Notker says the account is open. She will teach you at a fair price.']], then: (G) => { G.f.fav_smith = 1; } },
  teaches('consecrate', 2, { fac: 'ringers' }), teaches('resonance', 3, { fac: 'ringers', rank: 2 }), teaches('vigil', 3, { fac: 'ringers', rank: 2 }), teaches('herblore', 1),
  masters('alch', 2, 90, { own: 'ringers', need: (G) => since(G, 'town'), needText: 'NOTKER TEACHES JOURNEYMEN ONCE YOU HAVE SEEN KALTBRUCK', line: 'Oils, schnaps and elixirs. Free to a Ringer; others pay for the wasted glassware.' }),
  masters('alch', 3, 220, { own: 'ringers', need: (G) => since(G, 'bells') && (G.fac !== 'ringers' || rankOf(G) >= 2), needText: 'FOR A RINGER OF RANK, OR ANYONE ONCE THE KEYS ARE SOUGHT', line: 'The ironbark tonic, and the rest of what the founder wrote down.' }),
  works('alch', 'I would use your cauldron.', 'Brother Notker', 'Mind the green jar. No, the other green jar.'),
  sells('elixir', 38, 1, (G) => since(G, 'high')), sells('oil', 16, 1, (G) => since(G, 'town')), sells('barktonic', 18, 1, (G) => since(G, 'bells')));

npc('beat', { name: 'Beat', look: 'novice', at: 'beat', walk: 'monk', place: (G) => (G.f.beatLost && !G.f.beatFound ? [226, 114] : (G.ch === 'night' || G.ch === 'vogt') && G.f.stayBell ? [40, 76] : undefined),
  greet: [['Beat', 'I am not supposed to talk to strangers. I am not supposed to talk at all before Vespers. I am very bad at it.'], ['Beat', 'Beat. I ring the small bell. They do not let me near the big one since the incident.']] });
say('beat',
  { id: 'incident', label: 'The incident?', once: true, say: [['Beat', 'I rang the storm-bell without the clapper in. To see. And something down in the crypt rang BACK.'], ['Beat', 'Brother Fintan has been dead sixty years and he is still holding the rope. Sister Ida says that is devotion. I say it is a reason to sleep in the kitchen.']] },
  { id: 'found', label: 'Beat. What are you doing down here?', cond: (G) => G.f.beatLost && !G.f.beatFound, end: true, say: [['Beat', 'I came down the hatch to ask Brother Fintan to make them stop. The bells. I thought, he is a ringer, he will know.'], ['Beat', 'He did not answer. And then the old ones stood up between me and the ladder. I have been reciting the psalter for two days. I got to a hundred and nineteen.'],
    ['You', 'The way is clear. Go up.'], ['Beat', 'I will ring for you. Whenever you want. I am not frightened of ringing any more, I have decided.']],
    then: (G, A) => { G.f.beatFound = 1; A.rep('ringers', 1); A.xp(180); A.journal('r_beat', 'I found Beat in the crypt, alive and on Psalm 119. He has gone back up to the abbey, and says he will ring for me whenever I ask.', 'done'); A.repopulate(); } });
say('ida',
  { id: 'beat', label: 'Where is your novice?', cond: (G) => since(G, 'high') && !G.q.r_beat, say: [['Sister Ida', 'Beat? He has not been at office since Sunday. The hatch behind the apse was open and I shut it. ...Oh. Oh, no.'], ['Sister Ida', 'He is fifteen and he thinks the dead can be reasoned with. Find him. Please.']],
    then: (G, A) => { G.f.beatLost = 1; G.f.hatch = 1; A.repopulate(); A.journal('r_beat', 'The novice Beat has gone down into the crypt under the abbey, through the iron hatch behind the church. Sister Ida has unlocked it for me.'); } });

// ================================================================= THE KNAPPEN
npc('steer', { name: 'The Steer', actor: true, hail: 60, hailIf: (G) => !G.f.toll, foe: (G) => !!(G.f.war_steer || G.f.war_bandit), provoked: (G, A) => { G.f.war_bandit = 1; A.toast('THE TOLL-MEN DRAW STEEL', '#c0392b'); },
  greet: [['The Steer', 'Devil\'s Bridge. Devil built it, the story goes, for the first soul to cross. I only want fifteen Batzen. I am the cheaper devil.'], ['The Steer', 'Ore carts pay more. The Knappen do not like it. The Knappen may come and discuss it with me any day they choose.']] });
say('steer',
  { id: 'pay', label: 'Fifteen Batzen.', cond: (G, A) => !G.f.toll && A.has('gold', 15), end: true, say: [['The Steer', 'Pleasure. Cross as often as you like. I remember faces. It is the secret of the trade.']], then: (G, A) => { A.take('gold', 15); G.f.toll = 1; } },
  { id: 'saumer', label: 'The Saumer cross free. Madlen\'s word.', cond: (G) => !G.f.toll && (G.fac === 'saumer' || G.f.tollWord), end: true, say: [['The Steer', 'Madlen. Hm. Madlen and I have an understanding, and the understanding is that I am afraid of her.'], ['The Steer', 'Cross.']], then: (G) => { G.f.toll = 1; } },
  { id: 'deal', label: 'Let the ore carts through. Forty Batzen, and no blood.', cond: (G, A) => G.q.k_trial && !G.f.oreRoad && A.has('gold', 40), say: [['The Steer', 'Forty now, and the Bergmeister saves four hundred a season. He should have thought of it himself.'], ['The Steer', 'Done. Tell Hartmann the Steer is a reasonable animal.']],
    then: (G, A) => { A.take('gold', 40); G.f.oreRoad = 'deal'; G.f.toll = 1; A.journal('k_trial', 'I bought the ore road open for forty Batzen. The Steer lives, and so do I. Hartmann should hear of it.'); } },
  { id: 'bows', label: 'Ruesteli needs bows on its wall tonight. Eighty Batzen.', cond: (G, A) => G.ch === 'night' && !G.f.stayBows && A.has('gold', 80), say: [['The Steer', 'Against the bell-men? ...They walked over my bridge last night without paying. Forty of them. I did not ask.'], ['The Steer', 'Three bows, till sunrise. Eighty. And if the village falls, we were never there.']],
    then: (G, A) => { A.take('gold', 80); G.f.stayBows = 'toll'; A.journal('night', 'BOWS: the Steer is sending three toll-men to shoot from Ruesteli\'s wall. Money well spent, probably.'); } },
  { id: 'threat', label: '[Attack] The bridge is not yours.', end: true, say: [['The Steer', 'Everybody says that once.']], then: (G) => { G.f.war_bandit = 1; G.f.war_steer = 1; } });
ONKILL.steer = (G, A) => { if (G.q.k_trial && !G.f.oreRoad) { G.f.oreRoad = 'blood'; A.journal('k_trial', 'The Steer is dead and the Devil\'s Bridge is free. Hartmann should hear of it.'); } };
CHESTS.push({ id: 'tchest', at: 'tchest', loot: { gold: 35, arrow: 10 }, guard: (G, A) => { if (!G.dead.steer && !G.f.war_bandit) { if (A.night()) return true; A.toast('"HANDS OFF THE STRONGBOX." - THE STEER', '#c0392b'); A.sfx('deny'); return false; } },
  then: (G, A) => { if (G.q.k_keg && !G.f.kegFound) { G.f.kegFound = 1; A.give('stolenkeg'); A.journal('k_keg', 'The Knappen\'s branded keg was in the toll-men\'s strongbox. Back to Hartmann.'); } } });

npc('hartmann', { name: 'Bergmeister Hartmann', look: 'master', at: 'hartmann', still: true, place: (G) => (G.ch === 'night' && G.f.stayBows === 'knappen' ? null : undefined),
  greet: [['Hartmann', 'Glück auf. You are on Knappen ground. We dig, we smelt, we do not talk more than the work needs.'], ['Hartmann', 'Hartmann. Bergmeister. If you have come to ask why the mine is shut: because I shut it.']] });
say('hartmann',
  { id: 'who', label: 'Who are the Knappen?', once: true, say: [['Hartmann', 'The brotherhood of the mine. Every man swears on the hammer and the iron. We make the only steel in the valley worth the name.'], ['Hartmann', 'A Knappe wears plate and carries a crossbow, and when the rock will not move he has powder. It is not subtle. Nothing underground is.']] },
  { id: 'trial', label: 'I need a pass for Kaltbruck.', cond: (G) => noPass(G) && !G.q.k_trial, say: [['Hartmann', 'Then do the Knappen a service. You crossed the Devil\'s Bridge to get here. So did my ore, at a third of its worth to that animal the Steer.'],
    ['Hartmann', 'Open the ore road. Kill him, buy him, frighten him. I have men for digging, not for that.']],
    then: (G, A) => A.journal('k_trial', 'Bergmeister Hartmann will sign a pass if I open the ore road over the Devil\'s Bridge. The Steer and his toll-men hold it: I can fight them, or come to terms.') },
  { id: 'trial2', label: 'The ore road is open.', cond: (G) => G.q.k_trial && G.q.k_trial.state !== 'done' && G.f.oreRoad, say: (G) => [['Hartmann', G.f.oreRoad === 'blood' ? 'Dead? Good. I will not pretend otherwise.' : 'You paid him. Hm. Cheaper than a funeral. I can respect arithmetic.'], ['Hartmann', 'The Knappen pay their debts the day they fall due.']],
    then: (G, A) => { A.rep('knappen', 1); A.give('gold', G.f.oreRoad === 'deal' ? 40 : 20); A.xp(120); A.journal('k_trial', 'Hartmann has his ore road.', 'done'); givePass(G, A, 'the Knappen of the silver mine'); } },
  { id: 'swear', label: 'I would swear to the Knappen.', cond: canSwear('knappen'), say: [['Hartmann', 'Hand on the hammer. Say: what I dig, I share. What falls, I lift. Who is under the rock is my brother.'], ['Hartmann', 'Good. Here is a coat that will stop a pick, a pick that will stop a man, and three charges. Throw them AWAY from you. We lose one apprentice a year to that.']], then: swear('knappen', 'knappcoat', 'pick') },
  { id: 'mission', label: 'What must I do for the writ?', cond: (G) => G.fac === 'knappen' && !G.f.writ && !G.q.k_keg, say: [['Hartmann', 'A keg of corned powder went missing off the last cart to cross the bridge. Branded. If it goes off in the wrong place the Vogt will hang a Knappe for it.'], ['Hartmann', 'The toll-men have a strongbox in their camp on this side of the river. Bring the keg home.']],
    then: (G, A) => A.journal('k_keg', 'To earn the Knappen\'s writ: recover the branded powder keg. Hartmann thinks it is in the toll-men\'s strongbox at the Devil\'s Bridge. They watch it by day.') },
  { id: 'mission2', label: 'Your keg.', cond: (G, A) => A.has('stolenkeg'), say: [['Hartmann', 'Lid still waxed. Then nobody has been clever with it. Fridli! One for the store.'], ['Hartmann', 'Your writ. You have earned the right to be patronised in the Hochstadt.']],
    then: (G, A) => { A.take('stolenkeg'); A.journal('k_keg', 'The keg is back in Fridli\'s store.', 'done'); writ(G, A); } },
  { id: 'ore', label: 'Have you other work?', cond: (G) => since(G, 'herd') && !G.q.k_ore, say: [['Hartmann', 'With the mine shut, the stamps are idle and the men are drinking. Surface ore will keep them honest. Eight baskets. It shows grey-red in the rock on the heights.']],
    then: (G, A) => A.journal('k_ore', 'Hartmann wants eight baskets of iron ore to keep the stamp mill working. Ore shows in the rock on the heights and around the camp.') },
  { id: 'ore2', label: 'Eight baskets of ore.', cond: (G, A) => G.q.k_ore && G.q.k_ore.state !== 'done' && A.has('ore', 8), say: [['Hartmann', 'Good red ore. The stamps will run tomorrow, and there will be fewer fights.']],
    then: (G, A) => { A.take('ore', 8); A.rep('knappen', 1); A.give('gold', 30); A.give('ingot', 2); A.xp(140); A.journal('k_ore', 'The stamp mill is running again.', 'done'); } },
  { id: 'tower', label: 'What about the men in the broken tower?', cond: (G) => since(G, 'town') && !G.q.k_tower, say: [['Hartmann', 'Deserters from the Vogt\'s levy. They watch my road and sell what they see to the Steer. I want them gone, and I want it said the Knappen did it.']],
    then: (G, A) => A.journal('k_tower', 'Hartmann wants the deserters cleared out of the broken tower, south of the camp on the road to the bridge.') },
  { id: 'tower2', label: 'The tower is empty.', cond: (G) => G.q.k_tower && G.q.k_tower.state !== 'done' && G.dead.tow1 && G.dead.tow2 && G.dead.tow3, say: [['Hartmann', 'Then the road is ours from the adit to the bridge. Good.'], ['Hartmann', 'If you ever need powder from Fridli and he makes difficulties, say Hartmann remembers the tower.']],
    then: (G, A) => { G.f.towerDone = 1; A.rep('knappen', 1); A.give('gold', 45); A.xp(160); A.journal('k_tower', 'The broken tower is cleared. Hartmann will remember it when I need something from the powder store.', 'done'); } },
  { id: 'mine', label: 'Why did you shut the mine?', cond: (G) => before(G, 'straw'), once: true, say: [['Hartmann', 'The deep gallery holed through into ice. Not seep-ice. Old ice, blue, with light in it. And the Overseer put his hand on it and said he could hear cattle.'],
    ['Hartmann', 'He would not come up. Eleven men would not come up. I timbered the adit and chalked a cross on it, and I will answer to the Vogt for his silver when the Vogt comes and digs it himself.']] },
  { id: 'bows', label: 'Ruesteli needs bows on its wall tonight.', cond: (G) => G.ch === 'night' && !G.f.stayBows, say: (G) => (G.fac === 'knappen' || (G.rep.knappen || 0) >= 2 ? [['Hartmann', 'A wall is a mine turned on its side. We know how to hold one. Three crossbows, and I am one of them.']] :
    [['Hartmann', 'For a village that has never bought a nail from us? And asked by a stranger? No. Earn it or ask your own people.']]),
    then: (G, A) => { if (G.fac === 'knappen' || (G.rep.knappen || 0) >= 2) { G.f.stayBows = 'knappen'; A.journal('night', 'BOWS: Hartmann is bringing three Knappen crossbows to Ruesteli\'s wall.'); } } },
  teaches('bulwark', 2, { fac: 'knappen' }), teaches('longfuse', 3, { fac: 'knappen', rank: 2 }), teaches('ironskin', 2), teaches('heavy', 1));
greet('straw', 'hartmann', [['Hartmann', 'You went down my mine and you came up. Eleven of mine did not. Whatever else is said of you in this camp, that will be said first.']]);
greet('vogt', 'hartmann', [['Hartmann', 'Kaltbruck took our silver for forty years and shut its gate on its own poor in one night. If you are going after the man who did it, the Knappen will hold your coat.']]);

npc('ilse', { name: 'Ilse', look: 'knappin', at: [169, 48], still: true,
  greet: [['Ilse', 'Mind the slag. Ilse. I run the smelt. If it is steel in this valley, it came through my hands or it is not steel.']] });
say('ilse',
  { id: 'orelore', label: 'How do you find so much ore?', cond: (G) => G.fac === 'knappen', once: true, say: [['Ilse', 'You are swinging at the rock. Do not swing at it. Read it. The vein tells you where it is going. ...Here, I will show you.']] },
  teaches('orelore', 1, { fac: 'knappen' }),
  masters('smith', 2, 90, { own: 'knappen', half: (G) => !!G.f.fav_smith, need: (G) => since(G, 'town'), needText: 'ILSE TAKES JOURNEYMEN ONCE YOU HAVE SEEN KALTBRUCK', line: 'Steel: how to make it, and what to make of it. Free to a Knappe; a fair price if Notker sent you; full price otherwise.' }),
  masters('smith', 3, 220, { own: 'knappen', half: (G) => !!G.f.fav_smith, need: (G) => since(G, 'bells') && (G.fac !== 'knappen' || rankOf(G) >= 2), needText: 'FOR A KNAPPE OF RANK, OR ANYONE ONCE THE KEYS ARE SOUGHT', line: 'The master-pieces. Three blades the Knappen do not sell.' }),
  works('smith', 'I would use your anvil.', 'Ilse', 'Hot end is the glowing one.'),
  sells('ingot', 14), sells('steel', 40, 1, (G) => since(G, 'town')), sells('coal', 3, 2), sells('bolt', 8, 10), sells('crossbow', 70, 1, (G) => since(G, 'town')), sells('pick', 55, 1, (G) => since(G, 'town')), sells('knappcoat', 90, 1, (G) => G.fac === 'knappen'), sells('greathelm', 60, 1, (G) => since(G, 'bells')));

npc('fridli', { name: 'Fridli', look: 'knappe', at: 'fridli', still: true,
  greet: [['Fridli', 'No flame past this post. No pipe, no lantern, no bright ideas. Fridli. Powder-master. I have all ten fingers, which in my trade is a reference.']] });
say('fridli',
  { id: 'key', main: true, label: 'I need a keg of powder for the ice.', cond: (G) => G.ch === 'bells' && !G.f.keyPowder, say: (G) => (G.fac === 'knappen' ? [['Fridli', 'The door in the Firn? Hartmann said you would ask. One keg, corned, dry. I packed it myself. Bring back the hoops.']] :
    G.f.towerDone ? [['Fridli', 'Hartmann remembers the tower. So do I: those swine shot my cousin\'s mule. One keg. No charge.']] :
      [['Fridli', 'Knappen powder, to a stranger, for a hole in a glacier. No. Unless Hartmann owes you - he mentioned the broken tower - or unless a hundred and twenty Batzen have changed my mind.']]),
    then: (G, A) => { if (G.fac === 'knappen' || G.f.towerDone) powder(G, A); else A.journal('keys', 'POWDER: Fridli will not give a stranger powder. Either I do Hartmann\'s work at the broken tower, or I pay 120 Batzen. His store has a chest, too, and he sleeps at night.'); } },
  { id: 'buy', main: true, label: 'A hundred and twenty Batzen.', cond: (G, A) => G.ch === 'bells' && !G.f.keyPowder && G.f.t_fridli_key && A.has('gold', 120), say: [['Fridli', 'My mind is changed. Carry it level.']], then: (G, A) => { A.take('gold', 120); powder(G, A); } },
  { id: 'gate', label: 'I need to open the Hochstadt gate.', cond: (G) => G.ch === 'vogt' && !G.f.inHoch2 && !G.inv.keg2, say: (G) => (G.fac === 'knappen' || (G.rep.knappen || 0) >= 3 ? [['Fridli', 'The Hochstadt? Where they bought our steel and shut us out to freeze? I have been saving a keg for a special occasion.'], ['Fridli', 'Under the hinge. Short fuse. Do not look back.']] :
    [['Fridli', 'That is a hanging matter and I do not know you well enough to hang with you. A hundred and fifty Batzen makes us acquainted.']]),
    then: (G, A) => { if (G.fac === 'knappen' || (G.rep.knappen || 0) >= 3) { A.give('keg2'); A.journal('vogt', 'Fridli gave me a blasting keg for the Hochstadt gate. It will be loud. The guards will not be friendly afterwards.'); } } },
  { id: 'gate2', label: 'A hundred and fifty Batzen.', cond: (G, A) => G.ch === 'vogt' && !G.f.inHoch2 && !G.inv.keg2 && G.f.t_fridli_gate && A.has('gold', 150), say: [['Fridli', 'Delighted to meet you. Under the hinge, short fuse.']], then: (G, A) => { A.take('gold', 150); A.give('keg2'); } });
function powder(G, A) { G.f.keyPowder = 1; A.give('keg'); A.xp(150); A.journal('keys', `I have the powder. Keys: ${keys(G)} of 3.`); }
// or take it, while he sleeps: the powder store's chest
CHESTS.push({ id: 'kegchest', at: inside('powder', -2, -4), on: (G) => G.ch === 'bells' && !G.f.keyPowder, loot: {}, guard: (G, A) => { if (!A.night()) { A.toast('"OI. HANDS." - FRIDLI', '#c0392b'); A.sfx('deny'); return false; } },
  then: (G, A) => { A.rep('knappen', -1); powder(G, A); A.toast('STOLEN FROM THE KNAPPEN', '#8a8294'); } });

// ================================================================= THE SAUMER
npc('madlen', { name: 'Madlen', look: 'saumerin', at: 'madlen', still: true, place: (G) => (G.ch === 'night' && G.f.stayBows === 'saumer' ? null : undefined),
  greet: [['Madlen', 'If you are buying, sit. If you are selling, sit further away. Madlen. I am Packmaster of this Sust and everything on four legs between here and Italy.'], ['Madlen', 'That is a Saumer\'s coat you have on. Luzi\'s. I would know my own stitching. You had better have a good story.']] });
say('madlen',
  { id: 'coat', label: 'I woke in it, under the avalanche.', once: true, say: [['Madlen', 'Under the big slide? Luzi died in April, under the little one. We never found him. And now his coat walks into my yard on a stranger in July.'], ['Madlen', 'I do not like stories with a hole in the middle. But you do not lie well enough to be lying. His brother Gian is in the yard. Be gentle; Gian is not.']] },
  { id: 'who', label: 'Who are the Saumer?', once: true, say: [['Madlen', 'Everything this valley eats that it did not grow came over the pass on a Saumer\'s mule. Salt, iron, wine, news.'], ['Madlen', 'We do not fight if we can walk round, and we can always walk round. A Saumer knows every path, every price, and where everybody\'s money is buried.']] },
  { id: 'trial', label: 'I need a pass for Kaltbruck.', cond: (G) => noPass(G) && !G.q.s_trial, say: [['Madlen', 'A pass is my name on paper. My name is worth a mule load of salt, as it happens, because that is what I am missing.'],
    ['Madlen', 'Two panniers, cut off a mule on the valley road west of here, in the Bannwald. Road-cutters. They will have a camp just off the road, they are too lazy to carry it far.'], ['Madlen', 'Bring my salt. I do not need their heads; I am not sentimental.']],
    then: (G, A) => A.journal('s_trial', 'Madlen will sign a pass if I bring back her stolen mule load of salt. Road-cutters took it on the valley road in the Bannwald, west of the Sust, and will be camped close to the road.') },
  { id: 'trial2', label: 'Your salt.', cond: (G, A) => A.has('saltload'), say: [['Madlen', 'Both panniers. Seals whole. You could have sold that in Kaltbruck for forty and told me the wolves ate it.'], ['You', 'It did not occur to me.'], ['Madlen', 'No. I can see that. It is going to make you either very poor or very useful.']],
    then: (G, A) => { A.take('saltload'); A.rep('saumer', 1); A.give('gold', 25); A.xp(120); G.f.tollWord = 1; A.journal('s_trial', 'Madlen has her salt. She also gave me her word for the Devil\'s Bridge: the toll-men will let me cross free.', 'done'); givePass(G, A, 'the Saumer of the Sust'); } },
  { id: 'swear', label: 'I would swear to the Saumer.', cond: canSwear('saumer'), say: [['Madlen', 'No hammer, no cord. We spit and shake. The load arrives; the price is the price; a Saumer never leaves a Saumer on the mountain.'],
    ['Madlen', 'There. A proper packcoat - give Gian back his brother\'s when you can bear to. A long knife. And smoke-pots: break one at your feet and be somewhere else.']], then: swear('saumer', 'packcoat', 'saumerknife') },
  { id: 'mission', label: 'What must I do for the writ?', cond: (G) => G.fac === 'saumer' && !G.f.writ && !G.q.s_debts, say: [['Madlen', 'Collect. Three in Kaltbruck owe the Sust, and Tschudi in our counting house is too polite to squeeze.'],
    ['Madlen', 'Balz at the Laden Mule, thirty for wine. Dietrich the armourer, forty for Milanese wire. The widow Agnes on the Tanners\' Row, twenty-five; her husband\'s debt, but a debt.'], ['Madlen', 'How you settle each is your affair. The book wants ninety-five Batzen or a reason I can read out to the other packmasters with a straight face.']],
    then: (G, A) => A.journal('s_debts', 'To earn the Saumer\'s writ: settle three debts in Kaltbruck. Balz the innkeeper (30), Dietrich the armourer (40), the widow Agnes on the Tanners\' Row in the south of the town (25). Madlen wants the money, or a reason she can defend.') },
  { id: 'mission2', label: 'The three debts are settled.', cond: (G) => G.q.s_debts && G.q.s_debts.state !== 'done' && G.f.debtBalz && G.f.debtDiet && G.f.debtAgnes,
    say: (G) => [['Madlen', `Balz: ${G.f.debtBalz === 'paid' ? 'paid' : 'a room and board for any Saumer till Easter. Worth more than thirty. Good'}. Dietrich: ${G.f.debtDiet === 'paid' ? 'paid, the old pirate' : 'the wire WAS rusted? Then that is Tschudi\'s head, not his. Struck off'}.`],
      ['Madlen', G.f.debtAgnes === 'ring' ? 'And the widow\'s ring. ...It is the right weight. Put it in the box. I will not say what I think; you did what the book asked.' : G.f.debtAgnes === 'self' ? 'And the widow paid in full? Agnes has not had twenty-five Batzen together since the funeral. ...I see. Keep that habit quiet or every beggar in Kaltbruck will find you.' : 'And the widow forgiven, on my authority, which you borrowed without asking. Hm. It is what I would have done. Do not tell Tschudi.'],
      ['Madlen', 'Your writ. Go and be received.']],
    then: (G, A) => { if (G.f.debtBalz === 'paid') A.take('gold', 30); if (G.f.debtDiet === 'paid') A.take('gold', 40); if (G.f.debtAgnes === 'ring') A.take('lovering'); A.journal('s_debts', 'The Sust\'s book is balanced.', 'done'); writ(G, A); } },
  { id: 'stash', label: 'Have you other work?', cond: (G) => since(G, 'herd') && !G.q.s_stash, say: [['Madlen', 'Poachers in the north of the Bannwald, selling fur past my seal. I do not mind the poaching. I mind the not paying.'], ['Madlen', 'They keep a stash in a clearing up there. Bring me the bale. If they object, they may take it up with the Sust.']],
    then: (G, A) => A.journal('s_stash', 'Madlen wants the poachers\' fur bale. Their stash is in a clearing in the north of the Bannwald, north-east of Ruesteli.') },
  { id: 'stash2', label: 'A bale of furs, no seal on it.', cond: (G, A) => A.has('furs'), say: [['Madlen', 'Lynx! In my valley, and I did not get a tenth. Sealed as of now.']],
    then: (G, A) => { A.take('furs'); A.rep('saumer', 1); A.give('gold', 50); A.xp(140); A.journal('s_stash', 'The furs carry the Sust\'s seal now.', 'done'); } },
  { id: 'bows', label: 'Ruesteli needs bows on its wall tonight.', cond: (G) => G.ch === 'night' && !G.f.stayBows, say: (G) => (G.fac === 'saumer' || (G.rep.saumer || 0) >= 2 ? [['Madlen', 'If Ruesteli falls there is nobody to sell cheese to and nobody to buy salt. I will bring two drovers and my own bow. This is commerce, not kindness. Tell no one.']] :
    [['Madlen', 'A Saumer walks round trouble. You are asking me to walk into it for a village that haggles over salt. Not for a stranger.']]),
    then: (G, A) => { if (G.fac === 'saumer' || (G.rep.saumer || 0) >= 2) { G.f.stayBows = 'saumer'; A.journal('night', 'BOWS: Madlen is bringing three Saumer bows to Ruesteli\'s wall.'); } } },
  { id: 'cellar', label: 'Is there a way into the Hochstadt?', cond: (G) => G.ch === 'vogt' && !G.f.inHoch2 && !G.inv.cellarkey, say: (G) => (G.fac === 'saumer' || (G.rep.saumer || 0) >= 3 ? [['Madlen', 'We have been carrying wine under that wall for thirty years. The Vogt drank it and never asked how it arrived.'], ['Madlen', 'A cellar on the Tanners\' Row, south-east corner of the lower town. Lift the trap under the crate. Here is the key.']] :
    [['Madlen', 'There is, and it is the most valuable secret the Sust owns. Sixty Batzen and it is yours too. Or ask the widow Agnes, if you were ever kind to her: she kept that cellar for us.']]),
    then: (G, A) => { if (G.fac === 'saumer' || (G.rep.saumer || 0) >= 3) cellar(G, A); } },
  { id: 'cellar2', label: 'Sixty Batzen for the secret.', cond: (G, A) => G.ch === 'vogt' && !G.f.inHoch2 && !G.inv.cellarkey && G.f.t_madlen_cellar && A.has('gold', 60), say: [['Madlen', 'A cellar on the Tanners\' Row, south-east corner. The trap is under the crate.']], then: (G, A) => { A.take('gold', 60); cellar(G, A); } },
  teaches('haggler', 2, { fac: 'saumer' }), teaches('lightfoot', 3, { fac: 'saumer', rank: 2 }), teaches('surefoot', 1),
  sells('packcoat', 80, 1, (G) => G.fac === 'saumer'), sells('saumerknife', 45, 1, (G) => since(G, 'town')), sells('cheese', 6), sells('schnaps', 10), sells('arrow', 6, 10));
export function cellar(G, A) { A.give('cellarkey'); A.journal('vogt', 'I have the key to the Saumer\'s cellar on the Tanners\' Row, in the south-east corner of the lower town. A tunnel runs from it up into the Hochstadt.'); }
greet('vogt', 'madlen', [['Madlen', 'Half of Kaltbruck is in my mule sheds. Balz is cooking for two hundred in a horse trough. I am charging nobody, and if you repeat that I will deny it.']]);
greet('straw', 'madlen', [['Madlen', 'The pass is shut. First time in my life, in summer. I have sixty mules eating money.']]);

npc('gian', { name: 'Gian', look: 'saumer', at: 'gian', walk: 'mule',
  greet: [['Gian', 'That coat.'], ['Gian', '...Madlen says you woke up in it and know nothing. I am going to believe her, slowly. Gian. Luzi was my brother.']] });
say('gian',
  { id: 'luzi', label: 'Tell me about Luzi.', once: true, say: [['Gian', 'Best mule-man on the pass. Went up in April with the first train, and the little slide took him by himself. Only him. As if it had been waiting.'],
    ['Gian', 'We dug for a week. Never found him. A man should have a grave. I would give a great deal to know where he lies.']], then: (G, A) => A.journal('s_luzi', 'Gian\'s brother Luzi died under an avalanche in April and was never found. I am wearing his coat. Gian would give a great deal to know where he lies.') },
  { id: 'luzi2', label: 'I know where your brother is.', cond: (G) => G.q.s_luzi && G.q.s_luzi.state !== 'done' && (G.f.strawKnown || G.f.sawFaces), say: (G) => [
    ['You', G.f.sawFaces ? 'He is in the ice, under the Firn, with all the others the Senn took. I saw his face.' : 'The herdsmen on the alp found him under the slide in spring. They took his coat for... for me. They buried him by the cairn above Ruesteli.'],
    ['Gian', '...'], ['Gian', 'So. So that is where.'], ['Gian', 'Keep the coat. He would have laughed himself sick at the whole thing. He always said the mountain had a sense of humour.']],
    then: (G, A) => { G.f.luziTold = 1; A.rep('saumer', 1); A.xp(200); A.journal('s_luzi', 'I told Gian the truth about his brother. He let me keep the coat.', 'done'); } },
  { id: 'key', main: true, label: 'I need the glacier line.', cond: (G) => G.ch === 'bells' && !G.f.keyRope, say: (G) => (G.fac === 'saumer' ? [['Gian', 'The long line? For the Firn? ...A Saumer never leaves a Saumer on the mountain. Take it. Salt is in the bag. Tie it to something that will not walk off.']] :
    G.f.luziTold ? [['Gian', 'You told me where my brother lies. Take the line. Salt is in the bag. Bring it back or do not: it is yours.']] :
      [['Gian', 'That is the Sust\'s only glacier line and you are not Saumer. A hundred Batzen. ...Or tell me what I want to know more than money. You are wearing it.']]),
    then: (G, A) => { if (G.fac === 'saumer' || G.f.luziTold) rope(G, A); else { if (!G.q.s_luzi) A.journal('s_luzi', 'Gian\'s brother Luzi died under an avalanche and was never found. I am wearing his coat. Gian wants to know where he lies.'); A.journal('keys', 'A LINE: Gian wants 100 Batzen for the glacier line - or the truth about where his brother Luzi lies.'); } } },
  { id: 'buy', main: true, label: 'A hundred Batzen.', cond: (G, A) => G.ch === 'bells' && !G.f.keyRope && G.f.t_gian_key && A.has('gold', 100), say: [['Gian', 'Hm. Salt is in the bag.']], then: (G, A) => { A.take('gold', 100); rope(G, A); } },
  teaches('quickdraw', 2, { fac: 'saumer' }), teaches('wolfstep', 1),
  masters('tanner', 2, 90, { own: 'saumer', need: (G) => since(G, 'town'), needText: 'GIAN TAKES JOURNEYMEN ONCE YOU HAVE SEEN KALTBRUCK', line: 'War bows and brigandines. Free to a Saumer; others pay for the spoiled hides.' }),
  masters('tanner', 3, 220, { own: 'saumer', need: (G) => since(G, 'bells') && (G.fac !== 'saumer' || rankOf(G) >= 2), needText: 'FOR A SAUMER OF RANK, OR ANYONE ONCE THE KEYS ARE SOUGHT', line: 'Scale harness, the way the Italians make it.' }),
  works('tanner', 'I would use your racks.', 'Gian', 'Fleshing knife is on the nail.'),
  sells('cured', 20), sells('huntbow', 40), sells('hornbow', 75, 1, (G) => since(G, 'town')), sells('leather', 45), sells('wolfhood', 30, 1, (G) => since(G, 'town')));
function rope(G, A) { G.f.keyRope = 1; A.give('rope'); A.xp(150); A.journal('keys', `I have the glacier line and the salt. Keys: ${keys(G)} of 3.`); }
WATCH.push({ id: 'sawFaces', when: (G, A) => A.zone() === 'firn' && A.dist(PL.faces[0], PL.faces[1]) < 4, run: (G) => { G.f.sawFaces = 1; } });

// the Saumer's trial: the road-cutters' camp, just off the valley road
CHESTS.push({ id: 'saltchest', at: [105, 83], loot: { gold: 12 }, on: (G) => !!G.q.s_trial, then: (G, A) => { A.give('saltload'); A.journal('s_trial', 'I have the two panniers of salt. Back to Madlen at the Sust.'); } });
CHESTS.push({ id: 'furchest', at: [71, 49], loot: { pelt: 2, arrow: 8 }, then: (G, A) => { if (G.q.s_stash) { A.give('furs'); A.journal('s_stash', 'I have the poachers\' bale. Back to Madlen.'); } else { G.f.fursEarly = 1; A.give('furs'); } } });
CHESTS.push({ id: 'bronzechest', at: [150, 62], loot: { gold: 20 }, then: (G, A) => { A.give('bronze'); if (G.q.r_bell) A.journal('r_bell', 'I have the bronze of the old watch-bell.'); } });
