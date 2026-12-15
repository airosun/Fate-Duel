// FGO flavor pass (Special/NP/Mana touches), part 1 (FGO No.2-93)
// Unique Passives live in src/unique/.
module.exports = {
  artoria: { np: { npBack: 10, text: 'Heavy damage. She gets 10% NP back.' } },
  nero: { np: { ignoreDR: true, text: 'Ignores damage reduction. The opponent takes +2 damage from her hits for 3 turns.' } },
  cu: { np: { kill: { at: 20, chance: 40 }, text: 'Curse: 3 damage for 3 turns. If the opponent is at 20 HP or less after the hit, 40% chance they are defeated (the cursed spear never misses the heart).' } },
  gilles: { np: { defDown: { n: 1, t: 3 }, text: 'Opponent ATK −2 and takes +1 damage from his hits for 3 turns.' } },
  heracles: { np: { defDown: { n: 2, t: 3 }, text: 'Heavy damage. The opponent takes +2 damage from his hits for 3 turns.' } },
  diarmuid: { special: { win: { atkDown: { n: 2, t: 2 } }, vs: { trait: 'female', n: 2 }, text: "+2 damage against female servants. If it wins, the opponent's ATK −2 for 2 turns." } },
  jack: { np: { ignoreDR: true, text: '+8 damage against female servants. Ignores damage reduction.' } },
  mordred: { np: { vs: { trait: 'arthur', n: 8 }, text: '+8 damage against Arthur (Artoria Pendragon and her versions).' } },
  karna: { np: { vs: { trait: 'divinity', n: 6 }, text: 'Very heavy damage, +6 more against Divinity servants. Afterwards he loses Kavacha and Kundala.' } },
  amakusa: { special: { vs: { trait: 'demonic', n: 3 }, text: "+2 damage, +3 more against Demonic servants. If it wins, removes the opponent's buffs." } },
};
