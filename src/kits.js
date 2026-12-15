// Fate/Duel v3 kits: built from data/kits_v3.json (made by tools/v3/compile.py from the FGO data and the hand fixes).
// Each servant has three FGO skills with FGO cooldowns, a Noble Phantasm with its FGO effects, the Bond CE as the
// Unique Passive and the FGO class passives. Numbers are scaled to this game's HP and ATK.
'use strict';
const RAW = require('../data/kits_v3.json');
const CARD = { B: 'Buster', A: 'Arts', Q: 'Quick' };

// names of the FGO traits that some effect in the roster checks (shown as chips)
const TRAIT_NAMES = { dragon: 'Dragon', roman: 'Roman', wildbeast: 'Wild Beast', divinity: 'Divinity', humanoid: 'Humanoid', king: 'King', riding: 'Riding',
  saberface: 'Saberface', arthur: 'Arthur', greekmythologymales: 'Greek Mythology Male', demonic: 'Demonic', oni: 'Oni' };

// skill cooldowns are FGO's × CD_MULT: one exchange per turn would otherwise let defensive skills (Evade, Guts) come back far too often
const CD_MULT = 2;
const SERVANTS = RAW.map(k => ({ ...k, skills: k.skills.map(s => ({ ...s, fgoCd: s.cd, cd: Math.round(s.cd * CD_MULT) })), tset: new Set(k.traits.map(t => t.toLowerCase().replace(/[^a-z]/g, ''))) }));
const BY_ID = Object.fromEntries(SERVANTS.map(s => [s.id, s]));

// traits an effect in the roster looks for
const USED = new Set();
const scan = list => { for (const e of list || []) { for (const t of [].concat(e.vsTrait || [], e.ifTarget || [])) USED.add(String(t).toLowerCase().replace(/[^a-z]/g, '')); if (e.trait) USED.add(String(e.trait).replace(/^Apply Trait\s*[[(](.*)[\])]$/i, '$1').toLowerCase()); scan(e.effects); scan(e.then); } };
for (const s of SERVANTS) { s.skills.forEach(k => scan(k.effects)); scan(s.np.effects); scan(s.bond.effects); }
const TRAIT_TIPS = {};
for (const t of USED) if (TRAIT_NAMES[t]) {
  const users = SERVANTS.filter(s => JSON.stringify([s.skills, s.np, s.bond]).toLowerCase().includes(`"${t}"`)).map(s => s.name);
  TRAIT_TIPS[TRAIT_NAMES[t]] = `${TRAIT_NAMES[t]}: ${users.join(', ')} ${users.length > 1 ? 'have' : 'has'} effects that check this trait.`;
}

// what the client needs (no engine internals)
function publicKit(s) {
  return {
    id: s.id, no: s.no, name: s.name, cls: s.cls, stars: s.stars, hp: s.hp, atk: s.atk, gender: s.gender, group: s.id, groupDefault: true,
    traits: s.traits.map(t => t.toLowerCase().replace(/[^a-z]/g, '')).filter(t => TRAIT_NAMES[t] && USED.has(t)).map(t => TRAIT_NAMES[t]),
    deathRate: s.deathRate,
    skills: s.skills.map(k => ({ name: k.name, cd: k.cd, icon: k.icon, text: k.text, npChoice: k.effects.some(e => e.kind === 'npChoice') })),
    np: { name: s.np.name, card: s.np.card, dmg: s.np.dmg, text: s.np.text },
    bond: { name: s.bond.name, text: s.bond.text },
    classPassives: s.cp.map(c => ({ name: c.name, text: c.text })),
    notes: s.notes || '',
  };
}
const PUBLIC = SERVANTS.map(publicKit).sort((a, b) => a.no - b.no);
module.exports = { CD_MULT, SERVANTS, BY_ID, PUBLIC, CARD, TRAIT_NAMES, TRAIT_TIPS };
