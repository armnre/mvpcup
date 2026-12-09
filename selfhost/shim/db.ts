// Self-host replacement for zitejs/db: each Zite table is a PostgreSQL table (id, data jsonb).
import pg from 'pg';
import { readFileSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

type Rec = Record<string, any> & { id: string };
const g = globalThis as any;
const pool: pg.Pool = g.__mvpPool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
const tname = (t: string) => 't_' + t.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
const AUTO_TIME: Record<string, string> = { teams: 'created', accounts: 'created', activityLog: 'at' };
const AUTONUM: Record<string, string> = { teams: 'trackingNumber' };

async function ensure(t: string) {
  g.__mvpReady ??= {};
  if (!g.__mvpReady[t]) g.__mvpReady[t] = (async () => {
    await pool.query(`CREATE TABLE IF NOT EXISTS ${tname(t)} (id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now())`);
    await seedOnce();
  })();
  return g.__mvpReady[t];
}

async function seedOnce() {
  g.__mvpSeed ??= (async () => {
    await pool.query(`CREATE TABLE IF NOT EXISTS _meta (k text PRIMARY KEY, v text)`);
    const done = await pool.query(`SELECT 1 FROM _meta WHERE k='seeded'`);
    if (done.rowCount) return;
    const file = new URL('../data/seed.json', import.meta.url);
    const p = existsSync(file) ? file : existsSync('data/seed.json') ? 'data/seed.json' : null;
    if (p) {
      const seed = JSON.parse(readFileSync(p, 'utf8')) as Record<string, Rec[]>;
      for (const [t, rows] of Object.entries(seed)) {
        await pool.query(`CREATE TABLE IF NOT EXISTS ${tname(t)} (id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now())`);
        for (const r of rows) { const { id, ...d } = r; await pool.query(`INSERT INTO ${tname(t)} (id, data) VALUES ($1,$2) ON CONFLICT (id) DO NOTHING`, [id, JSON.stringify(d)]); }
      }
    }
    await pool.query(`INSERT INTO _meta (k,v) VALUES ('seeded','1') ON CONFLICT DO NOTHING`);
  })();
  return g.__mvpSeed;
}

const clean = (o: Record<string, any>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
function where(filters: Record<string, any> | undefined, params: any[]) {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(filters ?? {})) {
    if (v === undefined) continue;
    params.push(k, String(v));
    const kp = `$${params.length - 1}`, vp = `$${params.length}`;
    parts.push(`((data->>${kp}) = ${vp} OR (jsonb_typeof(data->${kp}) = 'array' AND (data->${kp}) ? ${vp}))`);
  }
  return parts.length ? 'WHERE ' + parts.join(' AND ') : '';
}
const row = (r: { id: string; data: any }): Rec => ({ ...r.data, id: r.id });

function table(t: string) {
  const T = () => tname(t);
  const findAll = async (o: { filters?: any; sort?: { field: string; direction?: string }[]; limit?: number; offset?: number } = {}) => {
    await ensure(t);
    const params: any[] = [];
    const w = where(o.filters, params);
    const order = (o.sort ?? []).map(s => { params.push(s.field); const p = `$${params.length}`; const d = s.direction === 'desc' ? 'DESC' : 'ASC';
      return `CASE WHEN jsonb_typeof(data->${p})='number' THEN (data->>${p})::numeric END ${d} NULLS LAST, data->>${p} ${d} NULLS LAST`; });
    order.push('created_at ASC');
    const limit = Math.min(o.limit ?? 500, 2000), offset = o.offset ?? 0;
    const [res, cnt] = await Promise.all([
      pool.query(`SELECT id, data FROM ${T()} ${w} ORDER BY ${order.join(', ')} LIMIT ${limit} OFFSET ${offset}`, params),
      pool.query(`SELECT count(*)::int AS n FROM ${T()} ${w}`, params.slice(0, Object.keys(clean(o.filters ?? {})).length * 2)),
    ]);
    return { records: res.rows.map(row), total: cnt.rows[0].n, hasMore: offset + res.rowCount! < cnt.rows[0].n };
  };
  const findOne = async (o: { id?: string; filters?: any }) => {
    await ensure(t);
    if (o.id) { const r = await pool.query(`SELECT id, data FROM ${T()} WHERE id=$1`, [o.id]); return r.rows[0] ? row(r.rows[0]) : null; }
    return (await findAll({ filters: o.filters, limit: 1 })).records[0] ?? null;
  };
  const create = async ({ record }: { record: Record<string, any> }) => {
    await ensure(t);
    const d = clean(record);
    if (AUTO_TIME[t]) d[AUTO_TIME[t]] = new Date().toISOString();
    if (AUTONUM[t]) { const f = AUTONUM[t]; const r = await pool.query(`SELECT COALESCE(MAX((data->>'${f}')::int),0)+1 AS n FROM ${T()}`); d[f] = r.rows[0].n; }
    const id = randomUUID();
    await pool.query(`INSERT INTO ${T()} (id, data) VALUES ($1,$2)`, [id, JSON.stringify(d)]);
    return { ...d, id } as Rec;
  };
  const update = async ({ id, record }: { id: string; record: Record<string, any> }) => {
    await ensure(t);
    const patch = clean(record);
    const nulls = Object.keys(patch).filter(k => patch[k] === null);
    nulls.forEach(k => delete patch[k]);
    const r = await pool.query(`UPDATE ${T()} SET data = (data || $2::jsonb) - $3::text[] WHERE id=$1 RETURNING id, data`, [id, JSON.stringify(patch), nulls]);
    return r.rows[0] ? row(r.rows[0]) : null;
  };
  const del = async ({ id }: { id: string }) => { await ensure(t); await pool.query(`DELETE FROM ${T()} WHERE id=$1`, [id]); return { id }; };
  const bulkCreate = async ({ records, matchOn }: { records: Record<string, any>[]; matchOn?: string[] }) => {
    const out: Rec[] = [];
    for (const rec of records) {
      const hit = matchOn?.length ? await findOne({ filters: Object.fromEntries(matchOn.map(k => [k, rec[k]])) }) : null;
      out.push(hit ? (await update({ id: hit.id, record: rec }))! : await create({ record: rec }));
    }
    return { records: out };
  };
  return { findAll, findOne, create, update, delete: del, bulkCreate };
}

const cache: Record<string, ReturnType<typeof table>> = {};
export const zite: any = new Proxy({}, { get: (_, k: string) => (cache[k] ??= table(k)) });
