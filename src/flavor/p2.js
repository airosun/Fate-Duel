// FGO flavor pass (Special/NP/Mana touches), part 2
// Unique Passives live in src/unique/.
module.exports = {
  astolfo: { np: { ignoreDR: true, text: 'Ignores damage reduction. Evade 2: the next 2 basic or Special hits on Astolfo deal no damage (NPs still land).' } },
  vlad_extra: { np: { vs: { trait: 'evil', n: 6 }, text: "+6 damage against Evil servants. On his next win, he ignores the opponent's defensive buffs (damage cut, Evade and similar)." } },
  chiron: { np: { vs: { trait: 'earth', n: 6 }, text: "Removes the opponent's buffs before the hit. +6 damage against Earth-attribute servants." } },
  emiya_assassin: { np: { npDrain: 20, text: "Ignores damage reduction. Drains 20% of the opponent's NP." } },
  xuanzang: { np: { ignoreDR: true, text: 'Very heavy damage. Ignores damage reduction.' } },
  raikou: { special: { vs: [{ trait: 'demonic', n: 4 }, { trait: 'oni', n: 2 }], text: '+3 damage, +4 more against Demonic servants and +2 more against Oni.' } },
  ibaraki: { np: { defDown: { n: 2, t: 3 }, text: "Removes the opponent's buffs before the hit. They take +2 damage from her hits for 3 turns." } },
  ozymandias: { np: { defDown: { n: 2, t: 3 }, text: 'Very heavy damage. The opponent takes +2 damage from his hits for 3 turns.' } },
  bhima: { np: { removeBuffs: true, text: "Removes the opponent's buffs before the hit. Very heavy damage." } },
  medusa_saber: { np: { vs: { trait: 'man', n: 5 }, text: 'Heavy damage, +5 more against Man-attribute servants.' } },
};
