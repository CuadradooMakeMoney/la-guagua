import { useState } from 'react'
import type { Db, Idea, Kind, Plan, State } from './types'
import { Cover } from './art'
import { Answer, Avatar, Field, Seats, Sheet, go, nameOf } from './ui'
import { DRAW_MONTHS, KIND, MONTHS, STATE, act, calendar, canDraw, canEdit, cloud, copy, daysTo, draw, fmt, isDone, settle, short, shrink, summary, toast, uid, upcoming, visible } from './store'
import { MUNIS, ZONES, zoneOfMonth } from './geo'
import { blank } from './seed'
import { upload } from './cloud'
import { Moments } from './memories'

export const PlanRow = ({ p }: { p: Plan }) => <a className={'prow ' + p.kind} href={'#/plan/' + p.id}><div className="thumb"><Cover p={p} /></div><div><small>{p.date ? short(p.date) : STATE[p.state]}</small><b>{p.title}</b><span>{KIND[p.kind]}, {p.muni}</span></div></a>

export function Plans({ d, tab }: { d: Db; tab: string }) {
  return <><h1>Planes</h1><nav className="tabs">{[['', 'Próximos'], ['ano', 'El año'], ['ideas', 'Ideas']].map(([k, t]) => <a key={k} href={'#/planes/' + k} aria-current={tab === k ? 'page' : undefined}>{t}</a>)}</nav>
    {tab === 'ano' ? <Year d={d} /> : tab === 'ideas' ? <Ideas d={d} /> : <Next d={d} />}</>
}
function Next({ d }: { d: Db }) {
  const u = upcoming(d), off = visible(d).filter(p => !isDone(p) && !u.includes(p))
  return <>{u.length ? u.map(p => <PlanRow key={p.id} p={p} />) : <div className="empty"><b>No hay nada previsto</b><p>El siguiente plan puede ser algo sencillo.</p></div>}
    <a className="btn" href="#/nuevo">Crear un plan</a>
    {off.length > 0 && <><h2>Guardados aparte</h2>{off.map(p => <PlanRow key={p.id} p={p} />)}</>}</>
}

/* ---------- el año y el sorteo ---------- */
function Year({ d }: { d: Db }) {
  const [open, setOpen] = useState(false), [swap, setSwap] = useState(0), all = visible(d), ready = Object.keys(d.drivers).length === 10, boss = canDraw(d)
  const pick = (m: number) => {
    if (!swap) return setSwap(m)
    if (swap !== m) { act(x => { [x.drivers[swap], x.drivers[m]] = [x.drivers[m], x.drivers[swap]] }); toast(`${MONTHS[swap - 1]} y ${MONTHS[m - 1].toLowerCase()}, cambiados`) }
    setSwap(0)
  }
  const list = () => 'Quién organiza cada mes de 2027:\n' + DRAW_MONTHS.map(m => `${MONTHS[m - 1]}: ${nameOf(d, d.drivers[m])}`).join('\n')
  return <>
    <div className="draw"><div><b>{ready ? 'Meses repartidos' : 'Los meses aún no tienen conductor'}</b><p>{ready ? boss ? 'Para cambiar dos meses, toca un nombre y después el otro.' : 'Si necesitas cambiar tu mes, pídelo a quien administra.' : 'Diez meses, diez personas. El sorteo respeta quién está fuera.'}</p></div>
      {boss && <button className="btn" onClick={() => setOpen(true)}>{ready ? 'Repetir sorteo' : 'Hacer el sorteo'}</button>}{ready && <button className="btn alt" onClick={() => copy(list())}>Copiar para WhatsApp</button>}</div>
    <ol className="year">{MONTHS.map((n, i) => {
      const m = i + 1, free = m === 7 || m === 8, ps = all.filter(p => p.date.startsWith('2027-' + String(m).padStart(2, '0'))), z = zoneOfMonth(m)
      return <li key={m}>{i % 3 === 0 && <h2 style={{ background: z.color }}>{z.name}<small>{z.months}</small></h2>}
        <div className={'mo' + (swap === m ? ' on' : '')}><b>{n}</b>{free ? <span>Vía libre</span> : d.drivers[m] ? <button disabled={!boss} onClick={() => pick(m)} aria-pressed={swap === m}><Avatar m={d.members.find(x => x.id === d.drivers[m])} s={28} />{nameOf(d, d.drivers[m])}</button> : <span>Por sortear</span>}
          <div className="mp">{ps.map(p => <a key={p.id} className={p.kind} href={'#/plan/' + p.id}>{p.title}</a>)}{!ps.length && <small>Sin plan todavía</small>}</div></div></li>
    })}</ol>
    {open && <Draw d={d} close={() => setOpen(false)} />}</>
}
function Draw({ d, close }: { d: Db; close: () => void }) {
  const [res, setRes] = useState<Record<number, string> | null>(null), [n, setN] = useState(0)
  const run = () => { const r = draw(d); if (!r) return toast('Con esas ausencias no hay reparto posible. Quita alguna.'); setRes(r); setN(n + 1) }
  return <Sheet title="Sorteo de meses" onClose={close}>{res ? <>
    <ol className="res" key={n}>{DRAW_MONTHS.map((m, i) => <li key={m} style={{ animationDelay: i * .12 + 's' }}><b>{MONTHS[m - 1]}</b><Avatar m={d.members.find(x => x.id === res[m])} />{nameOf(d, res[m])}</li>)}</ol>
    <button className="btn" onClick={() => { act(x => { x.drivers = res }); close() }}>Guardar reparto</button><button className="btn alt" onClick={run}>Volver a sortear</button></>
    : <><p>Pon los nombres y marca los meses en que cada persona está fuera.</p>
      {d.members.map((m, i) => <div className="away" key={m.id}><Avatar m={m} /><input aria-label={`Nombre ${i + 1}`} defaultValue={m.name} maxLength={16} onBlur={e => { const v = e.target.value.trim(); if (v && v !== m.name) act(x => { x.members[i].name = v }) }} />
        <div>{DRAW_MONTHS.map(k => <button key={k} aria-pressed={m.away.includes(k)} aria-label={`${m.name} fuera en ${MONTHS[k - 1]}`} onClick={() => act(x => { const a = x.members[i].away; x.members[i].away = a.includes(k) ? a.filter(q => q !== k) : [...a, k] })}>{MONTHS[k - 1].slice(0, 3)}</button>)}</div></div>)}
      <button className="btn" onClick={run}>Sortear</button></>}</Sheet>
}

/* ---------- ideas ---------- */
function Ideas({ d }: { d: Db }) {
  const [z, setZ] = useState(-1), [open, setOpen] = useState('')
  const list = d.ideas.filter(i => z < 0 || MUNIS[i.muni]?.[2] === z).sort((a, b) => b.likes.length - a.likes.length)
  return <><div className="chips"><button aria-pressed={z < 0} onClick={() => setZ(-1)}>Todas</button>{ZONES.map((q, i) => <button key={i} aria-pressed={z === i} onClick={() => setZ(i)}>{q.name}</button>)}</div>
    {list.map(i => <IdeaCard key={i.id} i={i} d={d} open={open === i.id} toggle={() => setOpen(open === i.id ? '' : i.id)} />)}{!list.length && <div className="empty"><b>Nada por esta zona</b><p>¿Se te ocurre algo?</p></div>}
    <a className="btn" href="#/idea">Apuntar una idea</a></>
}
const safe = (u: string) => /^https?:\/\//i.test(u) ? u : ''
function IdeaCard({ i, d, open, toggle }: { i: Idea; d: Db; open: boolean; toggle: () => void }) {
  const plan = d.plans.find(p => p.ideaId === i.id), on = i.likes.includes(d.me), upd = (f: (q: Idea) => void) => act(x => f(x.ideas.find(q => q.id === i.id)!))
  return <article className="idea"><h3>{i.title}</h3>{i.note && <p>{i.note}</p>}<small>{[i.muni, i.season && 'Época: ' + i.season.toLowerCase(), 'De ' + nameOf(d, i.by)].filter(Boolean).join('. ')}</small>
    {safe(i.link) && <a className="lnk" href={safe(i.link)} target="_blank" rel="noreferrer">Abrir enlace</a>}
    <div className="acts"><button aria-pressed={on} onClick={() => upd(q => { q.likes = on ? q.likes.filter(k => k !== d.me) : [...q.likes, d.me] })}>Me apunto, {i.likes.length}</button><button aria-expanded={open} onClick={toggle}>Comentar, {i.comments.length}</button>{plan ? <a href={'#/plan/' + plan.id}>Ver plan</a> : <a href={'#/nuevo/' + i.id}>Hacerla plan</a>}{i.by === d.me && <button onClick={() => { act(x => { x.ideas = x.ideas.filter(q => q.id !== i.id) }); toast('Idea quitada') }}>Quitar</button>}</div>
    {open && <Comments list={i.comments} d={d} add={t => upd(q => { q.comments.push({ id: uid(), by: d.me, text: t }) })} del={k => upd(q => { q.comments = q.comments.filter(c => c.id !== k) })} />}</article>
}
export function Comments({ list, d, add, del, label = 'Escribe un comentario' }: { list: { id: string; by: string; text: string }[]; d: Db; add: (t: string) => void; del: (id: string) => void; label?: string }) {
  return <div className="com">{list.map(c => <p key={c.id}><b>{nameOf(d, c.by)}</b> {c.text}{c.by === d.me && <button className="lnk" onClick={() => del(c.id)}>Quitar</button>}</p>)}<form onSubmit={e => { e.preventDefault(); const f = e.currentTarget, t = String(new FormData(f).get('t')).trim(); if (t) { add(t); f.reset() } }}><input name="t" aria-label={label} placeholder={label} maxLength={280} /><button>Enviar</button></form></div>
}
export function IdeaForm({ d }: { d: Db }) {
  return <form className="form" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? '').trim(); if (act(x => { x.ideas.push({ id: uid(), title: g('title'), note: g('note'), muni: g('muni'), link: g('link'), season: g('season'), by: d.me, likes: [d.me], comments: [] }) })) { toast('Idea guardada'); go('planes/ideas') } }}>
    <h1>Una idea</h1><p>Con el título basta. Lo demás, si lo tienes a mano.</p>
    <Field label="¿Qué se te ha ocurrido?"><input name="title" required maxLength={70} autoFocus /></Field><Field label="Enlace (Instagram, TikTok, mapa…)"><input name="link" type="url" placeholder="https://" /></Field>
    <Field label="Dónde"><select name="muni" defaultValue=""><option value="">Aún no lo sé</option>{Object.keys(MUNIS).sort((a, b) => a.localeCompare(b, 'es')).map(m => <option key={m}>{m}</option>)}</select></Field>
    <Field label="Mejor época"><select name="season" defaultValue=""><option value="">Sin definir</option>{['Cualquiera', 'Invierno', 'Primavera', 'Verano', 'Otoño'].map(m => <option key={m}>{m}</option>)}</select></Field>
    <Field label="Nota"><textarea name="note" rows={3} maxLength={300} /></Field><button className="btn">Guardar idea</button></form>
}

/* ---------- ficha y formulario ---------- */
export function PlanPage({ p, d }: { p: Plan; d: Db }) {
  const upd = (f: (q: Plan) => void) => act(x => f(x.plans.find(q => q.id === p.id)!)), n = p.date ? daysTo(p.date) : null, wait = d.members.filter(m => !p.rsvp[m.id]).map(m => m.name)
  const text = summary(p, d), mine = canEdit(p, d)
  return <article className={'plan ' + p.kind}><div className="cover"><Cover p={p} /><div><span>{KIND[p.kind]}, {STATE[p.state].toLowerCase()}</span><h1>{p.title}</h1></div></div>
    <div className="facts"><p><b>{fmt(p.date)}</b>{p.time && <> a las {p.time}</>}{n !== null && n >= 0 && <><br />{n === 0 ? 'Es hoy' : n === 1 ? 'Es mañana' : `Faltan ${n} días`}</>}</p><p><b>{p.place || p.muni}</b><br />Organiza {p.org.map(o => nameOf(d, o)).join(' y ')}</p></div>
    <Answer p={p} d={d} /><Seats p={p} d={d} />{wait.length > 0 && wait.length < 10 && <p className="muted">Por responder: {wait.join(', ')}</p>}
    {p.votes.length > 0 && <section><h2>¿Qué fecha os viene bien?</h2>{p.votes.map((v, i) => { const on = v.who.includes(d.me); return <div className="vote" key={v.date}><button aria-pressed={on} onClick={() => upd(q => { const w = q.votes[i].who; q.votes[i].who = on ? w.filter(k => k !== d.me) : [...w, d.me] })}><i style={{ width: v.who.length * 10 + '%' }} /><span>{fmt(v.date)}</span><b>{v.who.length}</b></button>{mine && <button className="fix" onClick={() => { upd(q => { q.date = v.date; q.votes = []; q.state = 'planificando'; v.who.forEach(k => { q.rsvp[k] ??= 'si' }); settle(q) }); toast('Fecha fijada') }}>Fijar</button>}</div> })}</section>}
    {p.desc && <p className="lead">{p.desc}</p>}
    {p.steps.length > 0 && <section><h2>El recorrido</h2><ol className="route">{p.steps.map((s, i) => <li key={i}><b>{s.t}</b>{s.x}</li>)}</ol></section>}
    <dl>{([['Punto de encuentro', p.meet], ['Precio por persona', p.cost], ['Qué llevar', p.bring], ['Plan B', p.planB], ['Permisos', p.permit]] as const).filter(x => x[1]).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    {safe(p.link) && <a className="lnk" href={safe(p.link)} target="_blank" rel="noreferrer">Abrir enlace del plan</a>}
    <Moments p={p} d={d} />
    <section className="stack" style={{ marginTop: 28 }}><a className="btn" href={'https://wa.me/?text=' + encodeURIComponent(text)} target="_blank" rel="noreferrer">Enviar por WhatsApp</a><button className="btn alt" onClick={() => copy(text)}>Copiar resumen</button>{p.date && <button className="btn alt" onClick={() => calendar(p)}>Añadir a mi calendario</button>}{mine && <><a className="btn alt" href={'#/editar/' + p.id}>Editar plan</a>
      <button className="btn alt" onClick={() => { if (!p.date) return toast('Primero ponle fecha'); upd(q => { q.state = 'realizado' }); toast('Ya es un recuerdo') }}>Ya lo hemos hecho</button></>}</section></article>
}
const SCENES = [['monte', 'Monte'], ['mar', 'Mar'], ['teide', 'Teide'], ['pueblo', 'Pueblo'], ['drago', 'Drago'], ['noche', 'Noche']] as const
export function PlanForm({ d, id, ideaId }: { d: Db; id?: string; ideaId?: string }) {
  const old = d.plans.find(p => p.id === id), idea = d.ideas.find(i => i.id === ideaId)
  const [p] = useState<Plan>(() => old ?? { ...blank(), org: [d.me], by: d.me, ideaId: idea?.id, title: idea?.title ?? '', desc: idea?.note ?? '', muni: idea?.muni || 'La Orotava', link: idea?.link ?? '' }), [cover, setCover] = useState(p.cover), [coverPath, setPath] = useState(p.coverPath), [more, setMore] = useState(!!old)
  return <form className="form" onSubmit={e => {
    e.preventDefault(); const f = new FormData(e.currentTarget), g = (k: keyof Plan) => f.has(k) ? String(f.get(k)).trim() : String(p[k] ?? '')
    const date = g('date'), state = g('state') as State, dates = f.getAll('v').map(String).filter(Boolean)
    const n: Plan = { ...p, id: p.id || uid(), title: g('title'), kind: g('kind') as Kind, date, time: g('time'), muni: g('muni'), place: g('place'), org: f.getAll('org').map(String), min: Math.min(10, Math.max(1, +g('min') || 4)), desc: g('desc'), cost: g('cost'), meet: g('meet'), bring: g('bring'), planB: g('planB'), permit: g('permit'), link: g('link'), art: g('art') as Plan['art'], cover, coverPath, state: !date && ['planificando', 'confirmado'].includes(state) ? 'sin-fecha' : date && state === 'sin-fecha' ? 'planificando' : state,
      steps: f.has('steps') ? String(f.get('steps')).split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(\d{1,2}:\d{2})\s*[-–]?\s*(.*)$/); return m ? { t: m[1], x: m[2] } : { t: '', x: l } }) : p.steps,
      votes: date ? [] : [...new Set(dates)].sort().map(v => p.votes.find(q => q.date === v) ?? { date: v, who: [] }) }
    if (!n.org.length) n.org = p.org
    if (!old) n.rsvp[d.me] = 'si'
    settle(n)
    if (act(x => { const i = x.plans.findIndex(q => q.id === n.id); if (i < 0) x.plans.push(n); else x.plans[i] = n })) { toast(old ? 'Cambios guardados' : 'Plan creado'); go('plan/' + n.id) }
  }}>
    <h1>{old ? 'Editar plan' : 'Nuevo plan'}</h1><Field label="¿Qué vamos a hacer?"><input name="title" required maxLength={60} defaultValue={p.title} /></Field>
    <fieldset className="seg"><legend>Tipo</legend>{Object.entries(KIND).map(([k, t]) => <label key={k}><input type="radio" name="kind" value={k} defaultChecked={p.kind === k} />{t}</label>)}</fieldset>
    <div className="pair"><Field label="Fecha"><input type="date" name="date" defaultValue={p.date} /></Field><Field label="Hora"><input type="time" name="time" defaultValue={p.time} /></Field></div>
    <Field label="Municipio"><select name="muni" defaultValue={p.muni}>{Object.keys(MUNIS).sort((a, b) => a.localeCompare(b, 'es')).map(m => <option key={m}>{m}</option>)}</select></Field>
    {!more && <button type="button" className="btn alt" onClick={() => setMore(true)}>Añadir más detalles</button>}
    {more && <><fieldset className="votes"><legend>¿Sin fecha? Propón varias y se vota</legend>{[0, 1, 2].map(i => <input key={i} type="date" name="v" aria-label={`Fecha propuesta ${i + 1}`} defaultValue={p.votes[i]?.date} />)}</fieldset>
      <Field label="Lugar concreto"><input name="place" defaultValue={p.place} /></Field><Field label="Descripción"><textarea name="desc" rows={3} defaultValue={p.desc} /></Field>
      <fieldset className="orgs"><legend>Quién organiza</legend>{d.members.map(m => <label key={m.id}><input type="checkbox" name="org" value={m.id} defaultChecked={p.org.includes(m.id)} />{m.name}</label>)}</fieldset>
      <Field label="Recorrido, una parada por línea"><textarea name="steps" rows={5} placeholder={'09:00 Salida\nPrimera parada\n14:00 Almuerzo'} defaultValue={p.steps.map(s => `${s.t} ${s.x}`.trim()).join('\n')} /></Field>
      <div className="pair"><Field label="Mínimo para salir"><input type="number" name="min" min={1} max={10} defaultValue={p.min} /></Field><Field label="Precio aprox."><input name="cost" defaultValue={p.cost} /></Field></div>
      <Field label="Punto de encuentro"><input name="meet" defaultValue={p.meet} /></Field><Field label="Qué llevar"><input name="bring" defaultValue={p.bring} /></Field><Field label="Plan B si falla el tiempo"><input name="planB" defaultValue={p.planB} /></Field><Field label="Permisos o reservas"><input name="permit" defaultValue={p.permit} /></Field><Field label="Enlace"><input type="url" name="link" placeholder="https://" defaultValue={p.link} /></Field>
      <Field label="Estado"><select name="state" defaultValue={p.state}>{Object.entries(STATE).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
      <Field label="Ilustración"><select name="art" defaultValue={p.art}>{SCENES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
      <Field label={cover ? 'Portada elegida. Cambiar foto' : 'O una foto de portada'}><input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) try { const src = await shrink(f); if (cloud) setPath(await upload(src, d.me)); setCover(src) } catch { toast('No he podido abrir esa foto') } }} /></Field></>}
    <button className="btn">{old ? 'Guardar cambios' : 'Crear plan'}</button></form>
}
