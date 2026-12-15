// Fate/Duel v2 engine: Buster / Arts / Quick, a Special per servant (spends Mana), a Noble Phantasm (100% NP),
// and three Command Seals per Master (Invincibility for one turn: the only way to stop a Noble Phantasm).
'use strict';

const RULES = {
  MULT: { B: 1.2, A: 1, Q: 0.9 },     // damage of a winning card (× ATK)
  NP_WIN: { B: 0, A: 20, Q: 10 },     // NP gauge for winning with the card
  CRIT_WIN: { B: 10, A: 0, Q: 25 },   // crit chance banked for winning with the card
  NP_HIT: 5,                          // NP gauge for taking a hit (Buster clashes count)
  CRIT_MULT: 1.5,                     // multiplies the card's own damage: Buster 1.8×, Arts 1.5×, Quick 1.35× ATK
  CRIT_BONUS: { A: { np: 10 }, Q: { crit: 10 } }, // extra reward when an Arts or Quick win crits
  SEALS: 3,
  TURN_CAP: 150,                      // safety net for CPU-vs-CPU runs; real games never get near it
};
const B = 'B', A = 'A', Q = 'Q';
const BEATS = { Q: A, A: B, B: Q };   // Quick beats Arts, Arts beats Buster, Buster beats Quick
const CARD = { B: 'Buster', A: 'Arts', Q: 'Quick' };
const DOT = { burn: 'Burn', poison: 'Poison', curse: 'Curse' };
const BUFFS = new Set(['atkUp', 'cut', 'evade', 'nextCard', 'pierce', 'guts', 'ward']);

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

// ---------- players ----------
function makePlayer(f) {
  const cp = f.cp;
  return {
    f, hp: f.hp, maxHp: f.hp, np: cp.cradleStars || 0, mana: Math.min(f.maxMana, (f.mana.start || 0) + (cp.independentAction || 0)), maxMana: f.maxMana,
    crit: cp.presenceConcealment || 0, seals: RULES.SEALS, fx: [], dots: [], mem: {}, streak: 0,
    revives: f.passive.revives || 0, survived: false, armor: f.passive.armor || 0,
    dmgTurn: 0, healTurn: 0, hitTurn: false, takenTurn: 0, takenPrev: 0, dealtTurn: 0, inv: false, hist: [],
  };
}
function clonePlayer(p) {
  return { ...p, fx: p.fx.map(e => ({ ...e })), dots: p.dots.map(d => ({ ...d })), mem: { ...p.mem }, hist: p.hist.slice(-4) };
}
function newGame(fA, fB, seed) {
  const g = { T: 0, p: [makePlayer(fA), makePlayer(fB)], rng: makeRng(seed), over: false, winner: null };
  for (const p of g.p) selfFx(g, p, p.f.passive.start, p.f.passive.name); // unique passive: battle-start effects
  g.T = 1; return g;
}
function cloneGame(g) { return { T: g.T, p: [clonePlayer(g.p[0]), clonePlayer(g.p[1])], rng: g.rng, over: g.over, winner: g.winner, sim: true }; }

// ---------- effects ----------
const active = (e, T) => (e.start || 0) <= T && e.until >= T;
const fxOf = (p, id, T) => p.fx.filter(e => e.id === id && active(e, T));
const sumFx = (p, id, T) => fxOf(p, id, T).reduce((a, e) => a + (e.n || 0), 0);
const hasFx = (p, id, T) => fxOf(p, id, T).length > 0;
const isBuff = e => BUFFS.has(e.id);
// FGO traits: the servant's own, plus any applied to them for a while (e.g. Ascalon marks the target as a Dragon)
const hasTrait = (p, t, T) => p.f.traits.includes(t) || p.fx.some(e => e.id === 'mark' && e.trait === t && active(e, T));
// bonus damage against a trait, class, gender or servant; vs may be one entry or a list
function vsBonus(def, vs, T) {
  if (!vs) return 0;
  return [].concat(vs).reduce((a, v) => a + (((v.trait && hasTrait(def, v.trait, T)) || (v.id && def.f.id === v.id) || (v.cls && [].concat(v.cls).includes(def.f.cls))) ? v.n : 0), 0);
}
const vsLabel = vs => [].concat(vs).map(v => v.trait || v.cls || v.id).join('/');
function markTrait(g, src, tgt, m, name) {
  tgt.fx = tgt.fx.filter(e => !(e.id === 'mark' && e.trait === m.trait));
  addFx(g, tgt, { id: 'mark', trait: m.trait, start: g.T, until: g.T + (m.t || 3) - 1, name });
  emit(g, `${nameOf(tgt)} is marked as ${m.label || m.trait} for ${m.t || 3} turns (${name}).`);
}
// the unique passive (the favored-card one) can be switched off by Enuma Elish
const pas = (p, T) => (hasFx(p, 'passiveOff', T) ? {} : p.f.passive);
const debuffed = (p, T) => p.fx.some(e => !isBuff(e) && active(e, T)) || p.dots.some(d => d.left > 0);

function gainNp(g, p, n, why) {
  if (n <= 0 || p.hp <= 0) return; const b = p.np; p.np = Math.min(100, p.np + n);
  if (p.np > b && why) emit(g, `${nameOf(p)} gains ${p.np - b}% NP (${why}).`);
}
// on a turn a servant spends Mana on their Special, nothing refills it except an effect of that Special itself
function gainMana(g, p, n, why, fromSkill) {
  if (!n || p.hp <= 0) return;
  if (n > 0 && p.spentTurn && !fromSkill) { emit(g, `${nameOf(p)} gains no Mana this turn (${why || 'Mana gain'}): Mana was spent on ${p.f.special.name}.`); return; }
  const b = p.mana; p.mana = Math.max(0, Math.min(p.maxMana, p.mana + n));
  if (p.mana !== b) { emit(g, `${nameOf(p)} ${p.mana > b ? 'gains' : 'loses'} ${Math.abs(p.mana - b)} Mana${why ? ` (${why})` : ''}: ${p.mana}/${p.maxMana}.`); const st = stat(g, p); if (st && p.mana > b) st.manaGained += p.mana - b; }
}
// extra crit damage from class passives (added to 1.5×, or to Oblivion Correction)
function critBonus(cp, card) {
  let b = (cp.thousandEyes || 0) + (cp.dragonsPath ? cp.dragonsPath.crit : 0) + (cp.becomingEvil ? cp.becomingEvil.crit : 0)
    + (cp.executor || 0) + (cp.beastAuthority || 0) + (cp.waterside || 0) + (cp.heroReform ? cp.heroReform.crit : 0) + (cp.mentalMod ? cp.mentalMod.crit : 0);
  if (card === B) b += cp.tiLuQiangJi || 0;
  if (card === A && cp.magicShow) b += cp.magicShow.crit;
  return b;
}
function bankCrit(g, p, n, why) {
  if (n <= 0) return; p.crit = Math.min(100, p.crit + n);
  emit(g, `${nameOf(p)} banks +${n}% crit chance${why ? ` (${why})` : ''}: ${p.crit}%.`);
}
function heal(g, p, n, why, regen) {
  if (p.hp <= 0 || n <= 0) return;
  const cp = p.f.cp; n += (cp.heavyDrinker || 0) + (cp.itemCreationCloth || 0);
  if (hasFx(p, 'noHeal', g.T)) { emit(g, `${nameOf(p)} can't heal (${why || 'healing'} blocked).`); return; }
  const b = p.hp; p.hp = Math.min(p.maxHp, p.hp + n); p.healTurn += p.hp - b;
  const st = stat(g, p); if (st) st.healed += p.hp - b;
  if (p.hp > b) emit(g, `${nameOf(p)} heals ${p.hp - b} HP${why ? ` (${why})` : ''}.`);
  if (cp.heavyDrinker && !regen && p.hp > b) gainNp(g, p, 5, 'Heavy Drinker');
}
function selfDmg(g, p, n, why) {
  if (n <= 0 || p.hp <= 0) return;
  p.hp -= n; p.dmgTurn += n; p.takenTurn += n; const st = stat(g, p); if (st) st.otherTaken += n;
  emit(g, `${nameOf(p)} takes ${n} damage (${why}).`);
}
function addFx(g, p, e) { p.fx.push(e); }
// a debuff from src: the target's Magic Resistance may stop it (Item Construction lowers that chance)
function debuff(g, src, p, label, apply) {
  if (p.hp <= 0) return false;
  const cp = p.f.cp, mental = label === 'Stun' || label === 'Charm' || label === 'Sleep';
  if ((label === 'Charm' && cp.loveGod) || (label === 'Passive Seal' && cp.ventriloquism) || ((label === 'Poison' || label === 'Burn') && cp.primitiveLimbs) || (label === 'Poison' && cp.poisonImmune) || (label === 'Charm' && (cp.ironFaith || cp.midsummerDream)) || (label === 'Curse' && cp.midsummerDream)) { announce(g, p, `Immune! ${nameOf(p)} can't be hit with ${label}.`); return false; }
  // Debuff Immune (from a Unique Passive) blocks the next debuff outright
  const ward = p.fx.find(e => e.id === 'ward' && e.n > 0 && active(e, g.T));
  if (ward) { ward.n--; if (!ward.n) p.fx = p.fx.filter(e => e !== ward); announce(g, p, `Debuff Immune! ${nameOf(p)} shrugs off ${label} (${ward.name}).`); return false; }
  const sc = src.f.cp;
  if (sc.negaMessiah || (label === 'Poison' && sc.mentalCorrPoison)) { apply(); return true; }
  const chance = Math.max(0, (cp.magicResistance || 0) + (cp.huangBond ? cp.huangBond.resist : 0) + (cp.mentalMod ? cp.mentalMod.resist : 0) + (cp.altereactor || 0) + (cp.fairyContract || 0) - (cp.masochist ? cp.masochist.resistDown : 0) + ((cp.coreOfGoddess || {}).resist || 0) + (cp.outerRealm || 0) - (cp.ephemeralFruit ? cp.ephemeralFruit.resistDown : 0)
    + (mental ? (cp.indepManifest || 0) + (cp.baptismalRite || 0) + (cp.mentalCorrPoison ? cp.mentalCorrPoison.mental : 0) : 0)
    - (sc.itemConstruction || 0) - (sc.karakuri ? sc.karakuri.ic : 0) - (sc.fairyContract || 0));
  if (chance > 0 && g.rng() * 100 < chance) { announce(g, p, `Resist! ${nameOf(p)}'s Magic Resistance stops ${label}.`); ustat(g, p, 'Debuffs resisted'); return false; }
  apply(); return true;
}
function addDot(g, src, p, d, why) {
  debuff(g, src, p, DOT[d.kind], () => {
    p.dots.push({ kind: d.kind, x: d.x, left: d.t, start: g.T + 1, by: g.p.indexOf(src) });
    emit(g, `${nameOf(p)} is hit with ${DOT[d.kind]}: ${d.x} damage at the end of the next ${d.t} turns${why ? ` (${why})` : ''}.`);
  });
}
function atkDown(g, src, p, d, why) {
  debuff(g, src, p, 'ATK Down', () => { addFx(g, p, { id: 'atkDown', n: d.n, start: g.T + 1, until: g.T + d.t, name: why }); emit(g, `${nameOf(p)}'s ATK −${d.n} for ${d.t} turns (${why}).`); });
}
function removeBuffs(g, p, why) {
  const n = p.fx.filter(isBuff).length; if (!n) return;
  const ef = p.f.cp.ephemeralFruit; if (ef && g.rng() * 100 < ef.keep) { announce(g, p, `${nameOf(p)} keeps her buffs (The Ephemeral Fruit).`); return; }
  p.fx = p.fx.filter(e => !isBuff(e));
  emit(g, `${nameOf(p)} loses ${n} buff${n > 1 ? 's' : ''} (${why}).`);
}
function cleanse(g, p, why) {
  const n = p.fx.filter(e => !isBuff(e)).length + p.dots.length; if (!n) return;
  p.fx = p.fx.filter(isBuff); p.dots = [];
  emit(g, `${nameOf(p)}'s debuffs are removed (${why}).`);
}

// unique-passive effects on the servant themselves (battle start, skill cooldowns, after NP, on crit...)
function selfFx(g, p, e, why) {
  if (!e || p.hp <= 0) return;
  const T = g.T;
  if (e.cleanse) cleanse(g, p, why);
  if (e.heal) heal(g, p, e.heal, why);
  if (e.np) gainNp(g, p, e.np, why);
  if (e.crit) bankCrit(g, p, e.crit, why);
  if (e.mana) gainMana(g, p, e.mana, why, true);
  if (e.evade) { const cur = p.fx.find(x => x.id === 'evade'); if (!cur || cur.n < e.evade) { p.fx = p.fx.filter(x => x.id !== 'evade'); addFx(g, p, { id: 'evade', n: e.evade, start: T + 1, until: T + 3, name: why }); emit(g, `${nameOf(p)} gains Evade ×${e.evade} for 3 turns (${why}).`); } }
  if (e.atkUp) { addFx(g, p, { id: 'atkUp', n: e.atkUp.n, start: T + 1, until: T + e.atkUp.t, name: why }); emit(g, `${nameOf(p)}'s ATK +${e.atkUp.n} for ${e.atkUp.t} turns (${why}).`); }
  if (e.cut) { addFx(g, p, { id: 'cut', n: e.cut.n, start: T + 1, until: T + e.cut.t, name: why }); emit(g, `${nameOf(p)} cuts every hit by ${e.cut.n} for ${e.cut.t} turns (${why}).`); }
  if (e.guts) { const cur = p.fx.find(x => x.id === 'guts'); if (!cur || cur.n < e.guts) { p.fx = p.fx.filter(x => x.id !== 'guts'); addFx(g, p, { id: 'guts', n: e.guts, start: T, until: Infinity, name: why }); emit(g, `${nameOf(p)} gains Guts: survives the next lethal hit with ${e.guts} HP (${why}).`); } }
  if (e.nextCard) { p.fx = p.fx.filter(x => x.id !== 'nextCard'); addFx(g, p, { id: 'nextCard', card: e.nextCard.card, n: e.nextCard.n, start: T + 1, until: Infinity, name: why }); emit(g, `${nameOf(p)}'s next ${CARD[e.nextCard.card]} win deals +${e.nextCard.n} (${why}).`); }
  if (e.pierce) { addFx(g, p, { id: 'pierce', start: T + 1, until: Infinity, name: why }); emit(g, `${nameOf(p)}'s next win ignores defensive buffs (${why}).`); }
  if (e.ward) { const cur = p.fx.find(x => x.id === 'ward'); if (!cur || cur.n < e.ward) { p.fx = p.fx.filter(x => x.id !== 'ward'); addFx(g, p, { id: 'ward', n: e.ward, start: T + 1, until: Infinity, name: why }); emit(g, `${nameOf(p)} gains Debuff Immune ×${e.ward} (${why}).`); } }
}
// unique-passive effects a win puts on the opponent
function oppFx(g, W, L, e, why) {
  if (!e || L.hp <= 0) return;
  const T = g.T, i = g.p.indexOf(W);
  if (e.strip) removeBuffs(g, L, why);
  if (e.dot) addDot(g, W, L, e.dot, why);
  if (e.atkDown) atkDown(g, W, L, e.atkDown, why);
  if (e.defDown) debuff(g, W, L, 'Defense Down', () => { addFx(g, L, { id: 'defDown', n: e.defDown.n, start: T + 1, until: T + e.defDown.t, by: i, name: why }); emit(g, `${nameOf(L)} takes +${e.defDown.n} from ${nameOf(W)}'s hits for ${e.defDown.t} turns (${why}).`); });
  if (e.npDrain && L.np > 0) { const b = L.np; L.np = Math.max(0, L.np - e.npDrain); emit(g, `${nameOf(L)} loses ${b - L.np}% NP (${why}).`); }
  if (e.manaDrain && L.mana > 0) gainMana(g, L, -e.manaDrain, why);
  if (e.critDrain && L.crit > 0) { const b = L.crit; L.crit = Math.max(0, L.crit - e.critDrain); emit(g, `${nameOf(L)}'s banked crit chance drops by ${b - L.crit}% (${why}).`); }
  if (e.apply) markTrait(g, W, L, e.apply, why);
  if (e.status && g.rng() * 100 < e.status.chance) {
    const k = e.status.kind, lab = { stun: 'Stun', charm: 'Charm', sleep: 'Sleep', bind: 'Bind', petrify: 'Petrify' }[k];
    debuff(g, W, L, lab, () => { addFx(g, L, { id: k, start: T + 1, until: T + 1, name: why }); announce(g, L, k === 'petrify' ? `Petrified! ${nameOf(L)} can't play Buster next turn.` : `${{ stun: 'Stunned', charm: 'Charmed', sleep: 'Asleep', bind: 'Bound' }[k]}! ${nameOf(L)}'s next action automatically loses.`); });
  }
}

// ---------- actions ----------
// { kind: 'basic'|'sp'|'np'|'seal'|'stunned', type: 'B'|'A'|'Q'|'CS'|'X' }
const stunned = (p, T) => hasFx(p, 'stun', T) || hasFx(p, 'charm', T) || hasFx(p, 'bind', T) || hasFx(p, 'sleep', T);
const petrified = (p, T) => hasFx(p, 'petrify', T);
function legalActions(g, i) {
  const p = g.p[i], T = g.T, acts = [];
  if (stunned(p, T)) return [{ kind: 'stunned', type: 'X' }];
  const pet = petrified(p, T);
  for (const t of [B, A, Q]) if (!(pet && t === B)) acts.push({ kind: 'basic', type: t });
  const s = p.f.special;
  if (p.mana >= s.cost && !(pet && s.card === B)) acts.push({ kind: 'sp', type: s.card });
  if (p.np >= 100) { if (p.f.np.modes) for (const m of Object.keys(p.f.np.modes)) acts.push({ kind: 'np', type: m }); else acts.push({ kind: 'np', type: p.f.np.card }); }
  if (p.seals > 0) acts.push({ kind: 'seal', type: 'CS' });
  return acts;
}
const sameAct = (a, b) => a.kind === b.kind && a.type === b.type;
const cardOf = a => (a.kind === 'basic' || a.kind === 'sp' ? a.type : null);
function beats(x, y) {
  if (x.kind === 'stunned') return false;
  if (y.kind === 'stunned') return true;
  if (x.type === y.type) return x.kind === 'sp' && y.kind !== 'sp';
  return BEATS[x.type] === y.type;
}
const actName = (p, a) => a.kind === 'np' ? p.f.np.name : a.kind === 'sp' ? p.f.special.name : a.kind === 'seal' ? 'Command Seal' : a.kind === 'stunned' ? 'Stunned' : `${CARD[a.type]} Attack`;

// ---------- hits ----------
// o: { base, kind: 'win'|'clash'|'np'|'extra', card, aAct, dAct, label, ignoreDR }
function hit(g, att, def, o) {
  const T = g.T, parts = [];
  let d = o.base;
  const add = (label, v) => { if (v) { d += v; parts.push(`${v > 0 ? '+' : '−'}${Math.abs(v)} ${label}`); } };
  const atkUp = sumFx(att, 'atkUp', T), atkDn = sumFx(att, 'atkDown', T);
  if (o.kind !== 'extra') { add('ATK up', atkUp); add('ATK down', -atkDn); }
  const defDn = def.fx.filter(e => e.id === 'defDown' && active(e, T) && e.by === g.p.indexOf(att)).reduce((a, e) => a + e.n, 0);
  add('defense down', defDn);
  if (o.kind === 'win') {
    const pa = pas(att, T), c = o.card;
    if (pa.card === c && pa.win) add(pa.name, pa.win.dmg || 0);
    if (c === B) add('Madness Enhancement', att.f.cp.madness || 0);
    if (c === B && att.f.cp.becomingEvil) add('Becoming Evil', att.f.cp.becomingEvil.dmg);
    const ca = att.f.cp;
    if (c === A) { add('Inn Creation', ca.innCreation || 0); add('Veteran', ca.veteran ? ca.veteran.dmg : 0); add('Hero of Reform (Strange)', ca.heroReform ? ca.heroReform.dmg : 0); add('Magic Show Field', ca.magicShow ? ca.magicShow.dmg : 0); }
    if (c === B) add('Omnipotent Wisdom', ca.omnipotentWisdom || 0);
    if (c === Q) { add("Kuna's Spell", ca.kunaSpell || 0); add('Karakuri Construction', ca.karakuri ? ca.karakuri.dmg : 0); }
    if (o.aAct.kind === 'sp') { const s = att.f.special; add(s.name, s.dmg || 0); if (s.vs) add(`${s.name} vs ${vsLabel(s.vs)}`, vsBonus(def, s.vs, T)); }
    if (pa.vs) add(`${pa.name} vs ${vsLabel(pa.vs)}`, vsBonus(def, pa.vs, T));
    if (pa.lowHp && att.hp <= att.maxHp * pa.lowHp.pct / 100) add(pa.name, pa.lowHp.dmg);
    if (pa.streak && att.streak > 1) add(`${pa.name} (streak)`, pa.streak * Math.min(att.streak - 1, pa.streakMax || 3));
    const nc = att.fx.find(e => e.id === 'nextCard' && e.card === c && active(e, T));
    if (nc) { add(nc.name, nc.n); att.fx = att.fx.filter(e => e !== nc); }
  }
  if (att.f.cp.coreOfGoddess && o.kind !== 'extra' && o.kind !== 'clash') add('Core of the Goddess', att.f.cp.coreOfGoddess.dmg);
  if (att.f.cp.loveGod && o.kind !== 'extra' && o.kind !== 'clash') add('Core of the Love God', att.f.cp.loveGod.dmg);
  if (att.f.cp.masochist && debuffed(att, g.T)) add("Masochistic Medium's Nature", att.f.cp.masochist.dmg);
  if (att.f.cp.godArmament && o.kind === 'win') add('God-Given Armament', att.f.cp.godArmament);
  if (att.f.cp.tamLin && def.f.gender === 'Male' && o.kind !== 'extra') add('Tam Lin', att.f.cp.tamLin);
  const takeMore = pas(def, T).takeMoreFrom; if (takeMore && takeMore.card === o.card) add(pas(def, T).name, takeMore.n);
  let crit = false;
  if (o.kind === 'win' && att.crit > 0 && g.rng() * 100 < att.crit) {
    crit = true; const cpa = att.f.cp, m = +((cpa.oblivionCorrection || RULES.CRIT_MULT) + critBonus(cpa, o.card) + (pas(att, T).critDmg || 0)).toFixed(2); const b = d; d = Math.round(d * m);
    parts.push(`CRITICAL ×${m} (${b}→${d})`); att.crit = 0;
    announce(g, att, `Critical! ${nameOf(att)}'s ${o.label} crits.`); ustat(g, att, 'Critical hits');
    if (att.f.mana.crit) gainMana(g, att, att.f.mana.crit, 'critical');
    selfFx(g, att, pas(att, T).onCrit, pas(att, T).name);
  }
  // defense: Evade, damage cuts and armor (Noble Phantasms are never evaded)
  const pierce = o.kind === 'win' && att.fx.find(e => e.id === 'pierce');
  if (pierce) { att.fx = att.fx.filter(e => e !== pierce); parts.push(`ignores defensive buffs (${pierce.name})`); }
  let ev = !pierce && o.kind !== 'np' && def.fx.find(e => e.id === 'evade' && e.n > 0);
  if (ev && d > 0 && att.f.cp.faeEyes && g.rng() * 100 < att.f.cp.faeEyes) { announce(g, att, `Fae Eyes! ${nameOf(att)} sees through the Evade.`); ev = null; }
  if (ev && d > 0) { ev.n--; if (!ev.n) def.fx = def.fx.filter(e => e !== ev); announce(g, def, `Evade! ${nameOf(def)} dodges ${o.label}.`); ustat(g, def, 'Hits evaded'); d = 0; }
  const ignore = o.ignoreDR;
  if (d > 0 && !ignore) {
    if (!pierce) { const cut = sumFx(def, 'cut', T); if (cut) { add('damage cut', -Math.min(cut, d)); } }
    const dt = pas(def, T);
    if (def.armor && dt.armor && dt.armorExcept !== o.card) add(dt.name, -Math.min(def.armor, Math.max(0, d)));
    if (dt && dt.cutVs && vsBonus(att, dt.cutVs, T)) add(dt.name, -Math.min(vsBonus(att, dt.cutVs, T), Math.max(0, d)));
    if (dt && dt.cutCard && dt.cutCard.card === o.card && o.kind !== 'np') add(dt.name, -Math.min(dt.cutCard.n, Math.max(0, d)));
    if (def.f.cp.ironFaith && o.card === B) add('Iron Faith', -Math.min(def.f.cp.ironFaith, Math.max(0, d)));
    if (def.f.cp.selfModSummer) add('Self-Modification', -Math.min(def.f.cp.selfModSummer, Math.max(0, d)));
    const g2 = pas(def, T).guardOnCard; if (g2 && cardOf(o.dAct || {}) === g2.card) add(pas(def, T).name, -Math.min(g2.n, Math.max(0, d)));
  } else if (d > 0 && ignore) parts.push('ignores damage reduction');
  if (o.kind === 'win' && o.dAct && o.dAct.kind === 'sp' && def.f.special.lose) {
    const L = def.f.special.lose;
    if (L.none && d > 0) { parts.push(`blocked by ${def.f.special.name}`); d = 0; }
    else if (L.half && d > 0) { const b = d; d = Math.floor(d / 2); parts.push(`halved by ${def.f.special.name} (−${b - d})`); }
  }
  d = Math.max(0, Math.round(d));
  def.hp -= d; def.dmgTurn += d; def.takenTurn += d; att.dealtTurn += d;
  if (d > 0) { def.hitTurn = true; gainNp(g, def, def.f.cp.avenger || RULES.NP_HIT); const oh = pas(def, T).onHit; if (oh && def.hp > 0 && def.mem.onHitT !== T) { def.mem.onHitT = T; selfFx(g, def, oh, pas(def, T).name); } }
  if (g.stats) {
    const a = stat(g, att), b = stat(g, def); a.dealt += d; b.hitTaken += d;
    if (d > a.biggest) { a.biggest = d; a.biggestWith = o.label; a.biggestTurn = g.T; }
    if (o.kind === 'np') a.npDamage += d; if (crit) a.crits++;
  }
  emit(g, `${nameOf(att)}'s ${o.label}${crit ? ' (critical)' : ''} deals ${d} to ${nameOf(def)}${parts.length ? ` (${o.base} base ${parts.join(', ')})` : ''}.`);
  // Battle Continuation / Unyielding Will: once per battle, a lethal hit leaves them at 1 HP
  const gb = def.hp <= 0 && def.fx.find(e => e.id === 'guts');
  if (gb) { def.fx = def.fx.filter(e => e !== gb); def.hp = gb.n || 1; announce(g, def, `Guts! ${nameOf(def)} hangs on with ${def.hp} HP (${gb.name}).`); ustat(g, def, 'Guts used'); }
  const dh = def.f.cp.defenderHumanity;
  const surv = pas(def, T).survive || def.f.cp.dataPreservation || dh;
  if (def.hp <= 0 && surv && !def.survived) {
    def.survived = true; def.hp = dh ? dh.hp : 1; announce(g, def, `${nameOf(def)} refuses to fall! (${pas(def, T).survive ? def.f.passive.name : dh ? 'Defender of Humanity' : 'Spirit Origin Data Preservation'})`); ustat(g, def, 'Lethal hits survived');
    const bl = def.f.cp.backlight;
    if (bl) { addFx(g, def, { id: 'atkUp', n: bl.atk, start: T + 1, until: T + bl.t, name: 'Backlight' }); gainNp(g, def, bl.np, 'Backlight'); emit(g, `${nameOf(def)}'s ATK +${bl.atk} for ${bl.t} turns (Backlight).`); }
  }
  // unique passive: the first time they drop low, a skill kicks in (once per battle)
  const lo = pas(def, T).lowHpOnce;
  if (lo && def.hp > 0 && !def.mem.lowOnce && def.hp <= def.maxHp * lo.pct / 100) { def.mem.lowOnce = true; announce(g, def, `${def.f.passive.name}! ${nameOf(def)} rallies at low HP.`); selfFx(g, def, lo, def.f.passive.name); }
  return { d, crit };
}

// ---------- Noble Phantasms ----------
function npHit(g, i, act, blocked) {
  const att = g.p[i], def = g.p[1 - i], n = att.f.np, T = g.T;
  const mode = n.modes ? n.modes[act.type] || {} : {};
  announce(g, att, `${n.name}!`);
  const st = stat(g, att); if (st) st.npUses++;
  if (!blocked && n.applyTrait) markTrait(g, att, def, n.applyTrait, n.name);
  if (!blocked && n.removeBuffs) removeBuffs(g, def, n.name);
  if (!blocked && n.removeGuts && def.fx.some(e => e.id === 'guts')) { def.fx = def.fx.filter(e => e.id !== 'guts'); announce(g, def, `${n.name} removes ${nameOf(def)}'s Guts.`); }
  let base = n.dmg;
  if (n.reflect) base = Math.max(n.reflect.min, n.reflect.mult * att.takenPrev);
  if (n.missingPer) base += Math.floor((att.maxHp - Math.max(0, att.hp)) / n.missingPer);
  if (n.perMana) { const m = att.mana; base += m * n.perMana; if (m) { att.mana = 0; emit(g, `${nameOf(att)} pours ${m} Mana into ${n.name}.`); } }
  // a no-damage NP can still debuff the opponent (Zhuge Liang, Mozart)
  const oppFx = n.atkDown || mode.atkDown || n.defDown || n.dot || n.noHeal || n.npDrain || n.manaDrainAll || n.passiveOff || n.stun || n.bind || n.charm || n.sleep;
  if (base > 0 || oppFx) {
    if (blocked) { announce(g, def, `Invincible! The Command Seal stops ${n.name}.`); ustat(g, def, 'Noble Phantasms stopped'); }
    else {
      if (base > 0) {
      let bonus = (mode.bonus || 0) + (att.f.cp.divinity || 0) + (att.f.cp.npStrength || 0) + (att.f.cp.dragonsPath ? att.f.cp.dragonsPath.np : 0);
      bonus += vsBonus(def, n.vs, T) + (pas(att, T).npPlus || 0);
      if (n.vsPoisoned && def.dots.some(d => d.kind === 'poison' && d.left > 0)) bonus += n.vsPoisoned;
      const card = act.type;
      hit(g, att, def, { base: base + bonus, kind: 'np', card, aAct: act, label: n.name, ignoreDR: !!n.ignoreDR });
      }
      const after = mode.atkDown || n.atkDown;
      if (after) atkDown(g, att, def, after, n.name);
      if (n.defDown) debuff(g, att, def, 'Defense Down', () => { addFx(g, def, { id: 'defDown', n: n.defDown.n, start: T + 1, until: T + n.defDown.t, by: i, name: n.name }); emit(g, `${nameOf(def)} takes +${n.defDown.n} from ${nameOf(att)}'s hits for ${n.defDown.t} turns.`); });
      if (n.dot) addDot(g, att, def, n.dot, n.name);
      if (n.noHeal) debuff(g, att, def, 'Heal Block', () => { addFx(g, def, { id: 'noHeal', start: T + 1, until: T + n.noHeal, name: n.name }); emit(g, `${nameOf(def)} can't heal for ${n.noHeal} turns.`); });
      if (n.npDrain) { const b = def.np; def.np = Math.max(0, def.np - n.npDrain); if (b > def.np) emit(g, `${nameOf(def)} loses ${b - def.np}% NP.`); }
      if (n.manaDrainAll && def.mana) gainMana(g, def, -def.mana, n.name);
      if (n.passiveOff) debuff(g, att, def, 'Passive Seal', () => { addFx(g, def, { id: 'passiveOff', start: T + 1, until: T + n.passiveOff, name: n.name }); emit(g, `${nameOf(def)}'s ${def.f.passive.name} is sealed for ${n.passiveOff} turns.`); });
      if (n.stun && def.hp > 0 && g.rng() * 100 < n.stun) debuff(g, att, def, 'Stun', () => { addFx(g, def, { id: 'stun', start: T + 1, until: T + 1, name: n.name }); announce(g, def, `Stunned! ${nameOf(def)}'s next action automatically loses.`); });
      if (n.sleep && def.hp > 0 && g.rng() * 100 < n.sleep) debuff(g, att, def, 'Sleep', () => { addFx(g, def, { id: 'sleep', start: T + 1, until: T + 1, name: n.name }); announce(g, def, `Asleep! ${nameOf(def)}'s next action automatically loses.`); });
      if (n.bind && def.hp > 0 && g.rng() * 100 < n.bind) debuff(g, att, def, 'Bind', () => { addFx(g, def, { id: 'bind', start: T + 1, until: T + 1, name: n.name }); announce(g, def, `Bound! ${nameOf(def)}'s next action automatically loses.`); });
      if (n.charm && def.hp > 0 && g.rng() * 100 < n.charm) debuff(g, att, def, 'Charm', () => { addFx(g, def, { id: 'charm', start: T + 1, until: T + 1, name: n.name }); announce(g, def, `Charmed! ${nameOf(def)}'s next action automatically loses.`); });
      if (n.kill && def.hp > 0 && def.hp <= n.kill.at && g.rng() * 100 < n.kill.chance + (pas(att, T).killPlus || 0) - (def.f.cp.indepManifest || 0)) { def.hp = 0; announce(g, def, `Instant death! ${n.name} finishes ${nameOf(def)}.`); ustat(g, att, 'Instant kills'); }
    }
  } else if (blocked && n.dmg > 0) announce(g, def, `Invincible! The Command Seal stops ${n.name}.`);
  // effects on the user always happen
  if (n.npBack) gainNp(g, att, n.npBack, n.name);
  if (n.selfHeal) heal(g, att, n.selfHeal, n.name);
  if (n.selfCut) { addFx(g, att, { id: 'cut', n: n.selfCut.n, start: T, until: T + n.selfCut.t, name: n.name }); emit(g, `${nameOf(att)} cuts every hit by ${n.selfCut.n} for ${n.selfCut.t} turns.`); }
  if (n.manaFill) gainMana(g, att, att.maxMana, n.name);
  if (n.crit) bankCrit(g, att, n.crit, n.name);
  if (n.selfAtkUp) { addFx(g, att, { id: 'atkUp', n: n.selfAtkUp.n, start: T + 1, until: T + n.selfAtkUp.t, name: n.name }); emit(g, `${nameOf(att)}'s ATK +${n.selfAtkUp.n} for ${n.selfAtkUp.t} turns.`); }
  if (n.evade) { att.fx = att.fx.filter(e => e.id !== 'evade'); addFx(g, att, { id: 'evade', n: n.evade, start: T + 1, until: Infinity, name: n.name }); emit(g, `${nameOf(att)} gains Evade ×${n.evade}.`); }
  if (n.guts && (att.fx.find(e => e.id === 'guts') || {}).n >= n.guts) emit(g, `${nameOf(att)} already has Guts, so ${n.name} adds none.`);
  else if (n.guts) { att.fx = att.fx.filter(e => e.id !== 'guts'); addFx(g, att, { id: 'guts', n: n.guts, start: T, until: Infinity, name: n.name }); emit(g, `${nameOf(att)} gains Guts: survives the next lethal hit with ${n.guts} HP.`); }
  if (n.pierceNext) { addFx(g, att, { id: 'pierce', start: T + 1, until: Infinity, name: n.name }); emit(g, `${nameOf(att)}'s next win ignores defensive buffs.`); }
  if (n.recoil) selfDmg(g, att, n.recoil, 'recoil');
  if (n.losesArmor && att.armor) { att.armor = 0; announce(g, att, `${nameOf(att)} gives up ${att.f.passive.name}.`); }
  selfFx(g, att, pas(att, T).afterNp, pas(att, T).name);
}

// ---------- winning an exchange ----------
function onWin(g, W, L, wa, la) {
  const T = g.T, c = wa.type, pa = pas(W, T), s = W.f.special, sp = wa.kind === 'sp';
  const base = Math.round(W.f.atk * RULES.MULT[c]);
  const label = actName(W, wa);
  const { d, crit } = hit(g, W, L, { base, kind: 'win', card: c, aAct: wa, dAct: la, label, ignoreDR: (sp && s.ignoreDR) || (pa.card === c && pa.win && pa.win.ignoreDR) });
  // the card's own reward (Arts: NP, Quick: NP + crit, Buster: crit)
  let np = RULES.NP_WIN[c];
  if (sp && c === A && s.win && s.win.artsNp) np = s.win.artsNp;
  if (c === A) np += W.f.cp.territoryCreation || 0;
  if (c === Q) np += W.f.cp.unfettered || 0;
  const pw = pa.card === c && pa.win;
  if (pw) np += pw.np || 0;
  const cbonus = (crit && RULES.CRIT_BONUS[c]) || {};
  if (cbonus.np) np += cbonus.np;
  gainNp(g, W, np, `${CARD[c]} win${cbonus.np ? ' + critical' : ''}`);
  let cb = RULES.CRIT_WIN[c] + (cbonus.crit || 0);
  if (c === Q) cb += W.f.cp.riding || 0;
  if (pw) cb += pw.crit || 0;
  bankCrit(g, W, cb, `${CARD[c]} win${cbonus.crit ? ' + critical' : ''}`);
  if (pw) { const { crit: _c, np: _n, dmg: _d, ...rest } = pw; selfFx(g, W, rest, pa.name); oppFx(g, W, L, pw, pa.name); }
  if (sp && s.win) {
    const w = s.win;
    if (w.heal) heal(g, W, w.heal, s.name);
    if (w.applyTrait && L.hp > 0) markTrait(g, W, L, w.applyTrait, s.name);
    if (w.extraHit && L.hp > 0) hit(g, W, L, { base: w.extraHit, kind: 'extra', card: c, aAct: wa, dAct: la, label: `${s.name} (second volley)` });
    if (w.npDrain) { const b = L.np; L.np = Math.max(0, L.np - w.npDrain); if (b > L.np) emit(g, `${nameOf(L)} loses ${b - L.np}% NP (${s.name}).`); }
    if (w.manaDrain) gainMana(g, L, -w.manaDrain, s.name);
    if (w.manaSteal && L.mana > 0) { gainMana(g, L, -w.manaSteal, s.name); gainMana(g, W, w.manaSteal, s.name, true); }
    if (w.manaBack) gainMana(g, W, w.manaBack, s.name, true);
    if (w.petrify) debuff(g, W, L, 'Petrify', () => { addFx(g, L, { id: 'petrify', start: T + 1, until: T + 1, name: s.name }); announce(g, L, `Petrified! ${nameOf(L)} can't play Buster next turn.`); });
    if (w.dot) addDot(g, W, L, w.dot, s.name);
    if (w.removeBuffs) removeBuffs(g, L, s.name);
    if (w.atkDown) atkDown(g, W, L, w.atkDown, s.name);
    if (w.critReset && L.crit) { L.crit = 0; emit(g, `${nameOf(L)}'s banked crit chance drops to 0 (${s.name}).`); }
    if (w.nextCardBonus) { W.fx = W.fx.filter(e => e.id !== 'nextCard'); addFx(g, W, { id: 'nextCard', card: w.nextCardBonus.card, n: w.nextCardBonus.n, start: T + 1, until: Infinity, name: s.name }); emit(g, `${nameOf(W)}'s next ${CARD[w.nextCardBonus.card]} win deals +${w.nextCardBonus.n}.`); }
    if (w.lifesteal && d > 0) heal(g, W, Math.floor(d * w.lifesteal), s.name);
    if (w.np) gainNp(g, W, w.np, s.name);
    if (w.bind && L.hp > 0 && g.rng() * 100 < w.bind) debuff(g, W, L, 'Bind', () => { addFx(g, L, { id: 'bind', start: T + 1, until: T + 1, name: s.name }); announce(g, L, `Bound! ${nameOf(L)}'s next action automatically loses.`); });
    if (w.stun && L.hp > 0 && g.rng() * 100 < w.stun) debuff(g, W, L, 'Charm', () => { addFx(g, L, { id: 'charm', start: T + 1, until: T + 1, name: s.name }); announce(g, L, `Charmed! ${nameOf(L)}'s next action automatically loses.`); });
  }
  const cw = W.f.cp;
  if (cw.houzaishin) bankCrit(g, W, cw.houzaishin, 'Houzaishin');
  if (cw.clairvoyance) bankCrit(g, W, cw.clairvoyance, 'Clairvoyance');
  if (cw.cosmoReactor) bankCrit(g, W, cw.cosmoReactor, 'Cosmo Reactor');
  if (cw.veteran && c === A) bankCrit(g, W, cw.veteran.crit, 'Veteran');
  if (cw.phantasmalPossession && c === B) bankCrit(g, W, cw.phantasmalPossession, 'Phantasmal Possession');
  if (cw.thundercloud) heal(g, W, cw.thundercloud, 'Thundercloud Devourer');
  if (cw.nagaFang) addDot(g, W, L, { kind: 'poison', x: cw.nagaFang.x, t: cw.nagaFang.t }, "Nāga's Poison Fang");
  if (cw.meltyHeart && c === A && L.np > 0) { const b = L.np; L.np = Math.max(0, L.np - cw.meltyHeart); emit(g, `${nameOf(L)} loses ${b - L.np}% NP (Melty Heart).`); }
  if (W.f.mana.on === 'win') gainMana(g, W, 1, W.f.mana.name);
  if (L.f.mana.on === 'lose') gainMana(g, L, 1, L.f.mana.name);
}

// ---------- resolve one turn ----------
function resolve(g, acts) {
  const T = g.T, P = g.p, res = ['tie', 'tie'];
  acts = acts.map(a => ({ ...a }));
  for (const p of P) { p.dmgTurn = 0; p.healTurn = 0; p.hitTurn = false; p.takenTurn = 0; p.dealtTurn = 0; p.inv = false; }
  acts.forEach((a, i) => { P[i].spentTurn = a.kind === 'sp'; });
  // ---- pay costs ----
  for (let i = 0; i < 2; i++) {
    const p = P[i], a = acts[i], s = p.f.special;
    if (a.kind === 'sp') {
      p.mana -= s.cost; emit(g, `${nameOf(p)} spends ${s.cost} Mana on ${s.name}.`);
      const st = stat(g, p); if (st) st.manaSpent += s.cost;
      selfFx(g, p, pas(p, T).onSpecial, pas(p, T).name);
      if (s.use) {
        if (s.use.cleanse) cleanse(g, p, s.name);
        if (s.use.heal) heal(g, p, s.use.heal, s.name);
        if (s.use.crit) bankCrit(g, p, s.use.crit, s.name);
        if (s.use.np) gainNp(g, p, s.use.np, s.name);
        if (s.use.evade) { p.fx = p.fx.filter(e => e.id !== 'evade'); addFx(g, p, { id: 'evade', n: s.use.evade, start: T, until: Infinity, name: s.name }); emit(g, `${nameOf(p)} gains Evade ×${s.use.evade} (${s.name}).`); }
        if (s.use.atkUp) { addFx(g, p, { id: 'atkUp', n: s.use.atkUp.n, start: T, until: T + s.use.atkUp.t - 1, name: s.name }); emit(g, `${nameOf(p)}'s ATK +${s.use.atkUp.n} for ${s.use.atkUp.t} turns (${s.name}).`); }
        if (s.use.recoil) selfDmg(g, p, s.use.recoil, `${s.name} recoil`);
        if (s.use.guts) {
          // Guts never stacks: only one can be active, and an active one is kept if it is as strong or stronger
          const cur = p.fx.find(e => e.id === 'guts');
          if (cur && cur.n >= s.use.guts) emit(g, `${nameOf(p)} already has Guts, so ${s.name} adds none.`);
          else { p.fx = p.fx.filter(e => e.id !== 'guts'); addFx(g, p, { id: 'guts', n: s.use.guts, start: T, until: Infinity, name: s.name }); emit(g, `${nameOf(p)} gains Guts: survives the next lethal hit with ${s.use.guts} HP (${s.name}).`); }
        }
      }
    }
    if (a.kind === 'np') { p.np = 0; }
    if (a.kind === 'seal') { p.seals--; p.inv = true; announce(g, p, `Command Seal! ${nameOf(p)} is Invincible this turn.`); const st = stat(g, p); if (st) st.seals++; if (p.f.cp.chiefWarriors) heal(g, p, p.f.cp.chiefWarriors, 'Chief of Warriors'); }
  }
  const [a0, a1] = acts;
  let winner = -1, kind = 'none';
  if (a0.kind === 'np' || a1.kind === 'np') {
    kind = 'np';
    for (const i of [0, 1]) if (acts[i].kind === 'np') npHit(g, i, acts[i], P[1 - i].inv);
    for (const i of [0, 1]) if (acts[i].kind !== 'np' && acts[i].kind !== 'seal' && acts[i].kind !== 'stunned') emit(g, `${nameOf(P[i])}'s ${actName(P[i], acts[i])} is swept aside by the Noble Phantasm.`);
  } else if (a0.kind === 'seal' || a1.kind === 'seal') {
    kind = 'seal';
    for (const i of [0, 1]) if (acts[i].kind === 'seal' && acts[1 - i].kind !== 'seal' && acts[1 - i].kind !== 'stunned') announce(g, P[i], `Invincible! ${nameOf(P[1 - i])}'s ${actName(P[1 - i], acts[1 - i])} is blocked.`);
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
    W.streak = (W.streak || 0) + 1; L.streak = 0;
    onWin(g, W, L, acts[winner], acts[1 - winner]);
    selfFx(g, L, pas(L, T).onLose, pas(L, T).name);
  } else if (kind === 'clash') {
    emit(g, 'Buster vs Buster: CLASH!');
    hit(g, P[0], P[1], { base: Math.floor(P[0].f.atk / 2), kind: 'clash', card: B, aAct: a0, dAct: a1, label: 'clash' });
    hit(g, P[1], P[0], { base: Math.floor(P[1].f.atk / 2), kind: 'clash', card: B, aAct: a1, dAct: a0, label: 'clash' });
  } else if (kind === 'whiff') {
    emit(g, `${actName(P[0], a0)} vs ${actName(P[1], a1)}: nothing lands.`);
    for (const p of P) selfFx(g, p, pas(p, T).onWhiff, pas(p, T).name);
  }
  if (kind !== 'win') for (const p of P) p.streak = 0;
  // ---- end of turn ----
  for (const p of P) {
    for (const d of p.dots) if (d.start <= T && d.left > 0 && p.hp > 0) { selfDmg(g, p, d.x, DOT[d.kind]); d.left--; const o = P[d.by]; if (o && o !== p) ustat(g, o, `${DOT[d.kind]} damage dealt`, d.x); }
    p.dots = p.dots.filter(d => d.left > 0);
    if (p.f.cp.selfRestoration) gainNp(g, p, p.f.cp.selfRestoration);
    const up = pas(p, T);
    if (up.turn && p.hp > 0) { if (up.turn.heal) heal(g, p, up.turn.heal, up.name, true); if (up.turn.np) gainNp(g, p, up.turn.np, up.name); if (up.turn.crit) bankCrit(g, p, up.turn.crit, up.name); }
    if (up.cd && p.hp > 0 && T % up.cd.every === 0) { announce(g, p, `${up.name}! (every ${up.cd.every} turns)`); selfFx(g, p, up.cd, up.name); }
    if (p.f.cp.southernStar && p.hp > 0) bankCrit(g, p, p.f.cp.southernStar, 'Star of the Southern Sky');
    if (p.f.cp.enshrinedMaiden && p.hp > 0) heal(g, p, p.f.cp.enshrinedMaiden, 'Maiden of the Enshrined Deity', true);
    if (p.f.cp.huangBond && p.hp > 0) bankCrit(g, p, p.f.cp.huangBond.crit, "Huang Family's Bond");
    if (p.f.cp.unknownStar && p.hp > 0) { gainNp(g, p, p.f.cp.unknownStar.np, '???'); bankCrit(g, p, p.f.cp.unknownStar.crit, '???'); }
    if (p.f.cp.gymnastBallet && p.hp > 0) bankCrit(g, p, p.f.cp.gymnastBallet, 'Gymnast Ballet');
    if (p.f.cp.outerRealmFake && p.hp > 0) bankCrit(g, p, p.f.cp.outerRealmFake, 'Entity of the Outer Realm (Fake)');
    if (p.f.cp.summerfields && p.hp > 0) { heal(g, p, p.f.cp.summerfields.heal, 'Summerfields Forever', true); gainNp(g, p, p.f.cp.summerfields.np, 'Summerfields Forever'); }
  }
  for (let i = 0; i < 2; i++) {
    const p = P[i], o = P[1 - i], m = p.f.mana, c = cardOf(acts[i]);
    if (p.hp > 0) {
      if (m.on === 'card' && c && m.cards.includes(c)) gainMana(g, p, 1, m.name);
      else if (m.on === 'hit' && p.hitTurn) gainMana(g, p, 1, m.name);
      else if (m.on === 'deal' && p.dealtTurn > 0) gainMana(g, p, 1, m.name);
      else if (m.on === 'notHit' && !p.hitTurn) gainMana(g, p, 1, m.name);
      else if (m.on === 'oppDamaged' && o.dmgTurn > 0) gainMana(g, p, 1, m.name);
      else if (m.on === 'oppDebuffed' && debuffed(o, T + 1)) gainMana(g, p, 1, m.name);
      else if (m.on === 'turn') gainMana(g, p, 1, m.name);
    }
    p.hist.push({ kind: acts[i].kind, type: acts[i].type, res: res[i], T });
    if (p.hist.length > 6) p.hist.shift();
  }
  // God Hand: revive instead of falling
  for (const p of P) if (p.hp <= 0 && p.revives > 0 && pas(p, T).revives) {
    p.revives--; p.hp = Math.round(p.maxHp * p.f.passive.revivePct / 100); p.dots = [];
    announce(g, p, `${p.f.passive.name}! ${nameOf(p)} revives with ${p.hp} HP (${p.revives} left).`); ustat(g, p, 'Revives used');
  }
  for (const p of P) { p.fx = p.fx.filter(e => e.until > T); p.takenPrev = p.takenTurn; }
  const ko0 = P[0].hp <= 0, ko1 = P[1].hp <= 0;
  if (ko0 || ko1) { g.over = true; g.winner = ko0 && ko1 ? -1 : ko0 ? 1 : 0; }
  g.T++;
  if (!g.over && g.T > RULES.TURN_CAP) { g.over = true; g.winner = -1; emit(g, 'The battle drags on too long: a draw.'); }
  return { winner, kind };
}

module.exports = { RULES, B, A, Q, BEATS, CARD, DOT, makeRng, emit, announce, nameOf, ustat, newGame, cloneGame, legalActions, sameAct, beats,
  actName, resolve, active, hasFx, sumFx, pas, stunned, petrified, cardOf, hasTrait };
