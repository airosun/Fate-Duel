// Unique Passives: one lore-based passive per servant (src/unique/*.js maps servant id -> passive).
// classic: true marks the ones from the original Fate/Duel. The text is generated here from the effects,
// so what the game shows always matches what the engine does; unknown keys are refused.
'use strict';
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'unique');
const UNIQUE = Object.assign({}, ...fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(f => require(path.join(dir, f))));

const CARD = { B: 'Buster', A: 'Arts', Q: 'Quick' };
const DOT = { poison: 'Poison', burn: 'Burn', curse: 'Curse', bleed: 'Bleed' };
const TRAITS = { dragon: 'Dragon', divinity: 'Divinity', demonic: 'Demonic', oni: 'Oni', king: 'King', roman: 'Roman', riding: 'Riding', saberface: 'Saberface', arthur: 'Arthur',
  greekMale: 'Greek Mythology Male', fae: 'Fae', roundTable: 'Knights of the Round Table', wildBeast: 'Wild Beast', mechanical: 'Mechanical', giant: 'Giant', genji: 'Genji',
  shinsengumi: 'Shinsengumi', evil: 'Evil', good: 'Good', lawful: 'Lawful', chaotic: 'Chaotic', earth: 'Earth-attribute', sky: 'Sky-attribute', man: 'Man-attribute', star: 'Star-attribute',
  threatToHumanity: 'Threats to Humanity', male: 'male', female: 'female', valkyrie: 'Valkyrie' };
const STATUS = { stun: 'Stun', charm: 'Charm', sleep: 'put to Sleep', bind: 'Bind', petrify: 'Petrify' };
const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const T = n => `${n} turn${n > 1 ? 's' : ''}`;
const who = v => (v.trait ? `${TRAITS[v.trait] || v.trait} servants` : v.cls ? `${[].concat(v.cls).join('/')} servants` : v.id);
const vsText = vs => [].concat(vs).map(v => `+${v.n} against ${who(v)}`).join(' and ');
const cards = o => list(Object.entries(o).map(([c, n]) => `${CARD[c]} +${n}`));
const pron = pro => pro === 'she/her' ? { s: 'she', o: 'her', p: 'her' } : pro === 'he/him' ? { s: 'he', o: 'him', p: 'his' } : { s: 'they', o: 'them', p: 'their' };

// effects on the servant themselves (verbs agree with P.s)
function selfParts(e, P) {
  const v = (a, b) => (P.s === 'they' ? b : a), out = [], gains = [];
  if (e.cleanse) out.push(`${v('removes', 'remove')} ${P.p} debuffs`);
  if (e.cleanseBurn) out.push(`${v('washes', 'wash')} off Burn`);
  if (e.heal) out.push(`${v('heals', 'heal')} ${e.heal} HP`);
  if (e.healPct) out.push(`${v('heals', 'heal')} ${e.healPct}% of ${P.p} max HP`);
  if (e.np) out.push(`${v('charges', 'charge')} ${e.np}% NP`);
  if (e.crit) out.push(`${v('banks', 'bank')} +${e.crit}% crit chance`);
  if (e.mana) gains.push(`${e.mana} Mana`);
  if (e.evade) gains.push(`Evade ×${e.evade}${e.evadeKeep ? ' (kept until used)' : ' (3 turns)'}`);
  if (e.ward) gains.push(`Debuff Immune ×${e.ward}`);
  if (e.guts) gains.push(`Guts (survives the next lethal hit with ${e.guts} HP)`);
  if (gains.length) out.push(`${v('gains', 'gain')} ${list(gains)}`);
  if (e.atkUp) out.push(`${v('gets', 'get')} ATK +${e.atkUp.n} for ${T(e.atkUp.t)}`);
  if (e.atkPerm) out.push(`${v('gets', 'get')} ATK +${e.atkPerm.n} for the rest of the battle${e.atkPerm.max > e.atkPerm.n ? ` (up to +${e.atkPerm.max})` : ''}`);
  if (e.cut) out.push(`${v('takes', 'take')} ${e.cut.n} less from every hit for ${T(e.cut.t)}`);
  if (e.nextWin) out.push(`${v('adds', 'add')} +${e.nextWin.n} to ${P.p} next win${e.nextWin.max > e.nextWin.n ? ` (stacks up to +${e.nextWin.max})` : ''}`);
  if (e.npGainUp) out.push(`${v('gets', 'get')} +${e.npGainUp}% NP gain for the rest of the battle`);
  if (e.npUp) out.push(`${v('gets', 'get')} Noble Phantasm +${e.npUp.n} damage for ${T(e.npUp.t)}`);
  if (e.spDiscount) out.push(`${v('pays', 'pay')} ${e.spDiscount.n} less Mana for ${P.p} Special for ${T(e.spDiscount.t)}`);
  if (e.spBonus) out.push(`${v('adds', 'add')} +${e.spBonus.n} to ${P.p} next Special win (stacks up to +${e.spBonus.max})`);
  if (e.hurt) out.push(`${v('takes', 'take')} ${e.hurt} damage`);
  return out;
}
// effects on the opponent (third-person verbs; group() fixes them up for "they")
function oppParts(e, P) {
  const out = [];
  if (e.strip) out.push("removes the opponent's buffs");
  if (e.stripEvade) out.push("crushes the opponent's Evade");
  if (e.removeGuts) out.push("removes the opponent's Guts");
  if (e.dot) out.push(`inflicts ${DOT[e.dot.kind]} (${e.dot.x} damage for ${T(e.dot.t)})`);
  if (e.atkDown) out.push(`lowers the opponent's ATK by ${e.atkDown.n} for ${T(e.atkDown.t)}`);
  if (e.defDown) out.push(`makes the opponent take +${e.defDown.n} from ${P.p} hits for ${T(e.defDown.t)}`);
  if (e.npDrain) out.push(`drains ${e.npDrain}% of the opponent's NP`);
  if (e.manaDrain) out.push(`drains ${e.manaDrain} of the opponent's Mana`);
  if (e.manaSteal) out.push(`steals ${e.manaSteal} Mana from the opponent`);
  if (e.critDrain) out.push(`cuts the opponent's banked crit chance by ${e.critDrain}%`);
  if (e.apply) out.push(`marks the opponent as ${e.apply.label || e.apply.trait} for ${T(e.apply.t || 3)}`);
  if (e.status) { const c = e.status.chance; out.push(c !== undefined && c < 100 ? `has a ${c}% chance to ${STATUS[e.status.kind]} the opponent` : `${{ stun: 'Stuns', charm: 'Charms', sleep: 'puts to Sleep', bind: 'Binds', petrify: 'Petrifies' }[e.status.kind]} the opponent`); }
  if (e.terror) out.push(`inflicts Terror (${e.terror.chance}% chance each turn to freeze up, ${T(e.terror.t)})`);
  if (e.madness) out.push('inflicts Madness (their next action is random)');
  if (e.spSeal) out.push(`seals the opponent's Special for ${T(e.spSeal)}`);
  if (e.passiveOff) out.push(`turns off the opponent's Unique Passive for ${T(e.passiveOff)}`);
  if (e.dmg) out.push(`deals ${e.dmg} damage to the opponent`);
  if (e.oppHeal) out.push(`heals the opponent ${e.oppHeal} HP`);
  return out.map(x => x.replace(/^(\w+)/, w => w.toLowerCase()));
}
const plural = s => s.replace(/^(remove|crushe|inflict|lower|make|drain|steal|cut|mark|has|seal|turn|deal|heal|stun|charm|bind|petrifie|put)s? /, (m, w) =>
  ({ crushe: 'crush ', has: 'have ', petrifie: 'petrify ', put: 'put ' }[w] || `${w} `)).replace(/^stuns /, 'stun ').replace(/^charms /, 'charm ').replace(/^binds /, 'bind ');
// a trigger group: "she charges 10% NP and drains 10% of the opponent's NP"
function group(e, P) {
  const they = P.s === 'they';
  const phrase = x => list([...selfParts(x, P), ...oppParts(x, P).map(s => (they ? plural(s) : s))]);
  if (e.random) return `${e.chance !== undefined ? `${e.chance}% chance, ` : ''}one at random: ${e.random.map(r => `${r.name ? `${r.name}: ` : ''}${P.s} ${phrase(r)}`).join('; or ')}`;
  const what = phrase(e);
  return e.chance !== undefined ? `${e.chance}% chance ${P.s} ${what}` : `${P.s} ${what}`;
}
const KNOWN = new Set(['name', 'classic', 'pick', 'armorName', 'card', 'win', 'vs', 'cutVs', 'lowHp', 'streak', 'streakMax', 'critDmg', 'npPlus', 'killPlus', 'armor', 'armorExcept', 'armorLostOnNp',
  'guardOnCard', 'takeMoreFrom', 'start', 'turn', 'cd', 'onSpecial', 'afterNp', 'onCrit', 'onHit', 'onLose', 'onWhiff', 'lowHpOnce', 'survive', 'revives', 'revivePct', 'cutCard',
  'extraSeal', 'pierce', 'copy', 'cardUp', 'buffFail', 'killAny', 'ea', 'missChance', 'mirrorAtk', 'extraHit', 'anyWin', 'cardWin', 'doubleShot', 'foresight', 'foresightEvery', 'deceive',
  'onRevive', 'npOnlyKo', 'rpsOverride', 'works', 'lastStand', 'hands', 'worldsEvils', 'npEqualize', 'pierceSeal', 'starCrossed', 'armorGrow', 'armorHits', 'vsFavCut', 'bomb', 'learn', 'healMult',
  'oppHealMult', 'onOppSpecial', 'halveHits', 'quickDraw', 'firstSpWin', 'onAnyNp', 'poisonHeal', 'awaken', 'executeBelow', 'lifesteal', 'clashWin', 'everyNthWin', 'honor', 'npShield',
  'loveSpot', 'reflectSp', 'onOppSeal', 'critKeep', 'charmDrain', 'protectWeak', 'firstWinMult', 'thread', 'cycle', 'weakVs', 'vsDebuffed', 'spFail', 'firstWinVs', 'onOppNp',
  'statusExtend', 'dotPlus', 'critThreshold', 'growth', 'winGuts', 'onOppHeal', 'onSurvive', 'immune', 'poisonFeeds', 'earlyDmg', 'debuffExtend', 'spCostMod', 'oppSpCostMod',
  'missingHpDmg', 'turnMultiple', 'winStack', 'lowHpRegen']);

function lines(u, P) {
  const v = (a, b) => (P.s === 'they' ? b : a), S = [];
  const add = s => S.push(cap(s));
  if (u.ea) add(`neutralizes the opponent's Unique Passive for the whole battle`);
  if (u.copy) add(`Trace On: copies the opponent's Unique Passive for the battle (revives can't be copied)`);
  if (u.cardUp) { const e = Object.entries(u.cardUp), same = e.every(([, n]) => n === e[0][1]);
    add(`${u.copy ? 'Reality Marble: ' : ''}${e.length === 3 && same ? `every win deals +${e[0][1]} damage, whatever the card` : same ? `${list(e.map(([c]) => CARD[c]))} wins deal +${e[0][1]} damage` : `${list(e.map(([c, n]) => `${CARD[c]} wins deal +${n}`))} damage`}`); }
  if (u.extraSeal) add(`${P.p} Master starts with ${3 + u.extraSeal} Command Seals instead of 3`);
  if (u.pierce) add(`${u.pierce.card === 'any' ? `${P.p} attacks` : u.pierce.card === 'sp' ? `${P.p} Special` : `${P.p} ${CARD[u.pierce.card]} attacks`} ${u.pierce.card === 'sp' ? 'ignores' : 'ignore'} ${list([u.pierce.evade && 'Evade', u.pierce.dr && 'damage reduction'].filter(Boolean))}`);
  if (u.pierceSeal) add(`${P.p} attacks go straight through Command Seal Invincibility`);
  if (u.buffFail) add(`each buff the opponent gives themself has a ${u.buffFail}% chance to fail`);
  if (u.killAny) add(`${P.p} Noble Phantasm has a ${u.killAny.chance}% chance of Instant Death at any HP; revives, Guts and survival effects don't save the target`);
  if (u.killPlus) add(`${P.p} Noble Phantasm's instant-death chance is +${u.killPlus}%`);
  if (u.missChance) add(`attacks against ${P.o} have a ${u.missChance}% chance to hit a decoy and miss (Noble Phantasms always land)`);
  if (u.mirrorAtk) add(`whenever the opponent raises their ATK, ${P.s} ${v('gains', 'gain')} ${u.mirrorAtk === 0.5 ? 'half as much' : `${u.mirrorAtk * 100}% of it`} for the same time`);
  if (u.extraHit) { const x = u.extraHit, when = x.card === 'any' ? 'every win' : x.card === 'sp' ? `${P.p} Special win` : `${P.p} ${CARD[x.card]} wins`;
    add(`${x.chance < 100 ? `${x.chance}% chance on ` : 'on '}${when}: ${/^[AEIOU]/.test(x.label || 'f') ? 'an' : 'a'} ${x.label || 'follow-up'} strikes for ${x.flat ? `${x.flat} more` : `${Math.round(x.ratio * 100)}% of the damage`}`); }
  if (u.doubleShot) add(`${P.p} ${CARD[u.doubleShot.card]} attacks have a ${u.doubleShot.chance}% chance to loose a second arrow: +${Math.round(u.doubleShot.ratio * 100)}% damage if the card won, or a full-damage shot if it was beaten`);
  if (u.vs) add(`every win deals ${vsText(u.vs)}`);
  if (u.cutVs) add(`${[].concat(u.cutVs).map(x => `${who(x)} deal ${x.n} less to ${P.o}`).join('; ')}`);
  if (u.weakVs) add(`but ${who(u.weakVs)} deal +${u.weakVs.n} to ${P.o}`);
  if (u.vsDebuffed) add(`every win deals +${u.vsDebuffed} while the opponent has a debuff`);
  if (u.executeBelow) add(`every win deals +${u.executeBelow.dmg} while the opponent is at ${u.executeBelow.pct}% HP or less`);
  if (u.firstWinVs) add(`${P.p} first win against a ${TRAITS[u.firstWinVs.trait] || u.firstWinVs.trait} servant deals +${u.firstWinVs.dmg}`);
  if (u.firstWinMult) add(`${P.p} first win of the battle deals ${u.firstWinMult}× damage`);
  if (u.earlyDmg) add(`wins in the first ${u.earlyDmg.turns} turns deal +${u.earlyDmg.n}`);
  if (u.everyNthWin) add(`every ${u.everyNthWin.n === 3 ? 'third' : `${u.everyNthWin.n}th`} win deals +${u.everyNthWin.dmg}`);
  if (u.critThreshold) add(`while ${P.s} ${v('has', 'have')} ${u.critThreshold.at}% crit chance or more banked, wins deal +${u.critThreshold.dmg}`);
  if (u.critKeep) add(`after a critical hit, ${P.s} ${v('keeps', 'keep')} ${u.critKeep * 100}% of ${P.p} banked crit chance instead of losing it all`);
  if (u.critDmg) add(`${P.p} critical hits deal ${u.critDmg}× more damage`);
  if (u.worldsEvils) add(`every debuff on ${P.o} gives ${P.p} wins +${u.worldsEvils.per} damage (up to +${u.worldsEvils.max})`);
  if (u.missingHpDmg) add(`${P.p} wins deal +${u.missingHpDmg.n} for every ${u.missingHpDmg.per}% HP ${P.s} ${v('is', 'are')} missing`);
  if (u.turnMultiple) add(`on every ${u.turnMultiple.every}th turn, ${P.p} wins deal +${u.turnMultiple.dmg}`);
  if (u.lowHp) add(`while at ${u.lowHp.pct}% HP or less, every win deals +${u.lowHp.dmg}`);
  if (u.streak) add(`each win in a row after the first deals +${u.streak} more (up to +${u.streak * (u.streakMax || 3)})`);
  if (u.npPlus) add(`${P.p} Noble Phantasm deals +${u.npPlus} damage`);
  if (u.armor) add(`${u.armorName ? `${u.armorName}: ` : ''}${P.s} ${v('takes', 'take')} ${u.armor} less damage from every hit${u.armorExcept ? ` except ${CARD[u.armorExcept]} hits` : ''}${u.armorLostOnNp ? ` until ${P.s} ${v('uses', 'use')} ${P.p} Noble Phantasm` : ''}`);
  if (u.armorGrow) add(`${P.s} ${v('takes', 'take')} 1 less damage from every hit for every ${u.armorGrow.every} turns the battle lasts (up to ${u.armorGrow.max})`);
  if (u.armorHits) add(`the first ${u.armorHits.n} hits on ${P.o} deal ${u.armorHits.cut} less`);
  if (u.halveHits) add(`the first ${u.halveHits} hits on ${P.o} deal half damage`);
  if (u.protectWeak) add(`while ${P.s} ${v('has', 'have')} a lower HP % than the opponent, every hit on ${P.o} deals ${u.protectWeak} less`);
  if (u.vsFavCut) add(`hits with the opponent's favored card deal ${u.vsFavCut} less to ${P.o}`);
  if (u.learn) add(`each card that beats ${P.o} gets studied: from then on, wins with that card deal ${u.learn} less to ${P.o}`);
  if (u.npShield) add(`the first Noble Phantasm that hits ${P.o} deals no damage (its other effects still land)`);
  if (u.npOnlyKo) add(`only a Noble Phantasm${u.npOnlyKo.except ? ` or a ${CARD[u.npOnlyKo.except]} hit to the heel` : ''} can bring ${P.o} down; anything else leaves ${P.o} at 1 HP`);
  if (u.immune) add(`immune to ${list(u.immune)}${u.poisonFeeds ? `; Poison aimed at ${P.o} heals ${P.o} ${u.poisonFeeds} HP instead` : ''}`);
  if (u.healMult) add(`healing on ${P.o} is ${u.healMult === 0.5 ? 'halved' : `×${u.healMult}`}`);
  if (u.oppHealMult) add(`the opponent's healing is ${u.oppHealMult === 0.5 ? 'halved' : `×${u.oppHealMult}`}`);
  if (u.poisonHeal) add(`whenever the opponent takes Poison damage, ${P.s} ${v('heals', 'heal')} ${u.poisonHeal} HP`);
  if (u.dotPlus) add(`${P.p} ${DOT[u.dotPlus.kind]} deals +${u.dotPlus.x} and lasts ${T(u.dotPlus.t)} longer`);
  if (u.debuffExtend) add(`debuffs ${P.s} ${v('puts', 'put')} on the opponent last 1 turn longer`);
  if (u.statusExtend) add(`Stun, Charm, Bind and Sleep from ${P.o} last ${T(u.statusExtend)} longer`);
  if (u.charmDrain) add(`every Charm ${P.s} ${v('lands', 'land')} also drains ${u.charmDrain}% of the opponent's NP`);
  if (u.spCostMod) add(`${P.p} Special costs ${Math.abs(u.spCostMod)} ${u.spCostMod < 0 ? 'less' : 'more'} Mana (at least 1)`);
  if (u.oppSpCostMod) add(`the opponent's Special costs ${u.oppSpCostMod} more Mana`);
  if (u.spFail) add(`the opponent's Special has a ${u.spFail}% chance to be a lie: they pay its Mana, but it's just a basic attack of its card`);
  if (u.rpsOverride) add(`when ${P.p} ${CARD[u.rpsOverride.card]} meets ${CARD[u.rpsOverride.vs]}, a ${u.rpsOverride.chance}% chance ${P.p} ${CARD[u.rpsOverride.card]} wins instead`);
  if (u.clashWin) add(`${P.s} ${v('wins', 'win')} every Buster clash instead of trading blows`);
  if (u.quickDraw) add(`when both sides play Quick, ${P.s} ${v('fires', 'fire')} first anyway for ${Math.round(u.quickDraw * 100)}% of a Quick hit`);
  if (u.foresight) add(`Foresight ×${u.foresight}${u.foresightEvery ? ` (one comes back every ${u.foresightEvery} turns)` : ''}: an exchange ${P.s} would lose becomes a whiff instead${u.deceive ? `, but there's a ${u.deceive}% chance what ${P.s} ${v('sees', 'see')} is a lie` : ''}`);
  if (u.thread) add(`after losing ${u.thread} exchanges in a row, the next exchange ${P.s} would lose becomes a whiff`);
  if (u.loveSpot) add(`a female servant who beats ${P.o} has a ${u.loveSpot}% chance to be Charmed`);
  if (u.reflectSp) add(`a Special that beats ${P.o} has a ${u.reflectSp.chance}% chance to bounce back for ${Math.round(u.reflectSp.ratio * 100)}% of its damage`);
  if (u.lifesteal) add(`${P.p} wins heal ${P.o} ${Math.round(u.lifesteal * 100)}% of the damage dealt`);
  if (u.hands) add(`before the battle, ${P.p} Master picks a hand: Left Hand: Xanadu Matrix (buffs ${P.s} ${v('gives', 'give')} ${P.o}self last 1 turn longer) or Right Hand: Evil Eater (whenever ${P.s} ${v('removes', 'remove')} the opponent's buffs, ${P.s} ${v('charges', 'charge')} 10% NP per buff removed, up to 30%)`);
  if (u.npEqualize) add(`at the end of each turn the opponent has more NP, a ${u.npEqualize}% chance to split both NP gauges evenly`);
  if (u.starCrossed) add(`when either servant falls, a ${u.starCrossed}% chance the other falls too (a draw)`);
  if (u.bomb) add(`a bomb is planted at the start: on turn ${u.bomb.t} it deals ${u.bomb.dmg} damage to the opponent`);
  if (u.growth) add(`at the end of every turn, ${P.p} max HP grows by ${u.growth} and ${P.s} ${v('heals', 'heal')} ${u.growth}`);
  if (u.lowHpRegen) add(`while at ${u.lowHpRegen.pct}% HP or less, ${P.s} ${v('heals', 'heal')} ${u.lowHpRegen.heal} HP at the end of every turn`);
  if (u.honor) add(`the first time the opponent drops to ${u.honor.pct}% HP or less, ${P.s} ${v('heals', 'heal')} them ${u.honor.heal} HP and ${v('gets', 'get')} ATK +${u.honor.atk} for the rest of the battle`);
  if (u.winGuts) add(`every ${CARD[u.winGuts.card]} win weaves a thread; at ${u.winGuts.n} threads ${P.s} ${v('gains', 'gain')} Guts (survives the next lethal hit with ${u.winGuts.guts} HP)`);
  if (u.winStack) add(`every ${u.winStack.every === 3 ? 'third' : `${u.winStack.every}th`} win gives ${P.o} ATK +${u.winStack.atk} for the rest of the battle (up to +${u.winStack.max})`);
  if (u.cycle) add(`${u.cycle.map(c => `${c.name}${c.cardUp ? ` (${cards(c.cardUp)} damage)` : c.cut ? ` (hits on ${P.o} deal ${c.cut} less)` : ''}`).join(', then ')}, changing every turn`);
  if (u.start) add(`battle start: ${group(u.start, P)}`);
  if (u.turn) add(`end of every turn: ${group(u.turn, P)}`);
  if (u.cd) add(`every ${u.cd.every} turns: ${group(u.cd, P)}`);
  if (u.anyWin) add(`${u.anyWin.vsTrait ? `against ${who({ trait: u.anyWin.vsTrait })}, ` : ''}every win: ${group(u.anyWin, P)}`);
  if (u.cardWin) for (const [c, e] of Object.entries(u.cardWin)) {
    const { stripEvade, ignoreDR, ...rest } = e, pre = [stripEvade && "crush the opponent's Evade", ignoreDR && 'ignore damage reduction'].filter(Boolean);
    add(`${CARD[c]} wins${pre.length ? ` ${list(pre)}` : ''}${Object.keys(rest).length ? `${pre.length ? '; then' : ':'} ${group(rest, P)}` : ''}`);
  }
  if (u.firstSpWin) add(`once per battle, ${P.p} first Special win ${list(oppParts(u.firstSpWin, P).map(x => x.replace(/^(\w+)/, w => w)))}`);
  if (u.onSpecial) add(`when ${P.s} ${v('uses', 'use')} ${P.p} Special: ${group(u.onSpecial, P)}`);
  if (u.onOppSpecial) add(`whenever the opponent uses their Special: ${group(u.onOppSpecial, P)}`);
  if (u.onOppSeal) add(`whenever the opponent uses a Command Seal: ${group(u.onOppSeal, P)}`);
  if (u.onAnyNp) add(`whenever either servant fires a Noble Phantasm: ${group(u.onAnyNp, P)}`);
  if (u.onOppNp) add(`whenever the opponent fires a Noble Phantasm: ${group(u.onOppNp, P)}`);
  if (u.onOppHeal) add(`Agape: whenever the opponent heals, ${P.s} ${v('heals', 'heal')} the same amount`);
  if (u.afterNp) add(`after ${P.p} Noble Phantasm: ${group(u.afterNp, P)}`);
  if (u.onCrit) add(`when ${P.s} ${v('lands', 'land')} a critical hit: ${group(u.onCrit, P)}`);
  if (u.onHit) add(`when ${P.s} ${v('takes', 'take')} a hit (once per turn): ${group(u.onHit, P)}`);
  if (u.onLose) add(`when ${P.s} ${v('loses', 'lose')} an exchange: ${group(u.onLose, P)}`);
  if (u.onWhiff) add(`when an exchange whiffs: ${group(u.onWhiff, P)}`);
  if (u.lowHpOnce) add(`the first time ${P.s} ${v('drops', 'drop')} to ${u.lowHpOnce.pct}% HP or less: ${group(u.lowHpOnce, P)}`);
  if (u.awaken) {
    const a = u.awaken, now = Object.fromEntries(Object.entries(a).filter(([k]) => !['pct', 'armor', 'anyWin'].includes(k)));
    const keep = [a.armor && `${P.s} ${v('takes', 'take')} ${a.armor} less from every hit`, a.anyWin && `every win: ${group(a.anyWin, P)}`].filter(Boolean);
    add(`the first time ${P.s} ${v('drops', 'drop')} to ${a.pct}% HP or less, ${P.s} ${v('awakens', 'awaken')}: ${group(now, P)}${keep.length ? `; from then on, ${list(keep)}` : ''}`);
  }
  if (u.survive) add(`${u.survive === 2 ? 'twice' : 'once'} per battle, ${P.s} ${v('survives', 'survive')} a lethal hit with 1 HP${u.onSurvive ? `; then ${group(u.onSurvive, P)}` : ''}`);
  if (u.lastStand) add(`once, a lethal blow leaves ${P.o} at 1 HP with a full NP gauge: next turn ${P.s} must fire ${P.p} Noble Phantasm and can't fall before it lands, then ${v('falls', 'fall')} unless it took the opponent down`);
  if (u.revives) add(`revives ${u.revives === 2 ? 'twice' : 'once'} at ${u.revivePct}% HP, keeping NP and Mana${u.onRevive ? `; on revival, ${group(u.onRevive, P)}` : ''}`);
  return S;
}

function describe(u, card, pro) {
  for (const k of Object.keys(u)) if (!KNOWN.has(k)) throw new Error(`Unique Passive ${u.name}: unknown key ${k}`);
  const P = pron(pro);
  if (u.works) {
    const tot = u.works.reduce((a, x) => a + (x.weight || 1), 0);
    return `${u.pick || `At the start of each battle, one of ${P.p} works takes the stage`}. ${u.works.map(w => `${w.name} (${Math.round(100 * (w.weight || 1) / tot)}%): ${lines(w, P).map((x, i) => (i ? x[0].toLowerCase() + x.slice(1) : x)).join('; ')}.`).join(' ')}`;
  }
  return lines(u, P).join('. ') + '.';
}

// a passive's exact effects: no two servants (outside a shared-kit group) may have the same
const signature = u => JSON.stringify(u, (k, v) => (k === 'name' || k === 'classic' || k === 'label' ? undefined : v));

module.exports = { UNIQUE, describe, signature };
