// Fate/Duel client
const PID = (() => { let v = null; try { v = localStorage.getItem('fd-pid'); } catch {}
  if (!v) { v = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)); try { localStorage.setItem('fd-pid', v); } catch {} }
  return v; })();
const socket = io({ auth: { pid: PID }, reconnectionDelayMax: 3000 });
const $ = s => document.querySelector(s);
const CARD = { B: 'Buster', A: 'Arts', Q: 'Quick' };
// same class order as the Spirit Origin List filter
const CLASSES = ['Saber', 'Archer', 'Lancer', 'Rider', 'Caster', 'Assassin', 'Berserker', 'Ruler', 'Avenger', 'Moon Cancer', 'Alter Ego', 'Foreigner', 'Pretender', 'Shielder', 'Beast'];
const wait = ms => new Promise(r => setTimeout(r, ms));
let KITS = [], BY = {}, ART = {}, PORT = {}, myPick = null, warMode = null, WAR_CLASSES = ['Saber', 'Archer', 'Lancer', 'Rider', 'Caster', 'Assassin', 'Berserker'];
let selSkills = new Set(), selTurn = 0;   // skills picked for this turn
const skillIco = (ic, cls = 'skIco') => ic ? `<img class="${cls}" src="icons/skills/${encodeURIComponent(ic)}.webp" alt="" onerror="this.style.visibility='hidden'">` : `<span class="${cls}"></span>`;
let shown = null, lastStats = null, animating = false, queued = null, lastAnimTurn = 0, logTurnsShown = 0, opened = false, reported = null;

const screens = ['home', 'room', 'select', 'war', 'battle'];
const show = id => { const was = $('#' + id).classList.contains('hidden'); screens.forEach(s => $('#' + s).classList.toggle('hidden', s !== id)); if (was) window.scrollTo(0, 0); };
const nameVal = () => $('#name').value.trim() || 'Master';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tag = t => `<span class="tag ${t}">${t === 'NP' ? 'NP' : CARD[t] || t}</span>`;
const stars = n => starsHTML(n);
let TRAIT_TIPS = {};
const GENDER_TIP = { Female: 'Female: Maria the Ripper deals extra damage to them.', Male: 'Male', Unknown: 'Gender unknown' };
const traitsHTML = k => k ? `<div class="traits"><span class="trait g" data-tip="${esc(TRAIT_TIPS[k.gender] || GENDER_TIP[k.gender] || k.gender)}" tabindex="0">${esc(k.gender)}</span>${k.traits.map(t => `<span class="trait ${t.toLowerCase()}" data-tip="${esc(TRAIT_TIPS[t] || `FGO trait: ${t}. Some attacks deal bonus damage against it.`)}" tabindex="0">${esc(t)}</span>`).join('')}</div>` : '';
const frame = (id, v, ctx) => ART[id] ? `style="${PF.style(PF.get(PORT[id], ART[id], v, ctx))}"` : '';
const spr = (src, cls = '', st = '') => src ? `<img class="${cls}" ${st} src="art/${encodeURI(src)}" alt="" onerror="this.style.visibility='hidden'">` : '';
const face = id => ART[id] ? `<div class="faceWrap">${spr(ART[id].front, 'pimg', frame(id, 'base', 'face'))}</div>` : '<div class="faceWrap"></div>';

// ---------- adaptive CPU strength (0-1), kept in this browser ----------
const getStrength = () => { const v = parseFloat(localStorage.getItem('fd-cpu')); return isFinite(v) ? v : 0.5; };
const setStrength = v => { localStorage.setItem('fd-cpu', String(Math.round(Math.min(1, Math.max(0, v)) * 100) / 100)); showLevel(); };
const showLevel = () => { $('#cpuLevel').textContent = `CPU level ${Math.round(getStrength() * 10)} / 10 · rises when you win, drops when you lose`; };
showLevel();

fetch('/api/kits').then(r => r.json()).then(d => {
  KITS = d.kits.slice(); BY = Object.fromEntries(KITS.map(k => [k.id, k])); ART = d.art; TRAIT_TIPS = d.traitTips || {}; if (d.warClasses) WAR_CLASSES = d.warClasses;
  const classes = [...CLASSES, ...[...new Set(KITS.map(k => k.cls))].filter(c => !CLASSES.includes(c))];
  $('#classFilter').innerHTML = '<option value="">All classes</option>' + classes.map(c => `<option>${c}</option>`).join('');
  renderGrid();
});
fetch('/api/portraits').then(r => r.json()).then(p => { PORT = p || {}; renderGrid(); if (shown && !animating) drawSides(shown); }).catch(() => {});
$('#name').value = localStorage.getItem('fd-name') || '';
$('#name').addEventListener('change', () => localStorage.setItem('fd-name', $('#name').value));
$('#cpuBtn').onclick = () => socket.emit('cpu', { name: nameVal(), strength: getStrength() });
$('#warBtn').onclick = () => socket.emit('cpuWar', { name: nameVal() });
$('#createBtn').onclick = () => socket.emit('create', { name: nameVal() });
$('#joinBtn').onclick = () => socket.emit('join', { name: nameVal(), code: $('#code').value });
$('#howBtn').onclick = () => $('#how').showModal();
// Random: roll here and show who came up before confirming
const rollRandom = () => { const pool = KITS.filter(k => !warMode || k.cls === warMode.cls); return pool[(Math.random() * pool.length) | 0].id; };
$('#randomBtn').onclick = () => confirmPick(rollRandom(), null, { random: true });
$('#search').oninput = renderGrid; $('#classFilter').onchange = renderGrid; $('#starFilter').onchange = renderGrid;
$('#statsBtn').onclick = () => { if (lastStats) { renderStats(lastStats); $('#statsDlg').showModal(); } };
$('#rematchBtn').onclick = () => socket.emit('rematch');
$('#newBtn').onclick = () => { myPick = null; socket.emit('newServant'); };
const leaveMatch = () => { socket.emit('leave'); myPick = null; warMode = null; resetBattle(); show('home'); };
$('#homeBtn').onclick = leaveMatch;
$('#lobbyBtn').onclick = () => socket.emit('toLobby');
$('#warBackBtn').onclick = () => { resetBattle(); socket.emit('warDone'); };
$('#roomLeave').onclick = $('#selLeave').onclick = () => { if (!warMode || confirm('Leave the Holy Grail War? A CPU takes over your master.')) leaveMatch(); };
$('#beginBtn').onclick = () => socket.emit('begin');
$('#beginWarBtn').onclick = () => socket.emit('beginWar');
$('#copyCode').onclick = () => { const c = $('#roomCode').textContent; (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(() => toast('Room code copied.'), () => toast('Room code: ' + c)); };
$('#leaveBtn').onclick = () => {
  if (shown && shown.warFight) { if (shown.spectating) { resetBattle(); socket.emit('warWatch', { id: null }); return; } if (!shown.over && !confirm('Leave the Holy Grail War? A CPU takes over your master.')) return; return leaveMatch(); }
  const live = shown && !shown.over && !shown.spectating;
  if (!live || confirm(shown.cpu ? 'Leave this duel? It will end and won\'t be saved.' : 'Leave this match? Everyone goes back to the lobby.')) leaveMatch();
};
$('#logToggle').onclick = () => { const c = $('#logBox').classList.toggle('collapsed'); $('#logToggle').textContent = c ? 'Show full log ▾' : 'Hide full log ▴'; };
let logWasCollapsed = true;
function setLogPopped(on) {
  const box = $('#logBox');
  if (on) { logWasCollapsed = box.classList.contains('collapsed'); box.classList.remove('collapsed'); } else box.classList.toggle('collapsed', logWasCollapsed);
  box.classList.toggle('popped', on); $('#logShade').classList.toggle('on', on);
  $('#logPop').textContent = on ? '⤡ Collapse' : '⤢ Pop out'; $('#logToggle').classList.toggle('hidden', on);
}
$('#logPop').onclick = () => setLogPopped(!$('#logBox').classList.contains('popped'));
$('#logShade').onclick = () => setLogPopped(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#logBox').classList.contains('popped')) setLogPopped(false); });
function resetBattle() { shown = null; queued = null; animating = false; lastAnimTurn = 0; logTurnsShown = 0; opened = false; $('#log').innerHTML = ''; }

// ---------- servant select ----------
function kitBlock(k) {
  const n = k.np;
  return `<div class="kit">
    ${k.skills.map((s, i) => `<div class="skRow">${skillIco(s.icon)}<div><b>${esc(s.name)}</b> <span class="kt">Skill ${i + 1} · Cooldown ${s.cd}</span><br>${esc(s.text)}</div></div>`).join('')}
    <div><b>${esc(n.name)}</b> ${tag(n.card)} <span class="kt">Noble Phantasm${n.dmg ? ` · ${n.dmg} damage before buffs` : ''}</span><br>${esc(n.text)}</div>
    <div><b>${esc(k.bond.name)}</b> <span class="kt">Unique Passive (Bond CE)</span><br>${esc(k.bond.text)}</div>
    <div class="cpList">${k.classPassives.map(c => `<b>${esc(c.name)}</b>: ${esc(c.text)}`).join('<br>')}</div>
  </div>`;
}
function groups() {
  const out = [], seen = {};
  for (const k of KITS) { if (!seen[k.group]) { seen[k.group] = { key: k.group, forms: [] }; out.push(seen[k.group]); } seen[k.group].forms.push(k); }
  for (const g of out) g.main = g.forms.find(f => f.groupDefault) || g.forms[0];
  return out;
}
const kitMatches = (k, q, c, s) => (!q || [k.name, k.bond.name, k.np.name, k.cls, ...k.skills.map(x => x.name)].some(x => x.toLowerCase().includes(q))) && (!c || k.cls === c) && (s === '' || k.stars === +s);
function renderGrid() {
  if (!KITS.length) return;
  $('#randomBtn').classList.toggle('picked', myPick === 'random');
  const q = $('#search').value.toLowerCase(), c = warMode ? warMode.cls : $('#classFilter').value, s = $('#starFilter').value;
  $('#classFilter').classList.toggle('hidden', !!warMode);
  const list = groups().filter(g => g.forms.some(k => kitMatches(k, q, c, s)));
  $('#grid').innerHTML = list.map(g => {
    const picked = g.forms.find(f => f.id === myPick), sh = picked || (g.forms.find(k => kitMatches(k, q, c, s)) || g.main), n = g.forms.length;
    return `<div class="parch pickCard ${picked ? 'picked' : ''}" data-group="${esc(g.key)}">
      <div class="sprite">${ART[sh.id] ? spr(ART[sh.id].front, 'pimg', frame(sh.id, 'base', 'card')) : ''}</div>
      ${n > 1 ? `<span class="formCount" title="${n} versions">${n}</span>` : ''}
      <span class="rosterNo">No.${sh.no}</span>
      <h3>${esc(sh.name)}</h3><div class="clsTag">${classIcon(sh.cls, 'clsIco', sh.stars)}</div><div class="stars">${stars(sh.stars)}</div>
    </div>`;
  }).join('') || '<div class="empty">No servants match.</div>';
  document.querySelectorAll('#grid .pickCard').forEach(el => el.onclick = () => {
    const g = groups().find(x => x.key === el.dataset.group);
    const cur = g.forms.find(f => f.id === myPick), match = g.forms.filter(k => kitMatches(k, q, c, s));
    confirmPick((cur || match[0] || g.main).id, g);
  });
}
let pickChoice = {};
function confirmPick(id, g, opt = {}) {
  g = g || groups().find(x => x.forms.some(f => f.id === id));
  const k = BY[id], a = ART[id];
  const forms = warMode ? g.forms.filter(f => f.cls === warMode.cls) : g.forms;
  let m = $('#confirm'); if (!m) { m = document.createElement('div'); m.id = 'confirm'; document.body.appendChild(m); }
  const picker = !opt.random && forms.length > 1 ? `<label class="formPick"><span>Version</span><select id="cForm">${forms.map(f => `<option value="${esc(f.id)}" ${f.id === id ? 'selected' : ''}>No.${f.no} · ${esc(f.name)} (${esc(f.cls)})</option>`).join('')}</select></label>` : '';
  const choiceHTML = '';
  m.innerHTML = `<div class="cpanel parch">
    <div class="chead"><div>${opt.random ? '<span class="randTag">🎲 Random pick</span>' : ''}<span class="rosterNo inline">${classIcon(k.cls, 'clsIco', k.stars)}No.${k.no} · ${stars(k.stars)}</span><h2>${esc(k.name)}</h2></div><button class="ghost" id="cClose">✕</button></div>
    ${picker}${choiceHTML}
    <div class="cbody">
      <div><div class="cbig">${a ? spr(a.front, 'pimg', frame(id, 'base', 'confirm')) : ''}</div></div>
      <div><div class="statline"><span><b>${k.hp}</b> HP</span><span><b>${k.atk}</b> ATK</span><span><b>${k.deathRate}%</b> death rate</span></div>${traitsHTML(k)}${kitBlock(k)}</div>
    </div>
    <div class="cfoot"><button class="ghost" id="cCancel">Back</button>${opt.random ? '<button class="ghost" id="cReroll">🎲 Re-roll</button>' : ''}<button class="primary" id="cOk">Choose ${esc(k.name)}</button></div></div>`;
  const close = () => { m.classList.add('hidden'); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.target.tagName !== 'SELECT') $('#cOk').click(); };
  $('#cClose').onclick = $('#cCancel').onclick = close; m.onclick = e => { if (e.target === m) close(); };
  $('#cOk').onclick = () => { close(); myPick = opt.random ? 'random' : id; socket.emit(warMode ? 'warPick' : 'pick', { id, random: !!opt.random }); renderGrid(); };
  if ($('#cReroll')) $('#cReroll').onclick = () => { document.removeEventListener('keydown', key); confirmPick(rollRandom(), null, opt); };
  if ($('#cForm')) $('#cForm').onchange = e => { document.removeEventListener('keydown', key); confirmPick(e.target.value, g, opt); };
  document.addEventListener('keydown', key); m.classList.remove('hidden'); ($('#cForm') || $('#cOk')).focus();
}
socket.on('err', m => alert(m));
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 4200); }
socket.on('notice', toast);
const conn = document.createElement('div'); conn.id = 'connBar'; conn.className = 'hidden'; document.body.appendChild(conn);
const setConn = txt => { conn.textContent = txt || ''; conn.classList.toggle('hidden', !txt); };
const inMatch = () => ['battle', 'select', 'room', 'war'].some(id => !$('#' + id).classList.contains('hidden'));
socket.on('disconnect', () => { if (inMatch()) setConn('Connection lost — reconnecting…'); });
socket.on('connect', () => setConn(''));
const wake = () => { if (document.visibilityState === 'visible' && !socket.connected) { if (inMatch()) setConn('Reconnecting…'); socket.connect(); } };
document.addEventListener('visibilitychange', wake); window.addEventListener('focus', wake); window.addEventListener('online', wake);
socket.on('noRoom', () => { if (!inMatch()) return; setConn(''); myPick = null; warMode = null; resetBattle(); show('home'); });
socket.on('lobby', l => {
  warMode = null; resetBattle(); show('select');
  if (l.myPick !== myPick) myPick = l.myPick || null;
  renderGrid();
  const others = l.players.map(p => p ? `${esc(p.name)}${p.picked ? ' ✓' : ''}` : '<i>waiting…</i>').join(' vs ');
  $('#lobbyInfo').innerHTML = l.cpu ? 'Choose your servant. The CPU picks at random.' : `Room <b>${l.code}</b> · ${others}${l.watching ? ` · ${l.watching} watching` : ''}`;
});
socket.on('room', r => {
  warMode = null; resetBattle(); myPick = null; show('room');
  $('#roomCode').textContent = r.code;
  const playing = r.phase === 'select';
  $('#roomStatus').innerHTML = playing
    ? `${r.players.map(p => `<b>${esc(p.name)}</b>${p.picked ? ' ✓' : ''}`).join(' and ')} are choosing servants. You'll spectate the duel.`
    : r.members.length < 2 ? 'Share the code. A duel can start once someone joins; a Holy Grail War can start now (CPUs fill the empty seats).'
    : r.host ? 'Duel: the first two in line play and everyone else watches. Holy Grail War: everyone is a Master, CPUs fill the rest of the seven.' : 'Waiting for the host to begin.';
  $('#roomList').innerHTML = r.members.map((m, k) => {
    const badge = playing ? (m.seat >= 0 ? '<span class="badge play">Playing</span>' : '<span class="badge">Watching</span>') : k < 2 ? '<span class="badge play">Next duel</span>' : '<span class="badge">In line</span>';
    return `<li class="${!playing && k < 2 ? 'next' : ''}"><span class="nm">${esc(m.name)}${m.me ? ' (you)' : ''}${m.host ? ' ★' : ''}</span>${m.away ? '<span class="away">away</span>' : ''}${badge}</li>`;
  }).join('');
  const b = $('#beginBtn'); b.classList.toggle('hidden', !r.host || playing); b.disabled = r.members.length < 2;
  $('#beginWarBtn').classList.toggle('hidden', !r.host || playing);
});

// ---------- Holy Grail War board ----------
socket.on('war', w => {
  if (animating) return;
  resetBattle();
  const me = w.masters.find(m => m.id === w.me), M = id => w.masters.find(m => m.id === id);
  if (w.stage === 'servants' && me && !me.servant) { warMode = { cls: me.cls }; myPick = null; show('select'); renderGrid();
    $('#lobbyInfo').innerHTML = `<b>Holy Grail War</b> · You are the <b>${esc(me.cls)}</b> Master. Summon a ${esc(me.cls)} servant.`; return; }
  warMode = null; show('war');
  const mcard = m => { const k = m.servant && m.servant !== '?' ? BY[m.servant] : null;
    return `<div class="mcard ${m.id === w.me ? 'me' : ''} ${m.out ? 'out' : ''}">${k ? face(k.id) : '<div class="faceWrap"></div>'}<div style="flex:1;min-width:0">
      <div class="mn">${esc(m.name)}${m.id === w.me ? ' (you)' : ''}${m.cpu ? ' · CPU' : ''}</div>
      <div class="mc">${classIcon(m.cls, 'clsIco', k ? k.stars : undefined)}${k ? esc(k.name) : m.servant === '?' ? 'summoned' : m.cls ? '' : 'choosing a class…'}</div>
      <div class="teamHp" title="Team HP ${m.hp}%"><i style="width:${m.hp}%"></i></div>
      <div class="small">${m.out ? `Out · ${m.place}th` : m.place === 1 ? 'Grail winner' : `Team HP ${m.hp}% · ${m.record.w}W ${m.record.l}L ${m.record.d}D`}</div></div></div>`; };
  let head = '', body = '';
  if (w.stage === 'draft') {
    const myTurn = w.drafter === w.me;
    head = `<h2>Class draft</h2><p>${myTurn ? 'Your turn: claim a class.' : `${esc((M(w.drafter) || {}).name)} is choosing a class…`}</p>`;
    if (myTurn) body = `<div class="classGrid">${WAR_CLASSES.map(c => `<button data-cls="${c}" class="${w.taken.includes(c) ? 'taken' : ''}" ${w.taken.includes(c) ? 'disabled' : ''}>${classIcon(c, 'clsIcoBig')}${c}</button>`).join('')}</div>`;
  } else if (w.stage === 'servants') head = `<h2>Summoning</h2><p>Waiting for the other Masters to summon their servants…</p>`;
  else if (w.stage === 'over') {
    const win = M(w.winner);
    head = `<h2>${win ? `${esc(win.name)} claims the Holy Grail!` : 'The Grail goes unclaimed.'}</h2><p>${win && win.id === w.me ? 'Your wish will be granted.' : 'The Holy Grail War is over.'}</p>`;
    body = `<div class="row center"><button id="warEnd" class="primary">${w.cpu ? 'Back to the title' : w.host ? 'Back to the lobby' : 'Waiting for the host…'}</button></div>`;
  } else {
    const fin = w.stage === 'final' || (w.fights[0] && w.fights[0].final);
    head = `<h2>${fin ? 'The final battle' : `Round ${w.round}`}</h2><p>${w.stage === 'results' ? 'Every battle this round is over.' : 'Battles are underway.'}${w.sitter && w.stage !== 'results' ? ` ${esc((M(w.sitter) || {}).name)} sits this round out.` : ''}</p>`;
    body = `<div class="fightList">${w.fights.map(f => {
      const A = M(f.a), B = M(f.b), mine = f.a === w.me || f.b === w.me;
      const st = f.result !== undefined ? (f.result === null ? 'Draw' : `${esc(M(f.result).name)} wins`) : f.live ? `Turn ${f.turn}${f.hp ? ` · ${f.hp[0]}–${f.hp[1]} HP` : ''}` : 'Starting…';
      const cls = id => f.result === undefined ? '' : f.result === id ? 'won' : 'lost';
      const watch = f.live && !mine ? `<button class="small" data-watch="${f.id}">Watch</button>` : '';
      return `<div class="fight ${mine ? 'mine' : ''}"><div class="${cls(f.a)}">${esc(A.name)}<div class="small">${esc(BY[A.servant] ? BY[A.servant].name : '')}</div></div><div class="vs">VS</div><div class="r ${cls(f.b)}">${esc(B.name)}<div class="small">${esc(BY[B.servant] ? BY[B.servant].name : '')}</div></div><div class="res">${st} ${watch}</div></div>`;
    }).join('')}</div>`;
    if (w.stage === 'results') body += `<div class="row center"><button id="warNext" class="primary" ${w.host ? '' : 'disabled'}>${w.host ? 'Next round' : 'Waiting for the host…'}</button></div>`;
  }
  const log = (w.log || []).filter(l => l.type === 'loss' || l.type === 'out').slice(-8).reverse().map(l => l.type === 'out' ? `${esc(M(l.id).name)} is eliminated.` : `${esc(M(l.id).name)} loses ${l.pen}% team HP (${esc(l.why)}): ${l.hp}% left.`).join('<br>');
  $('#warBody').innerHTML = `<div class="warHead parch" style="padding:14px">${head}</div>${body}<div class="masters">${w.masters.map(mcard).join('')}</div>${log ? `<div class="warLog">${log}</div>` : ''}
    <div class="row center"><button id="warLeave" class="ghost leaveBtn">Leave the war</button></div>`;
  document.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => socket.emit('warDraft', { cls: b.dataset.cls }));
  document.querySelectorAll('[data-watch]').forEach(b => b.onclick = () => socket.emit('warWatch', { id: b.dataset.watch }));
  if ($('#warNext')) $('#warNext').onclick = () => socket.emit('warNext');
  if ($('#warEnd')) $('#warEnd').onclick = () => { if (w.cpu) leaveMatch(); else socket.emit('warEnd'); };
  $('#warLeave').onclick = () => { if (confirm('Leave the Holy Grail War? A CPU takes over your master.')) leaveMatch(); };
});

// ---------- side panels ----------
const kitOpen = { me: null, opp: null };
const wide = () => window.matchMedia('(min-width: 701px) and (min-height: 601px)').matches;
function kitToggle(el) { kitOpen[el.dataset.side] = el.open; }
function kitHTML(s, key) {
  const k = BY[s.id]; if (!k) return '';
  const open = kitOpen[key] ?? false;
  return `<details class="kitBox" data-side="${key}" ${open ? 'open' : ''} ontoggle="kitToggle(this)"><summary>Kit · skills, ${esc(k.np.name)}, ${esc(k.bond.name)}</summary>${kitBlock(k)}</details>`;
}
const fxBody = e => `${icon(e.icon || e.id)}${e.n !== undefined && e.n !== null ? `<b>${esc(e.n)}</b>` : ''}${e.t ? `<span class="fxT" title="turns / uses left">${esc(e.t)}</span>` : ''}`;
const sealsHTML = (n, max = 3, cd = 0) => `<div class="seals" title="Command Seals: ${n} left">${Array.from({ length: max }, (_, i) => i).map(i => `<span class="sealIco ${i < n ? '' : 'used'}">${icon('CS', 'fxImg')}</span>`).join('')}<span>Command Seals${cd > 0 && n > 0 ? ` · ready in ${cd}` : ''}</span></div>`;
// the servant's three skills with their cooldowns (tap one in the action bar to use it this turn)
const skillStrip = s => `<div class="skStrip">${s.skills.map(k => `<span class="skPip ${k.cd > 0 ? 'cd' : ''}" data-tip="${esc(`${k.name} · Cooldown ${k.maxCd}${k.cd > 0 ? ` · ready in ${k.cd}` : ' · ready'}: ${k.text}`)}" tabindex="0">${skillIco(k.icon, 'skImg')}${k.cd > 0 ? `<b class="skCd">${k.cd}</b>` : ''}</span>`).join('')}</div>`;
function sideHTML(s, player, mine) {
  const pct = 100 * s.hp / s.maxHp;
  const fx = s.effects.map(e => `<span class="fx ${e.debuff ? 'bad' : 'good'} fx-${e.id}" data-tip="${esc(e.tip)}" tabindex="0" role="button" aria-label="${esc(e.tip)}">${fxBody(e)}</span>`).join('');
  return `
    <div class="pname">${esc(player)}${mine ? ' (you)' : ''}</div>
    <div class="cname">${classIcon(s.cls, 'clsIco', BY[s.id] && BY[s.id].stars)}${esc(s.name)}</div>
    ${traitsHTML(BY[s.id])}
    <div class="who"><div class="pwrap ${s.np >= 100 ? 'npReady' : ''} ${s.effects.map(e => 'has-' + e.id).join(' ')}">${spr(s.art.img, 'portrait pimg', frame(s.id, 'base', 'battle'))}${s.effects.filter(e => ['burn', 'poison', 'curse', 'bleed'].includes(e.id)).map(e => `<div class="aura ${e.id}"></div>`).join('')}<div class="fxs">${fx}</div></div></div>
    <div class="statRow"><span>ATK <b>${s.atk}</b></span><span class="critTag" data-tip="Crit chance on your next win. It keeps banking until a crit lands, then resets." tabindex="0">${icon('crit')} Crit <b class="critnum">${s.crit}%</b></span></div>
    <div class="lbl hpLbl"><span>HP</span><span class="hpnum">${s.hp} / ${s.maxHp}</span></div>
    <div class="hp"><div class="ghost" style="width:${pct}%"></div><div class="fill ${pct <= 30 ? 'low' : pct <= 60 ? 'mid' : ''}" style="width:${pct}%"></div></div>
    <div class="lbl"><span>NP gauge</span></div>
    <div class="npRow ${s.np >= 100 ? 'full' : ''}"><div class="npBar"><div class="nfill" style="width:${s.np}%"></div></div><span class="npPct">${s.np}%</span></div>
    ${skillStrip(s)}
    ${sealsHTML(s.seals, s.maxSeals, s.sealCd)}
    ${kitHTML(s, mine ? 'me' : 'opp')}`;
}
function drawSides(st) { $('#meSide').innerHTML = sideHTML(st.me, st.names[st.seat], !st.spectating); $('#oppSide').innerHTML = sideHTML(st.opp, st.names[1 - st.seat], false); }
function floatNum(el, diff, slot = '', crit = false) {
  if (!diff) return; const host = el.querySelector('.pwrap'); if (!host) return;
  const f = document.createElement('div'); f.className = 'floatNum ' + (diff < 0 ? 'loss' : 'gain') + (slot ? ' ' + slot : '') + (crit && diff < 0 ? ' crit' : ''); f.textContent = (diff > 0 ? '+' : '−') + Math.abs(diff);
  host.appendChild(f); setTimeout(() => f.remove(), 1900);
}
function hpFloats(el, from, to, crit) {
  const net = to.hp - from.hp, dmg = to.dmgTurn || 0, heal = Math.max(to.healTurn || 0, net + Math.min(dmg, from.hp));
  if (dmg > 0 && heal > 0) { floatNum(el, -dmg, 'pairL', crit); floatNum(el, heal, 'pairR'); } else floatNum(el, net, '', crit);
}
// a crit lands: a big golden CRIT! bursts over the servant who took it
function critPop(el) {
  const host = el.querySelector('.pwrap'); if (!host) return;
  // sits on top of the page (not inside the portrait) so the card's edges never clip it
  const r = host.getBoundingClientRect(), c = document.createElement('div'); c.className = 'critPop'; c.textContent = 'CRIT!';
  c.style.left = (r.left + r.width / 2) + 'px'; c.style.top = (r.top + r.height * 0.06) + 'px';
  c.style.fontSize = Math.max(34, Math.min(64, r.width * 0.34)).toFixed(0) + 'px';
  document.body.appendChild(c); setTimeout(() => c.remove(), 1700);
}
function animateBars(el, from, to, crit) {
  if (crit) critPop(el);
  hpFloats(el, from, to, crit);
  const pct = 100 * to.hp / to.maxHp, fill = el.querySelector('.hp .fill'), ghost = el.querySelector('.hp .ghost');
  fill.className = `fill ${pct <= 30 ? 'low' : pct <= 60 ? 'mid' : ''}`; fill.style.width = pct + '%'; ghost.style.width = pct + '%';
  if (to.hp > from.hp) el.querySelector('.hp').classList.add('heal');
  el.querySelector('.hpnum').textContent = `${to.hp} / ${to.maxHp}`;
  const row = el.querySelector('.npRow');
  row.querySelector('.nfill').style.width = to.np + '%'; row.querySelector('.npPct').textContent = to.np + '%';
  row.classList.remove('gain'); void row.offsetWidth; if (to.np > from.np) row.classList.add('gain'); row.classList.toggle('full', to.np >= 100);
  el.querySelector('.pwrap').classList.toggle('npReady', to.np >= 100);
  el.querySelector('.critnum').textContent = `${to.crit}%`;
  el.querySelectorAll('.seals .sealIco').forEach((d, i) => d.classList.toggle('used', i >= to.seals));
}

// ---------- center stage ----------
function cardBack(el, locked, id) {
  const b = el.querySelector('.back'), k = BY[id];
  b.style.backgroundImage = k ? `url("${cardBackUrl(k.clsArt || k.cls, k.stars)}")` : '';
  b.innerHTML = locked ? '<span class="lk">LOCKED IN</span>' : ''; b.classList.toggle('locked', locked);
}
function cardFront(el, act, art, id, skills) {
  const f = el.querySelector('.front');
  f.className = `face front ${act.type}`;
  f.innerHTML = `${skills && skills.length ? `<div class="spTag skTag">${skills.map(k => skillIco(k.icon, 'skMini')).join('')}</div>` : ''}<div class="faceWrap">${spr(art.img, 'pimg', frame(id, 'base', 'face'))}</div><div class="t">${esc(act.title)}</div><div class="s">${esc(act.sub)}</div>`;
  fitFace(f);
}
// shrink a revealed card's name (and subtitle) until it fits inside the card on any screen
function fitFace(f) {
  const t = f.querySelector('.t'), s = f.querySelector('.s'), w = f.querySelector('.faceWrap'); if (!t) return;
  t.style.fontSize = s.style.fontSize = ''; t.style.overflowWrap = ''; if (w) w.style.width = w.style.height = '';
  let ts = parseFloat(getComputedStyle(t).fontSize), ss = parseFloat(getComputedStyle(s).fontSize), ws = w ? w.offsetWidth : 0;
  const wide = () => t.scrollWidth > t.clientWidth + 1 || s.scrollWidth > s.clientWidth + 1;
  const tall = () => [...f.children].reduce((h, c) => h + c.offsetHeight, 0) + 14 > f.clientHeight - 16;
  const step = (minT, minS) => { let moved = false;
    if (ts > minT) { t.style.fontSize = (ts -= 0.5) + 'px'; moved = true; }
    if (ss > minS) { s.style.fontSize = (ss -= 0.5) + 'px'; moved = true; } return moved; };
  // 1) shrink the text a little; 2) shrink the portrait circle; 3) smaller text; 4) let very long single words break
  for (let i = 0; i < 30 && (wide() || tall()) && step(11, 9); i++);
  for (let i = 0; i < 30 && tall() && w && ws > 34; i++) { ws -= 2; w.style.width = w.style.height = ws + 'px'; }
  for (let i = 0; i < 30 && (wide() || tall()) && step(9, 8); i++);
  if (wide()) t.style.overflowWrap = 'anywhere';
  for (let i = 0; i < 30 && tall() && w && ws > 22; i++) { ws -= 2; w.style.width = w.style.height = ws + 'px'; }
}
addEventListener('resize', () => document.querySelectorAll('.face.front').forEach(fitFace));
function resetStage(st) {
  $('#resultBanner').classList.add('hidden'); document.querySelector('.cards').classList.remove('ended');
  for (const k of ['me', 'opp']) { $(`#${k}Slot`).className = 'slot'; $(`#${k}Card`).classList.remove('flipped'); }
  cardBack($('#meCard'), !!st.waiting, st.me && st.me.id); cardBack($('#oppCard'), !!st.oppReady, st.opp && st.opp.id);
  $('#burst').className = ''; $('#burst').textContent = '';
}
function callout(a) { const c = document.createElement('div'); c.className = 'callout ' + a.side; c.textContent = a.text; $(a.side === 'me' ? '#meSide' : '#oppSide').appendChild(c); setTimeout(() => c.remove(), 2600); }
// the burst text shrinks to fit the stage: long Noble Phantasm names wrap onto two lines at most
function burst(txt, cls = '') {
  const b = $('#burst'), w = Math.min(document.querySelector('.cards').clientWidth * 0.9, 440);
  const longest = Math.max(...txt.split(' ').map(x => x.length)), n = txt.length;
  const size = Math.max(14, Math.min(32, w / (Math.max(longest, Math.ceil(n / 2)) * 0.82)));
  b.style.setProperty('--bs', size.toFixed(1) + 'px');
  b.textContent = txt; b.className = ''; void b.offsetWidth; b.className = 'go ' + cls;
}
function npFlash() { const f = $('#npFlash'); f.className = ''; void f.offsetWidth; f.className = 'go'; }

// ---------- controls & log ----------
function drawControls(st) {
  $('#turn').textContent = st.over ? 'BATTLE FINISH' : `TURN ${st.turn}`;
  const acts = st.over ? [] : st.actions;
  if (selTurn !== st.turn) { selSkills = new Set(); selTurn = st.turn; }
  for (const k of [...selSkills]) if (!st.me.skills[k] || !st.me.skills[k].ready) selSkills.delete(k);
  // an NP card that only exists with a skill (Circuit Connect) brings that skill along
  const shownActs = acts.filter(a => a.needsSkill === null || a.needsSkill === undefined || selSkills.has(a.needsSkill));
  const skillRow = st.over || st.spectating ? '' : `<div class="skillBar"><span class="skLbl">Skills <small>fire before the cards flip</small></span>${st.me.skills.map((k, j) => `<button class="skBtn ${selSkills.has(j) ? 'on' : ''}" data-sk="${j}" ${st.waiting || !k.ready ? 'disabled' : ''} title="${esc(`${k.name} · Cooldown ${k.maxCd}: ${k.text}`)}">${skillIco(k.icon, 'skImg')}<span class="skName">${esc(k.name)}</span><small>${k.ready ? (selSkills.has(j) ? 'Will use' : 'Ready') : k.cd > 0 ? `Ready in ${k.cd}` : 'Sealed'}</small></button>`).join('')}</div>
    <div class="skDesc">${[...selSkills].sort().map(j => `<div>${skillIco(st.me.skills[j].icon, 'skMini')}<b>${esc(st.me.skills[j].name)}</b>: ${esc(st.me.skills[j].text)}</div>`).join('') || '<div class="small">Tap skills to use them this turn, then pick your card.</div>'}</div>`;
  $('#actions').innerHTML = skillRow + '<div class="cardBtns">' + shownActs.map((a, i) => `<button class="${a.kind === 'basic' ? a.type : a.kind} ${a.blocked ? 'blocked' : ''}" data-i="${i}" ${st.waiting || a.blocked ? 'disabled' : ''}>
      <span class="btnTitle">${icon(a.kind === 'seal' ? 'CS' : a.kind === 'stunned' ? 'X' : a.type, 'btnIco')}${esc(a.title)}</span><small>${esc(a.blocked || (a.needsSkill !== null && a.needsSkill !== undefined ? `${a.sub} · uses ${st.me.skills[a.needsSkill].name}` : a.sub))}</small></button>`).join('') + '</div>';
  document.querySelectorAll('#actions .skBtn').forEach(b => b.onclick = () => { const j = +b.dataset.sk; if (selSkills.has(j)) selSkills.delete(j); else selSkills.add(j); drawControls(st); });
  document.querySelectorAll('#actions .cardBtns button').forEach(b => b.onclick = () => {
    const a = shownActs[+b.dataset.i]; if (a.blocked) return;
    const skills = new Set(selSkills); if (a.needsSkill !== null && a.needsSkill !== undefined) skills.add(a.needsSkill);
    socket.emit('act', { kind: a.kind, type: a.type, turn: st.turn, skills: [...skills] });
    document.querySelectorAll('#actions button').forEach(x => (x.disabled = true));
    cardBack($('#meCard'), true, st.me.id);
  });
  const spec = !!st.spectating, war = !!st.warFight;
  $('#actions').classList.toggle('hidden', spec);
  if (spec) $('#status').innerHTML = `<span class="specBadge">Spectating</span>` + esc(st.over ? (st.winner === -1 ? 'A draw.' : `${st.names[st.winner]} wins!`)
    : `${st.names[0]} vs ${st.names[1]}` + (st.waiting && st.oppReady ? '' : st.waiting ? ` · ${st.names[0]} locked in` : st.oppReady ? ` · ${st.names[1]} locked in` : ''));
  else $('#status').textContent = st.over ? (st.winner === -1 ? 'A draw.' : st.winner === st.seat ? 'Victory!' : 'Defeat.')
    : st.away && st.away[1 - st.seat] ? `${st.names[1 - st.seat]} disconnected — holding their spot for a few minutes…`
    : st.waiting ? 'Locked in — waiting for your opponent…' : st.oppReady ? 'Your opponent has locked in.' : 'Choose your action.';
  $('#after').classList.toggle('hidden', !st.over);
  $('#leaveBtn').classList.toggle('hidden', !!st.over && !spec && !war);
  $('#leaveBtn').textContent = war ? (spec ? '⟵ Back to the war' : '⟵ Leave the war') : spec || !st.cpu ? '⟵ Leave room' : '⟵ Leave match';
  $('#rematchBtn').classList.toggle('hidden', spec || war);
  $('#newBtn').classList.toggle('hidden', spec || war);
  $('#lobbyBtn').classList.toggle('hidden', spec || !!st.cpu || war);
  $('#warBackBtn').classList.toggle('hidden', !war);
  $('#homeBtn').textContent = st.cpu ? 'Leave' : 'Leave room';
  $('#homeBtn').classList.toggle('hidden', spec || war);
  const rb = $('#resultBanner'); rb.classList.toggle('hidden', !st.over);
  document.querySelector('.cards').classList.toggle('ended', !!st.over);
  if (st.over) {
    const n = i => { const f = i === st.seat ? st.me : st.opp; return st.me.name === st.opp.name ? `${st.names[i]}'s ${f.name}` : f.name; };
    rb.className = st.winner === -1 ? 'draw' : st.winner === st.seat || spec ? 'mine' : 'theirs';
    rb.querySelector('.rbTop').textContent = 'BATTLE FINISH';
    rb.querySelector('.rbWho').textContent = st.winner === -1 ? 'Draw' : `${n(st.winner)} wins!`;
  }
  $('#rematchBtn').textContent = st.rematch && st.rematch[st.seat] ? 'Waiting for rematch…' : 'Rematch';
}
const SKILL_LINE = /^★ [^!]+!$|NOBLE PHANTASM|Command Seal/;
const HL = /wins the exchange|CLASH|BATTLE FINISH|Invincible|critical/i;
function drawLog(st, upTo) {
  const entries = st.log.filter(e => e.turn <= upTo);
  if (entries.length === logTurnsShown) return;
  const fresh = entries.length > logTurnsShown;
  $('#log').innerHTML = entries.slice().reverse().map((e, idx) => `<div class="lturn ${idx === 0 && fresh ? 'new' : ''}"><h4>${e.turn ? `TURN ${e.turn}` : 'BATTLE START'}</h4>
    ${e.lines.map(l => `<div class="${l.startsWith('★ ') ? 'ann' : SKILL_LINE.test(l) ? 'skl-line' : HL.test(l) ? 'hl' : ''}">${esc(l)}</div>`).join('')}</div>`).join('');
  logTurnsShown = entries.length;
}

// ---------- turn reveal ----------
async function playReveal(st) {
  animating = true;
  const rv = st.reveal, prev = shown || st, b = rv.before;
  const meB = { ...prev.me, hp: b.hp[0], maxHp: b.maxHp[0], np: b.np[0], crit: b.crit[0], seals: b.seals[0], art: b.art[0] };
  const oppB = { ...prev.opp, hp: b.hp[1], maxHp: b.maxHp[1], np: b.np[1], crit: b.crit[1], seals: b.seals[1], art: b.art[1] };
  drawSides({ ...st, me: meB, opp: oppB });
  $('#turn').textContent = `TURN ${rv.turn}`;
  $('#actions').innerHTML = ''; $('#after').classList.add('hidden');
  $('#status').textContent = 'Reveal!';
  resetStage({ waiting: true, oppReady: true, me: prev.me, opp: prev.opp });
  cardFront($('#meCard'), rv.acts[0], b.art[0], prev.me.id, rv.skills[0]); cardFront($('#oppCard'), rv.acts[1], b.art[1], prev.opp.id, rv.skills[1]);
  await wait(350);
  $('#meCard').classList.add('flipped'); $('#oppCard').classList.add('flipped');
  await wait(750);
  if (rv.acts.some(a => a.type === 'CS')) { rv.acts.forEach((a, i) => { if (a.type === 'CS') $(i ? '#oppSide' : '#meSide').querySelector('.pwrap').classList.add('inv'); }); }
  if (rv.kind === 'win') {
    const w = rv.winner === 'me' ? '#meSlot' : '#oppSlot', l = rv.winner === 'me' ? '#oppSlot' : '#meSlot';
    $(w).classList.add('win'); $(l).classList.add('lose');
    const crit = (rv.announce || []).some(a => /^Critical!/.test(a.text));
    burst(crit ? 'CRITICAL!' : CARD[rv.acts[rv.winner === 'me' ? 0 : 1].type].toUpperCase() + '!', crit ? 'crit' : '');
  } else if (rv.kind === 'clash') { $('#meSlot').classList.add('clash'); $('#oppSlot').classList.add('clash'); burst('CLASH!'); }
  else if (rv.kind === 'whiff') burst('WHIFF');
  else if (rv.kind === 'np') { npFlash(); const np = rv.acts.filter(a => a.type === 'NP'); burst(np.length > 1 ? 'NOBLE PHANTASMS!' : np[0].title.toUpperCase() + '!', 'np'); }
  else if (rv.kind === 'seal') burst('INVINCIBLE!', 'seal');
  await wait(1100);
  for (const a of rv.announce || []) { if (/^Critical!/.test(a.text) && rv.kind === 'win') continue; callout(a); await wait(1200); }
  // which side took a critical hit (the announcement is made by the side that landed it)
  const critOn = side => (rv.announce || []).some(a => /^Critical!/.test(a.text) && a.side !== side);
  animateBars($('#meSide'), meB, st.me, critOn('me')); animateBars($('#oppSide'), oppB, st.opp, critOn('opp'));
  await wait(1400);
  drawLog(st, rv.turn); await wait(300);
  shown = st; animating = false;
  const next = queued; queued = null;
  if (next && next !== st) render(next); else settle(st);
}
function settle(st) {
  lastStats = st.over && st.stats ? st : null;
  $('#statsBtn').classList.toggle('hidden', !lastStats);
  drawSides(st);
  if (!st.over) resetStage(st);
  drawControls(st);
  drawLog(st, Infinity);
  // adaptive CPU: one step up after a win, one down after a loss
  if (st.over && st.cpu && !st.warFight && !st.spectating && reported !== st.log.length + ':' + st.turn) {
    reported = st.log.length + ':' + st.turn;
    if (st.winner === st.seat) setStrength(getStrength() + 0.1); else if (st.winner !== -1) setStrength(getStrength() - 0.1);
    socket.emit('cpuResult', { strength: getStrength() });
  }
}
function render(st) {
  show('battle');
  if (animating) { queued = st; return; }
  if (!shown && !lastAnimTurn && st.reveal) lastAnimTurn = st.reveal.turn;
  if (st.reveal && st.reveal.turn > lastAnimTurn) { lastAnimTurn = st.reveal.turn; playReveal(st); return; }
  shown = st; settle(st);
  if (!opened && st.turn === 1 && !st.reveal) { opened = true; burst('BATTLE START!', 'np'); }
}
socket.on('state', st => { if (!st.reveal && lastAnimTurn) resetBattle(); render(st); });

// ---------- battle report ----------
function renderStats(st) {
  const S = st.stats, me = st.spectating ? 0 : st.seat, op = 1 - me, P = S.players, sides = [st.me, st.opp], idx = [me, op], names = [st.names[me], st.names[op]];
  const pct = (a, b) => (b ? Math.round(100 * a / b) : 0) + '%';
  const exch = p => p.wins + p.losses + p.clashes + p.whiffs;
  const rows = [
    ['Hit damage dealt', p => p.dealt], ['Damage taken', p => p.hitTaken + p.otherTaken, null, true], ['HP healed', p => p.healed],
    ['Biggest hit', p => p.biggest, p => p.biggest ? `${p.biggestWith}, turn ${p.biggestTurn}` : ''],
    ['Exchanges won', p => p.wins, p => `${pct(p.wins, exch(p))} of turns`], ['Longest win streak', p => p.bestStreak], ['Critical hits', p => p.crits],
    ['Skills used', p => p.skills],
    ['Noble Phantasms', p => p.npUses, p => p.npDamage ? `${p.npDamage} damage` : ''], ['Command Seals used', p => p.seals],
  ];
  const statRows = rows.map(([label, f, sub, lowGood]) => {
    const a = f(P[me]), b = f(P[op]), m = Math.max(a, b, 1);
    const leads = (v, o) => lowGood ? v < o : v >= o && v > 0;
    const cell = (v, p, side) => `<div class="sv ${side}"><div class="sbar ${leads(v, side === 'l' ? b : a) ? 'lead' : ''}" style="width:${100 * v / m}%"></div><b>${v}</b>${sub && sub(p) ? `<small>${esc(sub(p))}</small>` : ''}</div>`;
    return `<div class="srow">${cell(a, P[me], 'l')}<div class="slabel">${label}</div>${cell(b, P[op], 'r')}</div>`;
  }).join('');
  const mix = p => { const t = p.acts.B + p.acts.A + p.acts.Q + p.npUses + p.seals || 1;
    const seg = (n, c, l) => n ? `<div class="mseg ${c}" style="flex:${n}" title="${l}: ${n}">${Math.round(100 * n / t) >= 12 ? c : ''}</div>` : '';
    return `<div class="mix">${seg(p.acts.B, 'B', 'Buster')}${seg(p.acts.A, 'A', 'Arts')}${seg(p.acts.Q, 'Q', 'Quick')}${seg(p.npUses, 'NP', 'Noble Phantasm')}${seg(p.seals, 'CS', 'Command Seal')}</div>
      <div class="mixLegend">Buster ${p.acts.B} · Arts ${p.acts.A} · Quick ${p.acts.Q} · NP ${p.npUses} · Seals ${p.seals}</div>`; };
  const T = S.timeline, W = 640, H = 200, pad = 30, maxHp = Math.max(sides[0].maxHp, sides[1].maxHp);
  const x = i => pad + (W - pad - 10) * i / Math.max(1, T.length - 1), y = v => 10 + (H - 40) * (1 - v / maxHp);
  const line = (k, cls) => `<polyline class="${cls}" points="${T.map((t, i) => `${x(i)},${y(t.hp[k])}`).join(' ')}"/>`;
  const grid = [0, .25, .5, .75, 1].map(f => Math.round(f * maxHp)).map(v => `<line x1="${pad}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="2" y="${y(v) + 4}" class="gt">${v}</text>`).join('');
  const ticks = T.filter((_, i) => i % Math.ceil(T.length / 10) === 0).map(t => `<text x="${x(t.turn)}" y="${H - 8}" class="gt" text-anchor="middle">${t.turn}</text>`).join('');
  const mech = (p, s, n) => { const u = Object.entries(p.unique || {}).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
    return `<div class="mech"><div class="mechHead">${face(s.id)}<div><div class="pname">${esc(n)}</div><b>${esc(s.name)}</b></div></div>${u.length ? u.map(([k, v]) => `<div class="mrow"><span>${esc(k)}</span><b>${v}</b></div>`).join('') : '<div class="small">No special mechanics came into play.</div>'}</div>`; };
  $('#statsBody').innerHTML = `
    <div class="shead ${st.winner === me ? 'win' : st.winner === -1 ? '' : 'lose'}"><h2>${st.winner === -1 ? 'Draw' : st.winner === me ? 'Victory!' : 'Defeat'}</h2><span>${S.turns} turns</span></div>
    <div class="sfighters">${[0, 1].map(i => `<div class="sf ${i ? 'r' : ''} ${st.winner === idx[i] ? 'won' : ''}">${face(sides[i].id)}<div><div class="pname">${esc(names[i])}</div><b>${esc(sides[i].name)}</b><div class="small">${sides[i].hp} / ${sides[i].maxHp} HP left</div></div></div>`).join('<div class="svs">VS</div>')}</div>
    <div class="stable">${statRows}</div>
    <h3 class="sh">HP over time</h3>
    <svg class="hpchart" viewBox="0 0 ${W} ${H}">${grid}${ticks}${line(me, 'l1')}${line(op, 'l2')}</svg>
    <div class="legend"><span class="k1"></span>${esc(names[0])} (${esc(sides[0].name)}) <span class="k2"></span>${esc(names[1])} (${esc(sides[1].name)})</div>
    <h3 class="sh">Servant mechanics</h3><div class="mechs">${[0, 1].map(i => mech(P[idx[i]], sides[i], names[i])).join('')}</div>
    <h3 class="sh">Action mix</h3><div class="mixes"><div><div class="small">${esc(names[0])}</div>${mix(P[me])}</div><div><div class="small">${esc(names[1])}</div>${mix(P[op])}</div></div>`;
}

// tooltips: hover on desktop, tap on touch screens
(() => {
  const pop = document.createElement('div'); pop.className = 'tipPop'; pop.hidden = true; document.body.appendChild(pop);
  let cur = null, timer = 0;
  const showTip = el => { cur = el; pop.textContent = el.dataset.tip; pop.hidden = false;
    const r = el.getBoundingClientRect(), w = Math.min(280, innerWidth - 16); pop.style.maxWidth = w + 'px';
    const pr = pop.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(innerWidth - pr.width - 8, r.left + r.width / 2 - pr.width / 2)) + 'px';
    pop.style.top = (r.top - pr.height - 8 >= 4 ? r.top - pr.height - 8 : r.bottom + 8) + scrollY + 'px';
    clearTimeout(timer); timer = setTimeout(hide, 4000); };
  const hide = () => { pop.hidden = true; cur = null; };
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el) showTip(el); });
  document.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el && !el.contains(e.relatedTarget)) hide(); });
  document.addEventListener('click', e => { const el = e.target.closest('[data-tip]'); if (el) { e.stopPropagation(); if (cur === el && !pop.hidden && matchMedia('(hover: none)').matches) hide(); else showTip(el); } else hide(); }, true);
  addEventListener('scroll', hide, { passive: true });
})();

// desktop: the action buttons live in the middle column, between the two servants
(() => {
  const mq = matchMedia('(min-width: 1000px) and (min-height: 560px)');
  const place = () => {
    const stage = document.querySelector('#battle .stage'), arena = document.querySelector('#battle .arena');
    const acts = $('#actions'), after = $('#after'); if (!stage || !arena) return;
    if (mq.matches) stage.append(acts, after); else { arena.after(acts); acts.after(after); }
  };
  place(); mq.addEventListener('change', place);
})();
