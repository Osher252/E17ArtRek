/* A stand-in for Supabase, for testing only. Runs the real schema.sql and seed.sql in an embedded Postgres,
   with the same roles, so the access rules are exercised. It covers only the calls this app makes. */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const ORGANISER = '00000000-0000-4000-8000-000000000001', STRANGER = '00000000-0000-4000-8000-000000000002';
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage;
  create table auth.users (id uuid primary key, email text); grant usage on schema auth, storage to anon, authenticated;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (bucket_id text, name text, primary key (bucket_id, name)); alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant all on storage.objects to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  insert into auth.users values ('${ORGANISER}', 'organiser@example.test'), ('${STRANGER}', 'stranger@example.test');`);
await db.exec(readFileSync('supabase/schema.sql', 'utf8'));
await db.exec(readFileSync('supabase/seed.sql', 'utf8'));
await db.exec(readFileSync('supabase/seed.sql', 'utf8'));
await db.exec(`insert into public.organisers select id from auth.users where email = 'organiser@example.test'`);

const files = new Map();
const EXP = 1893456000; // 2030, because the checks set the browser's clock forward
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const tokenFor = (uid) => `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc({ sub: uid, role: 'authenticated', exp: EXP })}.x`;
const uidOf = (req) => { try { return JSON.parse(Buffer.from((req.headers.authorization ?? '').split('.')[1], 'base64url')).sub ?? ''; } catch { return ''; } };
const as = (uid, f) => db.transaction(async (t) => { await t.query(`select set_config('test.uid', $1, true)`, [uid]); await t.exec(`set local role ${uid ? 'authenticated' : 'anon'}`); return f(t); });
const id = (s) => `"${s.replace(/[^a-z_]/g, '')}"`;
const val = (v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

createServer(async (req, res) => {
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*', 'content-type': type }); res.end(Buffer.isBuffer(body) ? body : body === undefined ? '' : JSON.stringify(body)); };
  if (req.method === 'OPTIONS') return send(200);
  const chunks = []; for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks);
  const u = new URL(req.url, 'http://x'); const uid = uidOf(req); const path = u.pathname;
  try {
    if (path === '/auth/v1/token') {
      const b = JSON.parse(raw); const who = { 'organiser@example.test': ORGANISER, 'stranger@example.test': STRANGER }[b.email];
      if (!who || b.password !== 'test-only') return send(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      return send(200, { access_token: tokenFor(who), token_type: 'bearer', expires_in: 90000000, expires_at: EXP, refresh_token: 'r', user: { id: who, email: b.email, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } });
    }
    if (path.startsWith('/auth/')) return send(204);
    if (path === '/storage/v1/object/move') {
      const b = JSON.parse(raw);
      const r = await as(uid, (t) => t.query(`update storage.objects set name = $2 where bucket_id = 'clips' and name = $1`, [b.sourceKey, b.destinationKey]));
      if (!r.affectedRows) return send(404, { message: 'Object not found' });
      files.set(b.destinationKey, files.get(b.sourceKey)); files.delete(b.sourceKey); return send(200, { message: 'ok' });
    }
    const obj = path.match(/^\/storage\/v1\/object\/(?:authenticated\/)?clips\/(.+)$/);
    if (obj) {
      const name = decodeURIComponent(obj[1]);
      if (req.method === 'POST') {
        await as(uid, (t) => t.query(`insert into storage.objects values ('clips', $1)`, [name]));
        const m = raw.toString('latin1').match(/Content-Type: (audio\/[^\r\n]+)\r\n\r\n([\s\S]*?)\r\n--/);
        files.set(name, { type: m?.[1] ?? 'audio/webm', body: m ? Buffer.from(m[2], 'latin1') : raw }); return send(200, { Key: name, Id: '1' });
      }
      const r = await as(uid, (t) => t.query(`select 1 from storage.objects where name = $1`, [name]));
      return r.rows.length ? send(200, files.get(name).body, files.get(name).type) : send(400, { message: 'Object not found' });
    }
    const table = path.match(/^\/rest\/v1\/([a-z]+)$/)?.[1]; if (!table) return send(404, {});
    if (req.method === 'GET') {
      const cols = u.searchParams.get('select') === '*' ? '*' : u.searchParams.get('select').split(',').map(id).join(',');
      const r = await as(uid, (t) => t.query(`select ${cols} from public.${id(table)} order by ${id(u.searchParams.get('order').split('.')[0])} limit ${+u.searchParams.get('limit') || 1000} offset ${+u.searchParams.get('offset') || 0}`));
      return send(200, r.rows);
    }
    const b = JSON.parse(raw.length ? raw : '{}'); const keys = Object.keys(b);
    if (req.method === 'POST') { await as(uid, (t) => t.query(`insert into public.${id(table)} (${keys.map(id)}) values (${keys.map((_, i) => `$${i + 1}`)})`, keys.map((k) => val(b[k])))); return send(201); }
    if (req.method === 'PATCH') { const r = await as(uid, (t) => t.query(`update public.${id(table)} set ${keys.map((k, i) => `${id(k)} = $${i + 2}`)} where id = $1 returning id`, [u.searchParams.get('id').slice(3), ...keys.map((k) => val(b[k]))])); return send(200, r.rows); }
    if (req.method === 'DELETE') { await as(uid, (t) => t.query(`delete from public.${id(table)}`)); return send(204); }
    send(405, {});
  } catch (e) { send(e.code === '42501' ? 403 : e.code === '23505' ? 409 : 400, { code: e.code, message: e.message }); }
}).listen(54329, () => console.log('stand-in ready'));
