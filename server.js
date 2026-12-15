// Fate/Duel server: serves the client and runs every battle (duels and Holy Grail Wars) on the shared engine.
'use strict';
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const E = require('./src/engine');
const AI = require('./src/ai');
const GW = require('./src/grailwar');
const { SERVANTS, BY_ID, PUBLIC: KITS, CP, TRAIT_TIPS } = require('./src/kits');
const ART = require('./data/art.json');
const { view, actLabel, snapshot } = require('./src/view');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, 'public')));
app.get('/api/kits', (_, res) => res.json({ kits: KITS, art: ART, rules: E.RULES, warClasses: GW.WAR_CLASSES, traitTips: TRAIT_TIPS }));
const studioStore = require('./src/studio').mountStudio(app, new Set(KITS.map(k => k.id)));
if (studioStore.kind === 'memory' && process.env.NODE_ENV === 'production') console.warn('DATABASE_URL is not set: portrait framing is kept in memory and lost on restart.');
app.get('/studio', (_, res) => res.sendFile(path.join(__dirname, 'public', 'studio.html')));
app.get('/dex', (_, res) => res.sendFile(path.join(__dirname, 'public', 'dex.html')));

const rooms = new Map();
const MAX_MEMBERS = 7;
const WAR_CPU = 0.6;   // CPU strength inside a Holy Grail War
const newStats = () => ({ dealt: 0, hitTaken: 0, otherTaken: 0, healed: 0, biggest: 0, biggestWith: '', biggestTurn: 0, npDamage: 0,
  wins: 0, losses: 0, clashes: 0, whiffs: 0, acts: { B: 0, A: 0, Q: 0 }, spUses: 0, spWins: 0, npUses: 0, seals: 0, crits: 0,
  manaGained: 0, manaSpent: 0, streak: 0, bestStreak: 0 });
const code = () => { let c; do c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[(Math.random() * 24) | 0]).join(''); while (rooms.has(c)); return c; };
const randomPick = (cls) => { const pool = cls ? SERVANTS.filter(s => s.cls === cls) : SERVANTS; return pool[(Math.random() * pool.length) | 0].id; };
const clamp01 = x => Math.max(0, Math.min(1, Number(x) || 0));

// ---------- battles (one per duel; several at once in a war) ----------
function newBattle(seats, picks, opts = {}) {
  const b = { id: opts.id || 'duel', seats, picks, game: E.newGame(BY_ID[picks[0]], BY_ID[picks[1]], (Math.random() * 2 ** 31) | 0, { hands: opts.hands }),
    pending: [null, null], reveal: null, log: [], rematch: [false, false], strength: opts.strength || [1, 1], war: !!opts.war, final: !!opts.final };
  b.game.stats = [newStats(), newStats()];
  b.timeline = [{ turn: 0, hp: b.game.p.map(p => p.hp) }];
  const names = seats.map(s => s.name);
  b.log = [{ turn: 0, lines: [`The battle begins! ${who(b.game, names, 0)} vs ${who(b.game, names, 1)}`] }];
  b.game.p.forEach((p, i) => { if (p.pv.hands && p.mem.hand) b.log[0].lines.push(`${who(b.game, names, i)} raises the ${p.mem.hand === 'left' ? 'Left Hand: Xanadu Matrix (removing buffs powers up his next win)' : 'Right Hand: Evil Eater (removing buffs charges his NP)'}.`); });
  autoStun(b);
  return b;
}
const who = (g, names, i) => E.nameOf(g.p[0]) === E.nameOf(g.p[1]) ? `${names[i]}'s ${E.nameOf(g.p[i])}` : E.nameOf(g.p[i]);
// a stunned player has only one "action": against a human it's chosen for them. Against a CPU the human
// presses it themselves, because only a human's move makes the server resolve the turn (otherwise it would stall).
function autoStun(b) { for (let i = 0; i < 2; i++) if (!b.pending[i] && !b.game.over && !b.seats[1 - i].cpu && E.stunned(b.game.p[i], b.game.T)) b.pending[i] = { kind: 'stunned', type: 'X' }; }
function cpuMoves(b) {
  const g = b.game;
  if (g.over) return;
  const cpu = [0, 1].filter(i => b.seats[i].cpu && !b.pending[i]);
  if (!cpu.length) return;
  const acts = AI.chooseActions(g, b.strength, 2);
  for (const i of cpu) b.pending[i] = acts[i];
}
function resolveBattle(b) {
  const g = b.game;
  cpuMoves(b);
  if (!b.pending[0] || !b.pending[1]) return false;
  const acts = b.pending.map(a => ({ kind: a.kind, type: a.type }));
  const turn = g.T, names = b.seats.map(s => s.name);
  const before = snapshot(g);
  const labels = acts.map((a, i) => actLabel(g, i, a));
  g.events = []; g.announce = [];
  labels.forEach((l, i) => g.events.push(`${who(g, names, i)} chose ${l.title} (${l.sub}).`));
  const out = E.resolve(g, acts);
  acts.forEach((a, i) => {
    const st = g.stats[i];
    if (a.kind === 'basic') st.acts[a.type]++;
    if (a.kind === 'sp') { st.spUses++; if (out.winner === i) st.spWins++; }
    if (out.kind === 'win') { if (out.winner === i) { st.wins++; st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak); } else { st.losses++; st.streak = 0; } }
    else { st.streak = 0; if (out.kind === 'clash') st.clashes++; if (out.kind === 'whiff') st.whiffs++; }
  });
  b.timeline.push({ turn, hp: g.p.map(p => Math.max(0, p.hp)) });
  for (let i = 0; i < 2; i++) {
    const p = g.p[i], dh = Math.max(0, p.hp) - before.hp[i];
    g.events.push(`${E.nameOf(p)}: ${Math.max(0, p.hp)}/${p.maxHp} HP (${dh >= 0 ? '+' : ''}${dh}), NP ${p.np}%, Mana ${p.mana}/${p.maxMana}, crit ${p.crit}%.`);
  }
  if (g.over) g.events.push(g.winner === -1 ? 'BATTLE FINISH! It\'s a draw.' : `BATTLE FINISH! ${who(g, names, g.winner)} wins!`);
  b.reveal = { turn, kind: out.kind, winner: out.winner, acts: labels, before, events: g.events, announce: g.announce };
  b.log.push({ turn, lines: g.events });
  g.events = null; g.announce = null;
  b.pending = [null, null];
  autoStun(b);
  return true;
}
function battleMsg(b, seat, r, extra = {}) {
  const spec = seat < 0, v = view(b.game, spec ? 0 : seat, b.pending, b.reveal);
  if (spec) v.actions = [];
  return { ...v, spectating: spec, log: b.log.slice(-300), names: b.seats.map(x => x.name), code: r.code, cpu: r.cpu, war: b.war,
    watching: Math.max(0, r.members.filter(m => !b.seats.includes(m)).length), away: b.seats.map(x => !!x.away), rematch: b.rematch,
    stats: b.game.over ? { players: b.game.stats, timeline: b.timeline, turns: b.game.T - 1 } : null, ...extra };
}

// ---------- rooms ----------
function newRoom(cpu, m) {
  const r = { code: code(), cpu, members: [m], hostPid: m.pid, phase: cpu ? 'select' : 'lobby', seats: cpu ? [m, { cpu: true, name: 'CPU' }] : [null, null],
    picks: [null, null], random: [false, false], hands: [null, null], battle: null, war: null, fights: {} };
  rooms.set(r.code, r);
  return r;
}
const sockOf = m => m && !m.cpu && m.id && io.sockets.sockets.get(m.id);
function resetPicks(r) { r.battle = null; r.picks = [null, null]; r.random = [false, false]; r.hands = [null, null]; }
function roomMsg(r, me) {
  return { code: r.code, phase: r.phase, host: me.pid === r.hostPid,
    members: r.members.map(m => ({ name: m.name, away: !!m.away, host: m.pid === r.hostPid, me: m === me, seat: r.seats.indexOf(m) })),
    players: r.seats.map((s, k) => s && { name: s.name, picked: !!r.picks[k] }) };
}
function selectMsg(r, i) {
  return { code: r.code, cpu: r.cpu, watching: Math.max(0, r.members.length - 2), players: r.seats.map((s, k) => s && { name: s.name, picked: !!r.picks[k], away: !!s.away }),
    myPick: r.random[i] ? 'random' : r.picks[i] };
}
function push(r) {
  if (r.phase === 'war') return pushWar(r);
  for (const m of r.members) {
    const sock = sockOf(m); if (!sock) continue;
    const i = r.seats.indexOf(m);
    if (r.phase === 'lobby' || (r.phase === 'select' && i < 0)) { sock.emit('room', roomMsg(r, m)); continue; }
    if (r.phase === 'select') { sock.emit('lobby', selectMsg(r, i)); continue; }
    sock.emit('state', battleMsg(r.battle, i, r));
  }
}
function notifyAll(r, text, except) { for (const m of r.members) { const s = m !== except && sockOf(m); if (s) s.emit('notice', text); } }
function toLobby(r) {
  const g = r.battle && r.battle.game;
  if (g && g.over && !r.cpu) {
    const loser = r.seats[g.winner === 0 ? 1 : g.winner === 1 ? 0 : 1];
    const k = r.members.indexOf(loser); if (k >= 0) { r.members.splice(k, 1); r.members.push(loser); }
  }
  r.phase = 'lobby'; r.seats = [null, null]; r.war = null; r.fights = {}; resetPicks(r);
}
function start(r) {
  r.random.forEach((rnd, i) => { if (rnd && r.battle) { r.picks[i] = randomPick(); r.hands[i] = null; } });   // a rematch re-rolls Random
  r.battle = newBattle(r.seats, r.picks, { strength: [1, r.cpu ? r.strength : 1], hands: r.hands });
  r.phase = 'battle';
  push(r);
}

// ---------- Holy Grail War ----------
const warId = m => m.pid;
function startWar(r, humans) {
  r.war = GW.createWar(humans.map(m => ({ id: warId(m), name: m.name })));
  r.fights = {}; r.phase = 'war';
  for (const m of r.members) m.watch = null;
  warAdvance(r);
}
const memberOf = (r, id) => r.members.find(m => warId(m) === id);
// whenever the war has new fights, set up a battle for each one; CPU-only fights are played out at once
function warAdvance(r) {
  const w = r.war;
  if (!w || (w.stage !== 'round' && w.stage !== 'final')) return;
  for (const f of w.fights) {
    if (f.result !== undefined || r.fights[f.id]) continue;
    const A = GW.master(w, f.a), B2 = GW.master(w, f.b);
    const seat = M => (M.cpu ? { cpu: true, name: M.name } : memberOf(r, M.id) || { cpu: true, name: M.name });
    const seats = [seat(A), seat(B2)];
    const b = newBattle(seats, [A.servant, B2.servant], { id: f.id, war: true, final: f.final, strength: [WAR_CPU, WAR_CPU], hands: [A.hand, B2.hand] });
    b.masters = [A.id, B2.id];
    r.fights[f.id] = b;
    if (seats.every(s => s.cpu)) { while (!b.game.over) { b.pending = [null, null]; resolveBattle(b); } b.reveal = null; finishFight(r, b); }
  }
}
function finishFight(r, b) {
  if (b.recorded) return; b.recorded = true;
  const g = b.game, w = r.war;
  const winner = g.winner === -1 ? null : b.masters[g.winner];
  GW.recordResult(w, b.id, winner);
}
function liveFightOf(r, m) { return Object.values(r.fights).find(b => !b.done && b.seats.includes(m)); }
function warMsg(r, m) {
  const w = r.war, me = warId(m);
  const fights = w.fights.map(f => {
    const b = r.fights[f.id], A = GW.master(w, f.a), B2 = GW.master(w, f.b);
    return { id: f.id, final: f.final, a: f.a, b: f.b, result: f.result, live: !!b && !b.game.over,
      hp: b ? b.game.p.map(p => Math.max(0, p.hp)) : null, maxHp: b ? b.game.p.map(p => p.maxHp) : null, turn: b ? b.game.T : 0,
      humans: [A, B2].filter(x => !x.cpu).length };
  });
  return { code: r.code, cpu: r.cpu, host: m.pid === r.hostPid, me, stage: w.stage, round: w.round, drafter: GW.currentDrafter(w),
    taken: GW.takenClasses(w), sitter: w.sitter, winner: w.winner, fights, watch: m.watch || null,
    masters: w.masters.map(x => ({ id: x.id, name: x.name, cpu: x.cpu, cls: x.cls, servant: w.stage === 'servants' && x.id !== me ? (x.servant ? '?' : null) : x.servant,
      hp: x.hp, losses: x.losses, out: x.out, place: x.place, record: x.record })),
    log: w.log.slice(-40) };
}
function pushWar(r) {
  for (const m of r.members) {
    const sock = sockOf(m); if (!sock) continue;
    const fight = liveFightOf(r, m) || (m.watch && r.fights[m.watch] && !r.fights[m.watch].done ? r.fights[m.watch] : null);
    if (fight) sock.emit('state', battleMsg(fight, fight.seats.indexOf(m), r, { warFight: fight.id, final: fight.final }));
    else sock.emit('war', warMsg(r, m));
  }
}

// ---------- connections ----------
const GRACE_CPU = 30 * 60e3, GRACE_PVP = 5 * 60e3;
function roomOfPid(pid) { if (!pid) return null; for (const r of rooms.values()) if (r.members.some(m => m.pid === pid)) return r; return null; }
function dropMember(r, m) {
  if (m.timer) clearTimeout(m.timer);
  const k = r.members.indexOf(m); if (k < 0) return;
  r.members.splice(k, 1);
  if (!r.members.length || r.cpu) { rooms.delete(r.code); return; }
  if (r.hostPid === m.pid) r.hostPid = r.members[0].pid;
  if (r.phase === 'war') {
    // a CPU takes over their master; a battle they were in is played out by the CPU
    GW.cpuTakeover(r.war, warId(m));
    for (const b of Object.values(r.fights)) {
      const i = b.seats.indexOf(m); if (i < 0) continue;
      b.seats[i] = { cpu: true, name: m.name };
      if (b.game.over) continue;
      b.pending[i] = null;
      if (b.seats.every(s => s.cpu)) { while (!b.game.over) resolveBattle(b); finishFight(r, b); b.done = true; }
      else if (resolveBattle(b) && b.game.over) finishFight(r, b);
    }
    warAdvance(r);
    notifyAll(r, `${m.name} left the war. A CPU takes over their master.`);
    return push(r);
  }
  const seat = r.seats.indexOf(m);
  if (seat >= 0) {
    const live = r.phase === 'battle' && r.battle && !r.battle.game.over;
    r.phase = 'lobby'; r.seats = [null, null]; resetPicks(r);
    notifyAll(r, live ? `${m.name} left the match. Back to the lobby.` : `${m.name} left the room. Back to the lobby.`);
  } else notifyAll(r, `${m.name} left the room.`);
  push(r);
}

io.on('connection', sock => {
  const pid = String((sock.handshake.auth && sock.handshake.auth.pid) || '').slice(0, 64) || null;
  let room = roomOfPid(pid);
  if (room) { const m = room.members.find(x => x.pid === pid); if (m.timer) { clearTimeout(m.timer); m.timer = null; } m.id = sock.id; m.away = false; push(room); }
  else sock.emit('noRoom');
  const me = () => room && room.members.find(x => x.id === sock.id);
  const seat = () => { const m = me(); return m ? room.seats.indexOf(m) : -1; };
  const leave = () => { if (!room) return; const r = room, m = me(); room = null; if (m) dropMember(r, m); };
  const away = () => {
    const m = me(); if (!m) return;
    const r = room; m.away = true; m.id = null;
    m.timer = setTimeout(() => { if (m.away && r.members.includes(m)) dropMember(r, m); }, r.cpu ? GRACE_CPU : GRACE_PVP);
    push(r);
  };
  const nm = (n, d) => String(n || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16) || d;
  sock.on('cpu', ({ name, strength }) => { leave(); room = newRoom(true, { id: sock.id, pid, name: nm(name, 'Master') }); room.strength = clamp01(strength ?? 0.5); push(room); });
  sock.on('cpuWar', ({ name }) => { leave(); room = newRoom(true, { id: sock.id, pid, name: nm(name, 'Master') }); startWar(room, [room.members[0]]); push(room); });
  sock.on('create', ({ name }) => { leave(); room = newRoom(false, { id: sock.id, pid, name: nm(name, 'Master') }); push(room); });
  sock.on('join', ({ name, code: c }) => {
    const r = rooms.get(String(c || '').toUpperCase().trim());
    if (!r || r.cpu) return sock.emit('err', 'Room not found.');
    if (r === room) return push(r);
    if (r.members.length >= MAX_MEMBERS) return sock.emit('err', `That room is full (${MAX_MEMBERS} people max).`);
    leave(); room = r;
    const m = { id: sock.id, pid, name: nm(name, `Master ${r.members.length + 1}`) };
    r.members.push(m);
    if (r.phase === 'war') { m.watch = null; notifyAll(r, `${m.name} joined to watch the war.`, m); }
    else notifyAll(r, `${m.name} joined the room.`, m);
    push(r);
  });
  sock.on('begin', () => {
    const m = me(); if (!m || room.cpu || room.phase !== 'lobby' || m.pid !== room.hostPid) return;
    if (room.members.length < 2) return sock.emit('err', 'You need at least 2 people in the room.');
    room.seats = [room.members[0], room.members[1]]; resetPicks(room); room.phase = 'select';
    push(room);
  });
  sock.on('beginWar', () => {
    const m = me(); if (!m || room.cpu || room.phase !== 'lobby' || m.pid !== room.hostPid) return;
    startWar(room, room.members); push(room);
  });
  // the client rolls Random itself and shows the servant before confirming, so the pick arrives with an id
  sock.on('pick', ({ id, random, hand }) => {
    if (!room || room.phase !== 'select') return;
    const i = seat(); if (i < 0) return;
    if (!BY_ID[id]) { if (!random) return sock.emit('err', 'Unknown servant.'); id = randomPick(); }
    room.picks[i] = id; room.random[i] = !!random; room.hands[i] = hand === 'left' || hand === 'right' ? hand : null;
    if (room.cpu) room.picks[1] = randomPick();
    if (room.picks.every(Boolean)) start(room); else push(room);
  });
  sock.on('act', a => {
    if (!room || !a) return;
    const m = me(); if (!m) return;
    const b = room.phase === 'war' ? liveFightOf(room, m) : room.battle;
    if (!b || b.game.over) return;
    const i = b.seats.indexOf(m); if (i < 0 || b.pending[i]) return;
    if (a.turn !== b.game.T) return;
    const want = { kind: a.kind, type: a.type };
    const legal = E.legalActions(b.game, i).find(l => E.sameAct(l, want));
    if (!legal) return sock.emit('err', 'You can’t do that this turn.');
    b.pending[i] = legal;
    resolveBattle(b);
    if (room.phase === 'war' && b.game.over) finishFight(room, b);
    push(room);
  });
  sock.on('rematch', () => {
    if (!room || room.phase !== 'battle' || !room.battle.game.over) return;
    const i = seat(); if (i < 0) return;
    room.battle.rematch[i] = true; if (room.cpu) room.battle.rematch[1] = true;
    if (room.battle.rematch.every(Boolean)) start(room); else push(room);
  });
  sock.on('cpuResult', ({ strength }) => { if (room && room.cpu) room.strength = clamp01(strength); });
  sock.on('newServant', () => { if (!room || room.phase !== 'battle' || seat() < 0) return; resetPicks(room); room.phase = 'select'; push(room); });
  sock.on('toLobby', () => { if (!room || room.cpu || seat() < 0 || (room.battle && !room.battle.game.over)) return; toLobby(room); push(room); });
  // ---- war ----
  const war = () => room && room.phase === 'war' && room.war;
  const warTry = fn => { try { fn(); } catch (e) { if (e instanceof GW.WarError) sock.emit('err', e.message); else throw e; } };
  sock.on('warDraft', ({ cls }) => { const m = me(); if (!m || !war()) return; warTry(() => GW.draftClass(room.war, warId(m), cls)); warAdvance(room); push(room); });
  sock.on('warPick', ({ id, random, hand }) => {
    const m = me(); if (!m || !war()) return; const M = GW.master(room.war, warId(m)); if (!M) return;
    M.hand = hand === 'left' || hand === 'right' ? hand : null;
    warTry(() => GW.pickServant(room.war, warId(m), BY_ID[id] && BY_ID[id].cls === M.cls ? id : random ? randomPick(M.cls) : id)); warAdvance(room); push(room);
  });
  sock.on('warWatch', ({ id }) => { const m = me(); if (!m || !war()) return; m.watch = id && room.fights[id] && !room.fights[id].game.over ? id : null; push(room); });
  sock.on('warDone', () => {   // back to the war board after a battle
    const m = me(); if (!m || !war()) return;
    for (const b of Object.values(room.fights)) if (b.seats.includes(m) && b.game.over) { b.seenBy = b.seenBy || new Set(); b.seenBy.add(m.pid); if (b.seats.every(s => s.cpu || b.seenBy.has(s.pid))) b.done = true; }
    if (m.watch && room.fights[m.watch] && room.fights[m.watch].game.over) m.watch = null;
    push(room);
  });
  sock.on('warNext', () => {
    const m = me(); if (!m || !war() || room.war.stage !== 'results') return;
    if (m.pid !== room.hostPid) return sock.emit('err', 'The host starts the next round.');
    for (const b of Object.values(room.fights)) b.done = true;
    room.fights = {}; for (const x of room.members) x.watch = null;
    warTry(() => GW.nextRound(room.war)); warAdvance(room); push(room);
  });
  sock.on('warEnd', () => { const m = me(); if (!m || !war() || room.war.stage !== 'over') return; if (room.cpu) { leave(); sock.emit('noRoom'); return; } if (m.pid !== room.hostPid) return; toLobby(room); push(room); });
  sock.on('leave', leave);
  sock.on('disconnect', away);
});

const PORT = process.env.PORT || 3000;
if (require.main === module) server.listen(PORT, () => console.log(`Fate/Duel listening on ${PORT}`));
module.exports = { app, server, rooms };
