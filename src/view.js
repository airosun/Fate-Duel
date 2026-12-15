// What each player is allowed to see: both sides, their skills, the actions on offer, and the turn reveal.
'use strict';
const E = require('./engine');
const ART = require('../data/art.json');
const { CARD } = E;

const art = p => ({ img: (ART[p.f.id] || {}).front || null, v: 'base' });

// icon file (public/icons/<name>.webp) for an effect on a servant
function iconOf(e) {
  const v = e.value || 0, up = v >= 0;
  switch (e.kind) {
    case 'atk': return up ? 'attack up' : 'attack down';
    case 'def': return up ? 'defense up' : 'defense down';
    case 'card': { const c = [].concat(e.card); return c.length > 1 ? 'buster up' : { B: 'buster up', A: 'arts up', Q: 'quick up' }[c[0]]; }
    case 'cardDef': { const c = (e.vsTrait || []).map(t => ({ cardarts: 'arts', cardbuster: 'buster', cardquick: 'quick' })[E.traitKey(t)])[0] || 'buster'; return `${c} card resist ${up ? 'up' : 'down'}`; }
    case 'critDmg': return up ? 'critical damage up' : 'critical damage down';
    case 'npDmg': return up ? 'np strength up' : 'np strength down';
    case 'npGain': return up ? 'np gain up' : 'np gain down';
    case 'npGainHit': return 'np gain when hit up';
    case 'resist': return up ? 'debuff resist up' : 'debuff resist down';
    case 'success': return up ? 'debuff success up' : 'debuff success down';
    case 'power': return 'power up';
    case 'flatDmg': return 'damage plus';
    case 'flatCut': return 'damage cut';
    case 'critGain': return 'critical gain up';
    case 'critMult': return 'critical gather up';
    case 'critTurn': return 'critical chance per turn';
    case 'healTurn': return 'regen';
    case 'npTurn': return 'np per turn';
    case 'healRecv': return up ? 'heal received up' : 'heal received down';
    case 'buffChance': return 'buff chance up';
    case 'maxHp': return 'max hp up';
    case 'deathResist': return 'death resist up';
    case 'keepBuffs': return 'buff removal resist';
    case 'critTakenChance': return up ? 'critical resist down' : 'critical resist up';
    case 'evade': return 'evade';
    case 'invincible': return 'invincible';
    case 'sureHit': return 'sure hit';
    case 'ignoreDef': return 'ignore defense';
    case 'pierceInvincible': return 'pierce invincible';
    case 'guts': return 'guts';
    case 'debuffImmune': return 'debuff immunity';
    case 'trigger': return 'trigger';
    case 'status': return { stun: 'stun', charm: 'charm', petrify: 'petrify', bind: 'bind', sleep: 'sleep' }[e.status] || 'stun';
    case 'dot': return e.dot;
    case 'fear': return 'terror';
    case 'mark': return `${E.traitKey(e.trait)} trait`;
    case 'cardAs': return 'buster up';
    case 'npChoice': return 'np strength up';
    case 'skillSeal': return 'skill seal';
    case 'npSeal': return 'np seal';
    case 'healBlock': return 'heal block';
    default: return 'trigger';
  }
}
const left = e => e.turns > 0 ? `${e.turns}t` : e.times > 0 ? `${e.times}×` : '';
function tipOf(e) {
  let t = E.describe(e);
  if (e.kind === 'trigger') t = `${e.on === 'onGuts' ? 'When Guts triggers' : e.on === 'beforeAttack' ? 'Before attacking' : `When attacking${e.card ? ` with ${CARD[e.card]}` : ''}`}: ${(e.effects || []).map(E.describe).join(', ')}`;
  if (e.kind === 'guts' && e.then) t += `, then ${e.then.map(E.describe).join(', ')}`;
  const dur = e.turns > 0 ? `${e.turns} turn${e.turns > 1 ? 's' : ''} left` : e.times > 0 ? `${e.times} use${e.times > 1 ? 's' : ''} left` : e.perm ? 'permanent' : '';
  return `${t}${e.vsTrait && !['power', 'resist', 'cardDef'].includes(e.kind) ? '' : ''} · ${e.name}${dur ? ` · ${dur}` : ''}`;
}
// buffs and debuffs shown as icons (class passives are permanent and listed in the kit instead)
function effectList(p, g) {
  const T = g.T, out = [];
  for (const e of p.fx) {
    if (e.cls) continue;
    if (!(E.active(e, T) || (e.start || 0) > T)) continue;
    out.push({ id: iconOf(e), debuff: !!e.debuff, n: e.kind === 'dot' ? e.value : null, t: left(e), tip: tipOf(e), soon: (e.start || 0) > T, perm: !!e.perm });
  }
  return out;
}

function side(g, i) {
  const p = g.p[i], f = p.f, T = g.T;
  return {
    id: f.id, name: f.name, cls: f.cls, art: art(p), hp: Math.max(0, p.hp), maxHp: p.maxHp, dmgTurn: p.dmgTurn || 0, healTurn: p.healTurn || 0, atk: f.atk,
    np: p.np, crit: p.crit, seals: p.seals, sealCd: p.sealCd, maxSeals: E.RULES.SEALS, effects: effectList(p, g),
    skills: f.skills.map((k, j) => ({ name: k.name, icon: k.icon, cd: p.cds[j], maxCd: k.cd, text: k.text, ready: E.canSkill(g, i, j), npChoice: k.effects.some(e => e.kind === 'npChoice') })),
    stunned: E.stunned(p, T),
  };
}

// every card button the player should see this turn, usable or greyed out with the reason
function actionList(g, i) {
  const p = g.p[i], f = p.f, T = g.T, out = [];
  const stun = E.stunned(p, T);
  if (stun) { const st = p.fx.find(e => e.kind === 'status' && E.active(e, T)); out.push({ kind: 'stunned', type: 'X', title: { stun: 'Stunned', charm: 'Charmed', petrify: 'Petrified', bind: 'Bound', sleep: 'Asleep' }[st && st.status] || 'Stunned', sub: 'Your card loses this turn (skills still work)' }); }
  const beat = { B: 'beats Quick', A: 'beats Buster', Q: 'beats Arts' };
  if (!stun) for (const t of ['B', 'A', 'Q']) out.push({ kind: 'basic', type: t, title: `${CARD[t]} Attack`, sub: beat[t] });
  const n = f.np, ready = p.np >= 100 && !E.has(p, 'npSeal', T) && !stun;
  const cards = E.npCards(p, T, p.f.skills.map((_, k) => k).filter(k => E.canSkill(g, i, k)));
  for (const c of cards) {
    const viaSkill = c !== n.card && !E.npCards(p, T).includes(c);
    out.push({ kind: 'np', type: c, title: cards.length > 1 ? `${n.name} (${CARD[c]})` : n.name, sub: `Noble Phantasm · ${CARD[c]} · 100% NP`, needsSkill: viaSkill ? f.skills.findIndex(k => k.effects.some(e => e.kind === 'npChoice')) : null,
      blocked: ready ? null : stun ? 'Stunned' : E.has(p, 'npSeal', T) ? 'NP Sealed' : 'Needs 100% NP' });
  }
  out.push({ kind: 'seal', type: 'CS', title: 'Command Seal', sub: `Invincible this turn · ${p.seals} left`,
    blocked: p.seals <= 0 ? 'No seals left' : p.sealCd > 0 ? `Ready in ${p.sealCd} turn${p.sealCd > 1 ? 's' : ''}` : null });
  return out;
}

function actLabel(g, i, a) {
  const p = g.p[i], f = p.f;
  if (a.kind === 'np') return { title: f.np.name, sub: `NOBLE PHANTASM · ${CARD[a.type]}`, type: 'NP', card: a.type };
  if (a.kind === 'seal') return { title: 'Command Seal', sub: 'Invincible', type: 'CS' };
  if (a.kind === 'stunned') return { title: a.by ? { Stun: 'Stunned', Charm: 'Charmed', Petrify: 'Petrified', Bind: 'Bound', Sleep: 'Asleep' }[a.by] || a.by : 'Stunned', sub: a.was ? `${actLabel(g, i, a.was).title} is lost` : 'Automatically loses', type: 'X' };
  return { title: `${CARD[a.type]} Attack`, sub: CARD[a.type], type: a.type };
}

function view(g, seat, pending, reveal) {
  let rv = null;
  if (reveal) {
    const pick = a => (seat === 1 ? [a[1], a[0]] : a);
    rv = { turn: reveal.turn, kind: reveal.kind, winner: reveal.winner < 0 ? -1 : reveal.winner === seat ? 'me' : 'opp', acts: pick(reveal.acts), skills: pick(reveal.skills || [[], []]),
      before: Object.fromEntries(Object.entries(reveal.before).map(([k, v]) => [k, pick(v)])),
      events: reveal.events, announce: (reveal.announce || []).map(a => ({ side: a.side === seat ? 'me' : 'opp', text: a.text })) };
  }
  return { turn: g.T, over: g.over, winner: g.winner, seat, me: side(g, seat), opp: side(g, 1 - seat),
    actions: g.over ? [] : actionList(g, seat), waiting: !!pending[seat], oppReady: !!pending[1 - seat], reveal: rv };
}
const snapshot = g => ({ hp: g.p.map(p => Math.max(0, p.hp)), maxHp: g.p.map(p => p.maxHp), np: g.p.map(p => p.np), crit: g.p.map(p => p.crit), seals: g.p.map(p => p.seals), art: g.p.map(art) });
module.exports = { view, actLabel, art, snapshot };
