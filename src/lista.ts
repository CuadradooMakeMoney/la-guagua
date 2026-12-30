import type { Plan } from './types'
/** Ordena los planes para elegir a cuál van una foto o una frase. Sin dependencias, para poder probarlo solo. */
export type Group = { name: string; plans: Plan[] }
const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const at = (s: string) => new Date(s + 'T12:00'), long = (s: string, o: Intl.DateTimeFormatOptions) => at(s).toLocaleDateString('es-ES', o)
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
/** Fecha corta con su día de la semana. El año solo sale si no es el de hoy. */
export function day(date: string, now: string) {
  const n = Math.round((at(date).getTime() - at(now).getTime()) / 864e5), year = date.slice(0, 4) !== now.slice(0, 4), d = long(date, { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) })
  return n === 0 ? `Hoy, ${d}` : n === -1 ? `Ayer, ${d}` : n === 1 ? `Mañana, ${d}` : `${cap(long(date, { weekday: 'short' }))} ${d}`
}
/** Lo que se puede buscar de un plan: título, sitio y fecha escrita («chuletada», «esperanza», «marzo», «sábado 14»). */
const text = (p: Plan) => flat([p.title, p.place, p.muni, ...[p.date, ...p.votes.map(v => v.date)].filter(Boolean).map(s => long(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))].join(' '))
export const choices = (plans: Plan[]) => plans.filter(p => p.state !== 'cancelado' && p.state !== 'borrador')
export function groups(plans: Plan[], now: string, open?: string, find = ''): Group[] {
  const words = flat(find).split(/\s+/).filter(Boolean), all = choices(plans).filter(p => { const t = text(p); return words.every(w => t.includes(w)) }), out: Group[] = []
  const add = (name: string, p: Plan) => { const g = out.find(x => x.name === name); if (g) g.plans.push(p); else out.push({ name, plans: [p] }) }
  const here = all.find(p => p.id === open), rest = all.filter(p => p !== here), was = (p: Plan) => !!p.date && p.date <= now, month = at(now); month.setDate(month.getDate() - 30)
  if (here) add('El plan que tienes abierto', here)
  for (const p of rest.filter(was).sort((a, b) => b.date.localeCompare(a.date))) add(at(p.date) >= month ? 'Lo último' : cap(long(p.date, { month: 'long', year: 'numeric' })), p)
  for (const p of rest.filter(p => !was(p)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))) add('Por hacer', p)
  return out
}
