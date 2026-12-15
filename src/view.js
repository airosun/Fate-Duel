// What each player is allowed to see: both sides, the actions on offer, and the turn reveal.
'use strict';
const E = require('./engine');
const ART = require('../data/art.json');
const { CARD } = E;
const { TRAIT_NAMES: TRAIT_LABEL } = require('./kits');

const art = p => ({ img: (ART[p.f.id] || {}).front || null, v: 'base' });
const left = (e, T) => (e.until === Infinity ? null : e.until - T + 1);
const turns = n => `${n} turn${n > 1 ? 's' : ''}`;

function effectList(p, g) {
  const T = g.T, out = [];
  for (const kind of Object.keys(E.DOT)) {
    const ds = p.dots.filter(d => d.kind === kind); if (!ds.length) continue;
    const per = ds.reduce((a, d) => a + d.x, 0), t = Math.max(...ds.map(d => d.left));
    out.push({ id: kind, debuff: true, n: per, t, tip: `${E.DOT[kind]}: takes ${per} damage at the end of each turn for ${turns(t)}.` });
  }
  const show = (id, debuff, tip, n) => { const es = p.fx.filter(e => e.id === id && (E.active(e, T) || e.start > T)); if (!es.length) return;
    const t = Math.max(...es.map(e => left(e, T) || 0)) || null; out.push({ id, debuff, n: n !== undefined ? n : es.reduce((a, e) => a + (e.n || 0), 0) || undefined, t, tip: tip(es, t) }); };
  show('atkUp', false, (es, t) => `ATK Up: +${es.reduce((a, e) => a + e.n, 0)} damage on every hit (${es[0].name}), ${turns(t)}.`);
  show('atkDown', true, (es, t) => `ATK Down: −${es.reduce((a, e) => a + e.n, 0)} damage on every hit (${es[0].name}), ${turns(t)}.`);
  show('defDown', true, (es, t) => `Defense Down: takes +${es.reduce((a, e) => a + e.n, 0)} damage from the opponent's hits (${es[0].name}), ${turns(t)}.`);
  show('cut', false, (es, t) => `Damage Cut: every hit taken is ${es.reduce((a, e) => a + e.n, 0)} lower (${es[0].name}), ${turns(t)}.`);
  show('evade', false, es => `Evade: the next ${es[0].n} basic or Special hit${es[0].n > 1 ? 's' : ''} deal no damage. Noble Phantasms still land.`);
  show('nextCard', false, es => `${es[0].name}: the next ${CARD[es[0].card]} win deals +${es[0].n}.`);
  show('pierce', false, es => `${es[0].name}: the next win ignores defensive buffs (damage cut, Evade and similar).`, null);
  show('noHeal', true, (es, t) => `Heal Block: can't heal (${es[0].name}), ${turns(t)}.`, null);
  show('passiveOff', true, (es, t) => `Passive Seal: ${p.pv.name} is switched off (${es[0].name})${t ? `, ${turns(t)}` : ' for the whole battle'}.`, null);
  show('ward', false, es => `Debuff Immune (${es[0].name}): the next ${es[0].n} debuff${es[0].n > 1 ? 's are' : ' is'} blocked.`);
  show('guts', false, es => `Guts (${es[0].name}): survives the next lethal hit with ${es[0].n} HP.`, null);
  show('stun', true, () => `Stunned: this turn's action automatically loses.`, null);
  show('charm', true, () => `Charmed: this turn's action automatically loses.`, null);
  for (const e of p.fx.filter(e => e.id === 'mark' && E.active(e, T))) out.push({ id: 'mark', icon: `mark_${e.trait}`, n: null, tip: `Marked as ${TRAIT_LABEL[e.trait] || e.trait} (${e.name}): counts as that trait for attacks, ${turns(e.until - T + 1)}.` });
  show('sleep', true, () => `Asleep: this turn's action automatically loses.`, null);
  show('bind', true, () => `Bound: this turn's action automatically loses.`, null);
  show('petrify', true, () => `Petrified: can't play Buster this turn.`, null);
  show('terror', true, (es, t) => `Terror (${es[0].name}): ${es[0].chance}% chance each turn to freeze up the next turn, ${turns(t)}.`, null);
  show('madness', true, () => `Madness: this turn's action is random.`, null);
  show('spSeal', true, (es, t) => `Skill Seal (${es[0].name}): can't use the Special, ${turns(t)}.`, null);
  show('npGainUp', false, es => `NP Gain Up (${es[0].name}): +${es.reduce((a, e) => a + e.n, 0)}% NP from every source.`);
  show('npUp', false, (es, t) => `NP Strength Up (${es[0].name}): Noble Phantasm +${es.reduce((a, e) => a + e.n, 0)} damage, ${turns(t)}.`);
  show('spDisc', false, (es, t) => `${es[0].name}: the Special costs ${es.reduce((a, e) => a + e.n, 0)} less Mana, ${turns(t)}.`);
  if (p.pv.hands && p.mem.hand) out.push({ id: 'hand', n: p.mem.hand === 'left' ? 'L' : 'R', tip: p.mem.hand === 'left' ? 'Left Hand: Xanadu Matrix. Whenever he removes the opponent\'s buffs, his next win deals +2 per buff removed (up to +6).' : 'Right Hand: Evil Eater. Whenever he removes the opponent\'s buffs, he charges 10% NP per buff removed (up to 30%).' });
  if (p.mem.fore > 0) out.push({ id: 'foresight', n: p.mem.fore, tip: `${p.pv.name}: Foresight ×${p.mem.fore}. The next exchange that would lose becomes a whiff.` });
  if (p.mem.lastStand === T) out.push({ id: 'laststand', tip: `${p.pv.name}: last stand. He can't fall before his Noble Phantasm lands, then falls unless it ends the fight.` });
  if (p.mem.nextWin) out.push({ id: 'nextCard', n: p.mem.nextWin, tip: `${p.pv.name}: the next win deals +${p.mem.nextWin}.` });
  const on = !E.sealed(p, T), pv = p.pv;
  if (p.armor && on) out.push({ id: 'armor', n: p.armor, tip: `${pv.armorName || pv.name}: takes ${p.armor} less damage from every hit${pv.armorExcept ? ` except ${CARD[pv.armorExcept]} hits` : ''}.` });
  if (p.revives > 0 && on) out.push({ id: 'revive', n: p.revives, tip: `${pv.name}: ${p.revives} revive${p.revives > 1 ? 's' : ''} left.` });
  if (p.survivesLeft > 0 && on) out.push({ id: 'guts', n: p.survivesLeft > 1 ? p.survivesLeft : undefined, tip: `${pv.name}: survives the next lethal hit with 1 HP${p.survivesLeft > 1 ? ` (${p.survivesLeft} left)` : ''}.` });
  if (p.f.cp.dataPreservation && !p.survived) out.push({ id: 'guts', tip: 'Spirit Origin Data Preservation: survives the next lethal hit with 1 HP (once per battle).' });
  return out;
}

function side(g, i) {
  const p = g.p[i], f = p.f;
  return {
    id: f.id, name: f.name, cls: f.cls, art: art(p), hp: Math.max(0, p.hp), maxHp: p.maxHp, dmgTurn: p.dmgTurn || 0, healTurn: p.healTurn || 0, atk: f.atk,
    np: p.np, mana: p.mana, maxMana: p.maxMana, crit: p.crit, seals: p.seals, maxSeals: Math.max(3, E.RULES.SEALS + (p.pv.extraSeal || 0)), passive: p.pv.name, effects: effectList(p, g),
  };
}

// every button the player should see this turn, usable or greyed out with the reason
function actionList(g, i) {
  const p = g.p[i], f = p.f, legal = E.legalActions(g, i), has = a => legal.some(l => E.sameAct(l, a)), T = g.T;
  if (p.mem.lastStand === T) return legal.map(a => ({ ...a, title: f.np.name, sub: 'Last stand: the Noble Phantasm is all he has' }));
  if (E.stunned(p, T)) return [{ kind: 'stunned', type: 'X', title: E.hasFx(p, 'charm', T) ? 'Charmed' : E.hasFx(p, 'bind', T) ? 'Bound' : E.hasFx(p, 'sleep', T) ? 'Asleep' : 'Stunned', sub: 'Your action automatically loses this turn' }];
  const pet = E.petrified(p, T) ? 'Petrified' : null, out = [];
  const beat = { B: 'beats Quick', A: 'beats Buster', Q: 'beats Arts' };
  for (const t of ['B', 'A', 'Q']) out.push({ kind: 'basic', type: t, title: `${CARD[t]} Attack`, sub: beat[t], blocked: has({ kind: 'basic', type: t }) ? null : pet || 'Blocked' });
  const s = f.special;
  const cost = E.spCost(g, p);
  out.push({ kind: 'sp', type: s.card, title: s.name, sub: `Special · ${CARD[s.card]} · ${cost} Mana`,
    blocked: has({ kind: 'sp', type: s.card }) ? null : (pet && s.card === 'B' ? pet : E.hasFx(p, 'spSeal', T) ? 'Skill Sealed' : `Needs ${cost} Mana`) });
  const n = f.np;
  if (n.modes) for (const m of Object.keys(n.modes)) out.push({ kind: 'np', type: m, title: `${n.name} (${CARD[m]})`, sub: 'Noble Phantasm · 100% NP', blocked: has({ kind: 'np', type: m }) ? null : 'Needs 100% NP' });
  else out.push({ kind: 'np', type: n.card, title: n.name, sub: `Noble Phantasm · ${CARD[n.card]} · 100% NP`, blocked: has({ kind: 'np', type: n.card }) ? null : 'Needs 100% NP' });
  out.push({ kind: 'seal', type: 'CS', title: 'Command Seal', sub: `Invincible this turn · ${p.seals} left`, blocked: has({ kind: 'seal', type: 'CS' }) ? null : 'No seals left' });
  return out;
}

function actLabel(g, i, a) {
  const p = g.p[i], f = p.f;
  if (a.kind === 'np') return { title: f.np.name, sub: `NOBLE PHANTASM · ${CARD[a.type]}`, type: 'NP', card: a.type };
  if (a.kind === 'sp') return { title: f.special.name, sub: `Special · ${CARD[a.type]}`, type: a.type, sp: true };
  if (a.kind === 'seal') return { title: 'Command Seal', sub: 'Invincible', type: 'CS' };
  if (a.kind === 'stunned') return { title: 'Stunned', sub: 'Automatically loses', type: 'X' };
  return { title: `${CARD[a.type]} Attack`, sub: CARD[a.type], type: a.type };
}

function view(g, seat, pending, reveal) {
  let rv = null;
  if (reveal) {
    const pick = a => (seat === 1 ? [a[1], a[0]] : a);
    rv = { turn: reveal.turn, kind: reveal.kind, winner: reveal.winner < 0 ? -1 : reveal.winner === seat ? 'me' : 'opp', acts: pick(reveal.acts),
      before: Object.fromEntries(Object.entries(reveal.before).map(([k, v]) => [k, pick(v)])),
      events: reveal.events, announce: (reveal.announce || []).map(a => ({ side: a.side === seat ? 'me' : 'opp', text: a.text })) };
  }
  return { turn: g.T, over: g.over, winner: g.winner, seat, me: side(g, seat), opp: side(g, 1 - seat),
    actions: g.over ? [] : actionList(g, seat), waiting: !!pending[seat], oppReady: !!pending[1 - seat], reveal: rv };
}
const snapshot = g => ({ hp: g.p.map(p => Math.max(0, p.hp)), np: g.p.map(p => p.np), mana: g.p.map(p => p.mana), crit: g.p.map(p => p.crit), seals: g.p.map(p => p.seals), art: g.p.map(art) });
module.exports = { view, actLabel, art, snapshot };
