// New lore Unique Passives, part 1 (FGO No.21-120 not in the original Fate/Duel)
module.exports = {
  // the three hundred held the Hot Gates: the longer the battle, the harder he is to push back
  leonidas: { name: 'Hot Gates', armorGrow: { every: 4, max: 3 } },
  // FGO's Imperial Privilege: a chance of ATK or DEF whenever he acts on his own authority
  romulus: { name: 'Imperial Privilege EX', onSpecial: { random: [{ atkUp: { n: 2, t: 3 } }, { cut: { n: 2, t: 3 } }, { heal: 8 }] } },
  // Saint George, slayer of the dragon
  georgios: { name: 'Saint of Dragon-Slaying', vs: { trait: 'dragon', n: 3 }, cutVs: { trait: 'dragon', n: 3 } },
  // Blackbeard can't help himself around women
  teach: { name: 'Gentlemanly Love', vs: { trait: 'female', n: 2 }, weakVs: { trait: 'female', n: 1 } },
  // the Queen of Victory's undying hatred of Rome
  boudica: { name: 'Vengeance on Rome', vs: { trait: 'roman', n: 4 }, cutVs: { trait: 'roman', n: 2 } },
  // Hassou Tobi: she leaps across eight boats and strikes again
  ushiwakamaru: { name: 'Hassou Tobi', extraHit: { card: 'Q', chance: 30, ratio: 0.5, label: 'Eight-Boat Leap' } },
  // the boy who will become the King of Conquerors
  alexander: { name: 'Destined Conqueror', cd: { every: 5, atkPerm: { n: 1, max: 3 } } },
  // the Glass Palace: Beautiful Princess's Invincibility, held until it's spent
  marie: { name: 'Glass Palace', start: { evade: 2, evadeKeep: true } },
  // the saint who tamed the Tarasque with her fists
  martha: { name: 'Iron-Fist Saint', vs: [{ trait: 'dragon', n: 2 }, { trait: 'demonic', n: 2 }], anyWin: { chance: 25, cleanse: true } },
  // he reads people like books: their favorite tricks don't work on him
  andersen: { name: 'Human Observation', vsFavCut: 3 },
  // the tick-tock bomb is already planted
  mephistopheles: { name: 'Tick-Tock', bomb: { t: 8, dmg: 15 } },
  // every few turns, his music fills the hall
  mozart: { name: 'Eine kleine Nachtmusik', cd: { every: 3, np: 10, atkDown: { n: 1, t: 2 } } },
  // the Lord studies every case: a card that beat him once won't hit as hard again
  zhuge_liang: { name: 'Case Files', learn: 2 },
  // the Druid casts a different rune each battle
  cu_caster: { name: 'Rune Casting', pick: 'At the start of each battle, he casts one rune', works: [
    { name: 'Ansuz (Fire)', weight: 1, anyWin: { chance: 25, dot: { kind: 'burn', x: 2, t: 3 } } },
    { name: 'Algiz (Protection)', weight: 1, armor: 1, start: { evade: 1 } },
    { name: 'Berkano (Growth)', weight: 1, turn: { healPct: 2 } },
  ] },
  // the Curse of Separation keeps him from Sita, and his anger makes him stronger
  rama: { name: 'Curse of Separation', healMult: 0.5, start: { atkPerm: { n: 2, max: 2 } } },
  // he "borrows" every good idea he sees
  edison: { name: 'Patent Pending', onOppSpecial: { mana: 1 } },
  // Coyote, the trickster spirit, softens three blows
  geronimo: { name: 'Coyote', halveHits: 3 },
  // fastest gun in the West
  billy: { name: 'Quick Draw', quickDraw: 0.6 },
  // the Dragon Witch's flames of hatred
  jeanne_alter: { name: 'Flames of Hatred', anyWin: { chance: 25, dot: { kind: 'burn', x: 3, t: 2 } } },
  // the Origin Bullet: once, a Special that lands shatters the enemy's magecraft
  emiya_assassin: { name: 'Origin Bullet', firstSpWin: { passiveOff: 3, strip: true } },
  // the Lesser Grail gathers every Noble Phantasm's mana
  irisviel: { name: 'Lesser Grail', onAnyNp: { np: 10 } },
  // the oni drinks deep of her own poison
  shuten: { name: 'Divine Sake', poisonHeal: 2 },
  // one of her disciples travels with her each battle
  xuanzang: { name: 'Journey to the West', pick: 'At the start of each battle, one of her disciples travels with her', works: [
    { name: 'Sun Wukong', weight: 1, cardUp: { Q: 2 } },
    { name: 'Zhu Bajie', weight: 1, armor: 1, turn: { heal: 1 } },
    { name: 'Sha Wujing', weight: 1, cd: { every: 4, cleanse: true, heal: 4 } },
    { name: 'Yulong', weight: 1, start: { evade: 2 } },
  ] },
  // when pushed, the Ox-King Ushi-Gozen surfaces
  raikou: { name: 'Ushi-Gozen', awaken: { pct: 50, atkPerm: { n: 3, max: 3 }, heal: 10 } },
  // GOLDEN!
  kintoki_rider: { name: 'Golden Spirit', start: { crit: 30 }, critDmg: 0.3 },
  // the oni's rampage sets the capital ablaze
  ibaraki: { name: 'Rashomon Flames', onCrit: { dot: { kind: 'burn', x: 3, t: 3 } } },
  // the Fuuma ninja band strikes from the shadows
  kotarou: { name: 'Fuuma Ninja Band', extraHit: { card: 'Q', chance: 50, ratio: 0.25, label: 'Fuuma ninja' } },
  // the Pharaoh's sphinxes guard the Ramesseum
  ozymandias: { name: 'Sphinx Guardians', cd: { every: 4, dmg: 6 } },
  // the Lion King's judgment of the chaotic and the evil
  artoria_lancer: { name: "Lion King's Judgment", vs: [{ trait: 'chaotic', n: 2 }, { trait: 'evil', n: 2 }] },
  // Anubis weighs the heart
  nitocris: { name: 'Judgment of Anubis', killPlus: 20 },
};
