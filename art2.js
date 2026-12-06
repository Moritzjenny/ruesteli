// Third pass: stone towns, snow and ice, the things of the alp, and the pictures the menus use.
import { canvas, hash, sprite, prop, icon, LOOKS, INK } from './art.js';

const make = (w, h, fn) => { const c = canvas(w, h), x = c.getContext('2d'); fn((a, b, ww, hh, col) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); }, x); return c; };

// ---------------------------------------------------------------- buildings
// a house of stone and timber: plastered walls, a steep slate (or tile) roof, a door in the middle
function house(w, h, o = {}) {
  const wall = o.wall || '#8a8478', beam = o.beam || '#3a2a22', roofA = o.roofA || '#3c4250', roofB = o.roofB || '#4a5262', rh = Math.round(h * (o.steep || 0.58));
  return make(w, h, (p) => {
    p(3, rh - 4, w - 6, h - rh + 4, INK); p(4, rh - 3, w - 8, h - rh + 2, wall);
    for (let i = 0; i < 40; i++) p(5 + Math.floor(hash(i, 1, w + h) * (w - 10)), rh - 2 + Math.floor(hash(i, 2, w + h) * (h - rh - 2)), 2, 1, o.speck || '#7a7468');
    // timber frame
    for (let i = 4; i < w - 4; i += Math.round((w - 9) / 3)) p(i, rh - 3, 1, h - rh + 2, beam);
    p(4, rh + 5, w - 8, 1, beam); p(4, h - 3, w - 8, 2, '#3c3a40');
    const dx = Math.round(w / 2 - 4), dy = h - 13;
    p(dx - 1, dy - 1, 10, 14, INK); p(dx, dy, 8, 13, o.door || '#3a2620'); p(dx + 6, dy + 6, 1, 1, '#c8a84a'); p(dx, dy, 8, 1, '#5a4030');
    for (const wx of o.wins || [w - 15, 7]) { p(wx - 1, h - 15, 8, 7, INK); p(wx, h - 14, 6, 5, '#1a1420'); p(wx + 3, h - 14, 1, 5, beam); }
    if (o.sign) { p(dx + 11, dy - 4, 1, 6, beam); p(dx + 11, dy - 4, 6, 1, beam); p(dx + 13, dy - 3, 5, 4, o.sign); p(dx + 14, dy - 2, 3, 2, '#d8b040'); }
    for (let y = 0; y < rh; y++) {
      const l = Math.round((1 - y / rh) * w * (o.pitch || 0.26)), r = w - l;
      for (let i = l; i < r; i++) {
        const n = hash(i, y, w + 7);
        p(i, y, 1, 1, i === l || i === r - 1 || y === 0 ? INK : y >= rh - 2 ? '#22242c' : (y % 3 === 0) ? roofA : n < 0.2 ? roofA : roofB);
      }
    }
    if (o.chimney) { p(w - 14, 0, 5, 9, INK); p(w - 13, 1, 3, 8, '#5c5e66'); }
    if (o.snow) for (let i = 4; i < w - 4; i++) if (hash(i, 9, w) < 0.8) p(i, Math.round((1 - Math.abs(i - w / 2) / (w / 2)) * -2) + 2 + Math.round(Math.abs(i - w / 2) / (w / 2) * rh * 0.5), 1, 1, '#d8e0e8');
  });
}
Object.assign(prop, {
  thouse: house(46, 50, { chimney: true }),
  inn: house(66, 56, { wall: '#9a8e74', roofA: '#5a3028', roofB: '#6e3a30', sign: '#5a1e22', wins: [50, 8, 20], chimney: true }),
  manor: house(46, 58, { wall: '#a8a498', beam: '#55575e', roofA: '#2c3444', roofB: '#3a445a', steep: 0.5, door: '#2a2a3a', speck: '#989488' }),
  // town wall: taller than a man, crenellated
  twall: make(16, 34, (p) => {
    p(0, 4, 16, 30, '#565860'); for (let y = 6; y < 34; y += 5) { p(0, y + 4, 16, 1, '#32333a'); for (let i = ((y - 6) / 5 % 2) * 4; i < 16; i += 8) p(i, y, 1, 4, '#32333a'); }
    p(0, 0, 5, 5, '#565860'); p(10, 0, 6, 5, '#565860'); p(0, 0, 5, 1, '#7a7c84'); p(10, 0, 6, 1, '#7a7c84'); p(0, 4, 16, 1, '#7a7c84'); p(3, 12, 3, 1, '#3f5a3e'); p(0, 33, 16, 1, INK);
  }),
  tower: make(24, 60, (p) => {
    p(2, 12, 20, 48, '#4e5058'); p(2, 12, 3, 48, '#62646c'); p(18, 12, 4, 48, '#3a3c44');
    for (let y = 16; y < 60; y += 6) { p(2, y, 20, 1, '#32333a'); for (let i = 4 + (y / 6 % 2) * 4; i < 22; i += 8) p(i, y - 5, 1, 5, '#32333a'); }
    for (let y = 0; y < 12; y++) { const l = Math.round((1 - y / 12) * 11); for (let i = l; i < 24 - l; i++) p(i, y, 1, 1, i === l || i === 23 - l ? INK : y % 3 ? '#4a2a26' : '#3a2220'); }
    p(10, 24, 4, 7, '#14121a'); p(10, 40, 4, 7, '#14121a'); p(2, 59, 20, 1, INK);
  }),
  tgate: make(16, 34, (p) => {
    p(0, 0, 16, 34, '#2a2a32'); for (let i = 1; i < 16; i += 4) { p(i, 2, 2, 31, '#4a4c54'); p(i, 2, 1, 31, '#6a6c74'); }
    p(0, 8, 16, 2, '#4a4c54'); p(0, 20, 16, 2, '#4a4c54'); p(0, 0, 16, 2, '#6a6c74'); for (let i = 1; i < 16; i += 4) p(i, 32, 2, 2, '#8a8c94');
  }),
  grate: make(16, 20, (p) => { p(0, 0, 16, 20, '#14141a'); for (let i = 1; i < 16; i += 3) p(i, 0, 1, 20, '#5a5c64'); p(0, 6, 16, 1, '#5a5c64'); p(0, 13, 16, 1, '#5a5c64'); p(0, 17, 16, 3, '#2c4a58'); }),
  fence: make(16, 12, (p) => { p(1, 2, 2, 10, '#5a4634'); p(13, 2, 2, 10, '#5a4634'); p(0, 4, 16, 2, '#6a5440'); p(0, 8, 16, 2, '#6a5440'); p(0, 4, 16, 1, '#7a6450'); }),
  statue0: make(10, 26, (p) => { p(1, 20, 8, 6, '#55575e'); p(0, 19, 10, 2, '#7d7f86'); p(3, 6, 4, 14, '#7d7f86'); p(2, 9, 6, 6, '#7d7f86'); p(3, 2, 4, 4, '#8f9198'); p(6, 6, 1, 14, '#55575e'); p(8, 4, 1, 16, '#a3a5ab'); }),
  ruin: make(48, 46, (p) => {
    p(2, 14, 12, 32, '#4e5058'); p(34, 22, 12, 24, '#4e5058'); p(14, 34, 20, 12, '#44464e'); p(2, 14, 12, 1, '#6c6e76'); p(34, 22, 12, 1, '#6c6e76');
    for (let y = 18; y < 46; y += 6) { p(2, y, 12, 1, '#32333a'); p(34, y + 6, 12, 1, '#32333a'); } p(20, 36, 8, 10, '#14121a'); p(4, 8, 4, 6, '#4e5058'); p(10, 11, 3, 3, '#4e5058'); p(40, 18, 4, 4, '#4e5058'); p(6, 30, 5, 2, '#3f5a3e'); p(0, 45, 48, 1, INK);
  }),
  cross: make(10, 24, (p) => { p(4, 0, 2, 24, '#4a3a2c'); p(0, 5, 10, 2, '#4a3a2c'); p(4, 0, 1, 24, '#6a5440'); p(2, 2, 6, 1, '#3a2c22'); p(1, 1, 1, 1, '#3a2c22'); p(8, 1, 1, 1, '#3a2c22'); }),
  kiln: make(22, 18, (p) => { for (let y = 0; y < 17; y++) { const hw = Math.round(4 + y * 0.42); p(11 - hw, y, hw * 2, 1, y < 2 ? '#2a2420' : (y % 4 === 0 ? '#3a342c' : '#4a4238')); } p(9, 11, 4, 6, '#14100e'); p(10, 13, 2, 3, '#c8451c'); p(10, 0, 2, 1, '#8a8a90'); p(0, 17, 22, 1, INK); }),
  minemouth: make(34, 34, (p) => {
    p(0, 4, 34, 30, '#2e2c34'); p(2, 0, 30, 6, '#38363e'); p(6, 8, 22, 26, '#07060a'); p(5, 7, 3, 27, '#5a4634'); p(26, 7, 3, 27, '#5a4634'); p(4, 5, 26, 3, '#6a5440'); p(4, 5, 26, 1, '#7a6450');
    p(14, 30, 6, 1, '#55575e'); p(12, 32, 10, 1, '#55575e'); p(10, 12, 1, 3, '#f29b2c'); p(10, 15, 1, 6, '#3a2a22');
  }),
  icemouth: make(34, 30, (p) => { p(0, 2, 34, 28, '#6690aa'); p(3, 0, 28, 4, '#94bcd0'); p(7, 7, 20, 23, '#0a1420'); p(7, 7, 20, 2, '#3a6078'); for (const i of [9, 13, 18, 23]) p(i, 9, 2, 3 + (i % 4), '#b8dcec'); p(0, 2, 34, 1, '#d8f0f8'); }),
  icewall: make(16, 34, (p) => { p(0, 2, 16, 32, '#739cb6'); p(0, 2, 16, 2, '#d8f0f8'); p(2, 6, 2, 20, '#94bcd0'); p(9, 10, 3, 18, '#94bcd0'); p(6, 4, 1, 28, '#3a6078'); p(13, 8, 1, 22, '#3a6078'); p(0, 33, 16, 1, '#3a6078'); }),
  drift: make(16, 16, (p) => { for (let y = 0; y < 15; y++) { const hw = Math.round(3 + y * 0.4); p(8 - hw, y, hw * 2, 1, y < 3 ? '#e8f0f4' : y % 4 ? '#c4ccd6' : '#a8b0be'); } p(4, 9, 3, 2, '#5e5c5a'); p(10, 12, 3, 2, '#5e5c5a'); }),
  icerock: make(18, 16, (p) => { p(3, 4, 12, 11, '#739cb6'); p(1, 8, 16, 7, '#739cb6'); p(5, 1, 6, 4, '#94bcd0'); p(4, 4, 4, 8, '#b8dcec'); p(12, 6, 3, 9, '#4a7890'); p(6, 2, 2, 2, '#e8f8ff'); p(1, 15, 16, 1, '#3a6078'); }),
  // someone in the ice, looking out
  frozen: make(14, 24, (p) => {
    p(1, 2, 12, 22, '#739cb6'); p(3, 0, 8, 3, '#94bcd0'); p(2, 3, 2, 18, '#b8dcec'); p(11, 5, 2, 18, '#4a7890');
    p(5, 6, 4, 4, '#56707e'); p(4, 10, 6, 8, '#4a6474'); p(5, 18, 2, 5, '#405866'); p(8, 18, 2, 5, '#405866'); p(6, 7, 1, 1, '#0c1420'); p(8, 7, 1, 1, '#0c1420'); p(6, 12, 2, 2, '#8a7a4a'); p(1, 23, 12, 1, '#3a6078');
  }),
  snowpine: make(22, 36, (p) => {
    p(10, 28, 3, 8, '#3a2a22');
    for (let t = 0; t < 4; t++) { const y0 = 2 + t * 7, hw0 = 3 + t * 2; for (let y = 0; y < 9; y++) { const hw = Math.round(hw0 * (0.3 + y / 9)); p(11 - hw, y0 + y, hw * 2 + 1, 1, y < 3 ? '#d8e0e8' : y < 5 ? '#a8b8c0' : '#263a30'); } }
    p(11, 0, 1, 3, '#d8e0e8');
  }),
  // a herd bell on a post: what the alp is called home with
  bellpost: make(12, 28, (p) => { p(5, 3, 2, 25, '#4a3a2c'); p(5, 3, 1, 25, '#6a5440'); p(1, 3, 10, 2, '#4a3a2c'); p(2, 6, 5, 6, '#8a6a2a'); p(1, 11, 7, 2, '#b8902e'); p(3, 7, 1, 4, '#d8b040'); p(4, 13, 1, 2, '#3a2c22'); p(2, 5, 5, 1, '#3a2c22'); }),
  churn: make(10, 18, (p) => { p(1, 6, 8, 12, '#6a5440'); p(0, 8, 10, 1, '#3a3a44'); p(0, 14, 10, 1, '#3a3a44'); p(1, 6, 2, 12, '#7a6450'); p(4, 0, 2, 7, '#8a7458'); p(3, 0, 4, 1, '#8a7458'); p(1, 17, 8, 1, INK); }),
  mule: make(24, 17, (p) => {
    p(4, 6, 15, 6, '#5a4a40'); p(4, 6, 15, 1, '#6e5c50'); p(17, 2, 5, 6, '#5a4a40'); p(21, 5, 3, 3, '#4a3c34'); p(18, 0, 1, 3, '#4a3c34'); p(20, 0, 1, 3, '#4a3c34'); p(22, 6, 1, 1, '#c8c0b0');
    for (const i of [5, 8, 14, 17]) p(i, 12, 2, 5, '#3e322c'); p(2, 6, 2, 5, '#3e322c'); p(7, 3, 9, 4, '#7a5a3a'); p(7, 3, 9, 1, '#9a7a52'); p(9, 2, 2, 1, '#3a2c22'); p(13, 2, 2, 1, '#3a2c22'); p(20, 3, 1, 1, '#14100e');
  }),
  flowers: make(10, 6, (p) => { p(1, 3, 1, 3, '#4a7a3a'); p(5, 2, 1, 4, '#4a7a3a'); p(8, 3, 1, 3, '#4a7a3a'); p(0, 2, 3, 1, '#e8d870'); p(1, 1, 1, 1, '#fff0a0'); p(4, 1, 3, 1, '#d8d8e8'); p(5, 0, 1, 1, '#ffffff'); p(7, 2, 3, 1, '#c87a8a'); }),
  // a doll of straw and rags, the size of a person
  tuntschi: make(14, 22, (p) => { p(4, 0, 6, 6, '#c8b070'); p(5, 2, 1, 1, '#14100e'); p(8, 2, 1, 1, '#14100e'); p(5, 4, 4, 1, '#7a2a22'); p(2, 6, 10, 10, '#6b5d4a'); p(0, 7, 2, 7, '#c8b070'); p(12, 7, 2, 7, '#c8b070'); p(4, 16, 2, 6, '#c8b070'); p(8, 16, 2, 6, '#c8b070'); p(3, 0, 1, 2, '#d8c080'); p(10, 0, 1, 3, '#d8c080'); p(6, 9, 2, 3, '#8a7a4a'); }),
  stormbell: make(26, 30, (p) => { p(2, 0, 22, 3, '#4a3a2c'); p(11, 3, 4, 3, '#3a3a44'); for (let y = 0; y < 18; y++) { const hw = Math.round(5 + y * 0.42); p(13 - hw, 6 + y, hw * 2, 1, y % 6 === 5 ? '#6a5220' : '#8a6a2a'); p(13 - hw + 1, 6 + y, 2, 1, '#d8b040'); } p(1, 24, 24, 2, '#b8902e'); p(12, 26, 2, 4, '#3a3a44'); }),
});

// ---------------------------------------------------------------- pictures for the menus (8 x 8, drawn large where it matters)
const S = (rows, pal) => sprite(rows, pal);
const G1 = { g: '#d8b040', d: '#8a6a2a', w: '#fff0a0', s: '#cfd6dc', k: '#6a707a', b: '#6a5440', r: '#a8323a', c: '#8fc0d8', n: '#d8cfc0', e: '#5c9a48', p: '#8a8294', o: '#17121a' };
Object.assign(icon, {
  // tabs
  tabChar: S(['..nnnn..', '.nnnnnn.', '.nonnon.', '.nnnnnn.', '..nnnn..', '.ssssss.', 'ssssssss', 'ss.ss.ss'], G1),
  tabPack: S(['..bbbb..', '.b....b.', 'bbbbbbbb', 'bddddddb', 'bdbggbdb', 'bddddddb', 'bbbbbbbb', '........'], G1),
  tabQuest: S(['.nnnnnn.', 'nnnnnnnn', 'npppppnn', 'nnnnnnnn', 'nppppnnn', 'nnnnnnnn', 'npppppnn', '.nnnnnn.'], G1),
  tabSkill: S(['...gg...', '...gg...', 'gggggggg', '.gggggg.', '..gggg..', '.gg..gg.', 'gg....gg', '........'], G1),
  tabMap: S(['nn.nnn.n', 'nnnnnnnn', 'nennncnn', 'neennccn', 'nnnrnnnn', 'nnnnnbbn', 'nnnnnnnn', 'n.nnn.nn'], G1),
  tabFac: S(['.r.rr.r.', '.rrrrrr.', '.rggggr.', '.rgwwgr.', '.rggggr.', '..rggr..', '...rr...', '........'], G1),
  // pack groups
  catAll: S(['ss.ss.ss', 'ss.ss.ss', '........', 'ss.ss.ss', 'ss.ss.ss', '........', 'ss.ss.ss', 'ss.ss.ss'], G1),
  catWeapon: S(['......ss', '.....ss.', '....ss..', '.b.ss...', '..bs....', '.dbb....', 'd..b....', '........'], G1),
  catArmor: S(['.kk..kk.', 'kkkkkkkk', 'kksssskk', '.kssssk.', '.kssssk.', '.kssssk.', '.kkkkkk.', '........'], G1),
  catUse: S(['...nn...', '...kk...', '..k..k..', '.krrrrk.', '.krwrrk.', '.krrrrk.', '..kkkk..', '........'], G1),
  catMat: S(['..kkk...', '.ksskk..', 'kskkskk.', 'kkskksk.', '.kkksk..', '..kkk...', '........', '........'], G1),
  catQuest: S(['..gg....', '.g..g...', '.g..g...', '..gg....', '...g....', '...gg...', '...g....', '...gg...'], G1),
  // marks
  main: S(['...gg...', '..gwgg..', '.gwgggg.', 'gggggggd', '.gggggd.', '..gggd..', '...gd...', '........'], G1),
  side: S(['........', '..ssss..', '.s....s.', '.s....s.', '.s....s.', '.s....s.', '..ssss..', '........'], G1),
  done: S(['........', '......e.', '.....ee.', 'e...ee..', 'ee.ee...', '.eee....', '..e.....', '........'], G1),
  lock: S(['..kkkk..', '.k....k.', '.k....k.', 'kkkkkkkk', 'kssosssk', 'kssosssk', 'kkkkkkkk', '........'], G1),
  star: S(['...g....', '...g....', 'ggggggg.', '.ggwgg..', '..ggg...', '.gg.gg..', 'g.....g.', '........'], G1),
  heart: S(['.rr..rr.', 'rrrrrrrr', 'rwrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...', '........'], G1),
  bolt: S(['....gg..', '...gg...', '..gg....', '.ggggg..', '...gg...', '..gg....', '.gg.....', '........'], G1),
  shield: S(['kkkkkkkk', 'kssssssk', 'kswsssdk', 'kssssssk', '.kssssk.', '.kssssk.', '..kssk..', '...kk...'], G1),
  sword: S(['......ss', '.....sws', '....sws.', '...sws..', 'd.sws...', '.dws....', '.bd.....', 'b..d....'], G1),
  buy: S(['........', 'k.......', 'kkssssss', '.ksssss.', '.kssss..', '.kkkkk..', '..o..o..', '........'], G1),
  sell: S(['..ddd...', '.dgggd..', 'dggwggd.', 'dgwgggd.', 'dgggggd.', '.dgggd..', '..ddd...', '........'], G1),
  learn: S(['........', 'bbbb.bbb', 'bnnnbnnb', 'bnppbpnb', 'bnnnbnnb', 'bnppbpnb', 'bbbbbbbb', '........'], G1),
  // the three callings
  ringers: S(['...dd...', '..gggg..', '..gwgg..', '.gwgggg.', '.gggggg.', 'gggggggg', 'dddddddd', '...kk...'], G1),
  knappen: S(['.sssss..', 'ss...ss.', 's..b..s.', '...b....', '...b....', '...b....', '...b....', '...b....'], G1),
  saumer: S(['.bb..bb.', 'bbbbbbbb', 'bnbbbbnb', 'bbbbbbbb', '.bb..bb.', '.b....b.', '.k....k.', '........'], G1),
  bell: S(['...dd...', '..gggg..', '..gwgg..', '.gwgggg.', '.gggggg.', 'gggggggg', 'dddddddd', '...kk...'], G1),
  powder: S(['......w.', '.....k..', '..kkkk..', '.kooook.', 'koorrook', 'kooooook', '.kooook.', '..kkkk..'], G1),
  smoke: S(['..pp....', '.pppp.p.', 'pppppppp', '.pppppp.', '..pp.pp.', '....kk..', '...kkkk.', '...kkkk.'], G1),
  straw: S(['.g.g.g..', '.g.ggg..', '..ggg...', '.bbbbb..', '..ggg...', '.gg.gg..', 'g.g.g.g.', '........'], G1),
  pass: S(['.nnnnnn.', 'nnnnnnnn', 'npppppnn', 'nnnnnnnn', 'nppnnrrn', 'nnnnnrrn', '.nnnnnn.', '........'], G1),
  salt: S(['...nn...', '..nnnn..', '.nnwnnn.', '.nnnnwn.', 'nnwnnnnn', 'nnnnnnnn', '........', '........'], G1),
  rope: S(['..bbbb..', '.b....b.', 'b..bb..b', 'b.b..b.b', 'b.b..b.b', 'b..bb..b', '.b....bb', '..bbbb.b'], G1),
  silver: S(['..kkkkkk', '.kssssk.', 'kswsssk.', 'kkkkkkk.', '........', '........', '........', '........'], G1),
  cheese: S(['........', '..gggg..', '.gggggg.', 'ggdggggg', 'gggggdgg', 'dddddddd', '........', '........'], G1),
});

// ---------------------------------------------------------------- people
Object.assign(LOOKS, {
  monk: { head: 'hood', hair: '#4a3a2c', skin: '#d0a888', tunic: '#5a4636', trim: '#c8b070', robe: true },
  sister: { head: 'hood', hair: '#d8d4c8', skin: '#d8b8a0', tunic: '#4a4640', trim: '#d8d4c8', robe: true },
  novice: { head: 'hair', hair: '#c8a050', skin: '#d8a888', tunic: '#6a5a46', trim: '#c8b070', robe: true },
  abbot: { beard: '#d8d4c8', head: 'hood', hair: '#8a7a3a', skin: '#c8a088', tunic: '#3a2e2a', trim: '#d8b040', robe: true },
  knappe: { armor: 'leather', beard: '#3a3030', head: 'hood', hair: '#22222a', skin: '#b08a70', tunic: '#3e4048', trim: '#22222a', legs: '#2e2e34', boots: '#1e1a1e' },
  knappin: { armor: 'leather', head: 'hair', hair: '#7a3a22', skin: '#c89a78', tunic: '#4a4248', trim: '#8a8f98', legs: '#2e2e34', boots: '#1e1a1e' },
  master: { armor: 'mail', beard: '#8a8a8a', head: 'helm', helmStyle: 'kettle', metal: '#5a5c64', skin: '#b08a70', tunic: '#3e4048', trim: '#b8962e', legs: '#2e2e34', boots: '#1e1a1e' },
  saumer: { head: 'hood', hair: '#6a3a26', skin: '#b88a6a', tunic: '#6a4a2a', trim: '#a8323a', legs: '#4a3f33', boots: '#2e2420' },
  saumerin: { head: 'hair', hair: '#2a1e1a', skin: '#b88a6a', tunic: '#7a2a2a', trim: '#d8b040', legs: '#3d3530', boots: '#2e2420' },
  guard: { armor: 'mail', tabard: true, head: 'helm', helmStyle: 'kettle', metal: '#8a8f98', skin: '#c89a78', tunic: '#2a3a5a', trim: '#d8cfc0', legs: '#3d3d46', boots: '#2a2226' },
  vogt: { beard: '#2a2226', head: 'hair', hair: '#2a2226', skin: '#d8b090', tunic: '#1e2a4a', trim: '#d8b040', robe: true },
  lady: { head: 'hair', hair: '#c8a050', skin: '#e0c0a8', tunic: '#5a1e3a', trim: '#d8b040', robe: true },
  scribe: { head: 'hair', hair: '#8a8a8a', skin: '#d8b8a0', tunic: '#2e2e34', trim: '#d8cfc0', robe: true },
  burgher: { beard: '#5a4a3a', head: 'hair', hair: '#5a4a3a', skin: '#d0a07a', tunic: '#4a5a4a', trim: '#8a7a4a', legs: '#3d3530', boots: '#2e2420' },
  burgheress: { head: 'hair', hair: '#3a2a22', skin: '#d8a888', tunic: '#5a4a6a', trim: '#b8a888', robe: true },
  beggar: { beard: '#8a8478', head: 'hood', hair: '#4a4640', skin: '#b89a84', tunic: '#4a4640', trim: '#3a3632', legs: '#3a3632', boots: '#5a4a40' },
  herd: { head: 'hair', hair: '#c8a050', skin: '#d8a888', tunic: '#7a2a2a', trim: '#2a2226', legs: '#4a3f33', boots: '#2e2420' },
  hermit: { beard: '#d8d4c8', head: 'bald', skin: '#b89a84', tunic: '#5a5446', trim: '#4a4438', robe: true },
  kohler: { beard: '#14100e', head: 'hair', hair: '#14100e', skin: '#7a6a5e', tunic: '#2a2624', trim: '#14100e', legs: '#2a2624', boots: '#14100e' },
  // the Belled: the Senn's herd. Frost-blue, and each with a bell at the throat
  belled: { head: 'bald', skin: '#8fb0c4', eye: '#e8f8ff', tunic: '#4a5a6a', trim: '#b8902e', legs: '#3a4856', boots: '#6a8494' },
  frostbit: { head: 'bald', skin: '#b8c8d4', eye: '#5fc8e0', tunic: '#3a3e4a', trim: '#2a2e3a', legs: '#2e323e', boots: '#8fa4b4' },
  icehunter: { head: 'hood', hair: '#4a5a6a', skin: '#8fb0c4', eye: '#e8f8ff', tunic: '#3a4a4a', trim: '#b8902e', legs: '#3a4856', boots: '#6a8494' },
  icelands: { armor: 'mail', helmStyle: 'great', head: 'helm', metal: '#7f9cb0', skin: '#8fb0c4', tunic: '#4a6a8a', trim: '#b8dcec', legs: '#3a4856', boots: '#6a8494' },
  overseer: { armor: 'studs', helmStyle: 'kettle', head: 'helm', metal: '#5a7488', skin: '#8fb0c4', eye: '#e8f8ff', tunic: '#2e3a48', trim: '#b8902e', legs: '#2a3440', boots: '#6a8494' },
  maid: { head: 'hair', hair: '#e8e4d8', skin: '#a8c4d4', eye: '#e8f8ff', tunic: '#b8c4d0', trim: '#7a2a2a', robe: true },
  senn: { beard: '#e8e4d8', head: 'hair', hair: '#e8e4d8', skin: '#9fb8c8', eye: '#ffe07a', tunic: '#7a2a2a', trim: '#d8b040', legs: '#2a2226', boots: '#14100e' },
  strawme: { head: 'hair', hair: '#c8b070', skin: '#d8c080', eye: '#14100e', tunic: '#6b5d4a', trim: '#574a3a', legs: '#c8b070', boots: '#b89a58' },
});
