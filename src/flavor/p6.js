// FGO flavor pass (Special/NP/Mana touches), part 6
// Unique Passives live in src/unique/.
module.exports = {
  caren: { np: { dmg: 34, vs: { trait: 'chaotic', n: 4 }, text: '+4 damage against Chaotic servants. The opponent takes +2 damage from her hits for 3 turns.' } },
  mixa: { np: { vs: { trait: 'evil', n: 5 }, text: '+5 damage against Evil servants. Banks +10% crit chance.' } },
  morgan: { np: { dmg: 36, vs: [{ trait: 'roundTable', n: 4 }, { trait: 'fae', n: 4 }], text: 'The opponent takes +2 damage from her hits for 3 turns. +4 damage against Knights of the Round Table and +4 against Fae.' } },
  oberon: { np: { vs: { trait: 'lawful', n: 5 }, text: "Removes the opponent's buffs before the hit. +5 damage against Lawful servants. 40% chance to put them to Sleep: their next action automatically loses." } },
};
