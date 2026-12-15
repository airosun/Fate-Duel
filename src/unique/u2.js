// Unique Passives, part 2 (FGO No.47-120)
module.exports = {
  // God Hand (his old unique trait) + Indefatigable's Buster
  heracles: { name: 'God Hand', win: { dmg: 2 }, revives: 2, revivePct: 30 },
  // Eternal Arms Mastery: gathers stars; Mana Reversal: momentum
  lancelot: { name: 'Eternal Arms Mastery', win: { dmg: 1 }, streak: 1, turn: { crit: 2 } },
  // Chaotic Villain: NP Strength at the cost of lowered defenses
  lubu: { name: 'Chaotic Villain', win: { dmg: 3 }, takeMoreFrom: { card: 'Q', n: 1 }, npPlus: 3 },
  // Unyielding Will (his old unique trait) + Honor of Suffering's HP regen
  spartacus: { name: 'Honor of Suffering', win: { dmg: 1 }, survive: true, turn: { heal: 2 } },
  // Vampirism: drains NP into his own; Legend of Dracula: ATK and DEF
  vlad: { name: 'Vampirism', win: { dmg: 1, npDrain: 5, np: 5 }, cd: { every: 5, atkUp: { n: 2, t: 2 }, cut: { n: 2, t: 2 } } },
  // Restoration of the Radiant Holy Light: DEF down; After Pure Prayer: NP charge
  jeanne: { name: 'After Pure Prayer', win: { defDown: { n: 1, t: 2 } }, cd: { every: 4, np: 15 } },
  // Malediction, Boundless Sunshine: drains Charge; Morph: big DEF bursts
  tamamo: { name: 'Malediction, Boundless Sunshine', win: { npDrain: 8 }, cd: { every: 4, cut: { n: 4, t: 1 } } },
  // Overhaul Golden Rule: NP gain, Buster and Ignore DEF
  drake: { name: 'Overhaul Golden Rule', win: { np: 5, ignoreDR: true, crit: 5 } },
  // Profusion of Tragic Love: crit strength; Mind's Eye (True): opens with Evade
  diarmuid: { name: 'Profusion of Tragic Love', win: { dmg: 1 }, critDmg: 0.2, start: { evade: 1 } },
  // Murder on a Misty Night: Quick up + Evade
  jack: { name: 'Murder on a Misty Night', win: { dmg: 1, evade: 1 } },
  // Knight of Red Lightning: Buster + Buster crit strength
  mordred: { name: 'Knight of Red Lightning', win: { dmg: 2 }, critDmg: 0.2 },
  // Galvanism: NP gain; Wail of the Living Dead: Stun
  frankenstein: { name: 'Galvanism', win: { np: 6, status: { kind: 'stun', chance: 15 } } },
  // Kavacha and Kundala (his old unique trait) + Mana Burst (Flame): Buster and NP Strength
  karna: { name: 'Kavacha and Kundala', armor: 2, armorLostOnNp: true, win: { dmg: 2 }, npPlus: 3 },
  // Goblet of Seraph: drains Charge; Prayer for the Long Journey: stars every turn
  amakusa: { name: 'Goblet of Seraph', win: { npDrain: 5 }, turn: { crit: 3 } },
  // Trap of Argalia: Stun; Evaporation of Reason: stars every turn
  astolfo: { name: 'Trap of Argalia', win: { status: { kind: 'stun', chance: 15 } }, turn: { crit: 2 } },
  // Dreams of Reunion: Guts-like rally with heal, NP and stars; Blessing of Martial Arts: stars
  rama: { name: 'Dreams of Reunion', win: { crit: 10 }, lowHpOnce: { pct: 30, heal: 10, np: 20, crit: 20 } },
  // Chinese Martial Arts (Liu He Da Qiang): Sure Hit + crit strength; Juezhao: Arts
  li_shuwen: { name: 'Chinese Martial Arts (Liu He Da Qiang)', win: { dmg: 2, ignoreDR: true }, critDmg: 0.2 },
  // Concept Improvement: Overcharge; Mass Production: stars
  edison: { name: 'Concept Improvement', win: { crit: 5, np: 5 }, npPlus: 3 },
  // Shamanism: Arts; Guardian Beast: reduces skill cooldowns
  geronimo: { name: 'Shamanism', win: { dmg: 1, heal: 2 }, onSpecial: { mana: 1 } },
  // Marksmanship + Young Outlaw King: crit strength and stars
  billy: { name: 'Marksmanship', win: { crit: 5 }, critDmg: 0.3, onCrit: { np: 10 } },
  // Dragon Witch: ATK up on a cooldown; Self-Modification: stars
  jeanne_alter: { name: 'Dragon Witch', win: { dmg: 2 }, cd: { every: 4, atkUp: { n: 2, t: 2 }, crit: 10 } },
  // The End of the Fourth Night: Quick grows each turn, plus Guts
  angra: { name: 'The End of the Fourth Night', win: { dmg: 1 }, streak: 1, streakMax: 4, survive: true },
  // Suppressive Tactics: NP Strength; They Who Seek the Horizon: NP charge
  iskandar: { name: 'Suppressive Tactics', win: { dmg: 2 }, npPlus: 3, start: { np: 10 } },
  // Scapegoat: stars when he takes the fall; Magecraft: Arts
  emiya_assassin: { name: 'Scapegoat', win: { dmg: 2 }, onLose: { crit: 10 } },
  // Wide Specialization: NP gain; Battle Retreat: heal when it counts
  hundred_faces: { name: 'Battle Retreat', win: { dmg: 1, np: 5 }, lowHpOnce: { pct: 30, heal: 15 } },
  // Goblet of Heaven: healing + NP charge
  irisviel: { name: 'Goblet of Heaven', win: { heal: 3 }, start: { np: 15 } },
  // Demonic Nature of Oni: NP Strength; her poison
  shuten: { name: 'Demonic Nature of Oni', win: { dot: { kind: 'poison', x: 2, t: 2 } }, npPlus: 3 },
  // Rapid Sutra Chanting: NP charge + NP Strength
  xuanzang: { name: 'Rapid Sutra Chanting', win: { np: 8 }, npPlus: 3 },
  // Thunder God's Manifestation: Buster, Evade and NP on a cooldown
  raikou: { name: "Thunder God's Manifestation", win: { dmg: 2 }, start: { evade: 1 }, cd: { every: 5, np: 10 } },
  // Long-Distance Dash: Quick + stars; Natural Body: big heals
  kintoki_rider: { name: 'Long-Distance Dash', win: { dmg: 1, crit: 5 }, cd: { every: 5, heal: 8 } },
  // Violent Oni of Ooe: rallies with ATK when pushed
  ibaraki: { name: 'Violent Oni of Ooe', win: { dmg: 2 }, lowHpOnce: { pct: 40, atkUp: { n: 3, t: 3 } } },
  // Suspicious Shadow: DEF down; Ninjutsu: Evade
  kotarou: { name: 'Ninjutsu', win: { defDown: { n: 1, t: 2 }, crit: 5 }, start: { evade: 1 } },
  // Divine King of the Burning Sands: stars every turn; Imperial Privilege: heals
  ozymandias: { name: 'Divine King of the Burning Sands', win: { dmg: 2 }, turn: { crit: 2 }, cd: { every: 5, heal: 6 } },
  // Torrent of Light: Special Attack vs Chaotic and Evil
  artoria_lancer: { name: 'Torrent of Light', win: { dmg: 1 }, vs: [{ trait: 'chaotic', n: 2 }, { trait: 'evil', n: 2 }] },
  // Works of the Underworld God: Death chance up + heals
  nitocris: { name: 'Works of the Underworld God', win: { heal: 2 }, killPlus: 15 },
};
