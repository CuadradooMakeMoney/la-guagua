import { useSyncExternalStore } from 'react'
import { createClient } from '@supabase/supabase-js'
import { zipSync, strToU8 } from 'fflate'
import type { Db } from './types'
import { SUPABASE_KEY, SUPABASE_URL } from './config'
import { PK, diff, unflatten, type Tables } from './sync'
import { cloud, download, empty, link, replace, toast } from './store'

const sb = cloud ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { detectSessionInUrl: false, storageKey: 'guagua-sesion' } }) : null!
const COPY = 'guagua-copia', DAY = 86400

type Status = 'loading' | 'out' | 'denied' | 'error' | 'ready'
let status: Status = 'loading'
const subs = new Set<() => void>()
const setStatus = (s: Status) => { status = s; subs.forEach(f => f()) }
export const useStatus = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => status)

/* ---------- leer ---------- */
const COLS: Record<string, string> = { members: 'id,user_id,name,color,away,is_admin,active,position' }
/** Falso mientras la base de datos no tenga la columna de la foto de perfil (supabase/fotos-perfil.sql) */
export let faces = true
const ORDER: Record<string, string> = { members: 'position', ideas: 'created_at', plans: 'created_at', photos: 'created_at', quotes: 'created_at', comments: 'created_at' }
async function table(name: string): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = []
  for (let from = 0; ; from += 1000) {
    let q = sb.from(name).select((COLS[name] ?? '*') + (name === 'members' && faces ? ',avatar' : ''))
    if (ORDER[name]) q = q.order(ORDER[name])
    for (const k of PK[name]) q = q.order(k)
    const { data, error } = await q.range(from, from + 999)
    if (error && name === 'members' && faces && error.code === '42703') { faces = false; return table(name) }
    if (error) throw error
    out.push(...(data as unknown as Record<string, unknown>[])); if (data.length < 1000) return out
  }
}
const urls = new Map<string, { url: string; until: number }>()
// se recuerdan entre aperturas: así el móvil no vuelve a bajar las mismas fotos
const URLS = 'guagua-enlaces'
try { for (const [k, v] of JSON.parse(localStorage.getItem(URLS) ?? '[]')) if (v.until > Date.now()) urls.set(k, v) } catch { /* se piden otra vez */ }
const pathsOf = (d: Db) => [...d.members.flatMap(m => m.photoPath ?? []), ...d.plans.flatMap(p => [...p.photos.map(f => f.path!), ...(p.coverPath ? [p.coverPath] : [])])]
function dress(d: Db) {
  for (const m of d.members) if (m.photoPath) m.photo = urls.get(m.photoPath)?.url
  for (const p of d.plans) { if (p.coverPath) p.cover = urls.get(p.coverPath)?.url; for (const f of p.photos) f.src = urls.get(f.path!)?.url }
  return d
}
/** Las fotos son privadas: se piden enlaces que caducan en un día. */
async function sign(paths: string[]) {
  const had = urls.size, need = paths.filter(p => (urls.get(p)?.until ?? 0) < Date.now())
  for (let i = 0; i < need.length; i += 100) {
    const { data } = await sb.storage.from('fotos').createSignedUrls(need.slice(i, i + 100), DAY)
    data?.forEach(x => { if (x.path && x.signedUrl) urls.set(x.path, { url: x.signedUrl, until: Date.now() + (DAY - 3600) * 1000 }) })
  }
  if (need.length || urls.size !== had) localStorageSafe(() => localStorage.setItem(URLS, JSON.stringify([...urls].filter(([k, v]) => paths.includes(k) && v.url.startsWith('http')))))
}
let version = 0, pending = 0, busy = false, again = false
export async function refresh() {
  if (busy || pending) { again = true; return }
  busy = true; again = false; const v = version
  try {
    const { data: { session }, error } = await sb.auth.getSession()
    if (!session) { if (error && fromCopy()) return; setStatus('out'); return }
    const names = Object.keys(PK), rows = await Promise.all(names.map(table)), t: Tables = Object.fromEntries(names.map((n, i) => [n, rows[i]]))
    const me = t.members.find(m => m.user_id === session.user.id && m.active)
    if (!me) { forget(); setStatus('denied'); return }
    const d = unflatten(t, me.id as string)
    localStorageSafe(() => localStorage.setItem(COPY, JSON.stringify(d)))
    await sign(pathsOf(d)); dress(d)
    if (v !== version || pending) { again = true; return } // hubo cambios míos mientras leía
    replace(d); setStatus('ready')
  } catch (e) { console.error(e); if (status === 'ready') toast('Sin conexión. Ves lo último guardado.'); else if (!fromCopy()) setStatus('error') } finally { busy = false; if (again && !pending) void refresh() }
}
const localStorageSafe = (f: () => void) => { try { f() } catch { /* sin espacio */ } }
function fromCopy(quiet = false) { try { const s = localStorage.getItem(COPY); if (!s) return false; replace(dress(JSON.parse(s))); setStatus('ready'); if (!quiet) toast('Sin conexión. Ves lo último guardado.'); return true } catch { return false } }
function forget() { localStorageSafe(() => { localStorage.removeItem(COPY); localStorage.removeItem(URLS) }); urls.clear(); replace(empty()) }

/* ---------- escribir ---------- */
let chain = Promise.resolve()
async function write(a: Db, b: Db) {
  for (const o of diff(a, b)) {
    if (o.type === 'insert') { const { error } = await sb.from(o.table).insert(o.row); if (error) throw error }
    else {
      const q = o.type === 'update' ? sb.from(o.table).update(o.row) : sb.from(o.table).delete()
      const { data, error } = await q.match(o.key).select(PK[o.table].join(','))
      if (error) throw error
      if (!data?.length && o.type === 'update') throw new Error('sin permiso')
      const face = o.table === 'members' && 'avatar' in o.row && a.members.find(m => m.id === o.key.id)?.photoPath
      if (face) await sb.storage.from('fotos').remove([face])
      if (data?.length && o.table === 'photos' && o.type === 'delete') await sb.storage.from('fotos').remove([o.row.path as string])
    }
  }
}
function push(a: Db, b: Db) {
  version++; pending++
  chain = chain.then(() => write(a, b)).catch(e => { console.error(e); toast(navigator.onLine ? 'No se ha podido guardar. He recuperado lo que hay.' : 'Sin conexión: el cambio no se ha guardado.') }).finally(() => { if (!--pending) void refresh() })
}
export async function upload(dataUrl: string, me: string): Promise<string> {
  const path = `${me}/${crypto.randomUUID()}.jpg`, blob = await (await fetch(dataUrl)).blob()
  const { error } = await sb.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (error) throw error
  urls.set(path, { url: dataUrl, until: Date.now() + (DAY - 3600) * 1000 }); return path
}

/* ---------- entrar y administrar ---------- */
export async function start() {
  link(push)
  let t = 0; const soon = () => { clearTimeout(t); t = window.setTimeout(() => void refresh(), 400) }
  sb.channel('grupo').on('postgres_changes', { event: '*', schema: 'public' }, soon).subscribe()
  addEventListener('online', soon); document.addEventListener('visibilitychange', () => { if (!document.hidden) soon() })
  sb.auth.onAuthStateChange(e => { if (e === 'SIGNED_OUT') { forget(); setStatus('out') } })
  // con la sesión abierta se enseña al momento lo último guardado y se pone al día por detrás
  if (localStorage.getItem('guagua-sesion')) fromCopy(true)
  await refresh()
}
export async function login(email: string, password: string) {
  const { error } = await sb.auth.signInWithPassword({ email, password })
  if (error?.status === 0) return 'No hay conexión. Prueba otra vez.'
  if (error) return error.code === 'invalid_credentials' ? 'El correo o la contraseña no coinciden.' : 'No se ha podido entrar. Prueba otra vez.'
  setStatus('loading'); await refresh(); return ''
}
export const invited = async (token: string) => { const { data, error } = await sb.rpc('check_invite', { token }); if (error) throw error; return data as string | null }
export async function join(token: string, email: string, password: string) {
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { invite: token } } })
  if (error?.status === 0) return 'No hay conexión. Prueba otra vez.'
  if (error) return error.code === 'weak_password' ? 'Usa una contraseña más larga.' : error.code === 'user_already_exists' ? 'Ese correo ya tiene cuenta. Entra con ella.' : error.code === 'email_address_invalid' ? 'Ese correo no es válido.' : 'La invitación no vale o ya se ha usado. Pide otra.'
  if (!data.session) return 'Cuenta creada, pero falta desactivar «Confirm email» en Supabase para poder entrar.'
  setStatus('loading'); await refresh(); return ''
}
export const logout = async () => { await sb.auth.signOut({ scope: 'local' }); forget(); setStatus('out') }
export const newPassword = async (password: string) => !(await sb.auth.updateUser({ password })).error
export async function admin(fn: 'create_invite' | 'set_access' | 'set_admin', args: Record<string, unknown>): Promise<string | null> {
  const { data, error } = await sb.rpc(fn, args); if (error) { console.error(error); toast('No se ha podido hacer'); return null } void refresh(); return (data as string) ?? ''
}
export const inviteLink = (token: string) => `${location.origin}${location.pathname}#/invitacion/${token}`

/** Copia de seguridad: todos los textos y todas las fotos en un zip. */
export async function backup(d: Db) {
  const files: Record<string, Uint8Array> = { 'datos.json': strToU8(JSON.stringify(d, (k, v) => k === 'src' || k === 'cover' || k === 'photo' ? undefined : v, 2)) }; let miss = 0
  for (const p of d.plans) {
    const own = p.cover && !p.photos.some(f => f.path === p.coverPath) ? [['portada', p.cover]] : []
    for (const [n, src] of [...own, ...p.photos.map((f, i) => [`${i + 1}`, f.src])]) try { const r = await fetch(src!); if (!r.ok) throw r; files[`fotos/${p.date || 'sin-fecha'} ${p.title.replace(/[^\p{L}\p{N} -]/gu, '')} ${p.id.slice(0, 4)}/${n}.jpg`] = new Uint8Array(await r.arrayBuffer()) } catch { miss++ }
  }
  for (const m of d.members) if (m.photo) try { const r = await fetch(m.photo); if (!r.ok) throw r; files[`perfiles/${m.name.replace(/[^\p{L}\p{N} -]/gu, '')} ${m.id.slice(0, 4)}.jpg`] = new Uint8Array(await r.arrayBuffer()) } catch { miss++ }
  download('la-guagua-copia.zip', new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: 'application/zip' })); toast(miss ? `Copia hecha, pero faltan ${miss} fotos` : 'Copia descargada')
}
