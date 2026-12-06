// THE MAIN QUEST, chapter by chapter. Everything a player must do to reach the end is in this file.
// Side quests live in q_side.js, the three callings in q_fac.js, the eve of the siege in q_night.js.
import { PL, HOUSES } from './world.js';
import { NPCS, CHESTS, EXTRA, ONKILL, WATCH, GATE, HLOCK, quest, npc, say, greet, thing, item, since, before, during, rankOf } from './story.js';

export const inside = (id, dx = 0, dy = -3) => [HOUSES[id].in[0] + dx, HOUSES[id].in[1] + dy];
export const keys = (G) => (G.f.keyBell ? 1 : 0) + (G.f.keyPowder ? 1 : 0) + (G.f.keyRope ? 1 : 0);
const hurt = (G, n) => { G.p.hp = Math.max(1, G.p.hp - n); };

// ---------------------------------------------------------------- the main line, as the journal names it
quest('wake', 'Out of the Snow', { main: true });
quest('alp', 'The Silent Alp', { main: true });
quest('pass', 'A Pass for Kaltbruck', { main: true });
quest('hoch', 'The Second Wall', { main: true });
quest('silver', 'The Vogt\'s Silver', { main: true });
quest('third', 'The Third Bunk', { main: true });
quest('keys', 'Three Keys', { main: true });
quest('night', 'The Long Night', { main: true });
quest('vogt', 'The Price of the Hochstadt', { main: true });
quest('firn', 'Under the Ice', { main: true });

item('herdbell', { name: 'Herdsman\'s bell', type: 'quest', icon: 'bell', desc: 'A cow-bell from the post on the lower alp. It is colder than the air. Sometimes it sounds when nothing has moved it.' });
item('pass', { name: 'Town pass', type: 'quest', icon: 'pass', desc: 'A stamped slip that says somebody in this valley will answer for you. Kaltbruck opens its gate to it.' });
item('writ', { name: 'Guild writ', type: 'quest', icon: 'pass', desc: 'Your calling\'s seal in red wax. It says you are sworn, and may be received in the Hochstadt.' });
item('ledger', { name: 'The Overseer\'s ledger', type: 'quest', icon: 'scroll', desc: 'Silver weighed out of the mine, column by column. One column in five is marked "S." and was carried up the mountain, not down.' });
item('wyselbell', { name: 'Wysel\'s tally stick', type: 'quest', icon: 'straw', desc: 'Notches for the cattle, the cheeses, the days. On the last face, cut small: THREE MEN. ONE DOLL.' });
item('clapper', { name: 'Storm-bell clapper', type: 'quest', icon: 'bell', desc: 'Iron, long as a forearm, worn bright where it struck. A bell to wake the ice.' });
item('keg', { name: 'Powder keg', type: 'quest', icon: 'powder', desc: 'Black powder, corned and dry, the lid waxed shut. Powder to break the ice.' });
item('rope', { name: 'Glacier line and salt', type: 'quest', icon: 'rope', desc: 'Forty fathoms of packman\'s line and a bag of blessed road salt. A way to come back.' });
item('letter', { name: 'Sealed letter', type: 'quest', icon: 'scroll', desc: '"The south gap, the night of Saint Joder. The lower town the same hour. He has given his word the Hochstadt will be passed over. - K."' });
item('cellarkey', { name: 'Cellar key', type: 'quest', icon: 'key', desc: 'For a cellar off the Tanners\' Row. The Saumer never paid the Vogt\'s gate-toll on anything they could carry underground.' });
item('note', { name: 'Elsbeth\'s note', type: 'quest', icon: 'scroll', desc: '"Open the postern to the bearer. On my head. - E. v. H."' });

// ================================================================= CHAPTER ONE: THE AVALANCHE
thing({ at: 'cairn', label: 'LOOK', text: 'A pack frame, split down the middle. A mule\'s hoof, sticking out of the snow like a signpost. The coat you are wearing has a name sewn into the collar: LUZI. You say it aloud. It does not feel like yours.',
  use: (G, A) => { if (!G.q.wake) A.journal('wake', 'I woke in the debris of an avalanche, in a packman\'s coat with the name LUZI in the collar. I remember snow and nothing else. There is smoke from a village down in the valley.'); } });
CHESTS.push({ id: 'strongbox', at: 'strongbox', loot: { gold: 8, herb: 2, cheese: 1 } });
WATCH.push({ id: 'wake', when: (G) => !G.q.wake && G.ch === 'slide', run: (G, A) => A.journal('wake', 'I dug myself out of an avalanche. No mule, no load, no name. Below me a village is smoking its chimneys: I should get down to it. There is a hunter\'s fire on the way.') });

npc('urs', { name: 'Urs', look: 'poacher', at: 'urs', hail: 46, hailIf: (G) => G.ch === 'slide',
  greet: [['Urs', 'Stand still. ...No. You are warm. Mostly.'], ['Urs', 'You came out from under the slide? Nobody comes out from under the slide. Sit by the fire before you fall in it.'],
    ['Urs', 'That is Ruesteli down there. They have shut the gate since the cattle came home alone. Wendel will want a reason to open it.']] });
say('urs',
  { id: 'gate', label: 'How do I get into the village?', once: true, say: [['Urs', 'Four ways, and you will not like any of them.'],
    ['Urs', 'One: bring Wendel three wolf pelts for the common store. A stranger who feeds the village is half a villager.'], ['Urs', 'Two: twenty Batzen in his hand. He calls it the gate-penny.'],
    ['Urs', 'Three: my word. I give it to people who can kill a boar. Bring me a tusk and I will walk you to the gate myself.'], ['Urs', 'Four: there is a place on the south wall where the thorn has grown through the stakes. It will cost you some skin. I did not tell you.']],
    then: (G, A) => A.journal('wake', 'Urs the hunter says Ruesteli opens its gate for: three wolf pelts, or twenty Batzen, or his word (he wants a boar tusk first). And there is a thorn-grown gap in the south wall.') },
  { id: 'tusk', label: 'Here is a boar tusk.', cond: (G, A) => !G.f.ursWord && !G.f.entered && A.has('tusk'), say: [['Urs', 'Hm. Clean. You did not just find it. Keep it; Regula forges with them.'], ['Urs', 'Tell Wendel that Urs says you are worth the soup.']],
    then: (G, A) => { G.f.ursWord = 1; A.xp(40); A.journal('wake', 'Urs will vouch for me at the gate.'); } },
  { id: 'slide', label: 'What happened up there?', once: true, say: [['Urs', 'The pass let go in one piece. I heard it from here. A pack train was on it: four mules and a Saumer called Luzi.'],
    ['Urs', '...That is his coat. You are not him. He had a beard you could lose a marten in.'], ['You', 'I do not know who I am.'], ['Urs', 'Then you are the only honest one in the valley.']] },
  { id: 'cold', label: 'Why is the gate shut?', once: true, say: [['Urs', 'Three days ago the herd came down from the lower alp by itself. Forty head. Not a bell on one of them.'],
    ['Urs', 'Cattle do not take their own bells off. And Sepp and Kari did not come down behind them.'], ['Urs', 'I have hunted this slope thirty years. I will not go up there after dark now. Draw your own map from that.']] });

npc('wendel', { name: 'Wendel', look: 'garrick', at: [28, 75], still: true, hail: 40, hailIf: (G) => !G.f.entered,
  greet: [['Wendel', 'That is far enough. Gate is shut by order of the Ammann.'], ['Wendel', 'We have had forty cows come home with no herdsmen and no bells. I am not letting in what I cannot name.']] });
say('wendel',
  { id: 'pelts', label: 'Three wolf pelts, for the common store.', cond: (G, A) => !G.f.entered && A.has('pelt', 3), end: true, say: [['Wendel', 'Winter pelts in summer. Thick, too. The cold is early for them as well.'], ['Wendel', 'In you come. Wipe your feet on the idea of causing trouble.']],
    then: (G, A) => { A.take('pelt', 3); enter(G, A, 'I paid my way into Ruesteli with three wolf pelts.'); } },
  { id: 'penny', label: 'Twenty Batzen. The gate-penny.', cond: (G, A) => !G.f.entered && A.has('gold', 20), end: true, say: [['Wendel', 'It is not a bribe if it goes in the box. ...Most of it goes in the box.'], ['Wendel', 'In you come.']],
    then: (G, A) => { A.take('gold', 20); enter(G, A, 'I paid the gate-penny at Ruesteli.'); } },
  { id: 'word', label: 'Urs says I am worth the soup.', cond: (G) => !G.f.entered && G.f.ursWord, end: true, say: [['Wendel', 'Urs said that? Urs has not said nine words together since his wife died.'], ['Wendel', 'In you come, then. The Ammann will want to look at you.']],
    then: (G, A) => enter(G, A, 'Urs vouched for me, and Wendel opened the gate of Ruesteli.') },
  { id: 'how', label: 'What would open it?', cond: (G) => !G.f.entered, say: [['Wendel', 'Something for the village: three wolf pelts would do. Or the gate-penny, twenty Batzen. Or the word of somebody I know.'], ['Wendel', 'Urs has a fire up the path. He knows everybody, and likes none of us.']] },
  { id: 'thorn', label: 'I came through the wall.', cond: (G) => G.f.sneaked && !G.f.wendelKnows, say: [['Wendel', 'You came through the... Of course you did. Koebi has been promising to mend that gap since Easter.'], ['Wendel', 'Well. You are in, and you have not eaten anybody. Go and see the Ammann.']], then: (G) => { G.f.wendelKnows = 1; } },
  { id: 'watch', label: 'Quiet watch?', cond: (G) => G.f.entered && before(G, 'night'), say: (G) => (since(G, 'herd') ? [['Wendel', 'I count the bells at night now. Up on the alp. There were six on Monday. Last night I stopped at thirty.']] :
    [['Wendel', 'Quiet. That is the trouble. You should hear cow-bells off that slope all summer. Listen. Nothing.']]) });
function enter(G, A, text) { G.f.entered = 1; A.xp(60); A.journal('wake', text + ' The Ammann, Aloys, keeps the hall at the top of the square.', 'done'); }
GATE.breach = (G) => !!G.f.breachOpen && !G.f.wallMended;
thing({ at: [42, 83], on: (G) => !G.f.breachOpen && !G.f.wallMended, label: 'FORCE THE THORNS', text: 'Blackthorn, grown through a gap where two stakes have rotted. You go through it shoulder first. It takes its price.',
  use: (G, A) => { hurt(G, 10); G.f.breachOpen = 1; G.f.sneaked = 1; A.tp(42, 81, -Math.PI / 2); if (!G.f.entered) enter(G, A, 'I got into Ruesteli through a gap in the south wall. Nobody stopped me. That should worry them.'); } });

npc('aloys', { name: 'Aloys', look: 'osric', at: 'aloys',
  greet: [['Aloys', 'So you are what Wendel let in. Aloys. I am Ammann here, which means I am blamed for the weather.'], ['Aloys', 'You came down from the slide. Then you have walked the high path more recently than any of us dares to.']] });
say('aloys',
  { id: 'alp', main: true, label: 'What is wrong on the alp?', cond: (G) => !G.q.alp, say: [['Aloys', 'Two men of ours summer the cattle on the lower alp. Sepp and Kari. Three days ago the cattle came home without them.'],
    ['Aloys', 'I asked for someone to go up. Every man in Ruesteli discovered a bad knee.'], ['Aloys', 'You have no knee here. No field, no wife, no winter store. Go up to the hut and tell me what you find, and you will have a roof in this village and silver besides.'],
    ['Aloys', 'The path leaves the north road above Urs\'s fire. Take this. Vreni cooks as if she were angry at the pot.']],
    then: (G, A) => { A.give('stew', 2); A.journal('alp', 'Aloys, the Ammann of Ruesteli, wants to know why his two herdsmen have not come down from the lower alp. The hut is north of the village, up the path above the hunter\'s fire.'); } },
  { id: 'found', main: true, label: 'I found them.', cond: (G) => G.f.sawHut && !G.f.bellBrought && !G.inv.herdbell, say: [['Aloys', 'Frozen. At the table. In July.'], ['Aloys', '...And the bell? Their lead-bell hangs on the post by the hut. If it is still there, bring it. I want to see it is only a bell.']] },
  { id: 'bell', main: true, label: 'This was on the post.', cond: (G, A) => A.has('herdbell') && !G.f.bellBrought, end: true,
    say: [['Aloys', 'Give it... Mother of God, it is cold. It burns.'], ['You', 'They were frozen at their table, with the stove lit. And when I took the bell, things came out of the snow. Men. With bells on.'],
      ['Aloys', '...My grandmother had a word for that. We laughed at her.'], ['Aloys', 'Put it on the table. Wendel, bar the gate. You: there is a bed in the loft. You have earned it. We will talk when it is light.']],
    then: (G, A) => { A.take('herdbell'); G.f.bellBrought = 1; A.give('gold', 30); A.xp(200); A.journal('alp', 'The herdsmen are dead, frozen at their own table in high summer. I brought their bell down to the Ammann. Things with bells at their throats followed me part of the way.', 'done'); } },
  { id: 'who', label: 'Tell me about Ruesteli.', once: true, say: [['Aloys', 'Forty hearths, one wall, no lord. We pay the Vogt of Kaltbruck his tenth and he leaves us to our cheese.'],
    ['Aloys', 'Regula has the forge. Vreni has the pot. Melk buries us. If you want to learn a trade, those are the trades.'], ['Aloys', 'And there is a pedlar by the south wall, Zilla. She came a week ago. She pays the gate-penny every morning without being asked, which is how I know she is not from here.']] });

// the lower alp hut: two dead men, and a third bunk
thing({ at: inside('lowhut', -1, -3), label: 'LOOK', on: (G) => before(G, 'thaw'), spr: 'frozen',
  text: 'Two men at the table, white with rime. Sepp has a spoon halfway to his mouth. The stove is still warm. Three bowls. You count the bunks along the wall: three. In the third the blanket is folded and there is straw on the floor, a great deal of straw, as if somebody had been stuffing a mattress.',
  use: (G, A) => { if (!G.f.sawHut) { G.f.sawHut = 1; A.xp(80); A.journal('alp', 'Sepp and Kari are dead in the hut, frozen where they sat, with the stove burning. There were three bowls on the table and three bunks. Their lead-bell hangs on a post outside: I should take it down to Aloys.'); } } });
thing({ at: inside('lowhut', 2, -3), label: 'LOOK', on: (G) => before(G, 'thaw'), spr: 'frozen', text: 'Kari. His eyes are open. Whatever he was looking at was standing where you are standing.' });
thing({ at: [45, 47], label: (G) => (G.f.tookBell ? null : 'TAKE THE BELL'), r: 20,
  text: (G) => (G.q.alp ? 'It comes off the post too easily. It is so cold it sticks to your palm. Up the slope, in the white, something answers it. Then something else.' : 'A herdsman\'s lead-bell on a post. It is rimed white, in the sun. You leave it where it is.'),
  use: (G, A) => { if (!G.q.alp) return; G.f.tookBell = 1; A.give('herdbell'); A.spawn('drowned', 49, 43, { chase: true }); A.spawn('drowned', 41, 49, { chase: true }); if (G.p.lvl > 2) A.spawn('drowned', 47, 50, { chase: true });
    A.toast('THE BELLED', '#b8dcec'); A.journal('alp', 'I have the bell. The dead came out of the snow for it, with bells at their own throats. Back to Aloys. Running is allowed.'); } });

// ================================================================= CHAPTER TWO: THE HERD COMES DOWN
greet('herd', 'aloys', [['Aloys', 'It rang. In the night. Alone on my table, and I watched it. Then the whole alp rang back.'], ['Aloys', 'This is past what a village can carry. The Vogt in Kaltbruck has soldiers and a wall of stone.']]);
say('aloys',
  { id: 'pass', main: true, label: 'What do you want of me?', cond: (G) => G.ch === 'herd' && !G.q.pass, say: [['Aloys', 'Carry word to Kaltbruck. East along the valley road, through the Bannwald, over the river.'],
    ['Aloys', 'They will not let you in. Kaltbruck opens to a pass, and a pass comes from one of the three callings, for work done.'], ['Aloys', 'The Ringers have the abbey on the Stillsee, south through the wood. The Saumer have the Sust where the road meets the river. The Knappen have the mine, across the Devil\'s Bridge, if the toll-men let you over.'],
    ['Aloys', 'Any one of them will do. Each will try to keep you. Take what Regula can spare you first: the road is not what it was last week.']],
    then: (G, A) => { A.give('gold', 15); A.journal('pass', 'Aloys wants word carried to the Vogt in Kaltbruck, east along the valley road. The town opens only to a pass, and a pass is earned from one of the three callings: the Ringers at the abbey on the Stillsee (south of the Bannwald), the Saumer at the Sust (where the road meets the river), or the Knappen at the mine camp (north-east, over the Devil\'s Bridge).'); } });

npc('ruodi', { name: 'Sergeant Ruodi', look: 'guard', at: 'ruodi', still: true, hail: 44, hailIf: (G) => !G.f.pass && before(G, 'vogt'),
  place: (G) => (since(G, 'vogt') ? null : undefined),
  greet: [['Ruodi', 'Kaltbruck gate. State your calling, show your pass, or turn your face back the way it came.'], ['Ruodi', 'And before you start: yes, we heard about the frost. No, the Vogt is not receiving shepherds.']] });
say('ruodi',
  { id: 'none', main: true, label: 'I have no pass.', cond: (G) => !G.f.pass && !G.f.triedGate, say: [['Ruodi', 'Then you have no business. A pass comes from the abbey, the Sust or the mine. They sign for you, you come in. That is the whole of the law.'],
    ['Ruodi', '...Or sixty Batzen says I saw one. I have four children and the Vogt pays in promises.']],
    then: (G, A) => { G.f.triedGate = 1; A.journal('pass', 'The sergeant at Kaltbruck gate turned me back. A pass from the Ringers, the Saumer or the Knappen opens it. So would sixty Batzen in his hand.'); } },
  { id: 'bribe', label: 'Sixty Batzen. You saw a pass.', cond: (G, A) => !G.f.pass && G.f.triedGate && A.has('gold', 60), end: true, say: [['Ruodi', 'Clear as day. Lovely seal on it. Welcome to Kaltbruck. Do not make me regret my eyesight.']],
    then: (G, A) => { A.take('gold', 60); G.f.pass = 1; G.f.bribed = 1; A.journal('pass', 'I bought my way through Kaltbruck gate. No calling has signed for me: I will have to make my own friends inside.'); } },
  { id: 'show', main: true, label: 'Here is my pass.', cond: (G, A) => A.has('pass') && !G.f.passShown, end: true, say: [['Ruodi', 'Hm. That is a real one. You would be surprised.'], ['Ruodi', 'In you go. Keep to the lower town. The Hochstadt has its own gate and its own opinion of people like us.']],
    then: (G) => { G.f.passShown = 1; G.f.pass = 1; } },
  { id: 'news', label: 'How is the town?', cond: (G) => G.f.pass, say: (G) => (since(G, 'bells') ? [['Ruodi', 'The farms below the wall are empty. We let the people in and the Hochstadt sent down to ask who would be feeding them. Not "are they alive". Who is feeding them.']] :
    [['Ruodi', 'Full of people who think stone keeps out weather.']]) });
WATCH.push({ id: 'inTown', when: (G, A) => G.ch === 'herd' && A.region() === 'town', run: (G, A) => { G.f.inTown = 1; G.f.pass = 1; A.xp(150); A.journal('pass', 'I am inside Kaltbruck.', 'done'); } });

// ================================================================= CHAPTER THREE: KALTBRUCK
npc('hguard', { name: 'Gate-captain Wernli', look: 'guard', at: 'hguard', still: true, hail: 36, hailIf: (G) => during(G, 'town', 'town'),
  place: (G) => (since(G, 'vogt') ? null : undefined),
  greet: [['Wernli', 'This is the Hochstadt gate. Sworn guildsmen with a writ, and persons of quality. You do not look like either.']] });
say('hguard',
  { id: 'how', main: true, label: 'How does one get a writ?', cond: (G) => !G.f.writ, once: true, say: [['Wernli', 'Swear to a calling. Ringers, Knappen, Saumer, I do not care which. When your master thinks you are worth sealing wax, you get a writ.'], ['Wernli', 'Then you come back, and I am polite to you. It will be a new experience for us both.']],
    then: (G, A) => A.journal('hoch', 'The Vogt lives behind a second wall, in the Hochstadt. Its gate opens to a guild writ. I must swear to one of the three callings - at the abbey, the Sust or the mine camp - and earn their seal.') },
  { id: 'writ', main: true, label: 'My writ.', cond: (G, A) => A.has('writ') && !G.f.hoch, end: true, say: [['Wernli', 'So it is. ...Sir. Madam. Whatever you are under that coat.'], ['Wernli', 'The Vogt\'s hall is at the top, under the banners. Do not touch the fountain.']],
    then: (G, A) => { G.f.hoch = 1; A.journal('hoch', 'The Hochstadt gate is open to me.', 'done'); } });
WATCH.push({ id: 'inHoch', when: (G, A) => G.ch === 'town' && A.region() === 'hoch', run: (G, A) => { G.f.inHoch = 1; G.f.hoch = 1; A.xp(200); } });
WATCH.push({ id: 'needFac', when: (G) => G.ch === 'town' && !G.q.hoch, run: (G, A) => A.journal('hoch', 'The Vogt sits in the Hochstadt, the upper town, behind a second gate at the north end of the square. I should find out what opens it.') });

// ================================================================= CHAPTER FOUR: THE HOCHSTADT
npc('vogt', { name: 'Konrad von Hohenwang', look: 'vogt', at: inside('vogt', 0, -4), still: true,
  place: (G) => (G.dead.vogtB || G.f.vogtFight || since(G, 'firn') ? null : undefined),
  greet: [['The Vogt', 'So this is the one from under the avalanche. Come closer. Let me look at you.'], ['The Vogt', '...Remarkable. You may call me Vogt. I am told you have something to tell me about frost.']] });
say('vogt',
  { id: 'frost', main: true, label: 'The dead are walking down off the alp.', cond: (G) => G.ch === 'high' && !G.q.silver, say: [['The Vogt', 'Yes. With bells on. I have had it from four sources and each of them smelled of schnaps.'],
    ['The Vogt', 'I will tell you what concerns me. My silver mine has sent nothing down in nine days. The Knappen say the lower gallery broke through into ice, and something came out of the ice, and they will not go back.'],
    ['The Vogt', 'You are sworn and sealed, you are not afraid of the cold, and nobody will miss you. Go down. Find my Overseer. Bring me his ledger.'], ['The Vogt', 'Do that, and Ruesteli shall have twenty men for its wall. You have my word, and my word is the only coin that has never been debased in this valley.']],
    then: (G, A) => A.journal('silver', 'The Vogt of Kaltbruck cares about one thing: his silver mine has gone silent. If I go down, find the Overseer and bring back his ledger, he promises Ruesteli twenty soldiers. The mine mouth is at the Knappen camp, north-east over the Devil\'s Bridge.') },
  { id: 'ring', label: 'Your hands are cold, Vogt.', cond: (G) => G.ch === 'high', once: true, say: [['The Vogt', 'Old silver. A family piece. It never does warm on the skin.'], ['The Vogt', 'You notice things. That is a quality I pay for, when it is pointed in the right direction.']] });
HLOCK.vogt = (G) => (before(G, 'high') ? 'Two halberds cross in front of the door. "The Vogt receives sworn guildsmen, on business, by day."' : null);

thing({ at: [174, 41], label: 'GO DOWN INTO THE MINE', r: 24, use: (G, A) => {
  if (before(G, 'high')) return A.text('The Knappen have barred the adit with timbers and chalked a cross on them. From behind the timbers comes a draught so cold it hurts your teeth.');
  if (!G.q.silver) return A.text('The adit is barred, and you have been given no reason to unbar it.');
  A.sfx('open'); A.tp(PL.mineIn[0], PL.mineIn[1] - 1, -Math.PI / 2); } });
thing({ at: 'mineIn', flat: true, label: 'CLIMB OUT', use: (G, A) => { A.sfx('open'); A.tp(174, 43); if (G.dead.overseer && !G.f.mine) { G.f.mine = 1; } } });
thing({ at: 'breakin', label: 'LOOK', text: 'The gallery ends in a wall of blue ice where there should be rock. The miners\' picks are still standing in it. Behind the ice, far back, something like a meadow: green, and sunlit, and a long way down.' });
CHESTS.push({ id: 'mchest', at: 'mchest', loot: { saltiron: 4, gold: 40, bolt: 12 } });
npc('overseer', { name: 'The Overseer', actor: true, hail: 70, foe: (G) => !!G.f.met_overseer,
  greet: [['The Overseer', 'Shift is over. Shift is over. Nobody goes up. He counted us and nobody goes up.'], ['The Overseer', '...Oh. It is you. He said you would come down by yourself, in the end. He said: leave the door open for the little doll.'],
    ['The Overseer', 'Welcome home. Stand still. I am to put a bell on you.']] });
ONKILL.overseer = (G, A) => { A.give('ledger'); A.journal('silver', 'The Overseer was one of them: belled, frozen, and expecting me. He called me "the little doll". I have his ledger. One column in five of the Vogt\'s silver went UP the mountain. I should get out of this mine.'); };
WATCH.push({ id: 'mineOut', when: (G) => G.f.mine && G.ch === 'high', run: () => {} });

// ================================================================= CHAPTER FIVE: STRAW AND RAGS
greet('straw', 'aloys', (G) => [['Aloys', G.f.wallMended ? 'They came at the wall last night. A dozen. It held, where Koebi mended it. I owe that boy an apology and you a drink.' : 'They came through the south gap last night. Three of them. We lost old Bärbel and two cows before Wendel got them out with fire.'],
  ['Aloys', 'One of them stood outside the gate till dawn and said one word, over and over. "Doll."'], ['Aloys', 'Sepp and Kari kept a third man this summer. Wysel, from over the pass. If anyone knows what was done up there, it is him, and he was not in the lower hut. The upper hut is past the drift.']]);
WATCH.push({ id: 'third', when: (G) => G.ch === 'straw', run: (G, A) => { A.journal('silver', 'I am out of the mine. The Vogt will get his ledger when I understand what is in it. His scribe in the Chancery could read it for me.', 'done'); A.journal('third', 'The thing in the mine knew me. There were three bunks in the herdsmen\'s hut and two dead men. The snowdrift that blocked the upper path has blown clear: the upper alp hut is north of the lower one. Aloys may know more.'); } });
npc('wysel', { name: 'Wysel', look: 'herd', at: inside('uphut', 1, -3), still: true, place: (G) => (G.ch === 'straw' && !G.f.strawKnown ? undefined : null),
  greet: [['Wysel', 'No. No, no. I buried you. I put you under the slide myself and I pulled the whole pass down on top of you.'], ['Wysel', '...You do not know. Look at you. You do not even know.']] });
say('wysel',
  { id: 'what', main: true, label: 'What am I?', say: [['Wysel', 'Long evenings, on the alp. Three men and no women. Sepp made her for a joke: straw, and rags, and a turnip for a face.'],
    ['Wysel', 'We sat her at the table. Fed her. Kari christened her with schnaps and Sepp took her to his bunk. You know the old story. Everybody knows the old story. You do not do it.'],
    ['Wysel', 'One night she asked for the salt.'], ['You', '...'], ['Wysel', 'In spring a packman died under the little slide. We gave her his coat, so she would look like people. She worked like three. She never felt the cold.'],
    ['Wysel', 'Then the bells started under the ice, and a voice in the stove said: SEND HER TO ME. I HAVE WAITED A HUNDRED YEARS FOR A THING THAT CANNOT FREEZE.'], ['Wysel', 'Sepp and Kari said no. You saw what "no" bought them. I ran. I sent you down the pass with the mules and I brought the mountain down on you.'],
    ['Wysel', 'It did not take. Straw floats.']],
    then: (G, A) => { G.f.strawKnown = 1; A.learn('straw', 0); A.give('wyselbell'); A.xp(300);
      A.journal('third', 'I am a Tuntschi. A doll of straw and rags that three bored herdsmen made, and fed, and woke. The coat is a dead packman\'s; so is the name in it. The thing under the ice asked for me by name, because I cannot freeze. I should go back down, and decide who to tell.', 'done'); } },
  { id: 'who', label: 'Who is under the ice?', cond: (G) => G.f.strawKnown, say: [['Wysel', 'The Senn. The herdsman of the Schoenalp. A hundred years back there was a fair alp where the Firn is now, the richest grass in the country.'],
    ['Wysel', 'He paved the path to his door with cheeses so his dairymaid would not wet her feet, and when his old mother came up hungry he gave her sour milk with dung stirred in it.'], ['Wysel', 'She cursed him going down. The ice came that night. He is still under it. He has been bringing his herd home ever since, and he has run out of cattle.']] },
  { id: 'go', label: 'Come down with me.', cond: (G) => G.f.strawKnown, end: true, say: [['Wysel', 'With you? ...No. My feet went black yesterday. I can hear my own bell already. Go on. Go and be somebody.'], ['', 'He turns his face to the wall. When you look back from the door, there is rime on his beard.']] });
WATCH.push({ id: 'leftAlp', when: (G, A) => G.ch === 'straw' && G.f.strawKnown && A.zone() === 'main' && A.dist(58, 26) > 34, run: (G) => { G.f.leftAlp = 1; } });

// ================================================================= CHAPTER SIX: THREE KEYS
npc('ida', { name: 'Sister Ida', look: 'sister', at: 'ida', still: true,
  place: (G) => (G.ch === 'vogt' || G.ch === 'night' ? [41, 78] : undefined),
  greet: [['Sister Ida', 'Peace on you, traveller, and keep your voice down: Brother Notker is listening to the weather.'], ['Sister Ida', 'This is the Abbey of Saint Joder. We ring the storms off the valley. We have rung every night this week and the storm has not moved.']] });
greet('bells', 'ida', [['Sister Ida', 'I know what you are. Do not look so stricken. I have known since you first walked into my yard: the abbey bell does not hum for the living, and it hummed for you.'],
  ['Sister Ida', 'You were made without sin by sinful men. That is more than most of us can say. Sit. There is work.']]);
say('ida',
  { id: 'keys', main: true, label: 'How do I reach him?', cond: (G) => G.ch === 'bells' && !G.q.keys, say: [['Sister Ida', 'The Firn has a door. North of the Bannwald, where the river comes out from under the ice. Our founder sealed it and wrote down how it opens.'],
    ['Sister Ida', 'A bell to wake it: our storm-bell, and it has no clapper. Brother Fintan took the clapper down to the crypt with him when he died, and he has not finished dying.'],
    ['Sister Ida', 'Powder to break it: the Knappen keep theirs behind Fridli and three locks.'], ['Sister Ida', 'And a line to come back by, with salt on it, or the ice closes behind you like a mouth. The Saumer rope the glacier for the Italian trade. Gian at the Sust has the only one long enough.'],
    ['Sister Ida', 'No calling will give its key to the other two for love. Use what you are owed, pay what you must, and steal what you cannot buy. I will absolve you in bulk.']],
    then: (G, A) => A.journal('keys', 'Sister Ida says the door in the Firn wants three things. A BELL: the storm-bell\'s clapper lies in the abbey crypt with dead Brother Fintan. POWDER: a keg from Fridli at the Knappen camp. A LINE: the glacier rope and salt, from Gian at the Sust. My own calling will help me with its key. The others will want something.') },
  { id: 'clapper', main: true, label: 'The clapper.', cond: (G, A) => A.has('clapper') && !G.f.keyBell, say: [['Sister Ida', 'He let you have it. Or you took it. No, do not tell me.'], ['Sister Ida', 'Notker will hang it tonight. The bell will be on the cart when you need it.']],
    then: (G, A) => { A.take('clapper'); G.f.keyBell = 1; A.xp(150); A.journal('keys', `The storm-bell has its clapper again. Keys: ${keys(G)} of 3.`); } },
  { id: 'ready', main: true, label: 'I have all three.', cond: (G) => G.ch === 'bells' && keys(G) === 3, end: true, say: [['Sister Ida', 'Bell, powder, line. Then tomorrow we go up to the ice.'], ['Sister Ida', '...No. Listen. Do you hear that?'],
    ['', 'Every bell in the abbey is humming, very softly, by itself.'], ['Sister Ida', 'Tomorrow is Saint Joder\'s Eve. He is not going to wait for you to come to him. He knows where you sleep.'], ['Sister Ida', 'Go to Ruesteli. Go now. I will bring the novice and whatever will burn.']],
    then: (G, A) => { G.f.nightCalled = 1; A.xp(200); A.journal('keys', 'I have the bell, the powder and the line. But the Senn is coming for Ruesteli first, tonight, because that is where I sleep.', 'done'); } });

// the crypt: where the clapper is
thing({ at: 'door', label: (G) => (G.f.cryptOpen ? 'GO DOWN' : 'LOOK'), r: 20, use: (G, A) => { if (!G.f.cryptOpen) return A.text('A door of grey stone with no handle and no keyhole. Carved over it: FOUR MOURN HERE. LIGHT THEM AS DEATH TAKES THEM. Four statues stand in the yard behind you, each with a cold brazier.');
  A.sfx('open'); A.tp(PL.cryptIn[0], PL.cryptIn[1] - 1, -Math.PI / 2); } });
thing({ at: 'hatch', label: (G) => (G.f.hatch || G.f.cryptOpen ? 'CLIMB DOWN' : 'LOOK'), r: 16, use: (G, A) => { if (!G.f.hatch && !G.f.cryptOpen) return A.text('An iron hatch behind the apse, padlocked. The ringers\' own way down to their dead. Brother Notker wears the key.');
  A.sfx('open'); A.tp(PL.cryptIn[0], PL.cryptIn[1] - 1, -Math.PI / 2); } });
thing({ at: 'cryptIn', flat: true, label: 'CLIMB OUT', use: (G, A) => { A.sfx('open'); A.tp(96, 109); } });
CHESTS.push({ id: 'cryptChest', at: 'cryptChest', loot: { gold: 60, dust: 3, elixir: 1 } });
npc('wight', { name: 'Brother Fintan', actor: true, foe: (G) => !!G.f.war_wight, immune: (G) => G.f.wight === 'sworn',
  greet: [['Brother Fintan', 'WHO COMES DOWN TO THE RINGERS WITH A LIGHT.'], ['Brother Fintan', 'I rang the great storm of my year. I rang until my heart stopped, and I did not let go of the rope. I HAVE NOT LET GO.']] });
say('wight',
  { id: 'ask', main: true, label: 'I need the clapper of the storm-bell.', cond: (G) => !G.f.wight, say: (G) => [['Brother Fintan', 'IT IS IN MY HAND. IT HAS BEEN IN MY HAND FOR SIXTY YEARS.'],
    ['Brother Fintan', G.fac === 'ringers' ? 'YOU WEAR THE CORD. THEN SWEAR AS I SWORE, AND TAKE IT AS A BROTHER TAKES IT.' : 'YOU ARE NOT OF THE CORD. SWEAR, AND I WILL KNOW IF YOU LIE. OR TAKE IT, IF YOUR ARM IS LONGER THAN MINE.']] },
  { id: 'swear', main: true, label: '"I will ring for the living, and not let go."', cond: (G) => G.f.t_wight_ask && !G.f.wight, end: true,
    say: (G) => (G.fac === 'ringers' || (G.rep.ringers || 0) >= 2 ? [['Brother Fintan', 'TRUE. I HEAR IT IN YOU. THERE IS NOTHING IN YOU TO LIE WITH.'], ['', 'The dead hand opens. The iron is warm.'], ['Brother Fintan', 'RING HIM DOWN. THEN COME AND TELL ME, SO I CAN LET GO.']] :
      [['Brother Fintan', 'WORDS. THE ABBEY DOES NOT KNOW YOUR NAME AND NEITHER DO I. THE CORD HAS NOT SPOKEN FOR YOU.'], ['Brother Fintan', 'COME BACK WITH THE RINGERS\' GOOD WORD. OR COME WITH A WEAPON.']]),
    then: (G, A) => { if (!(G.fac === 'ringers' || (G.rep.ringers || 0) >= 2)) { G.f.t_wight_swear = 0; return A.journal('keys', 'Brother Fintan will not take an oath from a stranger to the abbey. I need more standing with the Ringers (they have work at the abbey) - or I must fight him for the clapper.'); }
      G.f.wight = 'sworn'; A.give('clapper'); A.learn('oath', 0); A.xp(250); A.journal('keys', 'I swore Brother Fintan\'s oath in the crypt, and he gave me the clapper. Sister Ida is waiting for it.'); } },
  { id: 'take', label: '[Attack him]', cond: (G) => G.f.t_wight_ask && !G.f.wight, end: true, say: [['Brother Fintan', 'THEN PULL.']], then: (G, A) => { G.f.war_wight = 1; A.sfx('wail'); } },
  { id: 'done', label: 'It is finished. He is rung down.', cond: (G) => G.f.wight === 'sworn' && G.ch === 'thaw' && !G.f.crowned, end: true, say: [['Brother Fintan', 'THEN I MAY...'], ['', 'The rope slides out of his fingers. There is nobody holding it.']], then: (G, A) => A.vanish('wight') });
ONKILL.wight = (G, A) => { G.f.wight = 'slain'; A.give('clapper'); A.journal('keys', 'I cut the clapper out of Brother Fintan\'s hand. Sister Ida is waiting for it. She need not hear how.'); };

// ================================================================= CHAPTER EIGHT: THE PRICE OF THE HOCHSTADT
WATCH.push({ id: 'vogtQ', when: (G) => G.ch === 'vogt', run: (G, A) => A.journal('vogt', 'Ruesteli stood. Kaltbruck fell in the same hour: somebody raised the river gate from inside. The lower town is full of the Belled and the Hochstadt has shut its gate on its own people. The Vogt is in there. Ways in: the Saumer speak of a cellar off the Tanners\' Row; the Knappen would simply blow the gate; the Ringers have a friend inside, the Lady Elsbeth. The townsfolk who lived are at the Sust.') });
HLOCK.cellar = (G, A) => (A.has('cellarkey') ? null : 'A cellar door, banded with iron, with a lock better than the house deserves.');
thing({ at: inside('cellar', -2, -4), label: 'LIFT THE TRAP', spr: 'crate', on: (G) => since(G, 'town'), use: (G, A) => {
  if (G.ch !== 'vogt') return A.text('Under the crate, a trap door and a draught. The tunnel smells of wine and salt. This is not the day you need it.');
  A.text('A tunnel, dressed stone, tall enough for a man with a pack. It climbs. It comes up behind a wine rack in the Hochstadt, and nobody is watching the wine.', () => { A.tp(172, 90); intoHoch(G, A, 'I came up into the Hochstadt through the Saumer\'s cellar. Nobody saw me.'); }); } });
thing({ at: [164, 93], label: (G) => (G.ch === 'vogt' && !G.f.inHoch2 ? 'THE HOCHSTADT GATE' : null), r: 26, use: (G, A) => {
  if (A.has('note')) return A.text('You hold the note up to the grille. A long wait. Then the postern opens the width of one frightened servant. "Quickly. Quickly."', () => { A.take('note'); A.tp(164, 89, -Math.PI / 2); intoHoch(G, A, 'Lady Elsbeth\'s people let me through the postern.'); });
  if (A.has('keg2')) return A.text('You wedge the keg under the hinge, cut the fuse short, and walk away without looking back, the way Fridli showed you.', () => { A.take('keg2'); A.shake(12); A.sfx('stone'); G.f.war_guard = 1; G.f.gateBlown = 1; intoHoch(G, A, 'I blew the Hochstadt gate off its hinges. Its guards did not take it well.'); });
  A.text('Shut and barred. Lamps are lit behind it. Somebody on the wall-walk is playing a lute. From the lower town behind you comes the sound of bells.'); } });
function intoHoch(G, A, text) { G.f.inHoch2 = 1; A.xp(200); A.journal('vogt', text + ' The Vogt\'s hall is at the top of the Hochstadt.'); }
EXTRA.push(['guardsman', 160, 86, 'hg1', null, (G) => G.ch === 'vogt'], ['guardsman', 168, 86, 'hg2', null, (G) => G.ch === 'vogt'], ['guardsman', 163, 89, 'hg3', null, (G) => G.ch === 'vogt'], ['guardsman', 166, 89, 'hg4', null, (G) => G.ch === 'vogt']);
say('vogt',
  { id: 'accuse', main: true, label: 'You opened the river gate.', cond: (G) => G.ch === 'vogt', end: true,
    say: (G) => [['The Vogt', 'I closed a bargain. There is a difference, though I do not expect straw to grasp it.'], ['The Vogt', 'He was always going to take the valley. A hundred years he has been coming. I looked at what could be saved and I saved it: three streets, sixty families, the archive, the mint.'],
      ['The Vogt', 'One part in five of the silver, the lower town, and the village. For that he passes over the Hochstadt forever. I would sign it again.'],
      ...(G.inv.letter || G.inv.ledger ? [['You', G.inv.letter ? 'Your seal. Your hand. "The south gap, the night of Saint Joder."' : 'Your Overseer kept honest books. One column in five, carried up the mountain.'], ['', 'The two guards at the door look at the paper. Then at each other. Then they are not at the door any more.'],
        ['The Vogt', '...Sixty families, and not one of them worth the bread. Very well. I learned the sword before I learned to count.']] :
        [['You', 'They were your people.'], ['The Vogt', 'They were my tenants. Guards! This thing has no pass, no writ, and no soul. Burn it.']])],
    then: (G, A) => { if (G.inv.letter || G.inv.ledger) G.f.exposed = 1; else G.f.war_guard = 1; G.f.vogtFight = 1; const [x, y] = inside('vogt', 0, -4); A.vanish('vogt'); G.dead.vogt = 0; A.spawn('vogtB', x, y, { id: 'vogtB', chase: true });
      if (!G.f.exposed) { A.spawn('guardsman', x - 2, y + 2, { chase: true }); A.spawn('guardsman', x + 2, y + 2, { chase: true }); } } });
ONKILL.vogtB = (G, A) => { G.f.vogt = 1; G.f.war_guard = 0; A.xp(300);
  A.journal('vogt', 'Konrad von Hohenwang is dead on his own floor. He sold the lower town and Ruesteli to the Senn so that the Hochstadt would be passed over. Nothing is left between me and the ice. The door in the Firn is north of the Bannwald, where the river comes out from under the glacier.'); };
npc('elsbeth', { name: 'Lady Elsbeth', look: 'lady', at: 'elsbeth', still: true, place: (G) => (since(G, 'firn') ? [160, 103] : undefined),
  greet: [['Lady Elsbeth', 'You are the one the sergeants are whispering about. Good. I collect people my brother-in-law underestimates.'], ['Lady Elsbeth', 'Elsbeth von Hohenwang. This is the House of the Three Bells. The bells were my husband\'s. So was the house. So, I am told, was I.']] });
greet('vogt', 'elsbeth', (G) => (G.f.vogt ? [['Lady Elsbeth', 'It is done, then. I heard it from the stairs. I will not pretend to weep.'], ['Lady Elsbeth', 'I am opening the gate. Every door in the Hochstadt will take a family from below, or I will have it off its hinges. Go and finish this. Kaltbruck will be here when you come down.']] :
  [['Lady Elsbeth', 'He raised the river gate himself. I watched him go down with the key and come back whistling.'], ['Lady Elsbeth', 'He is in the hall. His guards do not know what he has done. If they knew, I do not think they would stand for him.']]));
say('elsbeth',
  { id: 'konrad', label: 'What do you make of the Vogt?', once: true, cond: (G) => before(G, 'vogt'), say: [['Lady Elsbeth', 'Konrad counts. It is all he does. He counted my dowry before he counted the mourners at his brother\'s grave.'],
    ['Lady Elsbeth', 'Lately he has been counting something else. He goes down to the river gate at night, alone, and stands there. And he has stopped complaining about the cold.']] });

// the door in the ice
thing({ at: [104, 37], label: (G) => (G.f.firnOpen ? null : 'THE DOOR IN THE ICE'), r: 26, use: (G, A) => {
  if (before(G, 'vogt') || !G.f.vogt) return A.text(keys(G) === 3 && since(G, 'vogt') ? 'Not yet. There is a man in the Hochstadt with a great deal to answer for, and you will not leave him at your back.' : 'A wall of old ice across the gorge where the river comes out, blue as a vein. Somebody carved a cross in it a very long time ago, and under the cross: A BELL TO WAKE. FIRE TO BREAK. A LINE TO COME BACK BY.');
  A.text('Notker\'s cart is here before you, and the storm-bell on it. You swing the clapper once. The whole glacier answers. You lay the powder in the crack the note opened, tie the salted line to the cross, and light the fuse.', () => {
    A.bell(1); A.shake(14); A.sfx('stone'); G.f.firnOpen = 1; A.xp(250); A.journal('vogt', 'The Vogt has paid.', 'done'); A.journal('firn', 'The door in the Firn is open. The Senn is somewhere under it. So is everybody he ever took.'); }); } });

// ================================================================= CHAPTER NINE: THE FIRN
thing({ at: [104, 32], label: 'GO UNDER THE ICE', r: 26, on: (G) => !!G.f.firnOpen, use: (G, A) => { A.sfx('open'); A.tp(PL.firnIn[0], PL.firnIn[1] - 1, -Math.PI / 2); } });
thing({ at: 'firnIn', flat: true, label: 'FOLLOW THE LINE OUT', use: (G, A) => { A.sfx('open'); A.tp(104, 34); } });
thing({ at: 'faces', label: 'LOOK', text: 'Faces in the wall, a hand\'s breadth under the surface. Herdsmen. Soldiers in old harness. A woman with a market basket. A man with a beard you could lose a marten in, who has no coat on. They all have their eyes open and they are all looking down the passage.' });
npc('maid', { name: 'Kathrin', actor: true, hail: 76, foe: (G) => !!G.f.met_maid,
  greet: [['Kathrin', 'Mind the floor, little one. He paved it for me, you know. All the way to the door. Butter and new cheese, so I should not wet my shoes.'],
    ['Kathrin', 'His mother stood just there, where you are standing, and asked for a cup of milk. And I laughed. I have had a hundred years to stop laughing.'], ['Kathrin', 'He wants you whole. He did not say he wanted you unbruised.']] });
ONKILL.maid = (G, A) => { A.journal('firn', 'Kathrin the Dairymaid is ended. Beyond her hall a stair goes down, and there is warm wind coming up it. Warm wind, and the smell of hay.'); };
thing({ at: 'firnDown', label: (G) => (G.dead.maid ? 'GO DOWN THE STAIR' : 'LOOK'), r: 22, use: (G, A) => { if (!G.dead.maid) return A.text('A stair cut in the ice, going down into green light. Something between you and it is humming a milking song.');
  A.sfx('open'); A.tp(PL.alpIn[0], PL.alpIn[1] - 1, -Math.PI / 2); G.f.inAlp = 1; } });

// ================================================================= CHAPTER TEN: THE FAIR ALP
thing({ at: 'alpIn', flat: true, label: 'THE STAIR UP', use: (G, A) => { if (G.ch === 'alp' && !G.f.senn) return A.text('The stair is still there. You find you do not want to turn your back on the bench by the door.'); A.sfx('open'); A.tp(PL.firnDown[0], PL.firnDown[1] + 1); } });
npc('senn', { name: 'The Senn', actor: true, hail: 64, foe: (G) => !!G.f.sennFight,
  greet: [['The Senn', 'There she is. Sit, sit. You have walked a long way on legs I ordered.'], ['The Senn', 'Do you like it? A hundred summers and I have not let one blade go brown. It only wants company. I did try to bring company.'],
    ['The Senn', 'They freeze, you see. I bring them home and they freeze, and then they are no use for talking. So I thought: what does not freeze? And I put the thought in three idle heads on the lower alp.']] });
say('senn',
  { id: 'why', main: true, label: 'Why me?', once: true, say: [['The Senn', 'The curse is on a man. Flesh that wronged flesh. It has a hold on me like a hand on a bell-rope.'], ['The Senn', 'But a bell must be carried by someone. Hand it to a thing with no mother to have wronged, and the curse has nothing to hold.'],
    ['The Senn', 'Take it. The herd is yours, the alp is yours, the summer is yours. You will never be cold and never be alone. I only want to lie down. I have wanted to lie down since before your Ammann\'s grandmother was born.']] },
  { id: 'take', main: true, label: '[Take the bell]', cond: (G) => G.f.t_senn_why, end: true, say: [['The Senn', 'Good girl. Good... oh. Oh, that is quiet. I had forgotten quiet.'], ['', 'He lies down in the grass like a man who has been standing for a century. The bell is heavy, and it fits your hand.']],
    then: (G, A) => { G.f.crowned = 1; G.f.senn = 1; A.journal('firn', 'I took the bell.', 'done'); A.vanish('senn'); A.end('crowned'); } },
  { id: 'refuse', main: true, label: 'No. They were not yours to bring home.', cond: (G) => G.f.t_senn_why, end: true, say: [['The Senn', 'Not mine? I counted them. Every head. That is what a herdsman is.'], ['You', 'You made me so the cold could not take me. You did not think what else it would mean. I cannot be frightened into the herd.'],
    ['The Senn', '...No. No, I did not think of that. Then I will have to break you and have you made again, with less in you.']], then: (G, A) => { G.f.sennFight = 1; A.bell(0.9); } });
ONKILL.senn = (G, A) => { G.f.senn = 1; A.journal('firn', 'The Senn is ended. The bells have stopped.', 'done'); A.felldead(); A.end('free'); };

// ================================================================= how the world speaks, chapter by chapter
greet('town', 'aloys', [['Aloys', 'You got into Kaltbruck? Then you have done more than my last three letters. Do they believe it?'], ['Aloys', 'No. I can see it in your face. Find the one who can make them.']]);
greet('high', 'aloys', [['Aloys', 'There is frost on the well rope every morning now. We have brought the cattle inside the wall. Forty cows, forty hearths. You can imagine the conversation.']]);
greet('bells', 'aloys', (G) => [['Aloys', 'Wysel told you. I can see he did.'], ['Aloys', 'I am going to say this once. You went up the alp for us when no man of mine would. You may be straw. You are Ruesteli\'s straw.'], ['Aloys', G.f.toldVillage ? 'They know. Some of them will not meet your eye. Give them a week.' : 'Whether the others hear it is for you to say.']]);
greet('night', 'aloys', [['Aloys', 'Ida says tonight. Then tonight. Everything with two hands is on the wall.'], ['Aloys', 'Go round the village. See what we lack. When you are satisfied, tell Wendel to bar the gate - and not before, because once it is barred it stays barred.']]);
greet('vogt', 'aloys', [['Aloys', 'We are alive. I keep counting us and it keeps being true.'], ['Aloys', 'And Kaltbruck is gone, with all its stone. A man opened it from inside. Find him. I would like to know what a town costs.']]);
greet('firn', 'aloys', [['Aloys', 'The sun does not come up properly any more. It leans on the ridge and goes away again.'], ['Aloys', 'Whatever you are going to do up there, do it soon. We will keep a fire.']]);
greet('thaw', 'aloys', [['Aloys', 'It is dripping. Listen. Every roof in the village. I have never heard anything so beautiful.'], ['Aloys', 'There is a bed in the loft. It has been yours since July. Nobody has thought to ask what the mattress is stuffed with.']]);
greet('herd', 'wendel', [['Wendel', 'You are the one who brought that bell down. I do not know whether to thank you or search you.']]);
greet('straw', 'wendel', [['Wendel', 'One of them stood at my gate all night. Never knocked. Just said "doll", like a man calling a dog.']]);
greet('bells', 'wendel', [['Wendel', 'Snow to the wall. I have been gatekeeper nineteen years and I have never had to shovel my own gate in August.']]);
greet('vogt', 'wendel', [['Wendel', 'Held. It held. I am going to sit down now, and you are going to pretend you did not see it.']]);
greet('thaw', 'wendel', [['Wendel', 'Gate is open. By order of nobody. I just opened it.']]);
greet('town', 'urs', [['Urs', 'Wolves are down off the heights. They do not come down for me. Something up there frightens wolves.']]);
greet('straw', 'urs', [['Urs', 'I saw your tracks, the day you came out of the slide. I did not say. There was straw in them.'], ['Urs', 'I have eaten with worse.']]);
greet('bells', 'urs', [['Urs', 'I have moved inside the wall. Thirty years I would not live in there. Do not tell them I said it is warm.']]);
NPCS.urs.place = (G) => (during(G, 'bells', 'firn') ? [34, 79] : undefined);
greet('thaw', 'urs', [['Urs', 'Grass is coming through where the frost was. Boar will be fat by Martinmas.'], ['Urs', 'You hunt with me this winter. That was not a question.']]);
greet('thaw', 'ida', [['Sister Ida', 'We rang this morning, and the weather moved. Just like that. Like a door that was only ever stuck.'], ['Sister Ida', 'Fintan is still down there with his hand on the rope. I think he is waiting to be told.']]);
greet('firn', 'ida', [['Sister Ida', 'The bell is on the cart at the ice door, and Notker with it, complaining. Go with God, who I am fairly sure made you too, by a roundabout road.']]);

// the world itself, changing
thing({ at: [52, 62], on: (G) => since(G, 'herd') && before(G, 'thaw'), spr: 'frozen', label: 'LOOK', text: 'A heifer, standing, frozen to the knees in the meadow. Her bell is gone. The grass around her is still green.' });
thing({ at: [70, 75], on: (G) => since(G, 'town') && before(G, 'thaw'), spr: 'cart', solid: true, label: 'LOOK', text: 'A farm cart, tipped. Bedding, a cradle, a cheese press. Whoever was leaving did not get far enough to need them.' });
thing({ at: [112, 89], on: (G) => since(G, 'high') && before(G, 'thaw'), spr: 'frozen', label: 'LOOK', text: 'A Saumer, frozen standing on the road with his hand out for a mule\'s halter. The mule is not here. There is a bell at his throat, and it is not ringing yet.' });
thing({ at: [136, 99], on: (G) => since(G, 'bells') && before(G, 'vogt'), spr: 'cart', solid: true, label: 'LOOK', text: 'Farm carts, wheel to wheel along the river wall. The lower farms came in to Kaltbruck with everything they could lift.' });
thing({ at: [160, 104], on: (G) => G.ch === 'vogt' || G.ch === 'firn' || G.ch === 'alp', spr: 'frozen', label: 'LOOK', text: 'Balz\'s pot-boy, with a ladle in his hand, in the middle of the square. They did not kill the town. They collected it.' });
thing({ at: [31, 70], on: (G) => since(G, 'vogt'), spr: 'grave0', label: 'READ', text: (G) => (G.f.stayGate && G.f.traitor === 'zilla' ? 'A new cross, and no name on it yet. Wendel says it is for the ones from Kaltbruck. Ruesteli lost nobody.' : 'New crosses along the wall, the earth still dark. Ruesteli counted its people in the morning and came up short.') });
thing({ at: [39, 78], on: (G) => G.ch === 'thaw' && !G.f.crowned, spr: 'bellpost', label: 'LOOK', text: 'They have hung the bells of the Belled on a frame in the square, forty and more, to be melted for one big one. Children are not allowed to touch them. Children touch them.' });
