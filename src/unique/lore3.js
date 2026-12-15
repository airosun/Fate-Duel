// New lore Unique Passives, part 3 (FGO No.359-459)
const VALKYRIE = { name: 'Chooser of the Slain', executeBelow: { pct: 30, dmg: 3 } }; // Thrúd, Hildr and Ortlinde share a kit
module.exports = {
  thrud: VALKYRIE, hildr: VALKYRIE, ortlinde: VALKYRIE,
  // the tea ceremony: both sit, both rest, all pretense is set aside
  rikyu: { name: 'The Way of Tea', cd: { every: 4, heal: 6, strip: true, oppHeal: 3 } },
  // the gentle strategist slipped away once before
  yamanami: { name: 'Desertion', foresight: 1, onLose: { chance: 20, evade: 1 } },
  // the oracle's curses run deeper
  iyo: { name: 'Oracle of Darkness', dotPlus: { kind: 'curse', x: 1, t: 1 } },
  // her twin steel whips strike again
  huyan_zhuo: { name: 'Twin Steel Whips', extraHit: { card: 'any', chance: 30, flat: 3, label: 'second whip' } },
  // the Five Checkpoints he passed
  huang_feihu: { name: 'Five Checkpoints', armorHits: { n: 5, cut: 2 } },
  // the rebels of Mount Liang defy the law
  elisa_dragon: { name: 'Rebels of Mount Liang', vs: { trait: 'lawful', n: 2 } },
  // chaste knight: Charm doesn't work on her
  britomart: { name: 'Virtue of Chastity', immune: ['Charm'], cardUp: { Q: 1 } },
  // poison, bullets and the river couldn't finish him
  rasputin: { name: 'The Undying', survive: 2 },
  // the vengeful Pharaoh answers every Noble Phantasm
  nitocris_alter: { name: "Underworld's Judgment", onOppNp: { np: 20 } },
  // the war god's arena: a warrior who falls rises angrier
  tezcatlipoca: { name: "Warriors' Paradise", survive: 1, onSurvive: { atkPerm: { n: 3, max: 3 } } },
  // the floating gardens feed the city
  tenochtitlan: { name: 'Chinampa', turn: { healPct: 1 } },
  // she spends her stored stars on big hits
  kukulcan: { name: 'Star Offering', critThreshold: { at: 50, dmg: 3 } },
  // the female pope's disguise
  johanna: { name: 'Papal Disguise', awaken: { pct: 50, atkPerm: { n: 2, max: 2 }, np: 20 } },
  // the Kiheitai militia grows with every victory
  takasugi: { name: 'Kiheitai', winStack: { every: 3, atk: 1, max: 3 } },
  // the primordial sea drowns healing
  larva_alterego: { name: 'Primordial Sea', oppHealMult: 0.5 },
  // 666: every sixth turn, the Beast strikes
  draco: { name: 'Number of the Beast', turnMultiple: { every: 6, dmg: 6 } },
  // the poisoner's craft
  locusta: { name: "Poisoner's Craft", dotPlus: { kind: 'poison', x: 1, t: 2 } },
  // he killed Culann's hound as a boy
  setanta: { name: "Culann's Hound", vs: { trait: 'wildBeast', n: 3 }, cardUp: { Q: 1 } },
  // his illusions keep his victims bound
  kashin_koji: { name: 'Illusionary Techniques', statusExtend: 1 },
  // Nāga poison made him immune; poison now feeds him
  bhima: { name: 'Nāga Blessing', immune: ['Poison'], poisonFeeds: 3 },
  // the hundred Kaurava brothers join the fight
  duryodhana: { name: 'Hundred Kauravas', cd: { every: 3, dmg: 3 } },
  // the ten-armed goddess picks a weapon
  durga: { name: 'Ten Arms', onSpecial: { random: [{ atkUp: { n: 2, t: 2 } }, { evade: 1 }, { np: 10 }] } },
  // the Gorgon lineage awakens
  medusa_saber: { name: 'Gorgon Lineage', awaken: { pct: 40, atkPerm: { n: 2, max: 2 }, anyWin: { chance: 20, status: { kind: 'petrify', chance: 100 } } } },
  // the more she's hurt, the harder she fights for everyone
  aesc: { name: 'Savior', missingHpDmg: { per: 25, n: 1 } },
  // on vacation she keeps half her luck
  artoria_caster_summer: { name: 'Summer Vacation', critKeep: 0.5 },
  // three swords: the second one follows the first
  suzuka_summer: { name: 'Three Divine Swords', extraHit: { card: 'sp', chance: 100, ratio: 0.3, label: 'Shoutsuren' } },
  // mana supply by kiss
  chloe: { name: 'Mana Supply', cardWin: { Q: { chance: 30, manaSteal: 1 } } },
  // the queen's fair soldiers lose their will to fight
  yaraandoo: { name: 'My Fair Soldier', charmDrain: 20 },
  // the faerie knight cuts through any dodge
  melusine: { name: 'Faerie Knight', pierce: { card: 'A', evade: true } },
  // she protects the weak, and stands firmer when she's behind
  barghest: { name: 'Protecting the Weak', protectWeak: 2 },
  // Caenis's invulnerable body, a gift from Poseidon
  cait_cu: { name: "Poseidon's Gift", armor: 1 },
  // the rainmaker washes away fire and wounds
  wandjina: { name: 'Rainmaker', turn: { heal: 2, cleanseBurn: true } },
  // the Library of Alexandria records everything
  ptolemaios: { name: 'Bibliotheca', onOppSpecial: { spBonus: { n: 2, max: 6 } } },
  // the sniper's first shot is the deadliest
  zenjubou: { name: 'Assassination Shot', firstWinMult: 2 },
  // Ariadne's thread leads him out of any maze
  theseus: { name: "Ariadne's Thread", thread: 2 },
  // Furinkazan: wind, forest, fire and mountain in turn
  takeda: { name: 'Furinkazan', cycle: [
    { name: 'Wind', cardUp: { Q: 2 } }, { name: 'Forest', cut: 2 }, { name: 'Fire', cardUp: { B: 2 } }, { name: 'Mountain', cut: 3 },
  ] },
  // the strongest sword of the Shinsengumi wins every clash
  shinpachi: { name: 'Gamushin', clashWin: true },
  // the Saika gunners fire in volleys
  magoichi: { name: 'Three-Line Volley', everyNthWin: { n: 3, dmg: 4 } },
  // he sent salt to his enemy: he fights only a fair fight
  kenshin: { name: 'Salt to the Enemy', honor: { pct: 30, heal: 8, atk: 3 } },
  // the father of monsters sends one of his children
  typhon: { name: 'Father of Monsters', cd: { every: 4, random: [
    { name: 'Cerberus', dot: { kind: 'burn', x: 2, t: 3 } }, { name: 'Hydra', dot: { kind: 'poison', x: 2, t: 3 } },
    { name: 'Orthrus', dmg: 6 }, { name: 'Chimera', atkDown: { n: 2, t: 2 } },
  ] } },
  // a thousand eyes: nothing can hide from him
  indra: { name: 'Thousand Eyes', pierce: { card: 'any', evade: true } },
  // the alien god shrugs off the first Noble Phantasm
  olga: { name: 'Alien God', npShield: 1 },
  // she crushes anything, dodges included
  passionlip: { name: 'Trash & Crush', cardWin: { B: { stripEvade: true, ignoreDR: true } } },
  // grief turns to vengeance with every wound
  kriemhild: { name: 'Nibelung Vengeance', onHit: { nextWin: { n: 1, max: 5 } } },
  // chain-linked horses trample and bind
  huyan: { name: 'Chain-Linked Horses', anyWin: { chance: 15, status: { kind: 'bind', chance: 100 } } },
  // the eyes see the line of death
  moon_rabbit: { name: 'Lines of Death', anyWin: { chance: 10, strip: true, removeGuts: true } },
  // the god child's wish comes true once
  miyu: { name: "God Child's Wish", revives: 1, revivePct: 35 },
  // she tidies up every few turns
  larva_tiamat: { name: 'Housework of All Kinds', cd: { every: 3, cleanse: true, heal: 3 } },
  // the crane weaves in secret: when the cloth is done, it protects her
  crane_summer: { name: 'Secret Weaving', winGuts: { card: 'A', n: 4, guts: 10 } },
  // the flood rises; only the Ark stays afloat
  nemo_noah: { name: 'The Flood', cd: { every: 6, dmg: 4, heal: 4 } },
  // the drawn sword after a moment of stillness
  gensai: { name: 'Iaido Stance', onWhiff: { nextWin: { n: 4, max: 4 } } },
  // first to charge, every time
  heisuke: { name: 'Sakigake', earlyDmg: { turns: 3, n: 3 } },
  // he failed to die once, and it made him braver
  sanosuke: { name: 'Failed to Die', survive: 1, onSurvive: { atkPerm: { n: 2, max: 2 }, np: 30 } },
  // the Shinsengumi code: no retreat
  kondo: { name: 'Code of the Shinsengumi', onLose: { atkPerm: { n: 1, max: 3 } } },
  // the Blood Countess draws out every cruelty
  elisabeth: { name: 'Torture Technique', debuffExtend: 1 },
  // encore!
  elisabeth_end: { name: 'Encore!', afterNp: { chance: 25, np: 50 } },
  // the Seal of Solomon binds every spirit's skills
  solomon: { name: 'Seal of Solomon', oppSpCostMod: 1 },
};
