// Smoke test: plays CPU-vs-CPU games for a sample of pairings, then one full duel and one Holy Grail War over sockets.
'use strict';
const E = require('../src/engine'), AI = require('../src/ai'), { SERVANTS } = require('../src/kits');
let games = 0;
for (let i = 0; i < SERVANTS.length; i++) {
  const g = E.newGame(SERVANTS[i], SERVANTS[(i * 7 + 3) % SERVANTS.length], i + 1); g.events = [];
  while (!g.over) E.resolve(g, AI.chooseActions(g, [1, 0.5], 1));
  games++;
}
console.log(`engine: ${games} games OK`);
let io; try { io = require('socket.io-client'); } catch { console.log('socket.io-client not installed: skipping the socket test'); process.exit(0); }
const { server } = require('../server');
server.listen(0, async () => {
  const url = `http://localhost:${server.address().port}`;
  const play = (event, payload) => new Promise((res, rej) => {
    const s = io(url, { auth: { pid: 'smoke-' + event } }); let turns = 0, done = false;
    const timer = setTimeout(() => rej(new Error(event + ' timed out')), 60000);
    s.on('connect', () => s.emit(event, payload));
    s.on('lobby', () => s.emit('pick', { random: true }));
    s.on('war', w => {
      if (w.stage === 'draft' && w.drafter === w.me) s.emit('warDraft', { cls: require('../src/grailwar').WAR_CLASSES.find(c => !w.taken.includes(c)) });
      if (w.stage === 'servants') s.emit('warPick', { random: true });
      if (w.stage === 'results') s.emit('warNext');
      if (w.stage === 'over' && !done) { done = true; clearTimeout(timer); s.close(); res(`war over after ${w.round} rounds, winner ${w.winner}`); }
    });
    s.on('state', st => {
      if (st.over) { if (st.warFight) return s.emit('warDone'); if (!done) { done = true; clearTimeout(timer); s.close(); res(`duel over in ${st.turn - 1} turns, winner seat ${st.winner}`); } return; }
      if (st.waiting) return;
      const ok = st.actions.filter(a => !a.blocked && (a.needsSkill === null || a.needsSkill === undefined)); const a = ok[(turns++ * 5) % ok.length];
      s.emit('act', { kind: a.kind, type: a.type, turn: st.turn, skills: st.me.skills.map((k, j) => j).filter(j => st.me.skills[j].ready && (turns + j) % 2) });
    });
    s.on('err', m => console.log('server said:', m));
  });
  try { console.log(await play('cpu', { name: 'Smoke', strength: 0.5 })); console.log(await play('cpuWar', { name: 'Smoke' })); process.exit(0); }
  catch (e) { console.error(e); process.exit(1); }
});
