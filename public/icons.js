// Icon images live in public/icons/. If a file is missing, a short text label stands in.
(function (root) {
  const ICONS = {
    // cards and actions
    B: ['Buster.webp', 'B'], A: ['Arts.webp', 'A'], Q: ['Quick.webp', 'Q'], NP: ['noble phantasm.webp', 'NP'],
    CS: ['command seal.webp', 'CS'], X: ['stun.webp', '✕'],
    // effects
    burn: ['burn.webp', '🔥'], poison: ['poison.webp', '☠'], curse: ['curse.webp', '✦'],
    atkUp: ['attack up.webp', '⚔+'], atkDown: ['attack down.webp', '⚔−'], defDown: ['defense down.webp', '⛨−'], cut: ['damage cut.webp', '⛨'],
    evade: ['evade.webp', '≋'], nextCard: ['buster up.webp', '↑'], pierce: ['ignore defense.webp', '⇥'], noHeal: ['heal block.webp', '✚✕'],
    passiveOff: ['skill seal.webp', '⊘'], stun: ['stun.webp', '✕'], petrify: ['petrify.webp', '◆'],
    armor: ['damage cut.webp', '⛨'], revive: ['guts.webp', '♥'], guts: ['guts.webp', '♥'],
    crit: ['critical chance.webp', '✸'], logo: ['holy grail.webp', ''],
  };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const url = f => 'icons/' + encodeURIComponent(f);
  // the image if it exists, else the stand-in text
  function img(file, alt, cls, title) {
    return `<img class="${cls}" src="${url(file)}" alt="${esc(alt)}"${title ? ` title="${esc(title)}"` : ''} onerror="this.outerHTML='<span class=&quot;icoTxt&quot;>${esc(alt).replace(/'/g, '&#39;')}</span>'">`;
  }
  function icon(id, cls = 'fxImg') { const e = ICONS[id]; return e ? img(e[0], e[1], cls) : ''; }
  // class icon (saber.webp, archer.webp, …)
  function classIcon(cls, c = 'clsIco') { return cls ? img(cls.toLowerCase() + '.webp', '', c, cls) : ''; }
  // command card back: the servant's class in their rarity's color (4-5★ gold, 3★ silver, 1-2★ bronze, 0★ Avenger black)
  function cardBackFile(cls, stars) {
    const c = String(cls || 'saber').toLowerCase();
    if (stars === 0 && c === 'avenger') return 'black avenger.webp';
    return `${stars >= 4 ? 'gold' : stars === 3 ? 'silver' : 'bronze'} ${c}.webp`;
  }
  const cardBackUrl = (cls, stars) => url(cardBackFile(cls, stars));
  root.ICONS = ICONS; root.icon = icon; root.classIcon = classIcon; root.cardBackUrl = cardBackUrl;
})(window);
