// CPU player: 1-turn lookahead payoff matrix, solved as a zero-sum game (fictitious play), then sampled.
// strength (0-1) mixes the solved strategy with a random legal move, for adaptive difficulty.
'use strict';
const E = require('./engine');
const NP_VALUE = 0.28;     // HP per 1% NP
const MANA_VALUE = 1.6;    // HP per Mana
const SEAL_VALUE = 7;      // HP per Command Seal left
const CRIT_VALUE = 0.09;   // HP per 1% banked crit chance

function score(p, o, g) {
  let s = p.hp + p.revives * p.maxHp * 0.3 + NP_VALUE * p.np + MANA_VALUE * p.mana + SEAL_VALUE * p.seals + CRIT_VALUE * p.crit * p.f.atk / 10;
  if (p.np >= 100) s += 8 + (o.seals > 0 ? 0 : 10);       // a Noble Phantasm in hand, scarier with no seals left to stop it
  for (const d of p.dots) s -= d.x * d.left;
  for (const e of p.fx) if (E.active(e, g.T) || e.start > g.T) {
    if (e.id === 'atkDown') s -= 2 * e.n; if (e.id === 'atkUp') s += 2 * e.n; if (e.id === 'cut') s += 3 * e.n;
    if (e.id === 'evade') s += 6 * e.n; if (e.id === 'defDown') s -= 3 * e.n; if (e.id === 'stun') s -= 10; if (e.id === 'petrify') s -= 3;
  }
  if (p.armor) s += 2 * p.armor;
  if (!p.survived && ((p.f.trait && p.f.trait.survive) || p.f.passive.survive || p.f.cp.dataPreservation)) s += 4;
  return s;
}
function evaluate(g) {
  if (g.over) return g.winner === 0 ? 1000 : g.winner === 1 ? -1000 : 0;
  return score(g.p[0], g.p[1], g) - score(g.p[1], g.p[0], g);
}
function solve(M, iters = 150) {
  const n = M.length, m = M[0].length;
  const rc = new Array(n).fill(0), cc = new Array(m).fill(0), rowPay = new Array(n).fill(0), colPay = new Array(m).fill(0);
  let r = 0, c = 0;
  for (let t = 0; t < iters; t++) {
    rc[r]++; cc[c]++;
    for (let i = 0; i < n; i++) rowPay[i] += M[i][c];
    for (let j = 0; j < m; j++) colPay[j] += M[r][j];
    r = 0; for (let i = 1; i < n; i++) if (rowPay[i] > rowPay[r]) r = i;
    c = 0; for (let j = 1; j < m; j++) if (colPay[j] < colPay[c]) c = j;
  }
  return [rc.map(x => x / iters), cc.map(x => x / iters)];
}
function sample(probs, rng) { let x = rng(); for (let i = 0; i < probs.length; i++) { x -= probs[i]; if (x <= 0) return i; } return probs.length - 1; }
// a few random draws per cell smooth out crits, resists and other dice
function cell(g, a, b, samples) {
  let t = 0;
  for (let k = 0; k < samples; k++) { const c = E.cloneGame(g); const seed = (k + 1) * 2654435761; c.rng = E.makeRng(seed ^ (g.T * 97)); E.resolve(c, [a, b]); t += evaluate(c); }
  return t / samples;
}
function blend(probs, strength) {
  if (strength >= 1) return probs;
  const u = 1 / probs.length;
  return probs.map(x => strength * x + (1 - strength) * u);
}
// strengths: [s0, s1] per seat (1 = best play)
function chooseActions(g, strengths = [1, 1], samples = 2) {
  const A0 = E.legalActions(g, 0), A1 = E.legalActions(g, 1);
  const M = A0.map(a => A1.map(b => cell(g, a, b, samples)));
  const [p0, p1] = solve(M);
  return [A0[sample(blend(p0, strengths[0]), g.rng)], A1[sample(blend(p1, strengths[1]), g.rng)]];
}
module.exports = { chooseActions, evaluate, solve };
