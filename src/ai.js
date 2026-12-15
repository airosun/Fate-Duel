// CPU player: picks its skills with a few rules of thumb, then plays the card from a 1-turn lookahead payoff matrix
// solved as a zero-sum game (fictitious play) and sampled. strength (0-1) mixes in random play for adaptive difficulty.
'use strict';
const E = require('./engine');
const NP_VALUE = 0.3;      // HP per 1% NP
const SEAL_VALUE = 8;      // HP per Command Seal left
const CRIT_VALUE = 0.08;   // HP per 1% banked crit chance (× ATK / 10)

function score(p, o, g) {
  let s = p.hp + NP_VALUE * p.np + SEAL_VALUE * p.seals + CRIT_VALUE * p.crit * p.f.atk / 10;
  if (p.np >= 100) s += 6 + (o.seals > 0 && o.sealCd <= 0 ? 0 : 10);
  for (const e of p.fx) {
    if (!(E.active(e, g.T) || e.start > g.T) || e.perm) continue;
    const t = e.turns > 0 ? e.turns : 2, v = e.value || 0;
    if (['atk', 'card', 'npDmg', 'power', 'critDmg'].includes(e.kind)) s += v * 0.05 * t;
    else if (e.kind === 'def') s += v * 0.06 * t;
    else if (e.kind === 'dot') s -= v * t;
    else if (e.kind === 'guts') s += Math.min(e.hp, p.maxHp) * 0.5;
    else if (e.kind === 'evade' || e.kind === 'invincible') s += 6;
    else if (e.kind === 'status') s -= 12;
    else if (e.kind === 'healTurn') s += v * t;
  }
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

// which skills to fire this turn
function pickSkills(g, i, strength) {
  const p = g.p[i], o = g.p[1 - i], T = g.T, out = [];
  const low = p.hp / p.maxHp, debuffed = p.fx.some(e => e.debuff && !e.perm && E.active(e, T));
  p.f.skills.forEach((k, j) => {
    if (!E.canSkill(g, i, j)) return;
    const kinds = new Set(k.effects.map(e => e.kind));
    const npGain = k.effects.filter(e => e.kind === 'np' && e.who !== 'opp').reduce((a, e) => a + e.value, 0);
    let use;
    if (kinds.has('guts')) use = low < 0.45;
    else if (kinds.has('heal') && !kinds.has('atk') && !kinds.has('np')) use = low < 0.6 || (kinds.has('cleanse') && debuffed);
    else if (kinds.has('evade') || kinds.has('invincible')) use = o.np >= 100 || g.rng() < 0.35;
    else if (kinds.has('status')) use = true;
    else if (npGain > 0) use = true;
    else use = g.rng() < 0.75;
    if (strength < 1 && g.rng() > strength) use = g.rng() < 0.5;
    if (use) out.push(j);
  });
  return out;
}
// a few random draws per cell smooth out crits, resists and other dice
function cell(g, a, b, samples) {
  let t = 0;
  for (let k = 0; k < samples; k++) { const c = E.cloneGame(g); c.rng = E.makeRng(((k + 1) * 2654435761) ^ (g.T * 97)); E.resolve(c, [a, b]); t += evaluate(c); }
  return t / samples;
}
function blend(probs, strength) {
  if (strength >= 1) return probs;
  const u = 1 / probs.length;
  return probs.map(x => strength * x + (1 - strength) * u);
}
// strengths: [s0, s1] per seat (1 = best play). Returns an action (with skills) for both seats.
function chooseActions(g, strengths = [1, 1], samples = 2) {
  const sk = [pickSkills(g, 0, strengths[0]), pickSkills(g, 1, strengths[1])];
  const A0 = E.legalActions(g, 0, sk[0]).map(a => ({ ...a, skills: sk[0] })), A1 = E.legalActions(g, 1, sk[1]).map(a => ({ ...a, skills: sk[1] }));
  const M = A0.map(a => A1.map(b => cell(g, a, b, samples)));
  const [p0, p1] = solve(M);
  return [A0[sample(blend(p0, strengths[0]), g.rng)], A1[sample(blend(p1, strengths[1]), g.rng)]];
}
module.exports = { chooseActions, evaluate, solve, pickSkills };
