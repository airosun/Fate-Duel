// FGO flavor pass (Special/NP/Mana touches), part 3
// Unique Passives live in src/unique/.
module.exports = {
  artoria_caster_summer: { np: { vs: { trait: 'chaotic', n: 5 }, text: '+5 damage against Chaotic servants. Then she heals 10 HP.' } },
  suzuka_summer: { np: { vs: { trait: 'earth', n: 5 }, text: '+5 damage against Earth-attribute servants. Banks +20% crit chance.' } },
  melusine: { np: { vs: { trait: 'earth', n: 5 }, text: 'Ignores damage reduction. +5 damage against Earth-attribute servants.' } },
  barghest: { np: { removeBuffs: true, text: "Removes the opponent's buffs before the hit. Burn: 3 damage for 3 turns." } },
  wandjina: { np: { vs: { trait: 'threatToHumanity', n: 6 }, text: '30% chance to Stun. +6 damage against Threats to Humanity.' } },
  theseus: { np: { vs: { trait: 'wildBeast', n: 8 }, text: '+8 damage against Wild Beast servants (he slew the Minotaur). Then he heals 10 HP.' } },
  shinpachi: { np: { removeBuffs: true, text: "Removes the opponent's buffs (Evade included) before the hit. Ignores damage reduction." } },
  kenshin: { np: { vs: { trait: 'man', n: 5 }, text: "Removes the opponent's buffs before the hit. +5 damage against Man-attribute servants." } },
  indra: { special: { vs: [{ trait: 'dragon', n: 4 }, { trait: 'demonic', n: 4 }], text: '+3 damage, +4 more against Dragon servants and +4 more against Demonic servants.' } },
  olga: { np: { dmg: 34, vs: [{ trait: 'man', n: 5 }, { trait: 'star', n: 5 }], text: 'The opponent takes +2 damage from her hits for 3 turns. +5 damage against Man- and Star-attribute servants.' } },
  passionlip: { np: { vs: { trait: 'giant', n: 8 }, text: "Removes the opponent's buffs. +8 damage against Giants. If they are at 25 HP or less after the hit, 40% chance they are defeated." } },
  kriemhild: { np: { vs: { trait: 'lawful', n: 6 }, text: '+6 damage against Lawful servants. Opponent ATK −2 and takes +2 damage from her hits for 3 turns. Poison: 2 damage for 3 turns.' } },
  huyan: { np: { vs: { trait: 'lawful', n: 5 }, text: '+5 damage against Lawful servants. 20% chance to Stun.' } },
  moon_rabbit: { np: { vs: { trait: 'sky', n: 5 }, text: '+5 damage against Sky-attribute servants. If the opponent is at 25 HP or less after the hit, 50% chance they are defeated.' } },
  miyu: { np: { vs: { trait: 'evil', n: 4 }, text: '+4 damage against Evil servants. She gets 15% NP back.' } },
  nemo_noah: { np: { vs: { trait: 'giant', n: 6 }, text: 'His ATK +2 for 3 turns. +6 damage against Giants.' } },
};
