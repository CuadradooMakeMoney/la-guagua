import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Db, Member, Plan, Rsvp } from './types'
import { act, going, settle, toast } from './store'

export const useHash = () => { const [h, s] = useState(location.hash.slice(2)); useEffect(() => { const f = () => { s(location.hash.slice(2)); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, []); return h }
export const go = (h: string) => { location.hash = '/' + h }
export const Avatar = ({ m, s = 34 }: { m?: Member; s?: number }) => <span className="av" title={m?.name} style={{ background: m?.color ?? '#888', width: s, height: s, fontSize: s * .4 }}>{(m?.name ?? '?').slice(0, 2)}{m?.photo && <img key={m.photo} src={m.photo} alt="" onError={e => { e.currentTarget.hidden = true }} />}</span>
export const People = ({ ids, d }: { ids: string[]; d: Db }) => <span className="people">{ids.slice(0, 10).map(i => <Avatar key={i} m={d.members.find(m => m.id === i)} s={30} />)}</span>
/** Cara y texto en línea: quién dice o hace algo. */
export const By = ({ id, d, s = 26, children }: { id: string; d: Db; s?: number; children: ReactNode }) => <span className="by"><Avatar m={d.members.find(m => m.id === id)} s={s} /><span>{children}</span></span>
export const nameOf = (d: Db, id: string) => d.members.find(m => m.id === id)?.name ?? 'Alguien'

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => { r.current?.showModal() }, [])
  return <dialog ref={r} className="sheet" aria-label={title} onCancel={e => { e.preventDefault(); onClose() }} onClick={e => { if (e.target === r.current) onClose() }}>
    <div><header><h2>{title}</h2><button className="x" onClick={onClose} aria-label="Cerrar">Cerrar</button></header>{children}</div></dialog>
}
export function Answer({ p, d }: { p: Plan; d: Db }) {
  const mine = p.rsvp[d.me]
  const set = (v: Rsvp) => { act(x => { const q = x.plans.find(q => q.id === p.id)!; if (q.rsvp[x.me] === v) delete q.rsvp[x.me]; else q.rsvp[x.me] = v; settle(q) }); if (v === 'si' && mine !== 'si') toast('Te guardamos sitio') }
  return <div className="answer" role="group" aria-label="¿Vienes?">{([['si', 'Me subo'], ['quiza', 'Quizá'], ['no', 'No puedo']] as [Rsvp, string][]).map(([v, t]) => <button key={v} aria-pressed={mine === v} className={v} onClick={() => set(v)}>{t}</button>)}</div>
}
export const Seats = ({ p, d }: { p: Plan; d: Db }) => { const g = going(p), left = p.min - g.length; return <div className="seats"><People ids={g} d={d} /><p>{g.length === 1 ? 'Va 1' : `Van ${g.length}`} de {d.members.length}. {left > 0 ? `Falta${left > 1 ? 'n' : ''} ${left} para que salga.` : 'Ya sale.'}</p></div> }
export const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}</label>
