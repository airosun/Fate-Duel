// Fate/Duel v3 engine: Buster / Arts / Quick, three FGO skills on FGO cooldowns (used during the reveal, before the
// cards are compared), a Noble Phantasm at 100% NP with its FGO effects, the Bond CE as the Unique Passive, FGO class
// passives, and three Command Seals (Invincible for a turn: the only sure way to stop a Noble Phantasm).
'use strict';

const RULES = {
  MULT: { B: 1.2, A: 1, Q: 0.9 },     // damage of a winning card (× ATK)
  NP_WIN: { B: 0, A: 20, Q: 10 },     // NP gauge for winning with the card
  CRIT_WIN: { B: 10, A: 0, Q: 25 },   // crit chance banked for winning with the card
  CRIT_BONUS: { A: { np: 10 }, Q: { crit: 10 } }, // extra reward when an Arts or Quick win crits
  NP_HIT: 5,                          // NP gauge for taking a hit
  CRIT_MULT: 1.5,                     // a crit multiplies the card's damage (crit damage buffs add to it)
  NP_CARD: { B: 1.5, A: 1, Q: 0.8 },  // Noble Phantasm damage: ATK × card × NP% × K
  NP_K: { st: 0.20, aoe: 0.36 },
  SEALS: 3,
  SEAL_CD: 5,                         // turns before another Command Seal can be used
  TURN_CAP: 150,
};
const B = 'B', A = 'A', Q = 'Q';
const BEATS = { Q: A, A: B, B: Q };   // Quick beats Arts, Arts beats Buster, Buster beats Quick
const CARD = { B: 'Buster', A: 'Arts', Q: 'Quick' };
const STATUS = { stun: 'Stun', charm: 'Charm', petrify: 'Petrify', bind: 'Bind', sleep: 'Sleep' };
const DOT = { curse: 'Curse', poison: 'Poison', burn: 'Burn' };
const MENTAL = new Set(['charm', 'fear', 'sleep']);
// effects whose number is good for the holder when positive
const STAT_KINDS = new Set(['atk', 'def', 'card', 'critDmg', 'npDmg', 'npGain', 'npGainHit', 'resist', 'success', 'power', 'flatDmg', 'flatCut',
  'critGain', 'critMult', 'critTurn', 'healTurn', 'npTurn', 'healRecv', 'buffChance', 'cardDef', 'maxHp', 'deathResist', 'keepBuffs', 'critTakenChance']);

// ---------- RNG ----------
function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// ---------- log ----------
function emit(g, text) { if (g.events) g.events.push(text); }
function announce(g, p, text) { if (!g.events) return; g.events.push('★ ' + text); (g.announce = g.announce || []).push({ side: g.p.indexOf(p), text }); }
const nameOf = p => p.f.name;
function stat(g, p) { return g && g.stats ? g.stats[g.p.indexOf(p)] : null; }
function ustat(g, p, key, n = 1) { const st = stat(g, p); if (!st || !n) return; st.unique = st.unique || {}; st.unique[key] = (st.unique[key] || 0) + n; }
const oppOf = (g, p) => g.p[1 - g.p.indexOf(p)];
const fmt = n => (Math.round(n * 10) / 10).toString();

// ---------- players ----------
function makePlayer(f) {
  return { f, hp: f.hp, maxHp: f.hp, np: 0, crit: 0, seals: RULES.SEALS, sealCd: 0, cds: f.skills.map(() => 0), fx: [], mem: {}, hist: [],
    dmgTurn: 0, healTurn: 0, hitTurn: false, dealtTurn: 0, inv: false, skillsUsed: [] };
}
const clonePlayer = p => ({ ...p, cds: p.cds.slice(), fx: p.fx.map(e => ({ ...e })), mem: { ...p.mem }, hist: p.hist.slice(-4), skillsUsed: [] });
function newGame(fA, fB, seed) {
  const g = { T: 0, p: [makePlayer(fA), makePlayer(fB)], rng: makeRng(seed), over: false, winner: null };
  // class passives and the Unique Passive (Bond CE) are permanent and can't be removed
  g.p.forEach((p, i) => {
    for (const c of p.f.cp) for (const e of c.effects) addFx(g, p, e, c.name, { side: i, start: 0, perm: true, cls: true });
    for (const e of p.f.bond.effects) addFx(g, p, e, p.f.bond.name, { side: i, start: 0, perm: true });
  });
  g.T = 1; return g;
}
function cloneGame(g) { return { T: g.T, p: [clonePlayer(g.p[0]), clonePlayer(g.p[1])], rng: g.rng, over: g.over, winner: g.winner, sim: true }; }

// ---------- effects ----------
// an effect stays on the servant for `turns` turns counted from `start` (-1 = for good) and/or `times` uses (-1 = unlimited)
const active = (e, T) => (e.start || 0) <= T && e.turns !== 0 && e.times !== 0;
const live = (p, T) => p.fx.filter(e => active(e, T));
const traitKey = t => String(t || '').replace(/^Apply Trait\s*[[(](.*)[\])]$/i, '$1').toLowerCase().replace(/[^a-z]/g, '');
// FGO traits: the servant's own, traits applied for a while (Ascalon), and the state-based ones (Poisoned, Cursed, immobilized)
function hasTrait(p, t, T) {
  const k = traitKey(t);
  if (k === 'buffpoison') return live(p, T).some(e => e.kind === 'dot' && e.dot === 'poison');
  if (k === 'buffcurse') return live(p, T).some(e => e.kind === 'dot' && e.dot === 'curse');
  if (k === 'buffburn') return live(p, T).some(e => e.kind === 'dot' && e.dot === 'burn');
  if (k === 'buffimmobilize') return live(p, T).some(e => e.kind === 'status' && ['stun', 'petrify', 'bind'].includes(e.status));
  if (k === 'unknown' || !k) return true;
  return p.f.tset.has(k) || live(p, T).some(e => e.kind === 'mark' && traitKey(e.trait) === k);
}
const traitsOk = (p, list, T) => !list || !list.length || list.some(t => hasTrait(p, t, T));
// sum of an effect kind on a servant; `fit` narrows it (card, trait...)
function sum(p, kind, T, fit) { let s = 0; for (const e of p.fx) if (e.kind === kind && active(e, T) && (!fit || fit(e))) s += e.value || 0; return s; }
const has = (p, kind, T, fit) => p.fx.some(e => e.kind === kind && active(e, T) && (!fit || fit(e)));
const cardKey = t => ({ cardarts: A, cardbuster: B, cardquick: Q })[traitKey(t)];
const isBuff = e => !e.debuff;
// what kind of debuff something is, for resist / success effects that only cover some kinds
function debuffKinds(e) {
  const k = new Set(['negative', 'buffnegativeeffect']);
  if (e.kind === 'status') { k.add(e.status); if (MENTAL.has(e.status)) k.add('mental'); if (['stun', 'petrify', 'bind'].includes(e.status)) k.add('buffimmobilize'); }
  if (e.kind === 'fear') { k.add('mental'); k.add('fear'); }
  if (e.kind === 'dot') { k.add(e.dot); k.add('buff' + e.dot); }
  if (['atk', 'def', 'card', 'npDmg', 'power', 'critDmg'].includes(e.kind) && (e.value || 0) < 0) k.add('decreasedamage');
  return k;
}
const coversKind = (list, kinds) => !list || !list.length || list.some(t => kinds.has(traitKey(t).replace(/effect$/, '').replace(/^buff(negative)$/, 'negative')) || kinds.has(traitKey(t)));

const STAT_NAMES = { atk: 'ATK', def: 'DEF', critDmg: 'crit damage', npDmg: 'NP damage', npGain: 'NP gain', npGainHit: 'NP gain when hit', resist: 'debuff resist',
  success: 'debuff success', power: 'damage', healRecv: 'healing received', buffChance: 'chance of chance-based buffs', deathResist: 'death resist',
  keepBuffs: 'buff-removal resist', critTakenChance: 'chance to be crit' };
const TRAIT_LABEL = { buffcurse: 'Cursed', buffpoison: 'Poisoned', buffburn: 'Burned', buffimmobilize: 'immobilized (Stun/Petrify/Bind)', wildbeast: 'Wild Beast',
  weaktoenumaelish: 'Servants', mental: 'mental debuffs', negative: 'debuffs', buffnegativeeffect: 'debuffs', buffmentaleffect: 'mental debuffs', decreasedamage: 'damage-down debuffs' };
const traitLabel = t => TRAIT_LABEL[traitKey(t)] || (traitKey(t).charAt(0).toUpperCase() + traitKey(t).slice(1));
const turnsTxt = e => e.turns > 0 ? ` (${e.turns} turn${e.turns > 1 ? 's' : ''})` : e.times > 0 ? ` (${e.times} time${e.times > 1 ? 's' : ''})` : '';
function describe(e) {
  const v = e.value || 0, sg = v >= 0 ? '+' : '−', av = fmt(Math.abs(v));
  if (STAT_NAMES[e.kind]) return `${STAT_NAMES[e.kind]} ${sg}${av}%${e.vsTrait && ['power', 'resist', 'def'].includes(e.kind) && traitKey(e.vsTrait[0]) !== 'negative' && traitKey(e.vsTrait[0]) !== 'unknown' ? ` vs ${e.vsTrait.map(traitLabel).join('/')}` : ''}${e.ifSelf && e.kind === 'success' ? ` for ${e.ifSelf.map(traitLabel).join('/')}` : ''}`;
  switch (e.kind) {
    case 'card': return `${[].concat(e.card).map(c => CARD[c]).join('/')} ${sg}${av}%`;
    case 'cardDef': return `${(e.vsTrait || []).map(cardKey).map(c => CARD[c]).join('/')} resist ${sg}${av}%`;
    case 'flatDmg': return `+${av} damage per hit`;
    case 'flatCut': return `takes ${av} less damage per hit`;
    case 'critGain': return `${sg}${av}% crit chance banked per win`;
    case 'critMult': return `crit chance gains ×${fmt(1 + v)}`;
    case 'critTurn': return `+${av}% crit chance each turn`;
    case 'healTurn': return `heals ${av} HP each turn`;
    case 'npTurn': return `+${av}% NP each turn`;
    case 'maxHp': return `max HP ${sg}${av}`;
    case 'guts': return `Guts (${e.hp} HP)`;
    case 'evade': return 'Evade';
    case 'invincible': return 'Invincible';
    case 'sureHit': return 'Sure Hit';
    case 'ignoreDef': return 'Ignore DEF';
    case 'pierceInvincible': return 'Pierce Invincible';
    case 'debuffImmune': return 'Debuff Immune';
    case 'status': return STATUS[e.status] || e.status;
    case 'dot': return `${DOT[e.dot] || e.dot} ${av}/turn`;
    case 'fear': return `Fear (${e.chance}% chance each turn to be Stunned)`;
    case 'mark': return `counts as ${traitLabel(e.trait)}`;
    case 'cardAs': return `every card hits as ${CARD[e.card]}`;
    case 'npChoice': return `Noble Phantasm counts as ${e.cards.map(c => CARD[c]).join(' or ')}`;
    case 'trigger': return 'triggered effect';
    case 'skillSeal': return 'Skill Seal'; case 'npSeal': return 'NP Seal'; case 'healBlock': return 'Heal Block';
    default: return e.kind;
  }
}

function gainNp(g, p, n, why, mult) {
  if (!n || p.hp <= 0) return;
  if (n > 0 && mult) n = Math.round(n * (1 + mult / 100));
  const b = p.np; p.np = Math.max(0, Math.min(100, p.np + n));
  if (p.np !== b && why) emit(g, `${nameOf(p)} ${p.np > b ? 'gains' : 'loses'} ${Math.abs(p.np - b)}% NP (${why}).`);
}
function bankCrit(g, p, n, why) {
  n = Math.round(n * 10) / 10; if (!n) return; const b = p.crit; p.crit = Math.max(0, Math.min(100, Math.round((p.crit + n) * 10) / 10));
  if (p.crit !== b) emit(g, `${nameOf(p)} ${p.crit > b ? 'banks' : 'loses'} ${fmt(Math.abs(p.crit - b))}% crit chance${why ? ` (${why})` : ''}: ${fmt(p.crit)}%.`);
}
function heal(g, p, n, why) {
  if (p.hp <= 0 || n <= 0) return;
  if (has(p, 'healBlock', g.T)) { emit(g, `${nameOf(p)} can't heal (${why}).`); return; }
  n = Math.round(n * Math.max(0, 1 + sum(p, 'healRecv', g.T) / 100)); if (n <= 0) return;
  const b = p.hp; p.hp = Math.min(p.maxHp, p.hp + n); p.healTurn += p.hp - b;
  const st = stat(g, p); if (st) st.healed += p.hp - b;
  if (p.hp > b) emit(g, `${nameOf(p)} heals ${p.hp - b} HP (${why}).`);
}
function selfDmg(g, p, n, why) {
  if (n <= 0 || p.hp <= 0) return;
  p.hp -= n; p.dmgTurn += n; const st = stat(g, p); if (st) st.otherTaken += n;
  emit(g, `${nameOf(p)} takes ${n} damage (${why}).`);
  afterDamage(g, p);
}
function removeBuffs(g, p, why) {
  const T = g.T, gone = p.fx.filter(e => !e.perm && isBuff(e) && active(e, T));
  if (!gone.length) return 0;
  const keep = sum(p, 'keepBuffs', T);
  const lost = gone.filter(() => !(keep > 0 && g.rng() * 100 < keep));
  p.fx = p.fx.filter(e => !lost.includes(e));
  if (lost.length) emit(g, `${nameOf(p)} loses ${lost.length} buff${lost.length > 1 ? 's' : ''} (${why}).`);
  if (lost.some(e => e.kind === 'maxHp')) fixMaxHp(p, T);
  return lost.length;
}
function cleanse(g, p, why) {
  const T = g.T, gone = p.fx.filter(e => !e.perm && !isBuff(e));
  if (!gone.length) return;
  p.fx = p.fx.filter(e => e.perm || isBuff(e));
  emit(g, `${nameOf(p)}'s debuffs are removed (${why}).`);
  if (gone.some(e => e.kind === 'maxHp')) fixMaxHp(p, T);
}
function fixMaxHp(p, T) { p.maxHp = p.f.hp + sum(p, 'maxHp', T); p.hp = Math.min(p.hp, p.maxHp); }

// does a debuff from src land on p? FGO chance: base + debuff success − debuff resist
function lands(g, src, p, e) {
  const T = g.T, kinds = debuffKinds(e);
  const im = p.fx.find(x => x.kind === 'debuffImmune' && active(x, T));
  if (im) { if (im.times > 0) im.times--; announce(g, p, `Debuff Immune! ${nameOf(p)} shrugs off ${describe(e)} (${im.name}).`); return false; }
  const succ = sum(src, 'success', T, x => coversKind(x.ifSelf, kinds));
  const res = sum(p, 'resist', T, x => coversKind(x.vsTrait, kinds));
  const chance = (e.chance === undefined ? 100 : e.chance) + succ - res;
  if (chance >= 100 || g.rng() * 100 < chance) return true;
  announce(g, p, `Resist! ${nameOf(p)} resists ${describe(e)}.`); ustat(g, p, 'Debuffs resisted');
  return false;
}

// put one FGO effect on its target. o: { side (who applied it), start, perm, src name }
function addFx(g, p, e, name, o = {}) {
  const T = g.T, entry = { ...e, name, side: o.side, start: o.start === undefined ? T : o.start, perm: !!o.perm, cls: !!o.cls };
  if (entry.turns === undefined) entry.turns = -1;
  if (entry.times === undefined) entry.times = -1;
  if (entry.kind === 'evade' && entry.times === -1 && entry.turns === -1) entry.turns = 1;
  entry.debuff = o.side !== undefined && o.side !== g.p.indexOf(p) ? true : STAT_KINDS.has(e.kind) && (e.value || 0) < 0 && e.kind !== 'cardDef' || ['status', 'dot', 'fear', 'skillSeal', 'npSeal', 'healBlock'].includes(e.kind);
  if (e.kind === 'cardDef') entry.debuff = (e.value || 0) < 0;
  delete entry.who; delete entry.chance; if (e.kind === 'fear') entry.chance = e.chance;
  p.fx.push(entry);
  if (entry.kind === 'maxHp' && active(entry, T)) { p.maxHp += entry.value; p.hp += entry.value; }
  return entry;
}

// apply a list of FGO effects from `src`. o: { start, name, npHit: callback when a damage entry is reached }
function applyList(g, src, list, name, o = {}) {
  const T = g.T, i = g.p.indexOf(src), opp = oppOf(g, src);
  for (const e of list || []) {
    if (e.kind === 'damage') { if (o.npHit) o.npHit(e); continue; }
    const tgt = e.who === 'opp' ? opp : src;
    if (tgt.hp <= 0 && !(tgt === src && src.hp > 0)) continue;
    if (e.who === 'opp' && o.blocked) continue;
    if (e.ifTarget && !traitsOk(tgt, e.ifTarget, T)) { emit(g, `${describe(e)} has no effect on ${nameOf(tgt)} (${name}).`); continue; }
    const start = o.start === undefined ? T : o.start;
    const onOpp = tgt !== src;
    // buffs that only have a chance (Imperial Privilege)
    if (!onOpp && e.chance !== undefined && e.kind !== 'fear') {
      const ch = e.chance + sum(src, 'buffChance', T);
      if (g.rng() * 100 >= ch) { emit(g, `${name}: ${describe(e)} fails (${fmt(Math.min(100, ch))}% chance).`); continue; }
    }
    switch (e.kind) {
      case 'heal': heal(g, tgt, e.value, name); break;
      case 'np':
        if (onOpp) { if (lands(g, src, tgt, { kind: 'np', chance: e.chance })) gainNp(g, tgt, e.value < 0 ? e.value : -e.value, name); }
        else gainNp(g, tgt, e.value, name);
        break;
      case 'crit': bankCrit(g, tgt, onOpp ? -Math.abs(e.value) : e.value, name); break;
      case 'cleanse': cleanse(g, tgt, name); break;
      case 'strip': { const n = removeBuffs(g, tgt, name); if (n) ustat(g, src, 'Buffs removed', n); break; }
      case 'death': break;   // handled by the Noble Phantasm itself
      case 'raw': emit(g, `${name}: ${e.name || e.buff} has no effect here.`); break;
      default: {
        if (onOpp && !lands(g, src, tgt, e)) break;
        const fx = addFx(g, tgt, e, name, { side: i, start });
        if (e.kind === 'status') announce(g, tgt, `${STATUS[e.status] || e.status}! ${nameOf(tgt)}${start <= T ? "'s card this turn automatically loses" : "'s next card automatically loses"}${fx.turns > 1 ? ` (${fx.turns} turns)` : ''}.`);
        else if (e.kind === 'fear') announce(g, tgt, `Fear! ${nameOf(tgt)} may freeze up each turn for ${fx.turns} turns.`);
        else if (e.kind === 'dot') emit(g, `${nameOf(tgt)} is hit with ${describe(e)}${turnsTxt(fx)} (${name}).`);
        else if (e.kind !== 'trigger') emit(g, `${nameOf(tgt)}: ${describe(e)}${turnsTxt(fx)} (${name}).`);
      }
    }
  }
}

// triggered effects (Knight of Utopia, Bond CEs...): on = 'onAttack' | 'beforeAttack' | 'onGuts'
function fire(g, p, on, card) {
  const T = g.T;
  for (const e of p.fx.slice()) {
    if (e.kind !== 'trigger' || e.on !== on || !active(e, T) || p.hp <= 0) continue;
    if (e.card && card && e.card !== card) continue;
    applyList(g, p, e.effects, e.name, { start: on === 'beforeAttack' ? T : T + 1 });
  }
}

// ---------- damage ----------
// o: { base, card, np, crit, ignoreDef, vs: {trait list, mult}, label }
function damage(g, att, def, o) {
  const T = g.T;
  const atkP = sum(att, 'atk', T), defRaw = sum(def, 'def', T), defP = o.ignoreDef || has(att, 'ignoreDef', T) ? Math.min(0, defRaw) : defRaw;
  const cardP = sum(att, 'card', T, e => [].concat(e.card).includes(o.card)) - sum(def, 'cardDef', T, e => (e.vsTrait || []).some(t => cardKey(t) === o.card));
  const powP = sum(att, 'power', T, e => traitsOk(def, e.vsTrait, T)) + (o.np ? sum(att, 'npDmg', T) : 0);
  let d = o.base * Math.max(0.1, 1 + (atkP - defP) / 100) * Math.max(0.1, 1 + cardP / 100) * Math.max(0.1, 1 + powP / 100);
  if (o.vs && o.vs.trait && traitsOk(def, o.vs.trait, T)) d *= o.vs.mult / 100;
  if (o.crit) d *= RULES.CRIT_MULT + sum(att, 'critDmg', T) / 100;
  d += sum(att, 'flatDmg', T) - sum(def, 'flatCut', T);
  return Math.max(0, Math.round(d));
}
// one hit: Evade and Invincible first (Sure Hit / Pierce Invincible go through), then the damage
function hit(g, att, def, o) {
  const T = g.T;
  if (o.sealed) { announce(g, def, `Invincible! The Command Seal stops ${o.label}.`); ustat(g, def, o.np ? 'Noble Phantasms stopped' : 'Hits blocked'); return { d: 0, blocked: true }; }
  const inv = def.fx.find(e => e.kind === 'invincible' && active(e, T));
  if (inv && !has(att, 'pierceInvincible', T)) { if (inv.times > 0) inv.times--; announce(g, def, `Invincible! ${nameOf(def)} takes no damage from ${o.label} (${inv.name}).`); return { d: 0, blocked: true }; }
  const ev = def.fx.find(e => e.kind === 'evade' && active(e, T));
  if (ev && !has(att, 'sureHit', T)) { if (ev.times > 0) ev.times--; announce(g, def, `Evade! ${nameOf(def)} dodges ${o.label} (${ev.name}).`); ustat(g, def, 'Hits evaded'); return { d: 0, blocked: true }; }
  if ((inv && has(att, 'pierceInvincible', T)) || (ev && has(att, 'sureHit', T))) emit(g, `${nameOf(att)}'s ${o.label} goes straight through ${inv ? 'Invincible' : 'Evade'}.`);
  const d = damage(g, att, def, o);
  def.hp -= d; def.dmgTurn += d; att.dealtTurn += d;
  if (d > 0) { def.hitTurn = true; gainNp(g, def, RULES.NP_HIT, null, sum(def, 'npGainHit', T)); }
  if (g.stats) {
    const a = stat(g, att), b = stat(g, def); a.dealt += d; b.hitTaken += d;
    if (d > a.biggest) { a.biggest = d; a.biggestWith = o.label; a.biggestTurn = T; }
    if (o.np) a.npDamage += d; if (o.crit) a.crits++;
  }
  emit(g, `${nameOf(att)}'s ${o.label}${o.crit ? ' (critical)' : ''} deals ${d} to ${nameOf(def)}.`);
  afterDamage(g, def);
  return { d, blocked: false };
}
// Guts: survive a lethal hit
function afterDamage(g, p) {
  const T = g.T;
  if (p.hp > 0) return;
  const gu = p.fx.find(e => e.kind === 'guts' && active(e, T));
  if (!gu) return;
  if (gu.times > 0) gu.times--;
  p.hp = Math.max(1, Math.min(p.maxHp, gu.hp || 1));
  announce(g, p, `Guts! ${nameOf(p)} hangs on with ${p.hp} HP (${gu.name}).`); ustat(g, p, 'Guts used');
  fire(g, p, 'onGuts');
  if (gu.then) applyList(g, p, gu.then, gu.name, { start: T + 1 });
}

// ---------- skills ----------
const skillSealed = (p, T) => has(p, 'skillSeal', T);
function canSkill(g, i, k) { const p = g.p[i]; return !!p.f.skills[k] && p.cds[k] <= 0 && !skillSealed(p, g.T) && p.hp > 0; }
function useSkills(g, i, list) {
  const p = g.p[i], T = g.T, used = [];
  for (const k of [...new Set(list || [])].sort()) if (canSkill(g, i, k)) { used.push(k); p.cds[k] = p.f.skills[k].cd; }
  p.skillsUsed = used;
  return used;
}

// ---------- actions ----------
// { kind: 'basic'|'np'|'seal'|'stunned', type: 'B'|'A'|'Q'|'CS'|'X', skills?: [0,1,2] }
const STUNS = Object.keys(STATUS);
const stunned = (p, T) => p.fx.some(e => e.kind === 'status' && STUNS.includes(e.status) && active(e, T));
const npCards = (p, T, extra) => {
  const ch = p.fx.filter(e => e.kind === 'npChoice' && active(e, T)).flatMap(e => e.cards);
  const sk = (extra || []).flatMap(k => ((p.f.skills[k] || {}).effects || []).filter(e => e.kind === 'npChoice').flatMap(e => e.cards));
  const all = [...new Set([...ch, ...sk])];
  return all.length ? all : [p.f.np.card];
};
function legalActions(g, i, skills) {
  const p = g.p[i], T = g.T, acts = [];
  const sealOk = p.seals > 0 && p.sealCd <= 0;
  if (stunned(p, T)) { acts.push({ kind: 'stunned', type: 'X' }); if (sealOk) acts.push({ kind: 'seal', type: 'CS' }); return acts; }
  for (const t of [B, A, Q]) acts.push({ kind: 'basic', type: t });
  if (p.np >= 100 && !has(p, 'npSeal', T)) for (const c of npCards(p, T, skills)) acts.push({ kind: 'np', type: c });
  if (sealOk) acts.push({ kind: 'seal', type: 'CS' });
  return acts;
}
const sameAct = (a, b) => a.kind === b.kind && a.type === b.type;
const cardOf = a => (a.kind === 'basic' ? a.type : null);
function beats(x, y) {
  if (x.kind === 'stunned') return false;
  if (y.kind === 'stunned') return true;
  return BEATS[x.type] === y.type;
}
const actName = (p, a) => a.kind === 'np' ? p.f.np.name : a.kind === 'seal' ? 'Command Seal' : a.kind === 'stunned' ? 'Stunned' : `${CARD[a.type]} Attack`;

// ---------- Noble Phantasms ----------
function npFire(g, i, act) {
  const att = g.p[i], def = g.p[1 - i], n = att.f.np, T = g.T, card = act.type;
  announce(g, att, `${n.name}!`);
  const st = stat(g, att); if (st) st.npUses++;
  fire(g, att, 'beforeAttack');
  let after = false;
  const sealed = def.inv;
  applyList(g, att, n.effects, n.name, {
    blocked: sealed,
    get start() { return after ? T + 1 : T; },
    npHit: e => {
      after = true;
      if (def.hp <= 0) return;
      // a Noble Phantasm switched to another card (Circuit Connect) uses that form's FGO multiplier
      const alt = n.alt && n.alt.card === card ? n.alt : null;
      const base = att.f.atk * RULES.NP_CARD[alt ? card : n.card] * (alt ? alt.mult : e.mult) / 100 * RULES.NP_K[e.aoe ? 'aoe' : 'st'];
      const r = hit(g, att, def, { base, card, np: true, ignoreDef: e.pierceDef, vs: e.vsTrait ? { trait: e.vsTrait, mult: e.vsMult || 150 } : null, label: n.name, sealed });
      // instant death (Gáe Bolg): the chance × the target's FGO death rate
      const death = n.effects.find(x => x.kind === 'death');
      if (death && !r.blocked && def.hp > 0) {
        const ch = death.value * def.f.deathRate / 100 * Math.max(0, 1 - sum(def, 'deathResist', T) / 100);
        if (g.rng() * 100 < ch) { def.hp = 0; announce(g, def, `Instant death! ${n.name} finishes ${nameOf(def)} (${fmt(ch)}% chance).`); ustat(g, att, 'Instant kills'); afterDamage(g, def); }
        else emit(g, `${n.name}'s instant death misses (${fmt(ch)}% chance).`);
      }
    },
  });
  if (!n.effects.some(e => e.kind === 'damage') && sealed) emit(g, `The Command Seal keeps ${n.name}'s effects off ${nameOf(def)}.`);
  // like a card win, a damaging Noble Phantasm gives its card's reward (Arts: NP refund, Quick: NP + crit, Buster: crit)
  if (after && att.hp > 0) {
    gainNp(g, att, RULES.NP_WIN[card], `${CARD[card]} Noble Phantasm`, sum(att, 'npGain', T));
    const cg = (RULES.CRIT_WIN[card] + sum(att, 'critGain', T)) * (1 + sum(att, 'critMult', T)); if (cg > 0) bankCrit(g, att, cg, `${CARD[card]} Noble Phantasm`);
  }
  fire(g, att, 'onAttack', card);
}

// ---------- winning an exchange ----------
function onWin(g, W, L, wa) {
  const T = g.T, c0 = wa.type, as = W.fx.find(e => e.kind === 'cardAs' && active(e, T)), c = as ? as.card : c0;
  if (as && c !== c0) emit(g, `${nameOf(W)}'s ${CARD[c0]} hits as ${CARD[c]} (${as.name}).`);
  fire(g, W, 'beforeAttack', c);
  const crit = W.crit > 0 && g.rng() * 100 < W.crit;
  const label = `${CARD[c]} Attack`;
  const r = hit(g, W, L, { base: W.f.atk * RULES.MULT[c], card: c, crit, label, sealed: L.inv });
  if (crit && !r.blocked) { announce(g, W, `Critical! ${nameOf(W)}'s ${label} crits.`); ustat(g, W, 'Critical hits'); W.crit = 0; }
  const cb = (crit && RULES.CRIT_BONUS[c]) || {};
  gainNp(g, W, RULES.NP_WIN[c] + (cb.np || 0), `${CARD[c]} win${cb.np ? ' + critical' : ''}`, sum(W, 'npGain', T));
  const gain = (RULES.CRIT_WIN[c] + (cb.crit || 0) + sum(W, 'critGain', T)) * (1 + sum(W, 'critMult', T));
  if (gain > 0) bankCrit(g, W, gain, `${CARD[c]} win`);
  fire(g, W, 'onAttack', c);
  return r.d;
}

// ---------- resolve one turn ----------
function resolve(g, acts) {
  const T = g.T, P = g.p;
  acts = acts.map(a => ({ kind: a.kind, type: a.type, skills: (a.skills || []).slice() }));
  for (const p of P) { p.dmgTurn = 0; p.healTurn = 0; p.hitTurn = false; p.dealtTurn = 0; p.inv = false; }
  // ---- skills: both Masters' skills go off before the cards are compared (buffs on yourself first, then on the opponent) ----
  const used = acts.map((a, i) => useSkills(g, i, a.skills));
  const lists = used.map((ks, i) => ks.map(k => ({ i, sk: P[i].f.skills[k] })));
  for (const [i, ks] of lists.entries()) for (const { sk } of ks) {
    announce(g, P[i], `${sk.name}!`); const st = stat(g, P[i]); if (st) st.skills++;
    applyList(g, P[i], sk.effects.filter(e => e.who !== 'opp'), sk.name);
  }
  for (const ks of lists) for (const { i, sk } of ks) applyList(g, P[i], sk.effects.filter(e => e.who === 'opp'), sk.name);
  // a servant Stunned / Charmed / Petrified by a skill this turn: their card automatically loses (a Command Seal still works)
  acts.forEach((a, i) => {
    if (a.kind === 'seal' || a.kind === 'stunned' || !stunned(P[i], T)) return;
    const st = P[i].fx.find(e => e.kind === 'status' && STUNS.includes(e.status) && active(e, T));
    emit(g, `${nameOf(P[i])} can't act: ${actName(P[i], a)} is lost.`); acts[i] = { kind: 'stunned', type: 'X', by: STATUS[st.status], was: a };
  });
  // an NP that is no longer legal (NP Seal...) falls back to a whiff
  acts.forEach((a, i) => { if (a.kind === 'np' && (P[i].np < 100 || has(P[i], 'npSeal', T))) acts[i] = { kind: 'stunned', type: 'X' }; });
  for (let i = 0; i < 2; i++) {
    const p = P[i], a = acts[i];
    if (a.kind === 'np') p.np = 0;
    if (a.kind === 'seal') { p.seals--; p.sealCd = RULES.SEAL_CD; p.inv = true; announce(g, p, `Command Seal! ${nameOf(p)} is Invincible this turn.`); const st = stat(g, p); if (st) st.seals++; }
  }
  const [a0, a1] = acts;
  let winner = -1, kind = 'none';
  const res = ['tie', 'tie'];
  if (a0.kind === 'np' || a1.kind === 'np') {
    kind = 'np';
    for (const i of [0, 1]) if (acts[i].kind === 'np' && P[i].hp > 0) npFire(g, i, acts[i]);
    for (const i of [0, 1]) if (acts[i].kind === 'basic') emit(g, `${nameOf(P[i])}'s ${actName(P[i], acts[i])} is swept aside by the Noble Phantasm.`);
  } else if (a0.kind === 'seal' || a1.kind === 'seal') {
    kind = 'seal';
    for (const i of [0, 1]) if (acts[i].kind === 'seal' && acts[1 - i].kind === 'basic') announce(g, P[i], `Invincible! ${nameOf(P[1 - i])}'s ${actName(P[1 - i], acts[1 - i])} is blocked.`);
  } else {
    const w0 = beats(a0, a1), w1 = beats(a1, a0);
    if (w0 && !w1) winner = 0; else if (w1 && !w0) winner = 1;
    else kind = a0.type === B && a1.type === B ? 'clash' : 'whiff';
  }
  if (winner >= 0) {
    kind = 'win';
    const W = P[winner], L = P[1 - winner];
    res[winner] = 'win'; res[1 - winner] = 'lose';
    emit(g, `${actName(W, acts[winner])} beats ${actName(L, acts[1 - winner])}: ${nameOf(W)} wins the exchange.`);
    onWin(g, W, L, acts[winner]);
  } else if (kind === 'clash') {
    emit(g, 'Buster vs Buster: CLASH!');
    for (const i of [0, 1]) if (P[i].hp > 0) hit(g, P[i], P[1 - i], { base: P[i].f.atk * RULES.MULT.B / 2, card: B, label: 'clash' });
  } else if (kind === 'whiff') emit(g, `${actName(P[0], a0)} vs ${actName(P[1], a1)}: nothing lands.`);
  // ---- end of turn ----
  for (const p of P) {
    for (const e of p.fx) if (e.kind === 'dot' && active(e, T) && p.hp > 0) { selfDmg(g, p, e.value, DOT[e.dot] || e.dot); const o = oppOf(g, p); if (e.side !== undefined && P[e.side] === o) ustat(g, o, `${DOT[e.dot]} damage dealt`, e.value); }
    if (p.hp > 0) {
      const h = sum(p, 'healTurn', T); if (h > 0) heal(g, p, h, 'regeneration');
      const n = sum(p, 'npTurn', T); if (n) gainNp(g, p, n, 'NP each turn');
      const c = sum(p, 'critTurn', T); if (c) bankCrit(g, p, c, 'each turn');
      for (const e of p.fx) if (e.kind === 'fear' && active(e, T) && g.rng() * 100 < e.chance) { addFx(g, p, { kind: 'status', status: 'stun', turns: 1 }, e.name, { side: e.side, start: T + 1 }); announce(g, p, `Fear! ${nameOf(p)} freezes up next turn.`); }
    }
  }
  for (let i = 0; i < 2; i++) {
    const p = P[i];
    let maxDrop = false;
    for (const e of p.fx) if (active(e, T) && e.turns > 0) { e.turns--; if (e.turns === 0 && e.kind === 'maxHp') maxDrop = true; }
    p.fx = p.fx.filter(e => e.turns !== 0 && e.times !== 0);
    if (maxDrop) fixMaxHp(p, T + 1);
    p.cds = p.cds.map(c => Math.max(0, c - 1));
    p.sealCd = Math.max(0, p.sealCd - 1);
    p.hist.push({ kind: acts[i].kind, type: acts[i].type, res: res[i], T, skills: used[i] });
    if (p.hist.length > 6) p.hist.shift();
  }
  const ko0 = P[0].hp <= 0, ko1 = P[1].hp <= 0;
  if (ko0 || ko1) { g.over = true; g.winner = ko0 && ko1 ? -1 : ko0 ? 1 : 0; }
  g.T++;
  if (!g.over && g.T > RULES.TURN_CAP) { g.over = true; g.winner = -1; emit(g, 'The battle drags on too long: a draw.'); }
  return { winner, kind, used, acts };
}

module.exports = { RULES, B, A, Q, BEATS, CARD, DOT, STATUS, makeRng, emit, announce, nameOf, ustat, newGame, cloneGame, legalActions, sameAct, beats,
  actName, resolve, active, has, sum, stunned, cardOf, hasTrait, canSkill, npCards, describe, traitKey };
