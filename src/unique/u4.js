// Unique Passives, part 4 (FGO No.301-320, 359-380)
const VALKYRIE = { name: 'SMG/SAM66', win: { dmg: 1 }, critDmg: 0.2, cd: { every: 5, np: 10, heal: 5 } }; // Thrúd, Hildr and Ortlinde share a kit
module.exports = {
  // Footwork Santa: Quick + crits; Flash Fist: Evade ×2
  karna_santa: { name: 'Footwork Santa', win: { dmg: 1, crit: 5 }, start: { evade: 2 } },
  // Tameshi-Mono: all cards + stars; Flame: NP on normal attacks
  muramasa: { name: 'Tameshi-Mono', win: { dmg: 1, np: 5, crit: 5 } },
  // Genji Must Die: Special Attack vs Genji + NP charge
  kagekiyo: { name: 'Genji Must Die', win: { crit: 10 }, vs: { trait: 'genji', n: 4 }, start: { np: 10 } },
  // Famed Blade: Quick + Evade ×2
  kiichi: { name: 'Famed Blade', win: { dmg: 2 }, start: { evade: 2 } },
  // Mana Burst (Love): all cards + NP gain; Golden Arrow: DEF down
  caren: { name: 'Mana Burst (Love)', win: { dmg: 1, np: 5, defDown: { n: 1, t: 2 } } },
  // Aphrodite's Blessing: heals + removes debuffs each turn, NP on Buster attacks
  galatea: { name: "Pygmalion's Love", win: { dmg: 1, np: 5 }, cd: { every: 3, cleanse: true, heal: 4 } },
  // Thousand-Year Gratitude: stars + crit strength; Lady's Affection for Garments: Invincible
  miss_crane: { name: 'Thousand-Year Gratitude', win: { crit: 8 }, critDmg: 0.2, start: { evade: 1 } },
  // Unparalleled Waltz: Quick + Evade; Infinite Upstream Lyrics: Special Attack vs Mechanical
  mixa: { name: 'Unparalleled Waltz', win: { dmg: 1 }, vs: { trait: 'mechanical', n: 3 }, start: { evade: 1 } },
  // Charisma of Yearning: NP charge + DEF down
  morgan: { name: 'Charisma of Yearning', win: { dmg: 1, defDown: { n: 1, t: 2 } }, start: { np: 10 } },
  // Wild Rule: Strong Eater heals on attacks; Numeral of the Saint: ATK
  barghest_saber: { name: 'Wild Rule', win: { dmg: 1, heal: 3 }, cd: { every: 4, atkUp: { n: 2, t: 2 } } },
  // Grimalkin: Invincible/Evade; Fae Vampirism: absorbs HP and drains Charge
  baobhan_sith: { name: 'Grimalkin', win: { npDrain: 5, heal: 2 }, start: { evade: 1 } },
  // Dragon Heart: ATK, Damage Cut and NP charge at the start
  melusine_lancer: { name: 'Dragon Heart', win: { dmg: 1 }, start: { np: 15, atkUp: { n: 2, t: 3 }, cut: { n: 2, t: 3 } } },
  // Guardian Knight (Sacred Lance): NP when damaged; Protection of the Holy Grail: NP Strength
  percival: { name: 'Protection of the Holy Grail', win: { dmg: 1 }, onHit: { np: 3 }, npPlus: 2 },
  // NFF Special: Buster crit strength; Innovator Bunny: NP charge
  koyanskaya_light: { name: 'NFF Special', win: { crit: 10 }, critDmg: 0.2, start: { np: 10 } },
  // Weaving Thread of Fortune: heal + Debuff Immune
  habetrot: { name: 'Weaving Thread of Fortune', win: { heal: 3 }, cd: { every: 4, ward: 1 } },
  // Ending of Dreams: Buster + NP Strength
  oberon: { name: 'Ending of Dreams', win: { dmg: 2 }, npPlus: 3 },
  // Rengoku: NP charge + crit strength; Majinken: ATK
  okita_alter: { name: 'Majinken', win: { dmg: 2 }, start: { np: 10, crit: 10 } },
  // Schwipsig (Summer): Arts + NP; Accelerated Viy Viy Viy: crit strength
  anastasia_viy: { name: 'Schwipsig (Summer)', win: { np: 5 }, start: { np: 15 }, critDmg: 0.1 },
  // Illusionist (Imposter): Arts + Confusion
  charlotte_caster: { name: 'Illusionist (Imposter)', win: { dmg: 1, status: { kind: 'stun', chance: 10 } } },
  // Dreaming Machine: all cards; Treasure Checker: NP and NP gain
  davinci_ruler: { name: 'Dreaming Machine', win: { dmg: 2 }, afterNp: { np: 10, crit: 10 } },
  thrud: VALKYRIE, hildr: VALKYRIE, ortlinde: VALKYRIE,
  // Profound Black: crit strength + lowers the target's DEF
  rikyu: { name: 'Profound Black', win: { defDown: { n: 1, t: 2 } }, critDmg: 0.2 },
  // Beautiful Spring View: Quick, Arts and NP
  yamanami: { name: 'Beautiful Spring View', win: { dmg: 1, np: 5 }, onLose: { np: 5 } },
  // Oracle of Darkness: NP + Arts stars and crit strength
  iyo: { name: 'Oracle of Darkness', win: { crit: 10 }, onCrit: { np: 10 } },
  // Sensitive Mentality: Evade ×2 + NP; Double Bian: Quick + stars
  huyan_zhuo: { name: 'Double Bian', win: { dmg: 1, crit: 5 }, start: { evade: 2 }, cd: { every: 5, np: 10 } },
  // Five-Colored Divine Ox: ATK, crit strength and stars
  huang_feihu: { name: 'Five-Colored Divine Ox', win: { dmg: 1 }, cd: { every: 3, atkUp: { n: 1, t: 3 } }, critDmg: 0.1 },
  // Minute Star of Heaven's Raiment: Quick, Buster and crit strength; Grand Banquet: NP
  elisa_dragon: { name: "Minute Star of Heaven's Raiment", win: { dmg: 1, crit: 5 }, cd: { every: 4, np: 10 } },
  // Tam Lin (Fairy Country): Quick + NP; Virtue of Chastity: stars every turn
  britomart: { name: 'Tam Lin (Fairy Country)', win: { dmg: 1, np: 5 }, turn: { crit: 2 } },
  // Bahloo the Undying: Guts; Malicious Feast: NP
  rasputin: { name: 'Malicious Feast', win: { np: 5 }, survive: true },
  // Elegiac Text: Arts + HP regen
  nitocris_alter: { name: 'Elegiac Text', win: { dmg: 1 }, turn: { heal: 1 } },
  // Heart of the Mountain: Guts, Arts and Special Attack vs Divinity
  tezcatlipoca: { name: 'Heart of the Mountain', win: { dmg: 1 }, vs: { trait: 'divinity', n: 3 }, survive: true },
  // Lake of the Moon: Quick + crit strength; Third Sun: NP every turn
  tenochtitlan: { name: 'Lake of the Moon', win: { dmg: 1 }, critDmg: 0.2, turn: { np: 2 } },
  // Golden Sea of Trees: Invincible, Buster and crit strength
  kukulcan: { name: 'Golden Sea of Trees', win: { dmg: 1, crit: 10 }, start: { evade: 1 }, onCrit: { np: 5 } },
  // Illusionary Saint: Arts stars + stars every turn
  johanna: { name: 'Illusionary Saint', win: { heal: 2, crit: 5 }, turn: { crit: 2 } },
  // Extraordinary Prodigy: Quick, Buster and Overcharge
  takasugi: { name: 'Extraordinary Prodigy', win: { dmg: 1, np: 5 }, npPlus: 3 },
  // Eye of the Red Star: Buster, Stun chance and Curse
  larva_alterego: { name: 'Eye of the Red Star', win: { dot: { kind: 'curse', x: 1, t: 3 }, status: { kind: 'stun', chance: 10 } } },
  // Number of the Beast: NP every turn and Damage Cut
  draco: { name: 'Seven Beast Crowns', win: { dmg: 1 }, turn: { np: 2 }, start: { cut: { n: 2, t: 6 } } },
  // Poison Mixing: Poison + Arts and NP gain
  locusta: { name: 'Poison Mixing', win: { dot: { kind: 'poison', x: 2, t: 3 }, np: 5 } },
  // Savage Dog Slayer: Special Attack vs Wild Beast + NP on attacks
  setanta: { name: 'Savage Dog Slayer', win: { dmg: 1, np: 5 }, vs: { trait: 'wildBeast', n: 3 } },
  // Massacre Engine: Quick, ATK and NP on Quick attacks
  kashin_koji: { name: 'Massacre Engine', win: { dmg: 1, np: 5 }, cd: { every: 4, atkUp: { n: 2, t: 2 } } },
};
