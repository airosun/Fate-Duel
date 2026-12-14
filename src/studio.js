// Portrait Studio storage and API.
// Each servant's portrait framing (zoom + focus per place it appears) is saved as one document.
// Reading is public (every page needs it). Saving needs the studio key (STUDIO_KEY env var) in the x-studio-key header.
// With DATABASE_URL set, documents live in Postgres. Otherwise they're kept in memory (local dev).
'use strict';
const crypto = require('crypto');
const express = require('express');

function createStore(url) {
  if (!url) {
    const m = new Map();
    return { kind: 'memory', async init() {}, async all() { return [...m].map(([id, data]) => ({ id, data })); }, async set(id, data) { m.set(id, data); }, async del(id) { m.delete(id); } };
  }
  const { Pool } = require('pg');
  const local = /localhost|127\.0\.0\.1/.test(url);
  const pool = new Pool({ connectionString: url, ssl: local ? false : { rejectUnauthorized: true }, max: 3 });
  const q = (t, p) => pool.query(t, p);
  return {
    kind: 'postgres',
    async init() { await q('CREATE TABLE IF NOT EXISTS fd_portraits (id TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())'); },
    async all() { return (await q('SELECT id, data FROM fd_portraits')).rows; },
    async set(id, data) { await q('INSERT INTO fd_portraits (id, data) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET data = $2, updated_at = now()', [id, data]); },
    async del(id) { await q('DELETE FROM fd_portraits WHERE id = $1', [id]); },
  };
}

const CTX = ['card', 'confirm', 'battle', 'face'];
const num = (v, lo, hi) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v * 1000) / 1000)) : null);
// keep only well-formed framing values: { base|tf: { card|confirm|battle|face: { z, x, y } } }
function clean(doc) {
  const out = {};
  for (const v of ['base', 'tf']) {
    if (!doc || typeof doc[v] !== 'object' || !doc[v]) continue;
    for (const c of CTX) {
      const f = doc[v][c]; if (!f || typeof f !== 'object') continue;
      const z = num(f.z, 0.2, 8), x = num(f.x, -100, 100), y = num(f.y, -100, 100);
      if (z === null || x === null || y === null) continue;
      (out[v] = out[v] || {})[c] = { z, x, y };
    }
  }
  return out;
}

function mountStudio(app, ids, { databaseUrl = process.env.DATABASE_URL, key = process.env.STUDIO_KEY } = {}) {
  const store = createStore(databaseUrl);
  let initP = null;   // create the table on first use; retried if the database was unreachable
  const ready = () => (initP = initP || store.init().catch(e => { initP = null; console.error('portrait store', e.message); throw e; }));
  ready().catch(() => {});
  let cache = null;
  const state = async () => { if (cache) return cache; await ready(); const out = {}; for (const r of await store.all()) out[r.id] = r.data; return (cache = out); };
  const keyOk = req => { const k = req.get('x-studio-key'); return !!key && typeof k === 'string' && k.length === key.length && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(key)); };
  const guard = (req, res, next) => {
    if (!key) return res.status(503).json({ error: 'Saving is turned off: set STUDIO_KEY on the server.' });
    if (!keyOk(req)) return res.status(401).json({ error: 'Wrong studio key.' });
    next();
  };
  app.get('/api/portraits', async (req, res) => {
    try { res.set('Cache-Control', 'no-cache'); res.json(await state()); } catch (e) { res.status(500).json({ error: 'Could not load portraits.' }); }
  });
  app.get('/api/studio/check', guard, (req, res) => res.json({ ok: true, store: store.kind }));
  app.put('/api/portraits/:id', guard, express.json({ limit: '64kb' }), async (req, res) => {
    const id = req.params.id; if (!ids.has(id)) return res.status(400).json({ error: 'Unknown servant.' });
    const doc = clean(req.body);
    try { await ready(); if (Object.keys(doc).length) await store.set(id, doc); else await store.del(id); cache = null; res.json({ ok: true, saved: doc }); }
    catch (e) { console.error('portrait save', e.message); res.status(500).json({ error: 'Could not save.' }); }
  });
  return store;
}
module.exports = { mountStudio, clean, CTX };
