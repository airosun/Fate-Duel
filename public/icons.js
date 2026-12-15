// Icon images live in public/icons/. If a file is missing, a short text label stands in.
(function (root) {
  const ICONS = {
    // cards and actions
    B: ['Buster.webp', 'B'], A: ['Arts.webp', 'A'], Q: ['Quick.webp', 'Q'],
    CS: ['command seal.webp', 'CS'], X: ['stun.webp', '✕'],
    // effects
    burn: ['burn.webp', '🔥'], poison: ['poison.webp', '☠'], curse: ['curse.webp', '✦'],
    atkUp: ['attack up.webp', '⚔+'], atkDown: ['attack down.webp', '⚔−'], defDown: ['defense down.webp', '⛨−'], cut: ['damage cut.webp', '⛨'],
    evade: ['evade.webp', '≋'], nextCard: ['buster up.webp', '↑'], pierce: ['ignore defense.webp', '⇥'], ward: ['debuff immunity.webp', '⛉'], terror: ['terror.webp', '!'], madness: ['madness.webp', '?'], spSeal: ['skill seal.webp', 'S✕'], npGainUp: ['np gain up.webp', 'NP+'], npUp: ['np strength up.webp', 'NP↑'], spDisc: ['cost reduction.webp', 'M−'], foresight: ['foresight.webp', '👁'], laststand: ['guts.webp', '!'], bleed: ['bleed.webp', '🩸'], noHeal: ['heal block.webp', '✚✕'],
    passiveOff: ['unique passive off.webp', '⊘'], stun: ['stun.webp', '✕'], charm: ['charm.webp', '♡'], bind: ['bind.webp', '⛓'], sleep: ['sleep.webp', 'z'], mark: ['trait mark.webp', '◎'], petrify: ['petrify.webp', '◆'],
    armor: ['damage cut.webp', '⛨'], revive: ['guts.webp', '♥'], guts: ['guts.webp', '♥'],
    crit: ['critical chance.webp', '✸'], logo: ['holy grail.webp', ''],
  };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const url = f => 'icons/' + encodeURIComponent(f);
  // the image if it exists, else the stand-in text
  function img(file, alt, cls, title) {
    return `<img class="${cls}" src="${url(file)}" alt="${esc(alt)}"${title ? ` title="${esc(title)}"` : ''} onerror="this.outerHTML='<span class=&quot;icoTxt&quot;>${esc(alt).replace(/'/g, '&#39;')}</span>'">`;
  }
  // an applied trait (e.g. Ascalon marks the target as a Dragon) uses '<trait> trait.webp'
  const TRAIT_FILE = { dragon: 'dragon' };
  function icon(id, cls = 'fxImg') {
    if (id && id.startsWith('mark_')) { const t = id.slice(5); return img(`${TRAIT_FILE[t] || t} trait.webp`, '◎', cls); }
    const e = ICONS[id]; if (e) return img(e[0], e[1], cls);
    // v3 effects are named after their icon file (public/icons/<name>.webp)
    return id ? img(`${id}.webp`, id.split(' ').map(w => w[0]).join('').toUpperCase(), cls, id) : '';
  }
  // class icon (saber.webp, archer.webp, …)
  // rarity color: 4-5★ gold, 3★ silver, 1-2★ bronze, 0★ black
  const tier = stars => stars == null ? 'gold' : stars >= 4 ? 'gold' : stars === 3 ? 'silver' : stars >= 1 ? 'bronze' : 'black';
  function classIcon(cls, c = 'clsIco', stars) { return cls ? img(cls.toLowerCase() + '.webp', '', `${c} tier-${tier(stars)}`, cls) : ''; }
  const starsHTML = n => `<span class="starTxt tier-${tier(n)}">${n ? '★'.repeat(n) : '0★'}</span>`;
  // command card back: the servant's class in their rarity's color (4-5★ gold, 3★ silver, 1-2★ bronze, 0★ black)
  function cardBackFile(cls, stars) {
    const c = String(cls || 'saber').toLowerCase();
    return `${tier(stars)} ${c}.webp`;
  }
  const cardBackUrl = (cls, stars) => url(cardBackFile(cls, stars));
  root.ICONS = ICONS; root.icon = icon; root.classIcon = classIcon; root.starsHTML = starsHTML; root.tier = tier; root.cardBackUrl = cardBackUrl;
})(window);
