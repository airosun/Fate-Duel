// Unique Passives, part 5 (FGO No.381-459)
const SEVEN = ['Saber', 'Archer', 'Lancer', 'Rider', 'Caster', 'Assassin', 'Berserker'];
module.exports = {
  // Vāsuki's Elixir: Guts, NP and debuff removal
  bhima: { name: 'Club Technique', win: { dmg: 1, crit: 5 }, lowHpOnce: { pct: 30, guts: 8, np: 15, cleanse: true } },
  // Club Technique: Arts + crit strength; Child of Ill Omens: NP every turn
  duryodhana: { name: 'Wicked Charisma', win: { dmg: 1, crit: 5 }, turn: { np: 2 } },
  // Third Eye: NP Strength
  durga: { name: 'Third Eye', win: { crit: 5 }, npPlus: 2 },
  // Breaker Gorgon: immobilize + Quick crit strength
  medusa_saber: { name: 'Breaker Gorgon', win: { status: { kind: 'petrify', chance: 20 } }, critDmg: 0.2 },
  // Charisma of Adversity: more ATK the lower her HP
  aesc: { name: 'Charisma of Adversity', win: { dmg: 1 }, lowHp: { pct: 50, dmg: 2 } },
  // Summer Faerie: NP charge after her Noble Phantasm
  artoria_caster_summer: { name: 'Summer Faerie', win: { dmg: 1 }, afterNp: { np: 15 } },
  // BF, Super Summer: ATK + NP Strength
  suzuka_summer: { name: 'BF, Super Summer', win: { dmg: 1, crit: 5 }, npPlus: 2 },
  // Manuscript Received!: Completed Drafts pile up; How's the Progress: crit strength
  chloe: { name: 'Manuscript Received!', win: { dmg: 1 }, streak: 1, critDmg: 0.1 },
  // VVV: DEF down; Queen's Contract: NP Strength
  yaraandoo: { name: "Queen's Contract", win: { defDown: { n: 1, t: 2 } }, npPlus: 2 },
  // Azure Arms Mastery: stars every turn; Faerie Pack: Arts + crit strength
  melusine: { name: 'Azure Arms Mastery', win: { dmg: 1, crit: 5 }, turn: { crit: 3 } },
  // Union Defence Knights: ATK, crit strength and HP recovery
  barghest: { name: 'Union Defence Knights', win: { dmg: 1, heal: 2 }, critDmg: 0.1 },
  // Mikonos☆MikoCer: ATK + DEF
  cait_cu: { name: 'Mikonos☆MikoCer', win: { heal: 2 }, start: { atkUp: { n: 1, t: 3 }, cut: { n: 1, t: 3 } } },
  // Watcher of the Water Stars: NP charge + HP regen
  wandjina: { name: 'Watcher of the Water Stars', win: { dmg: 1 }, start: { np: 10 }, turn: { heal: 1 } },
  // Charisma of Salvation: ATK, HP regen and stars every turn
  ptolemaios: { name: 'Charisma of Salvation', win: { dmg: 1 }, turn: { heal: 1, crit: 2 } },
  // Sniping Conditions: Buster crit strength; Disengage (Reload): removes debuffs + stars
  zenjubou: { name: 'Sniping Conditions', win: { dmg: 1 }, critDmg: 0.2, cd: { every: 4, cleanse: true, crit: 15 } },
  // Intuition (Labyrinth): Arts stars; Ariadne's Prayer: stars every turn
  theseus: { name: 'Intuition (Labyrinth)', win: { crit: 10 }, turn: { crit: 2 } },
  // Tiger of Kai: ATK + reduces skill cooldowns
  takeda: { name: 'Tiger of Kai', win: { dmg: 2 }, onSpecial: { atkUp: { n: 1, t: 2 } } },
  // Gamushin: Buster, stars when damaged and Guts
  shinpachi: { name: 'Gamushin', win: { dmg: 1 }, onHit: { crit: 5 }, survive: true },
  // Saika Firearm Drawing Arts: Quick, Buster and crit strength
  magoichi: { name: 'Saika Firearm Drawing Arts', win: { dmg: 1, crit: 5 }, critDmg: 0.2 },
  // Fortune, Armor, Victory: crit strength + Evade ×2
  kenshin: { name: 'Fortune, Armor, Victory', win: { dmg: 1, crit: 5 }, start: { evade: 2 }, critDmg: 0.1 },
  // Black Wings: Overcharge + crit strength
  typhon: { name: 'Black Wings', win: { dmg: 1 }, npPlus: 3, critDmg: 0.1 },
  // King of the Gods: NP charge; Mana Burst (Divine Thunder): all cards
  indra: { name: 'Mana Burst (Divine Thunder)', win: { dmg: 1, crit: 5 }, start: { np: 15 } },
  // Ultra Manifest: NP Strength + a large amount of stars
  olga: { name: 'Ultra Manifest', win: { dmg: 2 }, npPlus: 3, start: { crit: 30 } },
  // Breast Pouch: ATK up when damaged; Trash & Crush: Ignore DEF
  passionlip: { name: 'Trash & Crush', win: { dmg: 1, ignoreDR: true }, onHit: { atkUp: { n: 1, t: 2 } } },
  // Dignity of a Court Lady: Buster, NP gain and Invincible ×2
  kriemhild: { name: 'Dignity of a Court Lady', win: { dmg: 1, np: 5 }, start: { evade: 2 } },
  // Chain-Linked Horse (Possession): NP charge + big crit strength
  huyan: { name: 'Self-Esteem Needs at Summer', win: { dmg: 2 }, critDmg: 0.3, start: { np: 10 } },
  // Mystic Eyes of Death Perception: pierces defenses + Death chance up
  moon_rabbit: { name: 'Mystic Eyes of Death Perception', win: { dmg: 1, ignoreDR: true }, killPlus: 15 },
  // Playing Alone: Debuff Immune ×3 + HP regen
  miyu: { name: 'Playing Alone', win: { dmg: 1 }, start: { ward: 2 }, turn: { heal: 1 } },
  // Azure Summerwear: Overcharge, so her NP keeps paying off
  larva_tiamat: { name: 'Azure Summerwear', win: { dmg: 1 }, afterNp: { crit: 10 } },
  // My Adolescent Distance: Debuff Immune + Evade
  crane_summer: { name: 'My Adolescent Distance', win: { dmg: 1 }, start: { evade: 1 }, cd: { every: 4, ward: 1 } },
  // Voyager of Salvation: NP Strength + ATK
  nemo_noah: { name: "Zohar's Shining Gem", win: { np: 5 }, npPlus: 2, start: { atkUp: { n: 1, t: 3 } } },
  // Manslayer Gensai: Special Attack vs Man-attribute
  gensai: { name: 'Manslayer Gensai', win: { dmg: 1 }, vs: { trait: 'man', n: 2 } },
  // Instructor of Charging Ahead: NP when damaged + Evade ×3
  heisuke: { name: 'Instructor of Charging Ahead', win: { dmg: 1 }, onHit: { np: 3 }, start: { evade: 2 } },
  // Red Wolf of Mibu: stars every turn; Sanosuke Who Failed to Die
  sanosuke: { name: 'Red Wolf of Mibu', win: { dmg: 1 }, turn: { crit: 2 }, lowHp: { pct: 30, dmg: 2 } },
  // Tennen Rishinryu (Zenith): Arts, Buster and Evade ×2
  kondo: { name: 'Tennen Rishinryu (Zenith)', win: { dmg: 1 }, start: { evade: 2, atkUp: { n: 1, t: 3 } } },
  // Successor of Planet P.: Buster, crit strength and Burn on attacks
  elisabeth: { name: 'Successor of Planet P.', win: { dmg: 1, dot: { kind: 'burn', x: 1, t: 3 } }, critDmg: 0.1 },
  // Pumpkin Planet: ATK + crit strength
  elisabeth_end: { name: 'Pumpkin Planet', win: { dmg: 1 }, start: { atkUp: { n: 1, t: 3 } }, critDmg: 0.2 },
  // Ashes of the King of Men vs the Seven Knights; Bag of Imaginary Numbers: stars every turn
  solomon: { name: 'Ashes of the King of Men', win: { dmg: 1 }, vs: { cls: SEVEN, n: 2 }, turn: { crit: 2 } },
};
