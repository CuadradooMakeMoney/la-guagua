import { useSyncExternalStore } from 'react'
import { seed } from './seed'
import { SUPABASE_KEY, SUPABASE_URL } from './config'
import type { Db, Look, Plan } from './types'
import { where } from './geo'
/**
 * Dos modos con las mismas pantallas:
 * - demostración: los datos viven en este navegador (localStorage)
 * - real (`cloud`): cada cambio se envía a Supabase desde cloud.ts
 */
export const cloud = !!(SUPABASE_URL && SUPABASE_KEY) && !new URLSearchParams(location.search).has('demo')
export const empty = (): Db => ({ me: '', view: 'hoy', drivers: {}, members: [], plans: [], ideas: [] })
const LOOK = 'guagua-diseno'
const savedLook = () => { try { return (localStorage.getItem(LOOK) as Look) ?? undefined } catch { return undefined } }
const KEY = 'guagua-demo-v1'
const load = (): Db => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch { /* sin almacenamiento */ } return seed() }
let db = cloud ? { ...empty(), look: savedLook() } : load()
let push: ((before: Db, after: Db) => void) | null = null
/** Conecta el envío a la nube */
export const link = (f: typeof push) => { push = f }
export const replace = (d: Db) => { db = { ...d, look: savedLook() }; subs.forEach(f => f()) }
const subs = new Set<() => void>()
export const useDb = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => db)
/** Aplica un cambio. Devuelve false, sin cambiar nada, si no cabe en el móvil. */
export function act(fn: (d: Db) => void): boolean {
  const next = structuredClone(db); fn(next)
  if (cloud) {
    const before = db; db = next; subs.forEach(f => f())
    if (next.look !== before.look) { try { localStorage.setItem(LOOK, next.look ?? '') } catch { /* no se recuerda */ } } else push?.(before, next)
    return true
  }
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { toast('No cabe más en este móvil. En la app real esto irá a la nube.'); return false }
  db = next; subs.forEach(f => f()); return true
}
export const reset = () => act(d => Object.assign(d, seed()))
export const uid = () => crypto.randomUUID()

let msg = '', tm = 0
const tsubs = new Set<() => void>()
export const toast = (t: string) => { msg = t; clearTimeout(tm); tm = window.setTimeout(() => { msg = ''; tsubs.forEach(f => f()) }, 2800); tsubs.forEach(f => f()) }
export const useToast = () => useSyncExternalStore(f => { tsubs.add(f); return () => tsubs.delete(f) }, () => msg)

/* ---------- consultas ---------- */
export const visible = (d: Db): Plan[] => d.view === 'final' ? d.plans.filter(p => !(p.sample && p.state !== 'realizado')) : d.plans.filter(p => !p.future)
export const isDone = (p: Plan) => p.state === 'realizado'
export const today = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}` }
export const upcoming = (d: Db) => visible(d).filter(p => !isDone(p) && p.state !== 'cancelado' && p.state !== 'borrador' && (!p.date || p.date >= today())).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))
export const lived = (d: Db) => visible(d).filter(isDone).sort((a, b) => a.date.localeCompare(b.date))
const admins = (d: Db) => !cloud || !!d.members.find(m => m.id === d.me)?.admin
export const canDraw = admins
export const canEdit = (p: Plan, d: Db) => admins(d) || p.by === d.me || p.org.includes(d.me)
export const going = (p: Plan) => Object.keys(p.rsvp).filter(k => p.rsvp[k] === 'si')
/** En la nube lo hace la base de datos (settle_plan) */
export const settle = (p: Plan) => { if (!cloud && p.date && ['planificando', 'propuesto', 'sin-fecha'].includes(p.state) && going(p).length >= p.min) p.state = 'confirmado' }

/* ---------- fechas y textos ---------- */
export const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const D = (s: string) => new Date(s + 'T12:00')
export const fmt = (s: string, o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) => { if (!s) return 'Fecha por decidir'; const t = D(s).toLocaleDateString('es-ES', o); return t[0].toUpperCase() + t.slice(1) }
export const short = (s: string) => fmt(s, { day: 'numeric', month: 'short', year: 'numeric' })
export const daysTo = (s: string) => Math.round((D(s).getTime() - D(today()).getTime()) / 864e5)
export const STATE: Record<Plan['state'], string> = { borrador: 'Borrador', propuesto: 'Propuesto', 'sin-fecha': 'Buscando fecha', planificando: 'En marcha', confirmado: 'Confirmado', realizado: 'Realizado', aplazado: 'Aplazado', cancelado: 'Cancelado' }
export const KIND: Record<Plan['kind'], string> = { mensual: 'Plan del mes', grande: 'Gran plan', espontaneo: 'Espontáneo' }

/* ---------- sorteo: reparte 10 meses respetando ausencias ---------- */
export const DRAW_MONTHS = [1, 2, 3, 4, 5, 6, 9, 10, 11, 12]
export function draw(d: Db): Record<number, string> | null {
  const shuffle = <T,>(a: T[]) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
  const out: Record<number, string> = {}
  // los meses con menos candidatos primero, para no quedarse sin salida
  const free = (m: number) => d.members.filter(x => !x.away.includes(m)).length
  const months = shuffle(DRAW_MONTHS).sort((a, b) => free(a) - free(b))
  const go = (i: number, used: Set<string>): boolean => {
    if (i === months.length) return true
    for (const x of shuffle(d.members)) if (!used.has(x.id) && !x.away.includes(months[i])) {
      out[months[i]] = x.id; used.add(x.id)
      if (go(i + 1, used)) return true
      used.delete(x.id); delete out[months[i]]
    }
    return false
  }
  return go(0, new Set()) ? out : null
}

/* ---------- acciones con el móvil ---------- */
export const copy = async (t: string, ok = 'Copiado. Pégalo en el grupo.') => { try { await navigator.clipboard.writeText(t); toast(ok) } catch { toast('El navegador no ha dejado copiar') } }
/** Cuándo es, o entre cuántas fechas se está votando. */
export const when = (p: Plan) => p.date || !p.votes.length ? fmt(p.date) : p.votes.length === 1 ? `¿${fmt(p.votes[0].date)}?` : `Votando entre ${p.votes.length} fechas`
export const summary = (p: Plan, d: Db) => [`*${p.title}*`, `${when(p)}${p.time ? ', ' + p.time : ''}`, ...(p.date ? [] : p.votes.map(v => `- ${fmt(v.date)}: ${v.who.length === 1 ? '1 voto' : v.who.length + ' votos'}`)), where(p), `Organiza: ${p.org.map(i => d.members.find(m => m.id === i)?.name).join(' y ')}`, p.meet && `Punto de encuentro: ${p.meet}`, p.cost && `Precio aproximado: ${p.cost}`, `Vamos ${going(p).length}. Sale con ${p.min}.`].filter(Boolean).join('\n')
export function download(name: string, data: Blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
export function calendar(p: Plan) {
  const day = p.date.replaceAll('-', ''), next = new Date(D(p.date).getTime() + 864e5).toISOString().slice(0, 10).replaceAll('-', '')
  const esc = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n')
  const when = p.time ? `DTSTART:${day}T${p.time.replace(':', '')}00\r\nDURATION:PT8H` : `DTSTART;VALUE=DATE:${day}\r\nDTEND;VALUE=DATE:${next}`
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '')
  download('plan.ics', new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//La Guagua//ES\r\nBEGIN:VEVENT\r\nUID:${p.id}@la-guagua\r\nDTSTAMP:${stamp}\r\n${when}\r\nSUMMARY:${esc(p.title)}\r\nLOCATION:${esc(p.meet || p.place || p.muni)}\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${esc(p.title)}\r\nTRIGGER:-P1D\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`], { type: 'text/calendar' }))
}
const LIMIT = 4.6e6 // el almacén admite 5 MB por foto
async function paint(f: Blob, max: number, turn: boolean): Promise<string> {
  const url = URL.createObjectURL(f)
  try {
    const img = new Image(); img.src = url; await img.decode()
    const k = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k), c = document.createElement('canvas')
    c.width = turn ? h : w; c.height = turn ? w : h
    const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'
    if (turn) { g.translate(h, 0); g.rotate(Math.PI / 2) }
    g.drawImage(img, 0, 0, w, h)
    let q = .9, out = c.toDataURL('image/jpeg', q)
    while (out.length * .75 > LIMIT && q > .5) out = c.toDataURL('image/jpeg', q -= .1)
    return out
  } finally { URL.revokeObjectURL(url) }
}
/** Prepara la foto para guardarla: 2048 píxeles de lado largo se ven nítidos a pantalla completa. */
export const shrink = (f: Blob, max = cloud ? 2048 : 1000) => paint(f, max, false)
/** Gira la foto un cuarto de vuelta a la derecha. */
export const turned = (f: Blob) => paint(f, 2048, true)
