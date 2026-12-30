/**
 * Supabase de mentira para pruebas: mismas rutas, mismo esquema y mismos permisos, en memoria.
 * Uso: node tests/servidor.mjs <carpeta compilada> [puerto]. No imita los avisos en directo.
 */
import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { join, extname, normalize } from 'node:path'
import { randomUUID as uuid } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { prepare } from './local.mjs'
const [, , dir, port = '5399'] = process.argv, db = new PGlite(), pass = new Map(), files = new Map()
await prepare(db)
const out = await db.exec(readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8')), code = Object.values(out.at(-1).rows[0])[0]
if (process.env.SIN_CARA) await db.exec('alter table public.members drop column avatar') // como la base de datos antes de fotos-perfil.sql
const id = c => '"' + c.replaceAll('"', '') + '"', b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
const uidOf = r => { try { return JSON.parse(Buffer.from((r.headers.authorization ?? '').split(' ')[1].split('.')[1], 'base64url')).sub ?? '' } catch { return '' } }
const as = (uid, sql, p) => db.transaction(async t => { await t.exec(`set local role ${uid ? 'authenticated' : 'anon'}; select set_config('test.uid','${uid}',true)`); return (await t.query(sql, p)).rows })
const session = u => ({ access_token: [b64({ alg: 'HS256', typ: 'JWT' }), b64({ sub: u.id, exp: Math.floor(Date.now() / 1000) + 3600 }), 'x'].join('.'), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: uuid(), user: u })
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
async function api(req, u, raw) {
  const p = u.pathname, uid = uidOf(req), body = () => JSON.parse(raw.toString() || '{}')
  if (p === '/auth/v1/signup') {
    const b = body(), user = { id: uuid(), email: b.email, aud: 'authenticated', app_metadata: {}, user_metadata: b.data ?? {}, created_at: new Date().toISOString() }
    if (pass.has(b.email)) return [422, { code: 'user_already_exists', error_code: 'user_already_exists', message: 'ya existe' }]
    try { await db.query('insert into auth.users(id, raw_user_meta_data) values ($1,$2)', [user.id, b.data ?? {}]) } catch { return [500, { code: 'unexpected_failure', error_code: 'unexpected_failure', message: 'Database error saving new user' }] }
    pass.set(b.email, { user, password: b.password }); return [200, session(user)]
  }
  if (p === '/auth/v1/token') {
    const b = body(), a = pass.get(b.email), ok = a && a.password === b.password && (await db.query('select 1 from auth.users where id=$1', [a.user.id])).rows.length
    return ok ? [200, session(a.user)] : [400, { code: 'invalid_credentials', error_code: 'invalid_credentials', message: 'no' }]
  }
  if (p === '/auth/v1/user') { const a = [...pass.values()].find(x => x.user.id === uid); if (req.method === 'PUT') a.password = body().password; return [200, a.user] }
  if (p === '/auth/v1/logout') return [204, null]
  if (p.startsWith('/rest/v1/rpc/')) { const b = body(), k = Object.keys(b); return [200, (await as(uid, `select to_json(public.${id(p.slice(13))}(${k.map((c, i) => `${id(c)} => $${i + 1}`)})) r`, Object.values(b)))[0].r] }
  if (p.startsWith('/rest/v1/')) {
    const t = 'public.' + id(p.slice(9)), q = u.searchParams, sel = (q.get('select') ?? '*').split(',').map(c => c === '*' ? c : id(c)).join(','), b = raw.length ? body() : null, args = []
    const where = [...q].filter(([k]) => !['select', 'order', 'limit', 'offset', 'columns'].includes(k)).map(([k, v]) => { args.push(v.replace(/^eq\./, '')); return `${id(k)}::text = $${args.length}` }).join(' and ')
    if (req.method === 'GET') { const o = q.get('order')?.split(',').map(x => id(x.split('.')[0])).join(','); return [200, (await as(uid, `select coalesce(json_agg(t),'[]') r from (select ${sel} from ${t}${where && ' where ' + where}${o ? ' order by ' + o : ''} limit ${+q.get('limit') || 1000} offset ${+q.get('offset') || 0}) t`, args))[0].r] }
    const cols = b && Object.keys(b).map(id)
    if (req.method === 'POST') { await as(uid, `insert into ${t}(${cols}) select ${cols} from json_populate_record(null::${t}, $1::json)`, [JSON.stringify(b)]); return [201, null] }
    if (!where) return [400, { message: 'falta filtro' }]
    if (req.method === 'PATCH') args.push(JSON.stringify(b))
    const src = `json_populate_record(null::${t}, $${args.length}::json)`
    return [200, (await as(uid, `with r as (${req.method === 'PATCH' ? `update ${t} set ${cols.map(c => `${c} = (select ${c} from ${src})`)}` : `delete from ${t}`} where ${where} returning ${sel}) select coalesce(json_agg(r),'[]') r from r`, args))[0].r]
  }
  const st = '/storage/v1/object/'
  if (p === st + 'sign/fotos') { const seen = new Set((await as(uid, `select name from storage.objects where bucket_id='fotos'`)).map(r => r.name)); return [200, body().paths.map(x => seen.has(x) ? { path: x, signedURL: `/object/sign/fotos/${x}?token=ok`, error: null } : { path: x, signedURL: null, error: 'no' })] }
  if (p.startsWith(st + 'sign/fotos/')) { const f = u.searchParams.get('token') === 'ok' && files.get(p.slice(st.length + 11)); return f ? [200, f, 'image/jpeg'] : [400, { message: 'no' }] }
  if (p === st + 'fotos' && req.method === 'DELETE') { for (const x of body().prefixes) if ((await as(uid, `delete from storage.objects where name=$1 returning 1`, [x])).length) files.delete(x); return [200, []] }
  if (p.startsWith(st + 'fotos/')) { const n = p.slice(st.length + 6), fd = await new Response(raw, { headers: { 'content-type': req.headers['content-type'] } }).formData(), f = [...fd.values()].find(v => typeof v !== 'string'); await as(uid, `insert into storage.objects(bucket_id,name) values('fotos',$1)`, [n]); files.set(n, Buffer.from(await f.arrayBuffer())); return [200, { Id: uuid(), Key: 'fotos/' + n }] }
  if (p === '/_prueba') return [200, { code, fotos: files.size }]
  return null
}
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), chunks = []; for await (const c of req) chunks.push(c)
  let r; try { r = await api(req, u, Buffer.concat(chunks)) } catch (e) { r = [/permission|row-level/.test(e.message) ? 403 : 400, { code: e.code, message: e.message }]; console.log(req.method, u.pathname, e.message) }
  if (!r) { const f = join(dir, normalize(u.pathname === '/' ? 'index.html' : u.pathname)); r = existsSync(f) ? [200, readFileSync(f), TYPE[extname(f)]] : [404, { message: u.pathname }] }
  res.writeHead(r[0], { 'content-type': r[2] ?? 'application/json' }); res.end(r[1] === null && r[0] !== 200 ? '' : Buffer.isBuffer(r[1]) ? r[1] : JSON.stringify(r[1]))
}).listen(+port, '127.0.0.1', () => console.log('listo', port))
