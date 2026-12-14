// Portrait Studio: frame every servant's portrait (zoom + focus) for each place it appears in the game.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let KITS = [], ART = {}, SAVED = {}, DRAFT = {}, cur = null, variant = 'base';

// where portraits appear; `v` = which variants use that place
const CTX = [
  { id: 'battle', name: 'Battle portrait', where: 'Side panels during a battle (yours and the mirrored opponent)', v: ['base', 'tf'],
    previews: [{ cls: 'pwrap desk', label: 'You · desktop', img: 'portrait' }, { cls: 'pwrap desk flip', label: 'Opponent · desktop', img: 'portrait' }, { cls: 'pwrap phone', label: 'Phone', img: 'portrait' }] },
  { id: 'face', name: 'Face icon', where: 'Reveal cards, battle report, Studio list', v: ['base', 'tf'], src: 'face',
    previews: [{ cls: 'faceWrap reveal', label: 'Reveal card' }, { cls: 'faceWrap report', label: 'Battle report' }] },
  { id: 'card', name: 'Select card', where: 'Servant select grid', v: ['base'], previews: [{ cls: 'sprite', label: 'Select grid' }] },
  { id: 'confirm', name: 'Confirm preview', where: 'Pick confirmation popup', v: ['base', 'tf'],
    previews: [{ cls: 'cbig', label: 'Base preview', only: 'base' }, { cls: 'csmall', label: 'Transformation preview', only: 'tf' }] },
];
// framing for the shinobi being edited: saved/draft value, or the default worked out from the sprite (frame.js)
const get = (doc, v, c, id = cur) => PF.get(doc, ART[id], v, c);
const isDef = (f, id, v, c) => { const d = PF.defaults(ART[id], v, c); return f.z === d.z && f.x === d.x && f.y === d.y; };
const same = (a, b, id = cur) => JSON.stringify(norm(a, id)) === JSON.stringify(norm(b, id));
// only places that differ from the default are stored
function norm(doc, id = cur) { const o = {}; for (const v of ['base', 'tf']) for (const c of ['card', 'confirm', 'battle', 'face']) { const f = ((doc || {})[v] || {})[c]; if (f && !isDef(f, id, v, c)) (o[v] = o[v] || {})[c] = { z: f.z, x: f.x, y: f.y }; } return o; }
const dirty = id => DRAFT[id] && !same(DRAFT[id], SAVED[id], id);
const framed = id => Object.keys(norm(SAVED[id], id)).length > 0;
const style = f => `--z:${f.z};--x:${f.x}%;--y:${f.y}%`;
const srcOf = (id, v) => PF.natural(ART[id], v).src;   // always the full, uncropped sprite

$('#key').value = localStorage.getItem('fd-studio-key') || '';
$('#key').addEventListener('change', checkKey); checkKey();
async function checkKey() {
  const k = $('#key').value.trim(); localStorage.setItem('fd-studio-key', k);
  const st = $('#keyState'); if (!k) { st.textContent = 'enter the password to save'; st.className = ''; return; }
  const r = await fetch('/api/studio/check', { headers: { 'x-studio-key': k } }).catch(() => null);
  st.textContent = r && r.ok ? '✓ password accepted' : '✗ wrong password'; st.className = r && r.ok ? 'ok' : 'bad';
}

Promise.all([fetch('/api/kits').then(r => r.json()), fetch('/api/portraits').then(r => r.json())]).then(([k, p]) => {
  KITS = k.kits; ART = k.art; SAVED = p || {};
  drawList();
  const want = location.hash.slice(1); if (want && ART[want]) pick(want);
});
$('#q').oninput = drawList;
function drawList() {
  const q = $('#q').value.toLowerCase();
  $('#list').innerHTML = KITS.filter(k => !q || k.name.toLowerCase().includes(q)).map(k => {
    const f = get(DRAFT[k.id] || SAVED[k.id], 'base', 'face', k.id);
    return `<div class="li ${cur === k.id ? 'on' : ''}" data-id="${k.id}"><div class="faceWrap"><img class="pimg" style="${style(f)}" src="art/${encodeURI(ART[k.id].front)}" alt=""></div>
      <span class="nm">${esc(k.name)}</span>${dirty(k.id) ? '<span class="mk dirty" title="Unsaved changes"></span>' : framed(k.id) ? '<span class="mk framed" title="Framed"></span>' : ''}</div>`;
  }).join('');
  document.querySelectorAll('.li').forEach(el => el.onclick = () => pick(el.dataset.id));
}
function pick(id) {
  cur = id; location.hash = id;
  if (!DRAFT[id]) DRAFT[id] = JSON.parse(JSON.stringify(SAVED[id] || {}));
  if (variant === 'tf' && !ART[id].tf) variant = 'base';
  drawList(); drawEditor();
}

function drawEditor() {
  const k = KITS.find(x => x.id === cur), hasTf = false, fc = {};
  const tfLabel = fc.kind === 'transformation' ? fc.name : 'Transformation';
  $('#editor').innerHTML = `
    <div class="edHead"><h2>${esc(k.name)}</h2>
      <div class="tabs"><button data-v="base" class="${variant === 'base' ? 'on' : ''}">Base</button>${hasTf ? `<button data-v="tf" class="${variant === 'tf' ? 'on' : ''}">${esc(tfLabel)}</button>` : ''}</div>
      <div class="saveRow"><span id="saveMsg">${dirty(cur) ? 'Unsaved changes' : framed(cur) ? 'Saved' : 'Using default framing'}</span>
        <button class="ghost" id="revertBtn" ${dirty(cur) ? '' : 'disabled'}>Revert</button><button class="primary" id="saveBtn" ${dirty(cur) ? '' : 'disabled'}>Save</button></div></div>
    <div class="tip">Drag a preview to move the focus, pinch or scroll on it to zoom, or use the sliders. Each place is framed separately${hasTf ? ', and the transformation has its own framing' : ''}. Ctrl/⌘+S saves.</div>
    <div class="ctxGrid">${CTX.filter(c => c.v.includes(variant)).map(ctxHTML).join('')}</div>`;
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { variant = b.dataset.v; drawEditor(); });
  $('#saveBtn').onclick = save; $('#revertBtn').onclick = () => { DRAFT[cur] = JSON.parse(JSON.stringify(SAVED[cur] || {})); drawList(); drawEditor(); };
  for (const c of CTX.filter(c => c.v.includes(variant))) wire(c);
}
function ctxHTML(c) {
  const f = get(DRAFT[cur], variant, c.id), src = srcOf(cur, variant);
  const changed = !same({ [variant]: { [c.id]: f } }, { [variant]: { [c.id]: get(SAVED[cur], variant, c.id) } });
  const pvs = c.previews.filter(p => !p.only || p.only === variant).map(p =>
    `<div class="pv"><div class="${p.cls}" data-ctx="${c.id}"><img class="${p.img || ''} pimg" style="${style(f)}" src="art/${encodeURI(src)}" alt=""></div><small>${p.label}</small></div>`).join('');
  return `<div class="ctx ${changed ? 'changed' : ''}" id="ctx-${c.id}"><h3>${c.name} <small>${c.where}</small></h3>
    <div class="previews">${pvs}</div>
    <div class="sliders">
      <span>Zoom</span><input type="range" min="0.2" max="8" step="0.01" value="${f.z}" data-k="z"><output>${f.z.toFixed(2)}×</output>
      <span>Left / right</span><input type="range" min="-100" max="100" step="0.5" value="${f.x}" data-k="x"><output>${f.x}%</output>
      <span>Up / down</span><input type="range" min="-100" max="100" step="0.5" value="${f.y}" data-k="y"><output>${f.y}%</output>
    </div>
    <div class="ctxBtns"><button class="ghost" data-act="reset">Reset to default</button>${variant === 'base' ? '' : '<button class="ghost" data-act="copyBase">Copy base framing</button>'}</div></div>`;
}
function setF(c, f) {
  f = { z: Math.round(Math.max(0.2, Math.min(8, f.z)) * 100) / 100, x: Math.round(Math.max(-100, Math.min(100, f.x)) * 2) / 2, y: Math.round(Math.max(-100, Math.min(100, f.y)) * 2) / 2 };
  const d = DRAFT[cur]; (d[variant] = d[variant] || {})[c] = f;
  const box = $('#ctx-' + c);
  box.querySelectorAll('img.pimg').forEach(i => i.setAttribute('style', style(f)));
  const [z, x, y] = box.querySelectorAll('input[type=range]'), outs = box.querySelectorAll('output');
  z.value = f.z; x.value = f.x; y.value = f.y; outs[0].textContent = f.z.toFixed(2) + '×'; outs[1].textContent = f.x + '%'; outs[2].textContent = f.y + '%';
  box.classList.toggle('changed', JSON.stringify(f) !== JSON.stringify(get(SAVED[cur], variant, c)));
  refreshSave();
}
function refreshSave() {
  const dz = dirty(cur);
  $('#saveBtn').disabled = !dz; $('#revertBtn').disabled = !dz; $('#saveMsg').textContent = dz ? 'Unsaved changes' : framed(cur) ? 'Saved' : 'Using default framing';
  const li = document.querySelector(`.li[data-id="${cur}"]`);
  if (li) { const m = li.querySelector('.mk'); if (m) m.remove(); if (dz) li.insertAdjacentHTML('beforeend', '<span class="mk dirty"></span>'); else if (framed(cur)) li.insertAdjacentHTML('beforeend', '<span class="mk framed"></span>'); }
}
function wire(c) {
  const box = $('#ctx-' + c.id);
  box.querySelectorAll('input[type=range]').forEach(r => r.oninput = () => { const f = get(DRAFT[cur], variant, c.id); f[r.dataset.k] = +r.value; setF(c.id, f); });
  box.querySelector('[data-act=reset]').onclick = () => setF(c.id, PF.defaults(ART[cur], variant, c.id));
  const cb = box.querySelector('[data-act=copyBase]'); if (cb) cb.onclick = () => setF(c.id, get(DRAFT[cur], 'base', c.id));
  // drag with one finger / the mouse to move the focus; pinch with two fingers (or a trackpad) to zoom
  box.querySelectorAll('.pv > div').forEach(el => {
    const flip = el.classList.contains('flip') ? -1 : 1, pts = new Map();
    let g = null;   // the gesture in progress: where it started and the framing at that moment
    const begin = () => {
      const p = [...pts.values()], f = get(DRAFT[cur], variant, c.id);
      g = { f, w: el.clientWidth, h: el.clientHeight, n: p.length,
        mx: p.reduce((a, q) => a + q.x, 0) / p.length, my: p.reduce((a, q) => a + q.y, 0) / p.length,
        d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1 : 1 };
    };
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); begin(); });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId) || !g) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const p = [...pts.values()];
      const mx = p.reduce((a, q) => a + q.x, 0) / p.length, my = p.reduce((a, q) => a + q.y, 0) / p.length;
      const z = p.length > 1 ? g.f.z * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / g.d : g.f.z;
      setF(c.id, { z, x: g.f.x + flip * 100 * (mx - g.mx) / g.w / g.f.z, y: g.f.y + 100 * (my - g.my) / g.h / g.f.z });
    });
    const end = e => { pts.delete(e.pointerId); if (pts.size) begin(); else g = null; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    // mouse wheel steps; trackpad pinch arrives as a wheel event with ctrlKey and small deltas, so scale smoothly
    el.addEventListener('wheel', e => { e.preventDefault(); const f = get(DRAFT[cur], variant, c.id);
      setF(c.id, { ...f, z: f.z * (e.ctrlKey ? Math.exp(-e.deltaY * 0.01) : e.deltaY < 0 ? 1.06 : 1 / 1.06) }); }, { passive: false });
  });
}
async function save() {
  const k = $('#key').value.trim(); if (!k) { alert('Enter the password first.'); $('#key').focus(); return; }
  const id = cur, body = norm(DRAFT[id], id);
  $('#saveMsg').textContent = 'Saving…';
  const r = await fetch('/api/portraits/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-studio-key': k }, body: JSON.stringify(body) }).catch(() => null);
  const d = r ? await r.json().catch(() => ({})) : {};
  if (!r || !r.ok) { $('#saveMsg').textContent = d.error || 'Save failed'; return; }
  SAVED[id] = body; DRAFT[id] = JSON.parse(JSON.stringify(SAVED[id]));
  if (id === cur) drawEditor(); drawList();
}
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (cur && dirty(cur)) save(); } });
window.addEventListener('beforeunload', e => { if (Object.keys(DRAFT).some(dirty)) { e.preventDefault(); e.returnValue = ''; } });
// iOS Safari: stop a pinch on a preview from zooming the whole page
document.addEventListener('gesturestart', e => { if (e.target.closest && e.target.closest('.pv')) e.preventDefault(); }, { passive: false });
