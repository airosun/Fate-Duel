// FGO flavor pass (Special/NP/Mana touches), part 4
// Unique Passives live in src/unique/.
module.exports = {
  heisuke: { np: { vs: { trait: 'lawful', n: 6 }, text: 'Huge damage, +6 more against Lawful servants. The opponent takes +2 damage from his hits for 3 turns. He takes 15 recoil.' } },
  beni_enma: { np: { vs: [{ trait: 'chaotic', n: 4 }, { trait: 'evil', n: 4 }], text: 'Heavy damage, +4 more against Chaotic servants and +4 more against Evil servants.' } },
  thrud: { np: { vs: [{ trait: 'earth', n: 4 }, { trait: 'demonic', n: 4 }], text: '+4 damage against Earth-attribute servants and +4 against Demonic servants.' } },
  hildr: { np: { vs: [{ trait: 'earth', n: 4 }, { trait: 'demonic', n: 4 }], text: '+4 damage against Earth-attribute servants and +4 against Demonic servants.' } },
  ortlinde: { np: { vs: [{ trait: 'earth', n: 4 }, { trait: 'demonic', n: 4 }], text: '+4 damage against Earth-attribute servants and +4 against Demonic servants.' } },
};
