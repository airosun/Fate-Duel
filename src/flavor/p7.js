// FGO flavor pass, part 7: light touches for servants that are already strong (flavor without much extra power)
module.exports = {
  cait_cu: { trait: { name: 'Successor of the Land of Rain', text: 'Immune to Charm.', immune: ['Charm'] } },
  typhon: { trait: { name: 'Progenitor Dragon', text: 'Immune to Burn.', immune: ['Burn'] } },
  larva_tiamat: { trait: { name: 'Azure Summerwear', text: 'Immune to Sleep.', immune: ['Sleep'] } },
  larva_alterego: { trait: { name: 'Mother of All', text: 'Immune to Charm.', immune: ['Charm'] } },
  crane_summer: { trait: { name: 'A Song of Raiment for You', text: 'Immune to Charm.', immune: ['Charm'] } },
  elisabeth: { trait: { name: 'Eliza Particles', text: 'Immune to Charm.', immune: ['Charm'] } },
  elisabeth_end: { trait: { name: 'Pumpkin Planet', text: 'Immune to Curse.', immune: ['Curse'] } },
  draco: { trait: { name: 'Seven Beast Crowns', text: "Immune to Passive Seal: her unique passive can't be turned off.", immune: ['Passive Seal'] } },
  iyo: { trait: { name: 'Oracle of Darkness', text: 'Starts the battle with 15% crit chance banked.', startCrit: 15 } },
  kashin_koji: { trait: { name: 'Illusionary Techniques (Gejutsu)', text: 'Starts the battle with Evade 1.', startEvade: 1 } },
  galatea: { trait: { name: "Aphrodite's Blessing", text: 'Immune to Curse and Poison.', immune: ['Curse', 'Poison'] } },
  melusine_lancer: { trait: { name: 'Dragon Heart', text: 'Immune to Burn.', immune: ['Burn'] } },
  okita_alter: { trait: { name: 'Majin', text: 'Immune to Charm.', immune: ['Charm'] } },
};
