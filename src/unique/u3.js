// Unique Passives, part 3 (FGO No.140-239)
module.exports = {
  // Protection of the Faith: heal + ATK; Demonic Tactics: NP Strength
  vlad_extra: { name: 'Protection of the Faith', win: { dmg: 1 }, cd: { every: 5, heal: 8, atkUp: { n: 2, t: 3 } }, npPlus: 2 },
  // Double Summon: NP gain; Familiar (Dove): NP charge; her poisons
  semiramis: { name: 'Double Summon', win: { dot: { kind: 'poison', x: 1, t: 2 }, np: 5 }, start: { np: 10 } },
  // Numerology: Arts and Buster; Rapid Casting: NP charge
  avicebron: { name: 'Numerology', win: { dmg: 2 }, start: { np: 20 } },
  // Andreias Amarantos (his old unique trait) + Drómos Komḗtēs: crit strength
  achilles: { name: 'Andreias Amarantos', armor: 3, armorExcept: 'Q', win: { dmg: 1 }, critDmg: 0.2 },
  // Wisdom of Divine Gift: all cards; Mind's Eye (True): Evade + DEF
  chiron: { name: 'Wisdom of Divine Gift', win: { dmg: 1, crit: 5 }, start: { evade: 1 }, cd: { every: 5, cut: { n: 2, t: 2 } } },
  // Wardrobe Change - Swimsuit: NP and stars every turn
  medb_saber: { name: 'Wardrobe Change - Swimsuit', win: { dmg: 1 }, turn: { np: 2, crit: 2 } },
  // Suit Up: Invincible + ATK on a cooldown
  mhxx: { name: 'Suit Up', win: { dmg: 2 }, start: { evade: 1 }, cd: { every: 5, atkUp: { n: 2, t: 1 } } },
  // Mana Burst (Jump): Evade + Quick; Knights of Fianna's Honor: stars
  diarmuid_saber: { name: 'Mana Burst (Jump)', win: { dmg: 1, crit: 5 }, onWhiff: { evade: 1 } },
  // Frozen Emotion: Arts + Debuff Immune
  sitonai: { name: 'Frozen Emotion', win: { dmg: 2 }, cd: { every: 4, ward: 1 } },
  // Demonic Nature of Oni (Protect): Special Attack vs Demonic
  shuten_caster: { name: 'Break Rod', win: { dmg: 1 }, vs: { trait: 'demonic', n: 3 } },
  // Tactical Body: Buster + crit strength; Arts of a Conqueror: stars every turn
  xiang_yu: { name: 'Tactical Body', win: { dmg: 1 }, turn: { crit: 2 }, critDmg: 0.2 },
  // Demonic Visage: Arts + chance of stars and crit strength
  lanling: { name: 'Demonic Visage', win: { dmg: 1, crit: 5 }, onCrit: { crit: 5 } },
  // Vanquishing Ruffians: Guts + stars every turn
  qin_liangyu: { name: 'Vanquishing Ruffians', win: { dmg: 1 }, survive: true, turn: { crit: 2 } },
  // Eternal Reign: NP charge, debuff removal and heal
  qin_shi_huang: { name: 'Eternal Reign', win: { heal: 2 }, cd: { every: 5, np: 10, cleanse: true, heal: 5 } },
  // Taoist Winged Sage: HP regen; Incarnated Elemental: NP every turn
  yu_meiren: { name: 'Taoist Winged Sage', win: { dmg: 1 }, turn: { heal: 1, np: 2 } },
  // Running a Thousand Li (Horse): Quick, gathering speed
  red_hare: { name: 'Running a Thousand Li (Horse)', win: { dmg: 2 }, streak: 1 },
  // Angelica Cathay: NP charge + Special Attack vs Earth; Clermont's Merit: Quick
  bradamante: { name: 'Angelica Cathay', win: { dmg: 1 }, vs: { trait: 'earth', n: 2 }, start: { np: 10 } },
  // Christmas Tactics: Buster + gathers stars
  quetz_santa: { name: 'Christmas Tactics', win: { dmg: 2, crit: 10 } },
  // Star Basket (Small): ATK, NP and heal on a cooldown
  beni_enma: { name: 'Star Basket (Small)', win: { dmg: 1 }, cd: { every: 5, heal: 5, np: 10, atkUp: { n: 1, t: 2 } } },
  // Chinese Martial Arts (Bajiquan): Ignore Invincible + crit strength
  li_shuwen_assassin: { name: 'Chinese Martial Arts (Bajiquan)', win: { ignoreDR: true, crit: 5 }, critDmg: 0.3 },
  // Cheerful Model Mystic Code (Younger Sister): Arts + crit strength
  miyu_caster: { name: 'Cheerful Model Mystic Code (Younger Sister)', win: { dmg: 1 }, critDmg: 0.2, onCrit: { np: 10 } },
  // Great Poet's Poem: DEF down + Special Attack vs Demonic
  murasaki: { name: "Great Poet's Poem", win: { defDown: { n: 1, t: 2 } }, vs: { trait: 'demonic', n: 2 } },
  // Huge Scale: Infinite Growth; Infantile Regression: NP charge
  kingprotea: { name: 'Huge Scale', win: { dmg: 1 }, turn: { heal: 1 }, cd: { every: 6, np: 20 } },
  // Mara Pāpīyas: NP charge + class advantage against Alter Egos
  kama: { name: 'Mara Pāpīyas', win: { dmg: 1 }, start: { np: 15 }, vs: { cls: 'Alter Ego', n: 3 } },
};
