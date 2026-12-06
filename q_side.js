// SIDE QUESTS, merchants and teachers. Nothing in this file is needed to finish the story;
// most of it makes the story easier, and some of it changes how a chapter of the main quest can be solved.
import { PL } from './world.js';
import { NPCS, CHESTS, EXTRA, ONKILL, WATCH, HLOCK, HLOOT, quest, npc, say, greet, thing, item, sells, teaches, trains, works, since, before, during } from './story.js';
import { inside } from './q_main.js';
import { cellar } from './q_fac.js';

quest('iron', 'Iron for the Smith');
quest('pot', 'Something for the Pot');
quest('wall', 'The Gap in the Wall');
quest('toni', 'The Sexton\'s Boy');
quest('loom', 'Thread for the Loom');
quest('roots', 'The Root-Wife\'s Price');
quest('hermit', 'The Man Who Left');
quest('greymaw', 'Bounty: Greymaw');
quest('landsknecht', 'Bounty: The Frozen Landsknecht');
quest('mourners', 'The Four Mourners');
quest('lakewife', 'The Lake-Wife');
quest('agnes', 'The Widow on the Tanners\' Row');
quest('books', 'What the Ledger Says');

// the Mourners in the abbey yard: light them as death takes them
export const STATUE_TEXT = {
  fool: 'THE FOOL. "I laughed in his face, and he took me first, for the joke of it."',
  king: 'THE KING. "I was second to no man living. Only the fool went before me."',
  knight: 'THE KNIGHT. "I rode out to avenge my king, and found Death waiting. I was the third."',
  maiden: 'THE MAIDEN. "I wept for all three. He came for me last, and he was gentle."',
};
export const BRAZIER_ORDER = ['fool', 'king', 'knight', 'maiden'];
WATCH.push({ id: 'mournersQ', when: (G, A) => A.region() === 'abbey' && A.dist(96, 108) < 3 && !G.f.cryptOpen, run: (G, A) => A.journal('mourners', 'The crypt under the abbey is shut by a puzzle: four statues in the yard, each with a brazier. "Light them as death takes them." Each plinth has words cut on it.') });

// what is in the chests that are not yours
Object.assign(HLOOT, { hall: { gold: 20 }, regula: { ingot: 2 }, vreni: { stew: 2 }, babette: { silk: 2 }, melk: { bone: 3, gold: 10 }, marei: { herb: 4, gland: 1 }, dorm: { draught: 2 }, library: { dust: 1, gold: 15 },
  susthall: { gold: 40, cheese: 2 }, knapphall: { steel: 1, bolt: 10 }, inn: { gold: 30, schnaps: 2 }, apoth: { elixir: 1, draught: 2 }, armoury: { ingot: 3 }, counting: { gold: 80 }, widow: { gold: 3 },
  cellar: { schnaps: 3, gold: 25 }, vogt: { gold: 120, steel: 2 }, elsbeth: { gold: 40 }, scribe: { gold: 20 }, farm: { cheese: 2, hide: 1 }, lowhut: { cheese: 2, pelt: 1 }, uphut: { schnaps: 1, cheese: 1 } });

// ================================================================= RUESTELI
npc('regula', { name: 'Regula', look: 'hedda', at: 'regula',
  greet: [['Regula', 'If it is a horseshoe, tomorrow. If it is a sword, why. If it is talk, I have a fire to mind.'], ['Regula', 'Regula. Smith. The only one west of the river, so be civil.']] });
say('regula',
  { id: 'iron', label: 'Could you teach me the forge?', cond: (G) => !G.p.craft.smith && !G.q.iron, say: [['Regula', 'I could. I am out of iron, though, and a forge without iron is a warm room.'],
    ['Regula', 'Four baskets of ore and two of charcoal. Ore shows grey-red in the rocks along the foot of the slopes. The Köhler burns charcoal south of the Bannwald road. Bring that, and I teach you for nothing. Or pay me thirty and I teach you now.']],
    then: (G, A) => A.journal('iron', 'Regula the smith will teach me smithing for four iron ore and two charcoal (or for 30 Batzen). Ore shows in rocks at the foot of the slopes; the charcoal burner south of the Bannwald road sells coal.') },
  { id: 'iron2', label: 'Four ore, two charcoal.', cond: (G, A) => G.q.iron && G.q.iron.state !== 'done' && !G.p.craft.smith && A.has('ore', 4) && A.has('coal', 2), say: [['Regula', 'Good. Now watch. No, not the hammer. Watch the colour. Straw, then cherry, then you hit it.'], ['Regula', '...Straw. Hm. Funny word, when I say it to you. Never mind.']],
    then: (G, A) => { A.take('ore', 4); A.take('coal', 2); A.trade('smith'); A.give('ingot', 1); A.xp(80); A.journal('iron', 'Regula taught me the beginnings of smithing. Past apprentice, she says, the Knappen at the mine keep the rest of the trade.', 'done'); } },
  { id: 'gear', label: 'What can a smith do for me?', once: true, say: [['Regula', 'Make what nobody sells. A falchion from three ingots. A spear from boar tusk. Arrows by the dozen.'], ['Regula', 'Steel is beyond me. That is Knappen work, and they do not give it away. When you have seen Kaltbruck, ask Ilse at the mine.']] },
  trains('smith', 30, 'Ingots, iron blades, arrows and bolts.'), teaches('heavy', 1),
  works('smith', 'I would use your anvil.', 'Regula', 'Mind the quench bucket. Koebi has been at it.'),
  sells('club', 12), sells('spear', 30), sells('shortsword', 42), sells('axe', 58, 1, (G) => since(G, 'herd')), sells('ironsword', 72, 1, (G) => since(G, 'town')), sells('kettle', 28, 1, (G) => since(G, 'herd')), sells('arrow', 6, 10), sells('ingot', 16));
greet('herd', 'regula', [['Regula', 'Frost on the anvil this morning. In thirty years I have never had to warm the anvil before the iron.']]);
greet('straw', 'regula', [['Regula', 'I heard what they call you at the gate. I have made things all my life. Some of them turned out better than I meant. Sit down.']]);
greet('vogt', 'regula', [['Regula', 'My iron held. I am going to be unbearable about it for a year.']]);
greet('thaw', 'regula', [['Regula', 'They want the bells melted into one. Forty-three bells. I told them it will be the ugliest bell in Christendom and I will be proud of it.']]);

npc('vreni', { name: 'Vreni', look: 'mirna', at: 'vreni',
  greet: [['Vreni', 'You are thin. Everybody who comes through that gate is thin. Sit. No. THERE.'], ['Vreni', 'Vreni. I feed this village. It has not thanked me since the year of the two harvests.']] });
say('vreni',
  { id: 'pot', label: 'Can I help with the pot?', cond: (G) => !G.q.pot, say: [['Vreni', 'With the cattle penned I cannot get to my garden and nobody will hunt. Three roots and a boar hide - the hide is for the stock, do not make that face.']],
    then: (G, A) => A.journal('pot', 'Vreni wants three roots and a boar hide for the village pot. Roots grow in the green places; boars root in the valley south and west of the village.') },
  { id: 'pot2', label: 'Three roots and a hide.', cond: (G, A) => G.q.pot && G.q.pot.state !== 'done' && A.has('herb', 3) && A.has('hide'), say: [['Vreni', 'That will stretch to Sunday. Here. Eat it hot or I will hear about it.']],
    then: (G, A) => { A.take('herb', 3); A.take('hide'); A.give('stew', 3); A.give('gold', 10); A.xp(70); A.journal('pot', 'Vreni\'s pot is full.', 'done'); } },
  { id: 'eat', label: 'I do not seem to get hungry.', cond: (G) => since(G, 'bells'), once: true, say: [['Vreni', 'I know what you are. I do not care what you are. You sit at my table and you eat, because that is what people do, and I say who is people in this kitchen.']] },
  sells('stew', 8), sells('cheese', 6), sells('herb', 4));
greet('high', 'vreni', [['Vreni', 'Forty cows inside the wall. I am cooking over a fire that smells of cow. Everything smells of cow. I have started to like it.']]);
greet('vogt', 'vreni', [['Vreni', 'I made soup at three in the morning for men with arrows in their hands. Nobody complained about the salt. First time ever.']]);

npc('babette', { name: 'Babette', look: 'marta', at: 'babette', walk: 'babette',
  greet: [['Babette', 'Oh! You are the one from the slide. I told Koebi you would have a kind face, and you have nearly got one.']] });
say('babette',
  { id: 'loom', label: 'You weave?', cond: (G) => !G.q.loom, say: [['Babette', 'When I have thread. The flax failed with the frost. But the Bannwald spiders spin a silk that takes dye like a dream. Four skeins? I would make you something.']],
    then: (G, A) => A.journal('loom', 'Babette the weaver wants four skeins of spider silk. The big spiders are in the deep of the Bannwald, east of the village.') },
  { id: 'loom2', label: 'Four skeins of spider silk.', cond: (G, A) => G.q.loom && G.q.loom.state !== 'done' && A.has('silk', 4), say: [['Babette', 'Oh, it is sticky. Oh, it is horrible. Oh, it is PERFECT.'], ['Babette', 'Here. Felted double, with a flap for the ears. And a little for your trouble.']],
    then: (G, A) => { A.take('silk', 4); A.give('cap'); A.give('gold', 22); A.xp(90); A.journal('loom', 'Babette made me a cap.', 'done'); } },
  { id: 'zilla', label: 'What do you make of the pedlar?', cond: (G) => since(G, 'herd'), once: true, say: [['Babette', 'Zilla? She bought two ells of my grey and paid in Kaltbruck silver. New silver, sharp at the edge. Pedlars pay in copper and excuses.']] });
npc('koebi', { name: 'Koebi', look: 'tobin', at: 'koebi', walk: 'koebi',
  greet: [['Koebi', 'I did not do it. ...Oh. You are not Wendel. Then I might have done it. What is it?']] });
say('koebi',
  { id: 'wall', label: 'There is a gap in the south wall.', cond: (G) => !G.q.wall && before(G, 'night'), say: [['Koebi', 'I KNOW. Two stakes rotted and the thorn grew in. I was going to. I have no timber, the wood-lot is outside the wall, and outside the wall is where the things are.'],
    ['Koebi', 'Bring me five lengths of ash and I will have it shut in an afternoon. I swear on... on something.']],
    then: (G, A) => A.journal('wall', 'Koebi will mend the gap in Ruesteli\'s south wall for five lengths of ash wood. Deadfall lies in the Bannwald and along its edge.') },
  { id: 'wall2', label: 'Five lengths of ash.', cond: (G, A) => G.q.wall && G.q.wall.state !== 'done' && A.has('wood', 5), say: [['Koebi', 'You actually... right. Right! Hold that. No, the other end.'], ['', 'By evening there are two new stakes in the south wall, and the thorn is on the bonfire.']],
    then: (G, A) => { A.take('wood', 5); G.f.wallMended = 1; A.give('gold', 15); A.xp(120); A.journal('wall', 'The south wall of Ruesteli is whole again.', 'done'); } });
greet('straw', 'koebi', (G) => (G.f.wallMended ? [['Koebi', 'They came at MY bit of wall and it HELD. I have told everyone. I am going to keep telling everyone.']] : [['Koebi', 'They came through the gap. My gap. Old Bärbel... I was going to mend it. I was going to.']]));
npc('gritli', { name: 'Gritli', look: 'ansa', at: 'gritli', walk: 'gritli',
  greet: [['Gritli', 'You are the snow person! Did it hurt? Are you a ghost? Wendel says you are not a ghost but Wendel is wrong about lots of things.']] });
say('gritli',
  { id: 'smell', label: 'What do you think I am?', once: true, say: [['Gritli', 'You smell like the hayloft. Not like a person who has BEEN in the hayloft. Like the hayloft.'], ['Gritli', 'It is a nice smell. I am not being rude.']] },
  { id: 'bells', label: 'Do you hear the bells at night?', cond: (G) => since(G, 'herd'), once: true, say: [['Gritli', 'Every night. I count them instead of sheep. There is one that is out of tune and I call him Fritz.']] });
greet('thaw', 'gritli', [['Gritli', 'Fritz is hanging in the square now. The out-of-tune one. I asked if I could keep him and they said no.']]);

npc('melk', { name: 'Melk', look: 'brann', at: 'melk',
  greet: [['Melk', 'Good day to you. I am the sexton. If you are well, I am pleased; if you are not, I am available.']] });
say('melk',
  { id: 'senn', label: 'What did your people say about the alp?', once: true, say: [['Melk', 'The old story? There was a Fair Alp once, where the Firn lies. Grass to the cow\'s belly. And a Senn so rich he paved his path with cheese and washed his doorstep in milk.'],
    ['Melk', 'His mother came up hungry and he sent her down cursed. That night the ice came, and it is still there, and so is he. On Saint Joder\'s Eve the old people would not go out, because that is the night the alp comes home.'], ['Melk', 'I always took it for a story about being kind to your mother.']] },
  { id: 'toni', label: 'Something is troubling you.', cond: (G) => since(G, 'herd') && !G.q.toni && !G.f.toniFound, say: [['Melk', 'My boy. Toni. He was herd-boy to Sepp and Kari, and he loved those cows. When the bells started he said he would find the lost heifers himself.'],
    ['Melk', 'He took the valley road east, two days ago. There is a wayside shrine deep in the Bannwald where the herd-boys shelter. If he had the sense I raised him with, he is there. I dig graves. I cannot go and look in one.']],
    then: (G, A) => A.journal('toni', 'Toni, the sexton\'s boy, went east into the Bannwald looking for lost heifers and has not come back. Melk thinks he would shelter at the wayside shrine, deep in the wood, south of the valley road.') },
  { id: 'toni2', label: 'Toni is home.', cond: (G) => G.f.toniFound && !G.f.toniPaid, say: [['Melk', 'I saw. I have been standing here pretending to oil this spade so nobody would see my face.'], ['Melk', 'I have no silver worth the name. But I dug this up on the old battlefield, years back, and it has only ever frightened me.']],
    then: (G, A) => { G.f.toniPaid = 1; A.give('kettle'); A.give('gold', 20); A.xp(150); A.journal('toni', 'Melk has his boy back.', 'done'); } },
  { id: 'field', label: 'The old battlefield?', once: true, say: [['Melk', 'South-west, past the hermit\'s wood. Two lords fought over this valley before my grandfather\'s time, and neither went home. They do not lie easy; at night they stand up.'],
    ['Melk', 'There is a notice on the board about their captain. I wrote it. I would sleep better.']] },
  teaches('steadfast', 2), teaches('lantern', 1), sells('bone', 6));
greet('vogt', 'melk', (G) => (G.f.stayGate && G.f.traitor === 'zilla' ? [['Melk', 'I had six graves dug ready. I have filled them in again, empty. Best day\'s work I ever wasted.']] : [['Melk', 'I had six graves dug ready. It was not enough. I am sorry. I should have dug with more faith in the worst.']]));
npc('toni', { name: 'Toni', look: 'pell', at: 'toni', place: (G) => (since(G, 'herd') && !G.f.toniFound ? [86, 79] : undefined),
  greet: (G) => (since(G, 'herd') && !G.f.toniFound ? [['Toni', 'Do not come closer! I have a stick! ...You are from the village. You are the snow one.'], ['Toni', 'I found the heifers. They are standing in the trees, all of them, not moving. With frost on. I do not want to talk about it.']] :
    [['Toni', 'I am the herd-boy. There is not much herd at the moment. I am the boy.']]) });
say('toni',
  { id: 'home', label: 'Your father wants you home.', cond: (G) => since(G, 'herd') && !G.f.toniFound, end: true, say: [['Toni', 'There are spiders. Big as dogs. I ran in here and they sat down to wait.'], ['You', 'They are not waiting any more. Stay behind me as far as the road, then run west.'], ['Toni', 'I can run. I am the fastest in Ruesteli. I am just not the bravest.']],
    then: (G, A) => { G.f.toniFound = 1; A.xp(100); A.journal('toni', 'I found Toni at the shrine and sent him home. Melk will want to know.'); A.repopulate(); } },
  { id: 'cows', label: 'Tell me about the herdsmen.', cond: (G) => !!G.f.toniFound || before(G, 'herd'), once: true, say: [['Toni', 'Sepp was the funny one. Kari was the quiet one. Wysel came over the pass this year and did not say where from.'],
    ['Toni', 'And they had a... they said it was a scarecrow. In the hut. They sat it at the table. Sepp called it his sweetheart. I did not like it. It looked at you.']] });
npc('jost', { name: 'Jost', look: 'wat', at: 'jost', still: true,
  greet: [['Jost', 'Hm? I was not asleep. I am the watch. The east watch. It is a thinking kind of watching.']] });
say('jost',
  { id: 'fight', label: 'You were a soldier?', once: true, say: [['Jost', 'Four years with the Vogt\'s levy. I can teach you to turn a blade and give one back in the same breath. I cannot teach you to want to. That goes first.']] },
  teaches('riposte', 2), teaches('secondwind', 2), teaches('packbane', 1));
greet('vogt', 'jost', (G) => (G.f.stayJost ? [['Jost', 'I shot eleven. I counted. I have not counted anything I did in ten years.']] : [['Jost', 'I was in the cellar. You know I was in the cellar. Everybody knows. Do not look at me.']]));

npc('zilla', { name: 'Zilla', look: 'ysra', at: 'zilla', still: true, place: (G) => (G.f.zillaGone || since(G, 'vogt') ? null : undefined),
  greet: [['Zilla', 'Needles, salt, ribbon, knives, news! All fresh except the news. Zilla, my dear. I sell what a village does not know it wants.'], ['Zilla', 'And I buy. Anything. I am not proud.']] });
say('zilla',
  { id: 'from', label: 'Where are you from?', once: true, say: [['Zilla', 'Everywhere, a little. Lately Kaltbruck. Before that, the road. You ask like a gatekeeper, dear. I already have one of those.']] },
  { id: 'wall', label: 'You keep looking at the wall.', cond: (G) => since(G, 'herd') && before(G, 'night'), once: true, say: [['Zilla', 'Do I? A pedlar likes to know where the doors are. And the things that are not doors but could be. Professional habit.']] },
  { id: 'grate', label: 'Is there another way into Kaltbruck?', cond: (G) => G.ch === 'herd' && !G.f.pass && !G.f.grate, say: [['Zilla', 'For forty Batzen there is a drain grate on the south wall that somebody forgot to lock. Somebody who looks a great deal like me.']] },
  { id: 'grate2', label: 'Forty Batzen for the grate.', cond: (G, A) => G.ch === 'herd' && !G.f.pass && !G.f.grate && G.f.t_zilla_grate && A.has('gold', 40), say: [['Zilla', 'South wall of the town, east of the middle. Follow the river round past the ford. Mind your head, and do not thank me in public.']],
    then: (G, A) => { A.take('gold', 40); G.f.grate = 1; A.journal('pass', 'The pedlar Zilla sold me a way into Kaltbruck: an unlocked drain grate in the town\'s south wall, reached by crossing the ford south of the Sust. She knows that town very well, for a pedlar.'); } },
  sells('herb', 4), sells('draught', 15), sells('knife', 14), sells('cap', 12), sells('leather', 48), sells('huntbow', 42), sells('arrow', 6, 10), sells('schnaps', 11), sells('coal', 3, 2), sells('stiletto', 36, 1, (G) => since(G, 'town')));

// ================================================================= THE WILD
npc('marei', { name: 'Marei', look: 'hag', at: 'marei', place: (G) => (during(G, 'bells', 'firn') ? [35, 77] : undefined),
  greet: [['Marei', 'You walk quiet. No heartbeat to give you away. ...I am teasing. Probably. Come in out of the wood.'], ['Marei', 'Marei. They call me root-wife when they want something and witch when they have got it.']] });
say('marei',
  { id: 'roots', label: 'Could you teach me to brew?', cond: (G) => !G.p.craft.alch && !G.q.roots, say: [['Marei', 'For two toad glands. Fresh. The Stillsee toads, south by the lake - they spit, so do not stand and admire them.'], ['Marei', 'Or for twenty-five Batzen, if you would rather not get your feet wet.']],
    then: (G, A) => A.journal('roots', 'Marei the root-wife will teach me brewing for two toad glands (the toads live on the Stillsee shore) or for 25 Batzen.') },
  { id: 'roots2', label: 'Two toad glands.', cond: (G, A) => G.q.roots && G.q.roots.state !== 'done' && !G.p.craft.alch && A.has('gland', 2), say: [['Marei', 'Still warm. Lovely. Now: three roots and patience make a poultice. Roots and a gland make a draught. Roots and impatience make soup.']],
    then: (G, A) => { A.take('gland', 2); A.trade('alch'); A.xp(80); A.journal('roots', 'Marei taught me the beginnings of brewing. The Ringers at the abbey keep the deeper recipes.', 'done'); } },
  { id: 'doll', label: 'What is a Tuntschi?', cond: (G) => since(G, 'straw'), once: true, say: [['Marei', 'A doll that lonely men make on the high alps, and feed, and take to bed, until it wakes. In the stories it always ends the same way: come autumn, the doll flays one of them and nails his skin to the roof.'],
    ['Marei', 'The stories are told by men. I have always wondered what the doll would say.']] },
  trains('alch', 25, 'Poultices and draughts from roots and glands.'), teaches('herblore', 1),
  works('alch', 'I would use your cauldron.', 'Marei', 'Stir sunwise. It does nothing, but I like it.'),
  sells('herb', 3), sells('poultice', 9), sells('draught', 13));
npc('kohler', { name: 'The Köhler', look: 'kohler', at: 'kohler', still: true, place: (G) => (since(G, 'bells') ? null : undefined),
  greet: [['The Köhler', 'Mind the kiln. Nine days burning and if she cracks I start again. Charcoal? I have charcoal. I have nothing but.']] });
say('kohler',
  { id: 'wood', label: 'You live out here alone?', once: true, say: [['The Köhler', 'Somebody must. A kiln wants watching day and night. Lately I have had company at night. They stand at the edge of the light and ring. They do not like the kiln.']] },
  sells('coal', 2, 2), sells('wood', 3, 2));
thing({ at: 'kohler', on: (G) => since(G, 'bells') && before(G, 'thaw'), spr: 'frozen', label: 'LOOK', text: 'The charcoal burner, standing by his kiln with the rake in his hands. The kiln has gone out. It must have gone out first.' });
npc('hermit', { name: 'The Hermit', look: 'hermit', at: 'hermit', still: true,
  greet: [['The Hermit', 'Ah. A visitor. I came out here forty years ago to get away from visitors. It has worked, on the whole.']] });
say('hermit',
  { id: 'ask', label: 'What do you know about the ice?', cond: (G) => !G.q.hermit, say: [['The Hermit', 'A great deal. I was a herdsman once, on the upper alp. I left. I will tell you why for a round of cheese and something to wash the telling down.']],
    then: (G, A) => A.journal('hermit', 'The hermit in the south-west wood was once a herdsman on the upper alp. He will talk for a cheese and a flask of schnaps. Vreni sells cheese; pedlars and innkeepers sell schnaps.') },
  { id: 'give', label: 'Cheese, and schnaps.', cond: (G, A) => G.q.hermit && G.q.hermit.state !== 'done' && A.has('cheese') && A.has('schnaps'), say: [['The Hermit', 'There were three of us. Long evenings. One of the others made a doll of straw, for company, and we fed it at table. A game.'],
    ['The Hermit', 'One night its head turned to follow me across the room. I walked down the mountain in the dark and never went up again. I do not know what became of the other two. I have never asked.'],
    ['The Hermit', 'I will tell you what I learned in forty years of listening to that ice: the bells are a call. You can learn not to answer.']],
    then: (G, A) => { A.take('cheese'); A.take('schnaps'); G.f.hermitTold = 1; A.xp(120); A.journal('hermit', 'The hermit fled the alp forty years ago because a straw doll turned its head to look at him. He can teach me not to answer the bells.', 'done'); } },
  teaches('belldeaf', 1, { need: (G) => !!G.f.hermitTold, needText: 'HE WANTS HIS CHEESE AND SCHNAPS FIRST' }), teaches('secondwind', 2));
greet('bells', 'hermit', [['The Hermit', '...It is you. Not the same one. But one. I ran from your grandmother, so to speak.'], ['The Hermit', 'I am too old to run again. Sit down. You may as well.']]);

// the board, and what is posted on it
thing({ at: 'board', label: 'READ THE BOARD', text: (G) => `BY ORDER OF THE AMMANN. FOR THE GREY WOLF CALLED GREYMAW, IN THE NORTH OF THE BANNWALD: SIXTY BATZEN.${since(G, 'herd') ? ' FOR THE DEAD CAPTAIN WHO WALKS THE OLD BATTLEFIELD BY NIGHT: EIGHTY BATZEN. - MELK, SEXTON.' : ''} PROOF TO THE AMMANN.`,
  use: (G, A) => { if (!G.q.greymaw && !G.dead.greymaw) A.journal('greymaw', 'Sixty Batzen for Greymaw, a great wolf that dens in the north of the Bannwald, near the river. Aloys pays.');
    if (since(G, 'herd') && !G.q.landsknecht && !G.dead.landsknecht) A.journal('landsknecht', 'Eighty Batzen for the frozen landsknecht who walks the old battlefield south-west of Ruesteli. He only stands up at night. Aloys pays.'); } });
say('aloys',
  { id: 'greymaw', label: 'Greymaw is dead.', cond: (G) => G.dead.greymaw && !G.f.paidGreymaw, say: [['Aloys', 'That brute took eleven sheep last winter. Sixty, as posted, and the thanks of everyone who owns a sheep.']], then: (G, A) => { G.f.paidGreymaw = 1; A.give('gold', 60); A.xp(120); A.journal('greymaw', 'Greymaw is dead and paid for.', 'done'); } },
  { id: 'lands', label: 'The battlefield\'s captain will not stand up again.', cond: (G) => G.dead.landsknecht && !G.f.paidLands, say: [['Aloys', 'Melk will sleep. So will I. Eighty.']], then: (G, A) => { G.f.paidLands = 1; A.give('gold', 80); A.xp(180); if (G.fac === 'ringers') A.rep('ringers', 1); A.journal('landsknecht', 'The frozen landsknecht is at rest, and paid for.', 'done'); } },
  { id: 'tell', label: 'Should the village know what I am?', cond: (G) => since(G, 'bells') && !G.f.toldVillage && !G.f.keptQuiet, say: [['Aloys', 'If you tell them, some will bar their doors to you. And the rest will know exactly who they are standing next to on the wall, which is worth something.'], ['Aloys', 'If you do not, it will come out anyway, at the worst moment, from the mouth of something with a bell on. Your choice. I will back either.']] },
  { id: 'tell2', label: 'Tell them.', cond: (G) => G.f.t_aloys_tell && !G.f.toldVillage && !G.f.keptQuiet, say: [['Aloys', 'Then I will ring the meeting bell. Stand next to me. Chin up. You have a better record in this village than half its council.']], then: (G, A) => { G.f.toldVillage = 1; A.xp(100); } },
  { id: 'tell3', label: 'Say nothing.', cond: (G) => G.f.t_aloys_tell && !G.f.toldVillage && !G.f.keptQuiet, say: [['Aloys', 'Then nothing is said. By me.']], then: (G) => { G.f.keptQuiet = 1; } });

// ================================================================= KALTBRUCK
const SUST = { balz: [119, 95], sabine: [124, 93], dietrich: [126, 97], hans: [117, 93], agnes: [123, 96], tschudi: [121, 97], niklaus: [158, 88] };
const flee = (id, home) => (G) => (since(G, 'vogt') && before(G, 'thaw') ? SUST[id] : home);
npc('balz', { name: 'Balz', look: 'corm', at: 'balz', place: (G) => (since(G, 'vogt') && before(G, 'thaw') ? SUST.balz : undefined),
  greet: [['Balz', 'Welcome to the Laden Mule! Best bed in the lower town, which is a low fence to clear. Balz. Sit, drink, pay, in any order.']] });
say('balz',
  { id: 'rumour', label: 'What is the talk?', say: (G) => (G.ch === 'town' ? [['Balz', 'The talk is that three callings are hiring and the Hochstadt is not listening. Ringers at the abbey, Knappen at the mine, Saumer at the Sust. Pick whichever suits your temper: pray, hit or haggle.']] :
    G.ch === 'high' ? [['Balz', 'The Vogt has stopped buying wine. Twenty years, a cask a week, and now nothing. A man who stops drinking has either found God or made a bargain.']] :
      during(G, 'straw', 'night') ? [['Balz', 'The pedlar woman, Zilla, who works the villages? She used to come out of the Hochstadt postern at dawn. Pedlars do not use the postern. Stewards use the postern.']] :
        [['Balz', 'The talk is we are alive, and the stone town is not. I never thought I would be grateful for a mule shed.']]) },
  { id: 'debt', label: 'The Sust says you owe thirty for wine.', cond: (G) => G.q.s_debts && !G.f.debtBalz, say: [['Balz', 'Thirty! For that Veltliner? It had been over the pass twice. ...Fine. Thirty. Or - hear me out - any Saumer sleeps and eats here free until Easter. Madlen\'s drovers eat like mules. She comes out ahead.']] },
  { id: 'debtA', label: 'Thirty Batzen. Now.', cond: (G) => G.f.t_balz_debt && !G.f.debtBalz, say: [['Balz', 'You have been taking lessons from her. Here. Count it; I would.']], then: (G, A) => { G.f.debtBalz = 'paid'; A.give('gold', 30); } },
  { id: 'debtB', label: 'Board for the Saumer till Easter. Done.', cond: (G) => G.f.t_balz_debt && !G.f.debtBalz, say: [['Balz', 'Ha! A packman with imagination. That goes for you too. Stew is on the house.']], then: (G, A) => { G.f.debtBalz = 'board'; A.give('stew', 2); } },
  sells('stew', 9), sells('cheese', 7), sells('schnaps', 10));
npc('sabine', { name: 'Sabine', look: 'bera', at: 'sabine', place: (G) => (since(G, 'vogt') && before(G, 'thaw') ? SUST.sabine : undefined),
  greet: [['Sabine', 'Do not touch the jars. Sabine, apothecary. I studied in Padua, which nobody here has heard of, so I tell them Zürich.']] });
say('sabine',
  { id: 'lake', label: 'Do you need anything fetched?', cond: (G) => !G.q.lakewife, say: [['Sabine', 'There is a thing on the islet in the Stillsee the fishermen call the Lake-Wife. They leave her bread. She has been taking fishermen instead.'],
    ['Sabine', 'I want her gone, and I want what she leaves. I can make an elixir of it that would stand a dead man up. The islet is reached from the west shore.']],
    then: (G, A) => A.journal('lakewife', 'Sabine the apothecary wants the Lake-Wife killed. She keeps the islet in the Stillsee, reached from the lake\'s west shore.') },
  { id: 'lake2', label: 'The Lake-Wife is dead.', cond: (G) => G.dead.lakewife && !G.f.paidLake, say: [['Sabine', 'And you brought the... oh, you clever creature. Give me a moment. ...There. Three, and they are the best work I have done this side of the Alps.']],
    then: (G, A) => { G.f.paidLake = 1; A.give('elixir', 3); A.give('gold', 50); A.xp(220); A.journal('lakewife', 'The Lake-Wife is dead. Sabine made elixirs of what she left.', 'done'); } },
  sells('draught', 13), sells('poultice', 9), sells('elixir', 36), sells('oil', 15), sells('barktonic', 18, 1, (G) => since(G, 'bells')), sells('herb', 4));
EXTRA.push(['nettle', 84, 128, 'lakewife', null, (G) => !!G.q.lakewife]);
npc('dietrich', { name: 'Dietrich', look: 'garrick', at: 'dietrich', place: (G) => (since(G, 'vogt') && before(G, 'thaw') ? SUST.dietrich : undefined),
  greet: [['Dietrich', 'Armourer to the Vogt\'s levy, when the Vogt pays. Dietrich. Look with your eyes; hands are for customers.']] });
say('dietrich',
  { id: 'debt', label: 'The Sust says you owe forty for Milanese wire.', cond: (G) => G.q.s_debts && !G.f.debtDiet, say: [['Dietrich', 'For RUSTED wire. Half the coil was red through. I told Tschudi and Tschudi wrote it in his book as "customer dissatisfied". I owe nothing.'], ['Dietrich', 'Ask him. He is in the counting house by the east wall. Ask him to his face.']],
    then: (G, A) => A.journal('s_debts', 'Dietrich says the wire the Sust sold him was rusted, and that Tschudi in the Saumer counting house (east side of the lower town) knows it.') },
  { id: 'debtA', label: 'Tschudi admits it. The debt is struck.', cond: (G) => G.f.tschudiAdmits && !G.f.debtDiet, say: [['Dietrich', 'He admits it? To a Saumer? ...You are an odd sort of collector. Come back when you want mail fitted. I will do it at cost.']], then: (G, A) => { G.f.debtDiet = 'struck'; A.xp(60); } },
  { id: 'debtB', label: 'Forty. Or I talk to your other creditors.', cond: (G) => G.f.t_dietrich_debt && !G.f.debtDiet, say: [['Dietrich', '...That is how it is. Take it. And take your custom to the Knappen.']], then: (G, A) => { G.f.debtDiet = 'paid'; G.f.dietSour = 1; A.give('gold', 40); } },
  sells('shortsword', 40), sells('ironsword', 68), sells('pike', 60), sells('katzbalger', 95, 1, (G) => since(G, 'high')), sells('waraxe', 110, 1, (G) => since(G, 'straw')), sells('leather', 44), sells('chain', 95), sells('kettle', 26), sells('ironhelm', 48, 1, (G) => since(G, 'high')), sells('crossbow', 72), sells('bolt', 8, 10));
npc('tschudi', { name: 'Tschudi', look: 'scribe', at: inside('counting'), still: true, place: (G) => (since(G, 'vogt') && before(G, 'thaw') ? SUST.tschudi : undefined),
  greet: [['Tschudi', 'Good day, good day. Tschudi, factor to the Sust. Mind the ledgers. Mind the ink. Mind the... yes. Thank you.']] });
say('tschudi',
  { id: 'wire', label: 'Dietrich says the wire was rusted.', cond: (G) => G.f.t_dietrich_debt && !G.f.tschudiAdmits && !G.f.debtDiet, say: [['Tschudi', 'It... may have travelled in a wet pannier. One coil. Possibly two. I did not like to trouble Madlen with it.'], ['Tschudi', 'Strike it. Strike it! I will write "spoiled in transit". Oh, she is going to look at me.']], then: (G) => { G.f.tschudiAdmits = 1; } },
  { id: 'trade', label: 'What does the counting house do?', once: true, say: [['Tschudi', 'We know what everything costs. It is the Saumer\'s only real weapon. That, and knowing who cannot pay.']] });
npc('agnes', { name: 'Agnes', look: 'edda', at: inside('widow'), still: true, place: (G) => (since(G, 'vogt') && before(G, 'thaw') ? SUST.agnes : undefined),
  greet: [['Agnes', 'If you are from the tanners about the rent, I have until Michaelmas. If you are not, come in and shut the door, the cold gets into the wool.']] });
say('agnes',
  { id: 'debt', label: 'The Sust says you owe twenty-five.', cond: (G) => G.q.s_debts && !G.f.debtAgnes, say: [['Agnes', 'My Peter\'s debt. He kept a cellar for them, round the corner, and drank some of what he kept. I have not got twenty-five Batzen. I have not got five.'], ['Agnes', 'I have this. It was my mother\'s. It is about the right weight.']] },
  { id: 'ring', label: '[Take the ring]', cond: (G) => G.f.t_agnes_debt && !G.f.debtAgnes, say: [['Agnes', 'There. Now it is done, and I can stop lying awake over it.'], ['', 'She does not look at you again.']], then: (G, A) => { G.f.debtAgnes = 'ring'; A.give('lovering'); } },
  { id: 'self', label: 'Keep it. I will put twenty-five in the box myself.', cond: (G, A) => G.f.t_agnes_debt && !G.f.debtAgnes && A.has('gold', 25), say: [['Agnes', 'Why would you... nobody does that. Nobody in this town has ever done that.'], ['Agnes', 'Sit down. You will have a bowl of something. I insist. It is all I can insist with.']], then: (G, A) => { A.take('gold', 25); G.f.debtAgnes = 'self'; G.f.agnesKind = 1; A.give('stew'); A.xp(80); } },
  { id: 'forgive', label: 'Keep it. I will tell Madlen the debt died with him.', cond: (G) => G.f.t_agnes_debt && !G.f.debtAgnes, say: [['Agnes', 'She will skin you. ...Thank you. I will remember it. I do not have much, but I have a long memory and I know that cellar.']], then: (G, A) => { G.f.debtAgnes = 'forgiven'; G.f.agnesKind = 1; A.xp(80); } },
  { id: 'silk', label: 'Can I do anything for you?', cond: (G) => !G.q.s_debts && !G.q.agnes && before(G, 'vogt'), say: [['Agnes', 'I spin for the tanners\' wives and I am out of fine thread. Three skeins of that Bannwald spider silk would keep me till winter. I cannot pay much.']],
    then: (G, A) => A.journal('agnes', 'The widow Agnes, on the Tanners\' Row in the south of Kaltbruck, needs three skeins of spider silk.') },
  { id: 'silk2', label: 'Three skeins of silk.', cond: (G, A) => G.q.agnes && G.q.agnes.state !== 'done' && A.has('silk', 3), say: [['Agnes', 'Oh, that is fine stuff. Here is what I have. And if you ever need a door in this town that is not on the Vogt\'s map, you come to me.']],
    then: (G, A) => { A.take('silk', 3); G.f.agnesKind = 1; A.give('gold', 12); A.xp(90); A.journal('agnes', 'Agnes has her thread. She hinted that she knows of a hidden door in Kaltbruck.', 'done'); } },
  { id: 'cellar', label: 'You said you knew a door.', cond: (G) => G.ch === 'vogt' && G.f.agnesKind && !G.f.inHoch2 && !G.inv.cellarkey, say: [['Agnes', 'Peter\'s cellar. Round the corner from my house, south-east corner. The Saumer ran wine up under the wall from there. I kept his key. Under the crate, there is a trap.']], then: (G, A) => cellar(G, A) });
npc('hans', { name: 'Lumpen-Hans', look: 'beggar', at: 'hans', still: true, place: (G) => (since(G, 'vogt') && before(G, 'thaw') ? SUST.hans : undefined),
  greet: [['Lumpen-Hans', 'A Batzen for an old soldier? No? A Batzen for a secret, then. I have better secrets than I ever had soldiering.']] });
say('hans',
  { id: 's1', label: 'A Batzen for a secret. [5]', cond: (G, A) => A.has('gold', 5) && !G.f.hans1, say: [['Lumpen-Hans', 'The Hochstadt gate opens to a guild writ. But the guild masters do not live in town. Abbey, mine, Sust. You will wear out boots before you wear out that gate.']], then: (G, A) => { A.take('gold', 5); G.f.hans1 = 1; } },
  { id: 's2', label: 'Another. [5]', cond: (G, A) => G.f.hans1 && !G.f.hans2 && A.has('gold', 5), say: [['Lumpen-Hans', 'There is a cellar on the Tanners\' Row with a lock worth more than the house. The widow\'s man kept it for the packmen. Wine goes in. Wine does not come out. Not by the door.']], then: (G, A) => { A.take('gold', 5); G.f.hans2 = 1; } },
  { id: 's3', label: 'Another. [5]', cond: (G, A) => G.f.hans2 && !G.f.hans3 && since(G, 'high') && A.has('gold', 5), say: [['Lumpen-Hans', 'I sleep by the river gate. The Vogt comes down at night and talks to the water. And the water rings back. I have stopped sleeping by the river gate.']], then: (G, A) => { A.take('gold', 5); G.f.hans3 = 1; } });
npc('niklaus', { name: 'Niklaus', look: 'scribe', at: 'niklaus', still: true,
  greet: [['Niklaus', 'The Chancery is closed to petitioners. ...You have a writ. Then the Chancery is merely reluctant. Niklaus, the Vogt\'s scribe.']] });
say('niklaus',
  { id: 'ledger', label: 'Can you read this ledger?', cond: (G, A) => A.has('ledger') && !G.f.ledgerRead, say: [['Niklaus', 'The Overseer\'s hand. Weights out, column by column... and every fifth entry marked "S.", carried "upward". Upward? There is nothing upward of the mine but ice.'],
    ['Niklaus', 'This is a tithe. One part in five. I have kept the Vogt\'s books eleven years and I do not know who "S." is. To whom does a Vogt pay tithe?'], ['Niklaus', '...I did not read this. You did not show it to me. Keep it very safe.']],
    then: (G, A) => { G.f.ledgerRead = 1; A.xp(150); A.journal('books', 'The Vogt\'s own scribe read the Overseer\'s ledger: one fifth of Kaltbruck\'s silver has been carried UP the mountain as a tithe to someone marked "S." The Vogt has been paying the Senn. I should keep the ledger.', 'done'); } },
  { id: 'vogt', label: 'What is the Vogt like to work for?', once: true, say: [['Niklaus', 'Exact. He once had me recount the granary because the total was a round number, and he distrusts round numbers.'], ['Niklaus', 'This past month he has had me draw up a list of the Hochstadt families. Only the Hochstadt. Sixty names. He will not say what for.']] });
greet('vogt', 'niklaus', (G) => (G.f.vogt ? [['Niklaus', 'Sixty names. I drew up the list of who would be spared and I did not ask. I will be asking myself for the rest of my life.']] : [['Niklaus', 'Do not go up there. ...No. Go up there. Somebody must.']]));
greet('vogt', 'balz', [['Balz', 'I got eleven out through the tannery. Eleven. I had forty in the taproom.'], ['Balz', 'Madlen opened the Sust to us without a word about money. I will never be able to overcharge a Saumer again. It is a tragedy.']]);
greet('vogt', 'sabine', [['Sabine', 'I saw them walk in through the river gate. In step. Somebody raised that gate from the inside, with the key. There is one key.']]);
greet('vogt', 'dietrich', [['Dietrich', 'Forty years of armour on my racks and they walked past it to take the people. They do not want things. I do not know how to fight something that does not want things.']]);
greet('vogt', 'hans', [['Lumpen-Hans', 'I told you. He talked to the water. Nobody listens to a beggar until the beggar is right.']]);
for (const id of ['balz', 'sabine', 'dietrich', 'hans', 'agnes', 'tschudi']) greet('thaw', id, [[NPCS[id].name, 'Home. The frost took the paint off every door in Kaltbruck. We are painting them all different colours. The Lady Elsbeth says we may.']]);
// the widow's house and the counting house are not open to everybody
HLOCK.counting = (G) => (G.fac === 'saumer' || G.q.s_debts || G.f.t_dietrich_debt || since(G, 'vogt') ? null : 'The Saumer counting house. A clerk looks through the grille, at your coat, and then at the bolt. "Sust business only."');
