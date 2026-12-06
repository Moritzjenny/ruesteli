// THE EVE OF THE LONG NIGHT (chapter seven). Ruesteli can be made ready in five ways, and none of them is required:
//   IRON in the gate   BOWS on the wall   SALT on the road   A BELL rung by a living hand   NO DOOR OPENED FROM WITHIN
// story.js/nightPlan() turns what was done into the siege that follows. Tell Wendel to bar the gate when ready.
import { NPCS, WATCH, quest, say, greet, thing, since } from './story.js';

quest('traitor', 'A Door from Within');
const ready = (G) => [G.f.stayGate && 'IRON', G.f.stayBows && 'BOWS', G.f.staySalt && 'SALT', G.f.stayBell && 'BELL', G.f.traitor === 'zilla' && 'THE TRAITOR'].filter(Boolean);
const note = (G, A, text) => A.journal('night', `${text} Ready: ${ready(G).join(', ') || 'nothing yet'}.`);
WATCH.push({ id: 'nightQ', when: (G) => G.ch === 'night', run: (G, A) => { if (G.fac) A.rep(G.fac, 1);
  A.journal('night', 'The Senn\'s herd comes for Ruesteli tonight. Five things would help. IRON for the gate: Regula. BOWS for the wall: Jost, and any calling or company that will lend archers. SALT on the road: Marei, or Sister Ida. A BELL rung by a living hand: Sister Ida is in the square. And somebody has been at the south wall from the inside. When I am ready, I tell Wendel to bar the gate.'); } });

// ---------------------------------------------------------------- iron
say('regula',
  { id: 'gate', label: 'Can the gate be made to hold?', cond: (G) => G.ch === 'night' && !G.f.stayGate, say: (G) => (G.fac === 'knappen' ? [['Regula', 'With iron straps, yes. I have none. ...Ilse sent a mule this morning? With STEEL? For a Knappe\'s village, she says. Then it will hold. Give me till dusk.']] :
    [['Regula', 'With iron straps across the back, it would stop a bull. I have the nails and no iron. Four ingots. Forge them at my anvil if you know how, or buy them: I sell them, Ilse at the mine sells them.']]),
    then: (G, A) => { if (G.fac === 'knappen') { G.f.stayGate = 1; note(G, A, 'IRON: the Knappen sent steel, and Regula is strapping the gate.'); } } },
  { id: 'gate2', label: 'Four ingots for the gate.', cond: (G, A) => G.ch === 'night' && !G.f.stayGate && G.f.t_regula_gate && A.has('ingot', 4), say: [['Regula', 'Good. Hold the tongs. No. Go away. I work faster angry and alone.']],
    then: (G, A) => { A.take('ingot', 4); G.f.stayGate = 1; A.xp(120); note(G, A, 'IRON: Regula is strapping the gate.'); } });
// ---------------------------------------------------------------- bows (the callings and the Steer answer in q_fac.js)
say('jost',
  { id: 'wall', label: 'You are needed on the wall tonight.', cond: (G) => G.ch === 'night' && !G.f.stayJost && !G.f.jostNo, say: [['Jost', 'I have been on a wall. At Dornach. I know what it is when they keep coming. I was going to be in Vreni\'s cellar, with the turnips.'], ['Jost', 'I cannot do it sober. I am sorry. That is the truth of me.']] },
  { id: 'wall2', label: '[Give him schnaps] One. For your hands. Then the wall.', cond: (G, A) => G.ch === 'night' && G.f.t_jost_wall && !G.f.stayJost && A.has('schnaps'), say: [['Jost', '...One. You watched me count. All right. All right. Where is my bow.']],
    then: (G, A) => { A.take('schnaps'); G.f.stayJost = 1; A.xp(80); note(G, A, 'BOWS: Jost will stand on the wall.'); } },
  { id: 'wall3', label: 'A child is going to stand where you should be.', cond: (G) => G.ch === 'night' && G.f.t_jost_wall && !G.f.stayJost && G.f.toniFound, say: [['Jost', 'Toni? Melk\'s Toni asked for a bow? ...God damn you. And him. Where is my bow.']],
    then: (G, A) => { G.f.stayJost = 1; A.xp(80); note(G, A, 'BOWS: Jost will stand on the wall.'); } });
say('ida',
  { id: 'bows', label: 'Will the Ringers stand on the wall?', cond: (G) => G.ch === 'night' && !G.f.stayBows, say: (G) => (G.fac === 'ringers' || (G.rep.ringers || 0) >= 2 ? [['Sister Ida', 'Two brothers who hunted before they prayed, and I was a forester\'s daughter. We will not miss.']] : [['Sister Ida', 'My brothers are ringing at the abbey, and I will not strip it for a stranger\'s asking. Ask those who know you better.']]),
    then: (G, A) => { if (G.fac === 'ringers' || (G.rep.ringers || 0) >= 2) { G.f.stayBows = 'ringers'; note(G, A, 'BOWS: three Ringers will shoot from the wall.'); } } },
  // ---------------------------------------------------------------- salt
  { id: 'salt', label: 'Can the road be blessed against them?', cond: (G) => G.ch === 'night' && !G.f.staySalt, say: (G) => (G.fac === 'ringers' || (G.rep.ringers || 0) >= 2 ? [['Sister Ida', 'Salt, and the long psalm, across the alp road above the gate. They will cross it, but it will cost them. I will do it now.']] : [['Sister Ida', 'I have the psalm and no salt to spare. Marei has salt, and other things to put in it that I do not ask about.']]),
    then: (G, A) => { if (G.fac === 'ringers' || (G.rep.ringers || 0) >= 2) { G.f.staySalt = 1; note(G, A, 'SALT: Sister Ida has salted the alp road.'); } } },
  // ---------------------------------------------------------------- the bell
  { id: 'bell', label: 'Who will ring the village bell?', cond: (G) => G.ch === 'night' && !G.f.stayBell, say: (G) => (G.f.beatFound ? [['Sister Ida', 'Beat asked. He asked before I could. Two days in the crypt and the boy has come up with a spine. He will ring till morning.']] :
    [['Sister Ida', 'It must be rung all night, by someone who will not stop when he sees them. My novice would have done it. I cannot. I will be on the wall. Ask the sexton; a death-bell is still a bell.']]),
    then: (G, A) => { if (G.f.beatFound) { G.f.stayBell = 1; A.repopulate(); note(G, A, 'BELL: Beat will ring the village bell all night.'); } } });
say('melk',
  { id: 'ring', label: 'Will you ring the bell tonight? All night.', cond: (G) => G.ch === 'night' && !G.f.stayBell, say: [['Melk', 'I ring for the dead. You want me to ring AT them. ...It is the same rope. Bring me two flasks of schnaps for the cold in the tower, and I will not stop till the sun is on my face.']] },
  { id: 'ring2', label: 'Two flasks.', cond: (G, A) => G.ch === 'night' && !G.f.stayBell && G.f.t_melk_ring && A.has('schnaps', 2), say: [['Melk', 'Then I will go up now, before I think about it.']], then: (G, A) => { A.take('schnaps', 2); G.f.stayBell = 1; A.xp(80); note(G, A, 'BELL: Melk will ring all night.'); } });
say('marei',
  { id: 'salt', label: 'Can you salt the road against them?', cond: (G) => G.ch === 'night' && !G.f.staySalt, say: [['Marei', 'Salt alone is seasoning. Salt and Irrlicht dust, sown across the alp road: they will walk on it, and it will eat them from the feet up. Two pinches of dust. I have the rest.']] },
  { id: 'salt2', label: 'Two pinches of Irrlicht dust.', cond: (G, A) => G.ch === 'night' && !G.f.staySalt && G.f.t_marei_salt && A.has('dust', 2), say: [['Marei', 'Do not watch. The words are embarrassing.']], then: (G, A) => { A.take('dust', 2); G.f.staySalt = 1; A.xp(80); note(G, A, 'SALT: Marei has sown the alp road.'); } });

// ---------------------------------------------------------------- the door from within
thing({ at: [42, 81], on: (G) => G.ch === 'night' && !G.f.clueCut, label: 'LOOK AT THE SOUTH WALL', r: 20,
  text: (G) => (G.f.wallMended ? 'Koebi\'s two new stakes. Somebody has sawn them three-quarters through, low down, on the INSIDE, and rubbed dirt into the cuts. One good push from outside and they would fold.' : 'The thorn in the gap has been cut back. Neatly, with a blade, and from the INSIDE: the trimmings are lying on the village side.'),
  use: (G, A) => { G.f.clueCut = 1; A.journal('traitor', 'Somebody inside Ruesteli has been opening the south wall for tonight. Who goes to that corner of the village? Who would be seen there at night? Someone must have noticed.'); } });
say('gritli',
  { id: 'saw', label: 'Have you seen anyone at the south wall?', cond: (G) => G.ch === 'night' && !G.f.clueGritli, say: [['Gritli', 'The ribbon lady. At night. I was not asleep, I was counting bells. She had a little saw, and she was singing so the saw would not be heard. It was not a good song.'], ['Gritli', 'Then she put the saw in her cart, under the ribbons. Am I in trouble for not being asleep?']],
    then: (G, A) => { G.f.clueGritli = 1; A.journal('traitor', 'Gritli saw "the ribbon lady" - the pedlar Zilla - at the south wall at night with a saw, which she hid in her cart by the south wall.'); } });
say('wendel',
  { id: 'jost', label: 'I think Jost has been at the south wall.', cond: (G) => G.ch === 'night' && G.f.clueCut && !G.f.traitor, say: [['Wendel', 'Jost? He sleeps on watch, and he drinks. But a traitor... If you say so. I will have him in the cage till morning.'], ['', 'Jost goes without a word. He looks almost relieved.']],
    then: (G, A) => { G.f.traitor = 'jost'; G.f.stayJost = 0; G.f.jostNo = 1; A.journal('traitor', 'I had Jost locked in the cage. I hope I was right.'); } });
thing({ at: [37, 81], on: (G) => G.ch === 'night' && !G.inv.letter && !G.f.letterFound, label: 'SEARCH THE PEDLAR\'S CART', r: 20, use: (G, A) => {
  if (!G.f.clueCut && !G.f.clueGritli) return A.text('Ribbons, needles, a tray of knives. You have no reason to go through a pedlar\'s cart, and she is watching you.');
  A.text('Under the ribbons: a folding saw with fresh sap on the teeth. Under the saw: a letter, sealed in red with a hand holding a balance. You have seen that seal on the Hochstadt gate.', () => { G.f.letterFound = 1; A.give('letter'); G.f.vogtLetter = 1; A.journal('traitor', 'In Zilla\'s cart: a saw, and a letter under the seal of the Vogt of Kaltbruck. "The south gap, the night of Saint Joder. The lower town the same hour." I should have a word with Zilla.'); }); } });
say('zilla',
  { id: 'caught', label: 'Whose seal is this, Zilla?', cond: (G, A) => G.ch === 'night' && A.has('letter') && G.f.traitor !== 'zilla', end: true, say: [['Zilla', '...Ah.'], ['Zilla', 'I am his steward\'s daughter. I was told: one village, and the town is spared. One village of forty hearths against a town of four thousand. I did the sum. Anybody would do the sum.'],
    ['You', 'Read the second line. "The lower town the same hour."'], ['Zilla', 'That is not... he said the TOWN. He said... the Hochstadt. He only ever meant the Hochstadt.'], ['Zilla', 'My mother lives on the Tanners\' Row.']],
    then: (G, A) => { G.f.traitor = 'zilla'; G.f.stayJost = G.f.jostNo ? 1 : G.f.stayJost; G.f.jostNo = 0; A.xp(200); A.journal('traitor', 'Zilla was the Vogt\'s agent, sent to open Ruesteli from inside. She did not know he meant to give up the lower town as well. Koebi is shoring the south wall. What becomes of her is for me to say.'); } },
  { id: 'cage', label: 'Wendel will put you in the cage until this is over.', cond: (G) => G.f.traitor === 'zilla' && !G.f.zillaFate, end: true, say: [['Zilla', 'Yes. That is fair. Put me where I can see the gate.']], then: (G, A) => { G.f.zillaFate = 'cage'; G.f.zillaGone = 1; A.journal('traitor', 'Zilla is in the cage by the west gate.', 'done'); A.repopulate(); } },
  { id: 'run', label: 'Go to Kaltbruck. Get your mother out. Run.', cond: (G) => G.f.traitor === 'zilla' && !G.f.zillaFate, end: true, say: [['Zilla', 'You would... Why?'], ['You', 'Because you did the sum. I want to see you do a different one.'], ['', 'She is over the wall before you have finished the sentence.']], then: (G, A) => { G.f.zillaFate = 'run'; G.f.zillaGone = 1; A.xp(100); A.journal('traitor', 'I let Zilla run for Kaltbruck to warn the Tanners\' Row.', 'done'); A.repopulate(); } });
thing({ at: 'cage', on: (G) => G.f.zillaFate === 'cage' && since(G, 'night'), label: 'THE CAGE', text: (G) => (G.ch === 'night' ? 'Zilla sits with her back to the bars, watching the gate. "If they come through," she says, "open this first. I would rather run than be collected."' : 'The cage is empty and the door is open. Wendel says he does not know how. Wendel is a poor liar.') });
thing({ at: [123, 99], on: (G) => G.f.zillaFate === 'run' && since(G, 'vogt'), label: 'LOOK', spr: 'crate', text: 'A pedlar\'s tray, propped by a mule shed, and an old woman asleep against it under a grey blanket of Ruesteli weave. Eleven people came out through the tannery, Balz said. Somebody knocked on doors.' });

// ---------------------------------------------------------------- bar the gate
say('wendel',
  { id: 'bar', main: true, label: 'How do we stand?', cond: (G) => G.ch === 'night' && G.f.night !== 'on' && G.f.night !== 'won', say: (G) => [
    ['Wendel', `Gate: ${G.f.stayGate ? 'strapped with iron. It will hold.' : 'timber and hope. It will give, sooner or later.'} Wall: ${G.f.stayBows ? 'bows from outside, God bless them' : 'me'}${G.f.stayJost ? ', and Jost, sober enough.' : '.'}`],
    ['Wendel', `Road: ${G.f.staySalt ? 'salted.' : 'bare.'} Bell: ${G.f.stayBell ? 'a living hand on the rope.' : 'nobody to ring it.'} South wall: ${G.f.traitor === 'zilla' ? 'shored, and the one who cut it found.' : G.f.traitor === 'jost' ? 'Jost is in the cage. I hope that is the end of it.' : G.f.clueCut ? 'cut by somebody we have not found.' : 'as it was.'}`],
    ['Wendel', 'Say the word and I bar it. After that nobody rests, nobody leaves, and you stand in front of the gate with me until the sun comes up or we do not.']] },
  { id: 'bar2', main: true, label: 'Bar the gate. It is time.', cond: (G) => G.ch === 'night' && G.f.t_wendel_bar && G.f.night !== 'on' && G.f.night !== 'won', end: true, say: [['Wendel', 'BAR IT! Everybody to the wall! ...God keep you, straw or not.']], then: (G, A) => { A.journal('night', 'The gate is barred. Now we hold it.'); A.siege(); } });
WATCH.push({ id: 'nightWon', when: (G) => G.f.night === 'won', run: (G, A) => { if (G.fac) A.rep(G.fac, 2); A.journal('night', 'Dawn. Ruesteli stands.', 'done'); if (G.q.traitor && G.q.traitor.state !== 'done') A.journal('traitor', G.f.traitor === 'jost' ? 'They came through the south wall anyway. It was not Jost.' : 'They came through the south wall. I never found who opened it.', 'failed'); } });
