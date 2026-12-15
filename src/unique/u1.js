// Unique Passives, part 1. Each draws on FGO skills the rest of the kit doesn't already use.
// Card-win effects trigger on the servant's favored card.
module.exports = {
  // Dragon's Core (Buster + NP Strength) and Shining Path (NP charge + stars)
  artoria: { name: "Dragon's Core", win: { dmg: 2 }, npPlus: 3, cd: { every: 5, np: 15, crit: 15 } },
  // Imperial Privilege (Applause): heal + Arts; Invictus Spiritus: when Guts triggers, NP Strength up and debuffs removed
  nero: { name: 'Imperial Privilege (Applause)', win: { heal: 3 }, lowHpOnce: { pct: 30, cleanse: true, np: 20 } },
  // Dragon-Slayer: Special Attack + Special Defense vs Dragon; Avaricious Gold: NP charge
  siegfried: { name: 'Dragon-Slayer', win: { dmg: 1 }, vs: { trait: 'dragon', n: 3 }, cutVs: { trait: 'dragon', n: 2 }, start: { np: 10 } },
  // Mind's Eye (True): Evade + stars on a cooldown; Hawkeye: Critical Strength
  emiya: { name: "Mind's Eye (True)", win: { dmg: 1 }, start: { evade: 1 }, cd: { every: 5, crit: 15 }, critDmg: 0.2 },
  // Golden Rule: NP gain; Treasury of Babylon: NP charge
  gilgamesh: { name: 'Golden Rule', win: { np: 5, dmg: 1 }, start: { np: 20 } },
  // Sabotage: ATK down + Poison; Golden Rule (E): NP gain
  robin: { name: 'Sabotage', win: { dot: { kind: 'poison', x: 2, t: 3 }, atkDown: { n: 1, t: 2 }, np: 5 } },
  // Beyond Arcadia: Quick up; Hunter's Aesthetic: gathers stars every turn
  atalanta: { name: 'Beyond Arcadia', win: { dmg: 2 }, turn: { crit: 3 } },
  // Ath nGabla: Guts + more ATK the less HP he has
  cu: { name: 'Ath nGabla', win: { dmg: 1 }, survive: true, lowHp: { pct: 40, dmg: 2 } },
  // Rear Guard's Pride: Target Focus + NP gain while taking hits
  leonidas: { name: "Rear Guard's Pride", win: { dmg: 2 }, onHit: { np: 4 } },
  // Imperial Privilege: ATK/DEF + heal; Wind of Romance: big heal + NP charge
  romulus: { name: 'Wind of Romance', win: { dmg: 1, heal: 2 }, cd: { every: 6, heal: 8, np: 10 } },
  // Monstrous Strength: short ATK bursts
  medusa: { name: 'Monstrous Strength', win: { dmg: 1 }, cd: { every: 3, atkUp: { n: 2, t: 2 } } },
  // Guardian Knight: Target Focus + DEF up; Martyr's Soul: heal
  georgios: { name: 'Guardian Knight', win: { dmg: 1 }, cd: { every: 4, cut: { n: 3, t: 2 }, heal: 4 } },
  // Gentlemanly Love: heals; Voyager of the Storm: NP Strength
  teach: { name: 'Gentlemanly Love', win: { heal: 3 }, npPlus: 2 },
  // Queen of Victory: Special Attack vs Roman + crit strength; Andraste's Protection: Arts up
  boudica: { name: 'Queen of Victory', win: { dmg: 2 }, vs: { trait: 'roman', n: 4 }, critDmg: 0.1 },
  // Art of the Swallow: Evade + stars; Rikutou Secret Technique: crit strength
  ushiwakamaru: { name: 'Art of the Swallow', win: { crit: 10 }, start: { evade: 1 }, cd: { every: 5, crit: 15 } },
  // Omen of the Conqueror: Quick up; Charisma: ATK up for the opening turns
  alexander: { name: 'Omen of the Conqueror', win: { dmg: 1 }, start: { atkUp: { n: 2, t: 3 } } },
  // Beautiful Princess: Invincible ×3 and HP regen
  marie: { name: 'Beautiful Princess', start: { evade: 2 }, turn: { heal: 1 } },
  // Miracle: heal + remove debuffs; Protection of the Faith: heal
  martha: { name: 'Protection of the Faith', win: { heal: 3, cleanse: true } },
  // Rapid Words of Divine: big NP charge on a cooldown
  medea: { name: 'Rapid Words of Divine', win: { np: 5 }, cd: { every: 4, np: 20 } },
  // Sacrilegious Appreciation: lowers the enemy's card resistance; Evil Eye of the Abyss: Fear (stun chance)
  gilles: { name: 'Sacrilegious Appreciation', win: { defDown: { n: 1, t: 2 }, status: { kind: 'stun', chance: 10 } } },
  // Mermaid's Love: stars + NP every turn; Human Observation: crit strength
  andersen: { name: "Mermaid's Love", win: { crit: 10 }, turn: { np: 5 } },
  // King's Men: NP charge; Enchant: card buff
  shakespeare: { name: 'Enchant', win: { crit: 10 }, start: { np: 15 } },
  // Clown's Laughter: Curse; Fruitless Wrath: stars every turn
  mephistopheles: { name: 'Fruitless Wrath', win: { dot: { kind: 'curse', x: 2, t: 2 } }, turn: { crit: 3 } },
  // Protection of Muse (Fake): Arts up; Angel's Tune: lowers the enemy's Arts resistance
  mozart: { name: "Angel's Tune", win: { dmg: 3, defDown: { n: 1, t: 2 } } },
  // Discerning Eye: NP charge + crit strength
  zhuge_liang: { name: 'Discerning Eye', win: { crit: 5 }, cd: { every: 3, np: 10 } },
  // At the Lake: remove debuffs, heal, ATK up when it matters
  cu_caster: { name: 'At the Lake', win: { dmg: 1 }, lowHpOnce: { pct: 35, cleanse: true, heal: 12, atkUp: { n: 2, t: 3 } } },
  // Vitrify: lowers Quick resistance; Mind's Eye (Fake): Evade + crit strength
  kojirou: { name: 'Vitrify', win: { defDown: { n: 1, t: 3 } }, onWhiff: { evade: 1, crit: 10 } },
  // Throw (Dagger): stars; Self-Modification: crit strength
  hassan: { name: 'Throw (Dagger)', win: { crit: 10 }, critDmg: 0.2 },
};
