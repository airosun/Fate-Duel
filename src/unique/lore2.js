// New lore Unique Passives, part 2 (FGO No.221-320)
module.exports = {
  // Queen Medb has her way with men
  medb_saber: { name: 'Golden Body', vs: { trait: 'male', n: 2 }, anyWin: { chance: 10, status: { kind: 'charm', chance: 100 }, vsTrait: 'male' } },
  // Bajiquan's old master: his Special cuts through every guard
  li_shuwen_assassin: { name: 'Mastery of Bajiquan', pierce: { card: 'sp', evade: true, dr: true } },
  // Space police: evil-doers can't touch her
  mhxx: { name: 'Space Police', cutVs: { trait: 'evil', n: 2 }, vs: { trait: 'evil', n: 2 } },
  // the Love Spot: women who beat him may fall for him
  diarmuid_saber: { name: 'Love Spot', loveSpot: 20 },
  // Kamuy Yukar: one of the Ainu gods answers her song each battle
  sitonai: { name: 'Kamuy Yukar', pick: 'At the start of each battle, one of the Ainu gods answers her song', works: [
    { name: 'Kim-un Kamuy (Bear)', weight: 1, cardUp: { A: 2 } },
    { name: 'Kotan-kor Kamuy (Owl)', weight: 1, foresight: 2 },
    { name: 'Repun Kamuy (Orca)', weight: 1, armor: 1, turn: { heal: 1 } },
  ] },
  // the magical girl transforms when cornered
  shuten_caster: { name: 'Magical Girl Transformation', awaken: { pct: 50, atkPerm: { n: 2, max: 2 }, heal: 12, cleanse: true } },
  // his Foresight computes the future
  xiang_yu: { name: 'Foresight', foresight: 1, foresightEvery: 8 },
  // the mask hides a face too beautiful for war
  lanling: { name: 'Mask of Concealing Beauty', awaken: { pct: 50, atkPerm: { n: 2, max: 2 }, status: { kind: 'charm', chance: 50 } } },
  // Countenance of Loyalty: three debuffs just slide off
  qin_liangyu: { name: 'Countenance of Loyalty', start: { ward: 3 } },
  // the First Emperor's pursuit of immortality
  qin_shi_huang: { name: 'Pursuit of Immortality', revives: 1, revivePct: 30 },
  // a Taoist immortal doesn't die easily
  yu_meiren: { name: 'Taoist Immortal', lowHpRegen: { pct: 40, heal: 3 } },
  // he IS a horse, and horses run
  red_hare: { name: 'Running a Thousand Li', streak: 1, streakMax: 3 },
  // Bouclier d'Atlante turns Specials back on their user
  bradamante: { name: "Atlas's Shield", reflectSp: { chance: 30, ratio: 0.5 } },
  // lucha libre: a Buster win pins the opponent
  quetz_santa: { name: 'Lucha Libre', cardWin: { B: { chance: 30, spSeal: 1 } } },
  // the Sparrow Inn's proprietress punishes cheaters
  beni_enma: { name: 'Tongue-Cut Sparrow', onOppSeal: { np: 30 } },
  // Kaleidostick Sapphire handles the mana
  miyu_caster: { name: 'Kaleidostick Sapphire', spCostMod: -1 },
  // the author of the Tale of Genji knows a demon when she sees one
  murasaki: { name: "Great Poet's Poem", vs: { trait: 'demonic', n: 3 }, foresight: 1 },
  // Infinite Growth: she keeps getting bigger
  kingprotea: { name: 'Infinite Growth', growth: 2 },
  // the god of love's arrows
  kama: { name: 'Flower Arrows', cardWin: { Q: { chance: 15, status: { kind: 'charm', chance: 100 } } } },
  // Santa delivers presents, himself included
  karna_santa: { name: 'Holy Night Delivery', cd: { every: 4, heal: 6, np: 10 } },
  // the swordsmith forges as he fights
  muramasa: { name: 'Tempering', onSpecial: { atkPerm: { n: 1, max: 3 } } },
  // the Genji must die, and Kagekiyo never does
  kagekiyo: { name: 'Kagekiyo Never Dies', vs: { trait: 'genji', n: 4 }, survive: 1 },
  // the tengu teaches a different secret each battle
  kiichi: { name: 'Six Secret Teachings', pick: 'At the start of each battle, the tengu teaches one secret', works: [
    { name: 'Tengu Flight', weight: 1, start: { evade: 2 } },
    { name: 'War Fan Gale', weight: 1, cardUp: { Q: 2 } },
    { name: 'Strategist', weight: 1, foresight: 2 },
  ] },
  // Agape: whatever the opponent heals, she heals too
  caren: { name: 'Agape', onOppHeal: { mirror: true } },
  // she was carved from stone and still has the statue's skin
  galatea: { name: 'Living Statue', start: { cut: { n: 4, t: 2 } }, armor: 1 },
  // the crane returns the favor
  miss_crane: { name: 'Return of the Crane', revives: 1, revivePct: 20 },
  // the Saber-hunter's sworn enemies
  mixa: { name: 'Saber Hunter', vs: { cls: 'Saber', n: 3 } },
  // the Queen of Britain levies her taxes
  morgan: { name: 'Taxation', cd: { every: 3, np: 10, npDrain: 10 } },
  // the black dog eats well
  barghest_saber: { name: 'Strong Eater', lifesteal: 0.2 },
  // the fae vampire enjoys a struggling victim
  baobhan_sith: { name: 'Torment', vsDebuffed: 2 },
  // her true form is the dragon Albion
  melusine_lancer: { name: 'Albion', awaken: { pct: 50, atkPerm: { n: 2, max: 2 }, armor: 2 } },
  // the Grail Knight shields others from Noble Phantasms
  percival: { name: 'Shield of the Grail Knight', onOppNp: { np: 10, cut: { n: 4, t: 1 } } },
  // the Beast's bewitching business smile
  koyanskaya_light: { name: 'Vitch Allure', anyWin: { chance: 15, status: { kind: 'charm', chance: 100 }, vsTrait: 'male' } },
  // the wedding-dress fae mends what's torn
  habetrot: { name: 'Wedding-Dress Weaver', cd: { every: 4, cleanse: true, heal: 5 } },
  // the King of Lies: you can't trust what you see
  oberon: { name: 'King of Lies', spFail: 25 },
  // the Majin's endless edge cuts through any defense
  okita_alter: { name: 'Infinite Edge', pierce: { card: 'Q', dr: true } },
  // Viy's gaze freezes the target solid
  anastasia_viy: { name: "Viy's Gaze", cardWin: { A: { chance: 20, status: { kind: 'bind', chance: 100 } } } },
  // she slipped in and killed Marat in his bath
  charlotte_caster: { name: 'Angel of Assassination', firstWinVs: { trait: 'male', dmg: 8 } },
  // the universal genius is good at everything
  davinci_ruler: { name: 'Universal Genius', cardUp: { B: 1, A: 1, Q: 1 }, spCostMod: -1 },
};
