// CPU vs CPU for every pairing: node tools/sim.js [games per pairing] [csv out]
'use strict';
const E = require('../src/engine'), AI = require('../src/ai'), { SERVANTS } = require('../src/kits');
const N = +process.argv[2] || 10, out = process.argv[3];
const ids = SERVANTS.map(s => s.id), W = {}, M = {};
let turns = 0, games = 0, draws = 0, seed = 1;
for (const a of SERVANTS) { W[a.id] = { w: 0, l: 0, d: 0 }; M[a.id] = {}; }
for (let i = 0; i < SERVANTS.length; i++) for (let j = i + 1; j < SERVANTS.length; j++) {
  const a = SERVANTS[i], b = SERVANTS[j]; let aw = 0, n = 0;
  for (let k = 0; k < N; k++) {
    const flip = k % 2, g = E.newGame(flip ? b : a, flip ? a : b, seed++ * 7919);
    while (!g.over) E.resolve(g, AI.chooseActions(g, [1, 1], 1));
    turns += g.T - 1; games++;
    const wa = g.winner === -1 ? 0.5 : (g.winner === 0) !== !!flip ? 1 : 0;
    if (g.winner === -1) { draws++; W[a.id].d++; W[b.id].d++; } else if (wa) { W[a.id].w++; W[b.id].l++; } else { W[b.id].w++; W[a.id].l++; }
    aw += wa; n++;
  }
  M[a.id][b.id] = aw / n; M[b.id][a.id] = 1 - aw / n;
}
const rows = SERVANTS.map(s => ({ id: s.id, name: s.name, wr: (W[s.id].w + W[s.id].d / 2) / (W[s.id].w + W[s.id].l + W[s.id].d) })).sort((x, y) => y.wr - x.wr);
for (const r of rows) console.log(r.name.padEnd(30), (100 * r.wr).toFixed(1) + '%');
console.log(`games ${games}, avg turns ${(turns / games).toFixed(1)}, draws ${draws}`);
if (out) require('fs').writeFileSync(out, 'servant,win rate\n' + rows.map(r => `${r.name},${(100 * r.wr).toFixed(1)}`).join('\n') + '\n');
module.exports = { M };
