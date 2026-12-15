// FGO flavor pass (Special/NP/Mana touches), part 5
// Unique Passives live in src/unique/.
module.exports = {
  rikyu: { np: { dmg: 32, vs: { trait: 'man', n: 4 }, text: "+4 damage against Man-attribute servants. Drains 20% of the opponent's NP. Curse: 2 damage for 3 turns." } },
  huyan_zhuo: { np: { vs: { trait: 'evil', n: 5 }, text: '+5 damage against Evil servants. 20% chance to Stun.' } },
  britomart: { np: { vs: { trait: 'riding', n: 6 }, text: "+6 damage against servants with Riding. On her next win, she ignores the opponent's defensive buffs." } },
  rasputin: { np: { dmg: 32, vs: { trait: 'evil', n: 4 }, text: '+4 damage against Evil servants. Burn: 3 damage for 3 turns. Grants Guts: he survives the next lethal hit with 8 HP.' } },
  nitocris_alter: { np: { dmg: 32, vs: { trait: 'man', n: 4 }, text: '+4 damage against Man-attribute servants. If the opponent is at 25 HP or less after the hit, 40% chance they are defeated.' } },
  kukulcan: { np: { dmg: 36, vs: { trait: 'earth', n: 4 }, text: "Very heavy damage, +4 more against Earth-attribute servants. Turns off the opponent's unique passive for 2 turns." } },
  johanna: { np: { vs: { trait: 'man', n: 5 }, text: "Removes the opponent's buffs before the hit. +5 damage against Man-attribute servants." } },
  georgios: { np: { applyTrait: { trait: 'dragon', t: 3, label: 'a Dragon' }, text: 'Marks the opponent as a Dragon for 3 turns before the hit, so it deals +8 damage (Dragon). Every hit on him deals 2 less for 2 turns.' } },
};
