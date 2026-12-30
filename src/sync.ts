import type { Comment, Db, Plan } from './types'
/**
 * Traduce entre la vista de la app (Db, anidada) y las tablas de Supabase (filas).
 * Comparar dos vistas da la lista mínima de cambios, así dos personas no se pisan.
 */
export type Row = Record<string, unknown>
export type Tables = Record<string, Row[]>
export type Op = { table: string; type: 'insert' | 'update' | 'delete'; key: Row; row: Row }
export const YEAR = 2027
export const PK: Record<string, string[]> = {
  members: ['id'], drivers: ['year', 'month'], ideas: ['id'], plans: ['id'], date_options: ['plan_id', 'date'], votes: ['plan_id', 'date', 'member_id'], rsvps: ['plan_id', 'member_id'],
  photos: ['id'], photo_favs: ['photo_id', 'member_id'], quotes: ['id'], idea_likes: ['idea_id', 'member_id'], comments: ['id'],
}
/** Si se borra la fila madre, la base de datos ya borra las hijas. */
const PARENT: Record<string, [string, string[]][]> = {
  date_options: [['plans', ['plan_id']]], votes: [['date_options', ['plan_id', 'date']], ['plans', ['plan_id']]], rsvps: [['plans', ['plan_id']]], photos: [['plans', ['plan_id']]],
  photo_favs: [['photos', ['photo_id']]], quotes: [['plans', ['plan_id']]], idea_likes: [['ideas', ['idea_id']]], comments: [['plans', ['plan_id']], ['photos', ['photo_id']], ['ideas', ['idea_id']]],
}
const note = (c: Comment, on: Row): Row => ({ id: c.id, by: c.by, text: c.text, plan_id: null, photo_id: null, idea_id: null, ...on })

export function flatten(d: Db): Tables {
  const t: Tables = Object.fromEntries(Object.keys(PK).map(k => [k, []]))
  for (const m of d.members) t.members.push({ id: m.id, name: m.name, away: m.away, avatar: m.photoPath ?? null })
  for (const [m, id] of Object.entries(d.drivers)) t.drivers.push({ year: YEAR, month: +m, member_id: id })
  for (const i of d.ideas) {
    t.ideas.push({ id: i.id, by: i.by, title: i.title, note: i.note, muni: i.muni, link: i.link, season: i.season })
    i.likes.forEach(member_id => t.idea_likes.push({ idea_id: i.id, member_id })); i.comments.forEach(c => t.comments.push(note(c, { idea_id: i.id })))
  }
  for (const p of d.plans) {
    t.plans.push({ id: p.id, created_by: p.by, idea_id: p.ideaId ?? null, title: p.title, kind: p.kind, state: p.state, date: p.date || null, time: p.time, muni: p.muni, place: p.place, org: p.org, min: p.min, descr: p.desc, cost: p.cost, meet: p.meet, bring: p.bring, plan_b: p.planB, permit: p.permit, link: p.link, steps: p.steps, art: p.art, cover_path: p.coverPath ?? null })
    for (const v of p.votes) { t.date_options.push({ plan_id: p.id, date: v.date }); v.who.forEach(member_id => t.votes.push({ plan_id: p.id, date: v.date, member_id })) }
    for (const [member_id, answer] of Object.entries(p.rsvp)) t.rsvps.push({ plan_id: p.id, member_id, answer })
    for (const f of p.photos) { t.photos.push({ id: f.id, plan_id: p.id, by: f.by, path: f.path }); f.fav.forEach(member_id => t.photo_favs.push({ photo_id: f.id, member_id })); f.comments.forEach(c => t.comments.push(note(c, { photo_id: f.id }))) }
    for (const q of p.quotes) t.quotes.push({ id: q.id, plan_id: p.id, by: q.by, said: q.said, text: q.text, ctx: q.ctx })
    p.best.forEach(c => t.comments.push(note(c, { plan_id: p.id })))
  }
  return t
}
export function unflatten(t: Tables, me: string): Db {
  type R = Record<string, any>
  const of = (k: string, col: string, v: unknown) => (t[k] as R[]).filter(r => r[col] === v), notes = (col: string, v: unknown): Comment[] => of('comments', col, v).map(c => ({ id: c.id, by: c.by, text: c.text }))
  return {
    me, view: 'hoy', drivers: Object.fromEntries(of('drivers', 'year', YEAR).map(r => [r.month, r.member_id])),
    members: (t.members as R[]).map(m => ({ id: m.id, name: m.name, color: m.color, away: m.away, admin: m.is_admin, active: m.active, joined: !!m.user_id, photoPath: m.avatar ?? undefined })),
    ideas: (t.ideas as R[]).map(i => ({ id: i.id, title: i.title, note: i.note, muni: i.muni, link: i.link, season: i.season, by: i.by, likes: of('idea_likes', 'idea_id', i.id).map(l => l.member_id), comments: notes('idea_id', i.id) })),
    plans: (t.plans as R[]).map((p): Plan => ({
      id: p.id, by: p.created_by, ideaId: p.idea_id ?? undefined, title: p.title, kind: p.kind, state: p.state, date: p.date ?? '', time: p.time, muni: p.muni, place: p.place, org: p.org, min: p.min, desc: p.descr, cost: p.cost, meet: p.meet, bring: p.bring, planB: p.plan_b, permit: p.permit, link: p.link, steps: p.steps, art: p.art, coverPath: p.cover_path ?? undefined,
      rsvp: Object.fromEntries(of('rsvps', 'plan_id', p.id).map(r => [r.member_id, r.answer])),
      votes: of('date_options', 'plan_id', p.id).map(o => ({ date: o.date as string, who: of('votes', 'plan_id', p.id).filter(v => v.date === o.date).map(v => v.member_id) })).sort((a, b) => a.date.localeCompare(b.date)),
      photos: of('photos', 'plan_id', p.id).map(f => ({ id: f.id, by: f.by, path: f.path, fav: of('photo_favs', 'photo_id', f.id).map(x => x.member_id), comments: notes('photo_id', f.id) })),
      quotes: of('quotes', 'plan_id', p.id).map(q => ({ id: q.id, by: q.by, said: q.said, text: q.text, ctx: q.ctx })), best: notes('plan_id', p.id),
    })),
  }
}
const pick = (r: Row, cols: string[]): Row => Object.fromEntries(cols.map(c => [c, r[c]])), str = (v: unknown) => JSON.stringify(v)
export function diff(a: Db, b: Db): Op[] {
  const A = flatten(a), B = flatten(b), up: Op[] = [], del: Op[] = [], gone: Record<string, Set<string>> = {}
  for (const table of Object.keys(PK)) {
    const id = (r: Row) => str(PK[table].map(c => r[c])), old = new Map(A[table].map(r => [id(r), r])), now = new Map(B[table].map(r => [id(r), r]))
    gone[table] = new Set([...old.keys()].filter(k => !now.has(k)))
    for (const [k, r] of now) {
      const o = old.get(k), key = pick(r, PK[table])
      if (!o) up.push({ table, type: 'insert', key, row: r })
      else { const cols = Object.keys(r).filter(c => str(r[c]) !== str(o[c])); if (cols.length) up.push({ table, type: 'update', key, row: pick(r, cols) }) }
    }
    for (const k of gone[table]) {
      const r = old.get(k)!
      if (!(PARENT[table] ?? []).some(([t, cols]) => gone[t].has(str(cols.map(c => r[c]))))) del.push({ table, type: 'delete', key: pick(r, PK[table]), row: r })
    }
  }
  return [...up, ...del]
}
