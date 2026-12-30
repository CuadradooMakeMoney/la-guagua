// Ejecuta el esquema real en un Postgres local (PGlite) con varios usuarios simulados.
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomUUID as uuid } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { prepare } from './local.mjs'
import { PK, diff, flatten, unflatten } from '../src/sync.ts'

const db = new PGlite()
let code, ana, bea, ceo // administradora y dos miembros: { uid, id }
const as = async (who, f) => {
  await db.exec(who ? `set role authenticated; select set_config('test.uid','${who.uid}',false)` : `set role anon; select set_config('test.uid','',false)`)
  try { return await f() } finally { await db.exec(`reset role; select set_config('test.uid','',false)`) }
}
const q = (s, p) => db.query(s, p), denied = (p) => assert.rejects(p, /permission denied|row-level security|No permitido|Solo admin|check constraint/)
const signup = async token => { const uid = uuid(); await q('insert into auth.users(id, raw_user_meta_data) values ($1,$2)', [uid, { invite: token }]); return { uid, id: (await q('select id from members where user_id=$1', [uid])).rows[0].id } }
/** Lo mismo que hace la app, a través de los permisos */
const run = async (who, ops) => { let n = 0; for (const o of ops) n += await as(who, async () => {
  const cols = Object.keys(o.row), val = v => v && typeof v === 'object' && !Array.isArray(v) || (Array.isArray(v) && typeof v[0] === 'object') ? JSON.stringify(v) : v, keys = Object.keys(o.key)
  if (o.type === 'insert') return (await q(`insert into ${o.table}(${cols}) values(${cols.map((c, i) => c === 'steps' ? `$${i + 1}::jsonb` : '$' + (i + 1))}) returning ${PK[o.table]}`, cols.map(c => c === 'steps' ? JSON.stringify(o.row[c]) : val(o.row[c])))).rows.length
  const w = k => keys.map((c, i) => `${c}=$${i + 1 + k}`).join(' and ')
  if (o.type === 'delete') return (await q(`delete from ${o.table} where ${w(0)} returning 1`, Object.values(o.key))).rows.length
  return (await q(`update ${o.table} set ${cols.map((c, i) => `${c}=$${i + 1}`)} where ${w(cols.length)} returning 1`, [...cols.map(c => c === 'steps' ? JSON.stringify(o.row[c]) : val(o.row[c])), ...Object.values(o.key)])).rows.length
}); return n }
const load = who => as(who, async () => { const t = {}; for (const k of Object.keys(PK)) t[k] = (await q(`select ${k === 'members' ? 'id,user_id,name,color,away,is_admin,active,avatar' : k === 'plans' || k === 'date_options' || k === 'votes' ? '*, date::text as date' : '*'} from ${k}`)).rows; return unflatten(t, who.id) })
const plan = (by, x = {}) => ({ id: uuid(), by, title: 'Prueba', kind: 'mensual', state: 'planificando', date: '2027-01-23', time: '', muni: 'Arico', place: '', org: [by], min: 2, desc: '', cost: '', meet: '', bring: '', planB: '', permit: '', link: '', steps: [{ t: '09:00', x: 'Salida' }], art: 'mar', rsvp: {}, votes: [], photos: [], quotes: [], best: [], ...x })
const change = async (who, f) => { const a = await load(who), b = structuredClone(a); f(b); const ops = diff(a, b); return { n: await run(who, ops), ops } }

before(async () => {
  await prepare(db)
  const r = await db.exec(readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8')); code = Object.values(r.at(-1).rows[0])[0]
  ana = await signup(code)
  const free = (await q('select id from members where user_id is null order by position limit 2')).rows
  const t = []; for (const m of free) t.push(await as(ana, async () => (await q('select create_invite($1) c', [m.id])).rows[0].c))
  bea = await signup(t[0]); ceo = await signup(t[1])
})
test('sin invitación no se crea cuenta, y cada una sirve una vez', async () => {
  await assert.rejects(signup('inventada'), /Invitación/); await assert.rejects(signup(undefined), /Invitación/); await assert.rejects(signup(code), /Invitación/)
  assert.equal((await q('select count(*)::int n from auth.users')).rows[0].n, 3)
})
test('quien no ha entrado no ve nada', async () => { for (const t of Object.keys(PK)) await denied(as(null, () => q(`select * from ${t}`))) })
test('una cuenta ajena al grupo no ve nada', async () => { for (const t of Object.keys(PK).filter(t => t !== 'members')) assert.equal((await as({ uid: uuid() }, () => q(`select * from ${t}`))).rows.length, 0) })
test('nadie lee invitaciones ni se hace administrador', async () => {
  await denied(as(bea, () => q('select invite_hash from members'))); await denied(as(bea, () => q('update members set is_admin=true where id=$1', [bea.id])))
  await denied(as(bea, () => q('select set_admin($1,true)', [ceo.id]))); await denied(as(bea, () => q('select create_invite($1)', [ceo.id])))
})
test('cada uno cambia su nombre, no el de otro', async () => {
  assert.equal((await change(bea, d => { d.members.find(m => m.id === bea.id).name = 'Bea' })).n, 1)
  assert.equal((await change(bea, d => { d.members.find(m => m.id === ana.id).name = 'X' })).n, 0)
})
test('el plan se comparte, se responde y se confirma solo', async () => {
  const p = plan(bea.id, { rsvp: { [bea.id]: 'si' } }); await change(bea, d => { d.plans.push(p) })
  let seen = (await load(ceo)).plans.find(x => x.id === p.id); assert.equal(seen.title, 'Prueba'); assert.equal(seen.state, 'planificando'); assert.deepEqual(seen.steps, p.steps); assert.equal(seen.date, '2027-01-23')
  await change(ceo, d => { d.plans.find(x => x.id === p.id).rsvp[ceo.id] = 'si' })
  assert.equal((await load(bea)).plans.find(x => x.id === p.id).state, 'confirmado')
  assert.equal((await change(ceo, d => { d.plans.find(x => x.id === p.id).title = 'Pirateado' })).n, 0)
  assert.equal((await change(ceo, d => { d.plans.find(x => x.id === p.id).rsvp[bea.id] = 'no' })).n, 0)
  assert.equal((await change(ceo, d => { d.plans = d.plans.filter(x => x.id !== p.id) })).n, 0)
})
test('nadie actúa en nombre de otro', async () => {
  await denied(change(ceo, d => { d.plans.push(plan(bea.id)) })); await denied(change(ceo, d => { d.ideas.push({ id: uuid(), title: 'x', note: '', muni: '', link: '', season: '', by: bea.id, likes: [], comments: [] }) }))
  await denied(change(ceo, d => { d.plans[0].best.push({ id: uuid(), by: bea.id, text: 'x' }) }))
})
test('los borradores solo los ve quien los prepara', async () => {
  const p = plan(bea.id, { state: 'borrador', best: [] }); await change(bea, d => { d.plans.push(p) })
  assert.ok((await load(bea)).plans.some(x => x.id === p.id)); assert.ok(!(await load(ceo)).plans.some(x => x.id === p.id))
  await denied(as(ceo, () => q(`insert into rsvps values($1,$2,'si')`, [p.id, ceo.id])))
})
test('votar fechas y fijar una', async () => {
  const p = plan(bea.id, { date: '', state: 'sin-fecha', votes: [{ date: '2027-03-06', who: [] }, { date: '2027-03-13', who: [] }] }); await change(bea, d => { d.plans.push(p) })
  await change(ceo, d => { d.plans.find(x => x.id === p.id).votes[1].who.push(ceo.id) }); assert.deepEqual((await load(bea)).plans.find(x => x.id === p.id).votes[1].who, [ceo.id])
  await change(bea, d => { const x = d.plans.find(x => x.id === p.id); x.date = '2027-03-13'; x.votes = []; x.rsvp[ceo.id] = 'si'; x.state = 'planificando' })
  const r = (await load(ceo)).plans.find(x => x.id === p.id); assert.equal(r.date, '2027-03-13'); assert.equal(r.votes.length, 0); assert.equal(r.rsvp[ceo.id], 'si')
})
test('fotos: carpeta propia, borrar solo lo tuyo, y la hija cae con la madre', async () => {
  const f = { id: uuid(), by: bea.id, path: `${bea.id}/a.jpg`, fav: [], comments: [] }; await change(bea, d => { d.plans[0].photos.push(f) })
  await change(ceo, d => { const x = d.plans.flatMap(p => p.photos)[0]; x.fav.push(ceo.id); x.comments.push({ id: uuid(), by: ceo.id, text: 'Qué día' }) })
  assert.equal((await change(ceo, d => { d.plans.forEach(p => { p.photos = [] }) })).n, 0)
  await denied(as(ceo, () => q(`insert into storage.objects values('fotos',$1)`, [bea.id + '/b.jpg']))); await as(ceo, () => q(`insert into storage.objects values('fotos',$1)`, [ceo.id + '/b.jpg']))
  assert.equal((await as(bea, () => q('delete from storage.objects returning 1'))).rows.length, 0); assert.equal((await as({ uid: uuid() }, () => q('select * from storage.objects'))).rows.length, 0)
  const r = await change(bea, d => { d.plans.forEach(p => { p.photos = [] }) }); assert.equal(r.ops.length, 1); assert.equal((await q('select * from photo_favs')).rows.length + (await q('select * from comments where photo_id is not null')).rows.length, 0)
})
test('una frase la puede quitar quien la dijo', async () => {
  const id = uuid(); await change(bea, d => { d.plans[0].quotes.push({ id, by: bea.id, said: ceo.id, text: 'Yo no fui', ctx: '' }) })
  assert.equal((await change(ceo, d => { d.plans.forEach(p => { p.quotes = [] }) })).n, 1)
})
test('sorteo: solo la administradora', async () => { await denied(change(bea, d => { d.drivers = { 1: bea.id } })); assert.equal((await change(ana, d => { d.drivers = { 1: bea.id, 2: ceo.id } })).n, 2); assert.equal((await change(ana, d => { d.drivers = { 1: ceo.id, 2: bea.id } })).n, 2) })
test('la vista se guarda y se lee igual', async () => { const d = await load(ana); const s = t => Object.fromEntries(Object.entries(t).map(([k, r]) => [k, r.map(x => JSON.stringify(x)).sort()])); const e = structuredClone(d); assert.deepEqual(s(flatten(d)), s(flatten(e))); assert.equal(diff(d, e).length, 0); assert.ok(d.plans.length > 1) })
test('retirar acceso corta todo, y una invitación nueva conserva sus cosas', async () => {
  await as(ana, () => q('select set_access($1,false)', [ceo.id])); assert.equal((await load(ceo)).plans.length, 0); await denied(change(ceo, d => { d.ideas.push({ id: uuid(), title: 'x', note: '', muni: '', link: '', season: '', by: ceo.id, likes: [], comments: [] }) }))
  const t = await as(ana, async () => (await q('select create_invite($1) c', [ceo.id])).rows[0].c), old = ceo.uid, n = await signup(t)
  assert.equal(n.id, ceo.id); assert.ok((await load(n)).plans.length > 0); assert.equal((await load({ uid: old, id: ceo.id })).plans.length, 0)
})
test('foto de perfil: cada cual la suya, y solo de su carpeta', async () => {
  assert.equal((await change(bea, d => { d.members.find(m => m.id === bea.id).photoPath = `${bea.id}/cara.jpg` })).n, 1)
  assert.equal((await change(bea, d => { d.members.find(m => m.id === ana.id).photoPath = `${ana.id}/x.jpg` })).n, 0)
  await denied(change(bea, d => { d.members.find(m => m.id === bea.id).photoPath = `${ana.id}/cara.jpg` }))
})
