// Unique Passives: one per servant, built from their FGO skills (src/unique/*.js maps servant id -> passive).
// The card that powers up is always the servant's favored card; the text is generated here from the effects,
// so what the game shows always matches what the engine does.
'use strict';
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'unique');
const UNIQUE = Object.assign({}, ...fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(f => require(path.join(dir, f))));

const CARD = { B: 'Buster', A: 'Arts', Q: 'Quick' };
const DOT = { poison: 'Poison', burn: 'Burn', curse: 'Curse' };
const TRAITS = { dragon: 'Dragon', divinity: 'Divinity', demonic: 'Demonic', oni: 'Oni', king: 'King', roman: 'Roman', riding: 'Riding', saberface: 'Saberface', arthur: 'Arthur',
  greekMale: 'Greek Mythology Male', fae: 'Fae', roundTable: 'Knights of the Round Table', wildBeast: 'Wild Beast', mechanical: 'Mechanical', giant: 'Giant', genji: 'Genji',
  shinsengumi: 'Shinsengumi', evil: 'Evil', good: 'Good', lawful: 'Lawful', chaotic: 'Chaotic', earth: 'Earth-attribute', sky: 'Sky-attribute', man: 'Man-attribute', star: 'Star-attribute',
  threatToHumanity: 'Threats to Humanity', male: 'male', female: 'female', valkyrie: 'Valkyrie' };
const CLS = c => [].concat(c).join('/');
const vsText = vs => [].concat(vs).map(v => `+${v.n} against ${v.trait ? `${TRAITS[v.trait] || v.trait} servants` : v.cls ? ([].concat(v.cls).length === 7 ? 'the seven knight classes' : `${CLS(v.cls)} servants`) : v.id}`).join(' and ');

function pron(pro) { return pro === 'she/her' ? { s: 'she', o: 'her', p: 'her' } : pro === 'he/him' ? { s: 'he', o: 'him', p: 'his' } : { s: 'they', o: 'them', p: 'their' }; }
// verbs for effects on the servant themselves ("she charges 20% NP and gains Evade ×1")
// win = phrased as what a card win does for them ("heal her 3 HP", "give her Evade ×1")
function selfParts(e, P, they, win) {
  const v = (a, b) => (they ? b : a), out = [], gains = [];
  const T = n => `${n} turn${n > 1 ? 's' : ''}`;
  if (e.cleanse) out.push(`${v('removes', 'remove')} ${P.p} debuffs`);
  if (e.heal) out.push(win ? `heal ${P.o} ${e.heal} HP` : `${v('heals', 'heal')} ${e.heal} HP`);
  if (e.np) out.push(`${v('charges', 'charge')} ${e.np}% NP`);
  if (e.crit) out.push(`${v('banks', 'bank')} +${e.crit}% crit chance`);
  if (e.mana) gains.push(`${e.mana} Mana`);
  if (e.evade) gains.push(`Evade ×${e.evade} (3 turns)`);
  if (e.ward) gains.push(`Debuff Immune ×${e.ward} (blocks the next ${e.ward > 1 ? `${e.ward} debuffs` : 'debuff'})`);
  if (e.guts) gains.push(`Guts (survives the next lethal hit with ${e.guts} HP; doesn't stack)`);
  if (gains.length) out.push(`${win ? `give ${P.o}` : v('gains', 'gain')} ${list(gains)}`);
  if (e.atkUp) out.push(win ? `give ${P.o} ATK +${e.atkUp.n} for ${T(e.atkUp.t)}` : `${v('gets', 'get')} ATK +${e.atkUp.n} for ${T(e.atkUp.t)}`);
  if (e.cut) out.push(`${v('takes', 'take')} ${e.cut.n} less from every hit for ${e.cut.t} turn${e.cut.t > 1 ? 's' : ''}`);
  if (e.nextCard) out.push(`${v('makes', 'make')} ${P.p} next ${CARD[e.nextCard.card]} win deal +${e.nextCard.n}`);
  if (e.pierce) out.push(`${v('makes', 'make')} ${P.p} next win ignore defensive buffs`);
  return out;
}
const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const selfLine = (e, P) => `${P.s} ${list(selfParts(e, P, P.s === 'they'))}`;
function oppParts(e, P) {
  const out = [];
  if (e.strip) out.push("remove the opponent's buffs");
  if (e.dot) out.push(`inflict ${DOT[e.dot.kind]} (${e.dot.x} damage for ${e.dot.t} turns)`);
  if (e.atkDown) out.push(`lower the opponent's ATK by ${e.atkDown.n} for ${e.atkDown.t} turns`);
  if (e.defDown) out.push(`make the opponent take +${e.defDown.n} damage from ${P.p} hits for ${e.defDown.t} turns`);
  if (e.npDrain) out.push(`drain ${e.npDrain}% of the opponent's NP`);
  if (e.manaDrain) out.push(`drain ${e.manaDrain} of the opponent's Mana`);
  if (e.critDrain) out.push(`cut the opponent's banked crit chance by ${e.critDrain}%`);
  if (e.apply) out.push(`mark the opponent as ${e.apply.label || e.apply.trait} for ${e.apply.t || 3} turns`);
  if (e.status) out.push(`have a ${e.status.chance}% chance to ${{ stun: 'Stun', charm: 'Charm', sleep: 'put to Sleep', bind: 'Bind', petrify: 'Petrify' }[e.status.kind]} the opponent`);
  return out;
}
const cap = s => s[0].toUpperCase() + s.slice(1);

function describe(u, card, pro) {
  const P = pron(pro), they = P.s === 'they', v = (a, b) => (they ? b : a), S = [];
  if (u.win) {
    const w = u.win, parts = [];
    if (w.dmg) parts.push(`deal +${w.dmg} damage`);
    if (w.ignoreDR) parts.push('ignore damage reduction');
    if (w.crit) parts.push(`bank +${w.crit}% crit chance`);
    if (w.np) parts.push(`charge +${w.np}% NP`);
    parts.push(...selfParts({ ...w, crit: 0, np: 0 }, P, true, true), ...oppParts(w, P));
    S.push(`${CARD[card]} wins ${list(parts)}.`);
  }
  if (u.vs) S.push(`Every win deals ${vsText(u.vs)}.`);
  if (u.lowHp) S.push(`While ${P.s} ${v('is', 'are')} at ${u.lowHp.pct}% HP or less, every win deals +${u.lowHp.dmg}.`);
  if (u.streak) S.push(`Each win in a row after the first deals +${u.streak} more (up to +${u.streak * (u.streakMax || 3)}).`);
  if (u.critDmg) S.push(`${cap(P.p)} critical hits deal ${u.critDmg}× more damage.`);
  if (u.killPlus) S.push(`${cap(P.p)} Noble Phantasm's instant-death chance is +${u.killPlus}%.`);
  if (u.npPlus) S.push(`${cap(P.p)} Noble Phantasm deals +${u.npPlus} damage.`);
  if (u.armor) S.push(`${cap(P.s)} ${v('takes', 'take')} ${u.armor} less damage from every hit${u.armorExcept ? ` except ${CARD[u.armorExcept]} hits` : ''}${u.armorLostOnNp ? ` until ${P.s} ${v('uses', 'use')} ${P.p} Noble Phantasm` : ''}.`);
  if (u.cutVs) S.push(`${vsText(u.cutVs).replace(/^\+(\d+) against (.*)$/, (m, n, who) => `${cap(who)} deal ${n} less to ${P.o}`)}.`);
  if (u.cutCard) S.push(`${CARD[u.cutCard.card]} hits on ${P.o} deal ${u.cutCard.n} less (not Noble Phantasms).`);
  if (u.guardOnCard) S.push(`${cap(P.s)} ${v('takes', 'take')} ${u.guardOnCard.n} less damage on any turn ${P.s} ${v('plays', 'play')} ${CARD[u.guardOnCard.card]}.`);
  if (u.takeMoreFrom) S.push(`Weakness: ${CARD[u.takeMoreFrom.card]} hits deal +${u.takeMoreFrom.n} to ${P.o}.`);
  if (u.start) S.push(`Battle start: ${selfLine(u.start, P)}.`);
  if (u.turn) S.push(`End of every turn: ${selfLine(u.turn, P)}.`);
  if (u.cd) S.push(`Every ${u.cd.every} turns: ${selfLine(u.cd, P)}.`);
  if (u.onSpecial) S.push(`When ${P.s} ${v('uses', 'use')} ${P.p} Special, ${selfLine(u.onSpecial, P)}.`);
  if (u.afterNp) S.push(`After ${P.p} Noble Phantasm, ${selfLine(u.afterNp, P)}.`);
  if (u.onCrit) S.push(`When ${P.s} ${v('lands', 'land')} a critical hit, ${selfLine(u.onCrit, P)}.`);
  if (u.onHit) S.push(`When ${P.s} ${v('takes', 'take')} a hit (once per turn), ${selfLine(u.onHit, P)}.`);
  if (u.onLose) S.push(`When ${P.s} ${v('loses', 'lose')} an exchange, ${selfLine(u.onLose, P)}.`);
  if (u.onWhiff) S.push(`When an exchange whiffs, ${selfLine(u.onWhiff, P)}.`);
  if (u.lowHpOnce) S.push(`The first time ${P.s} ${v('drops', 'drop')} to ${u.lowHpOnce.pct}% HP or less, ${selfLine(u.lowHpOnce, P)}.`);
  if (u.survive) S.push(`Once per battle, ${P.s} ${v('survives', 'survive')} a lethal hit with 1 HP.`);
  if (u.revives) S.push(`Revives ${u.revives === 2 ? "twice" : `${u.revives} times`} at ${u.revivePct}% HP, keeping NP and Mana (${P.p} max HP is lowered to pay for it).`);
  return S.join(' ');
}

// a passive's shape (which effects it has, not their numbers): no two servants may share one
function signature(u, card) {
  const keys = [];
  const walk = (o, pre) => { for (const [k, v] of Object.entries(o)) { if (['name', 'every', 'pct', 'n', 't', 'x', 'label', 'revivePct', 'streakMax', 'armorExcept', 'armorLostOnNp'].includes(k)) continue;
    if (v && typeof v === 'object' && !Array.isArray(v) && !['dot', 'atkUp', 'cut', 'atkDown', 'defDown', 'nextCard', 'status', 'apply', 'cutCard', 'guardOnCard', 'takeMoreFrom', 'lowHp', 'vs', 'cutVs'].includes(k)) walk(v, pre + k + '.');
    else keys.push(pre + k + (k === 'dot' ? ':' + v.kind : k === 'status' ? ':' + v.kind : k === 'vs' || k === 'cutVs' ? ':' + [].concat(v).map(x => x.trait || x.cls || x.id).join('/') : '')); } };
  walk(u, '');
  return card + '|' + keys.sort().join(',');
}

module.exports = { UNIQUE, describe, signature };
