// Icon images live in public/icons/ (uploaded by hand). Until a file is there, a short text label stands in.
(function (root) {
  const ICONS = {
    // cards and actions
    B: ['buster.png', 'B'], A: ['arts.png', 'A'], Q: ['quick.png', 'Q'], NP: ['noble-phantasm.png', 'NP'],
    CS: ['command-seal.png', 'CS'], X: ['stun.png', '✕'], cardBack: ['card-back.png', ''],
    // effects
    burn: ['burn.png', '🔥'], poison: ['poison.png', '☠'], curse: ['curse.png', '✦'],
    atkUp: ['atk-up.png', '⚔+'], atkDown: ['atk-down.png', '⚔−'], defDown: ['def-down.png', '⛨−'], cut: ['damage-cut.png', '⛨'],
    evade: ['evade.png', '≋'], nextCard: ['buster-up.png', '↑'], pierce: ['ignore-defense.png', '⇥'], noHeal: ['heal-block.png', '✚✕'],
    passiveOff: ['skill-seal.png', '⊘'], stun: ['stun.png', '✕'], petrify: ['petrify.png', '◆'],
    armor: ['damage-cut.png', '⛨'], revive: ['guts.png', '♥'], guts: ['guts.png', '♥'],
    crit: ['critical.png', '✸'], mana: ['mana.png', '◆'], resist: ['debuff-resist.png', '◎'],
  };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // the image if it exists, else the stand-in text
  function icon(id, cls = 'fxImg') {
    const e = ICONS[id]; if (!e) return '';
    return `<img class="${cls}" src="icons/${e[0]}" alt="${esc(e[1])}" onerror="this.outerHTML='<span class=&quot;icoTxt&quot;>${esc(e[1]).replace(/'/g, '&#39;')}</span>'">`;
  }
  root.ICONS = ICONS; root.icon = icon;
})(window);
