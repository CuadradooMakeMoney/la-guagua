import { useState, type ReactNode } from 'react'
import type { Db, Idea, Kind, Plan, SceneKey, State } from './types'
import { Cover, Pic, Scene, WORLD, World } from './art'
import { guess } from './palabras'
import { Answer, Avatar, By, Field, People, Seats, Sheet, go, nameOf } from './ui'
import { DRAW_MONTHS, KIND, MONTHS, STATE, act, calendar, canDraw, canEdit, cloud, copy, daysTo, draw, fmt, going, isDone, settle, short, shrink, summary, toast, uid, upcoming, visible, when } from './store'
import { MUNIS, ZONES, locate, where, zoneOfMonth } from './geo'
import { blank } from './seed'
import { upload } from './cloud'
import { Moments } from './memories'

export const PlanRow = ({ p }: { p: Plan }) => <a className={'prow ' + p.kind} href={'#/plan/' + p.id}><div className="thumb"><Cover p={p} /></div><div><small>{p.date ? short(p.date) : STATE[p.state]}</small><b>{p.title}</b><span>{KIND[p.kind]}, {where(p)}</span></div></a>
/** Cartel grande de un plan que está por venir. */
export const Poster = ({ p, d }: { p: Plan; d: Db }) => { const n = p.date ? daysTo(p.date) : null, g = going(p).length; return <a className={'poster ' + p.kind} href={'#/plan/' + p.id}><Cover p={p} />{n !== null && n >= 0 && <em>{n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : <><b>{n}</b> días</>}</em>}<div><h3>{p.title}</h3><p>{p.date || p.votes.length ? when(p) : 'Buscando fecha'}. {where(p)}</p><p>{g === 1 ? 'Va 1' : `Van ${g}`} de {d.members.length}</p></div></a> }

export function Plans({ d, tab }: { d: Db; tab: string }) {
  return <><h1>Planes</h1><nav className="tabs">{[['', 'Próximos'], ['ano', 'El año'], ['ideas', 'Ideas']].map(([k, t]) => <a key={k} href={'#/planes/' + k} aria-current={tab === k ? 'page' : undefined}>{t}</a>)}</nav>
    {tab === 'ano' ? <Year d={d} /> : tab === 'ideas' ? <Ideas d={d} /> : <Next d={d} />}</>
}
/** Puntos de partida: abren el formulario con el título y la portada puestos. */
export const STARTERS: [SceneKey, string][] = [['mar', 'Un día de charco'], ['pueblo', 'Comida de guachinche'], ['monte', 'Ruta por el bosque'], ['teide', 'Atardecer en alto'], ['kayak', 'Mañana de kayak'], ['noche', 'Noche de acampada'], ['playa', 'Tarde de playa'], ['drago', 'Perdernos por un pueblo'], ['carnaval', 'Salir de fiesta'], ['juntos', 'Plan de casa'],
  ['correr', 'Salir a correr'], ['festival', 'Día de festival'], ['asadero', 'Asadero en el monte'], ['barco', 'Barco y ballenas'], ['rural', 'Finde de casa rural'], ['deporte', 'Partido de pádel o fútbol'], ['tapas', 'Tardeo de tapas'], ['barranquismo', 'Barranquismo y escalada'], ['disco', 'Noche de discoteca'],
  ['acuatico', 'Parque acuático'], ['juegos', 'Noche de juegos y pelis'], ['ferry', 'Escapada a otra isla'], ['romeria', 'Ir de romería'], ['parapente', 'Volar en parapente'], ['karts', 'Carrera de karts'], ['cumple', 'Fiesta de cumpleaños'], ['navidad', 'Navidad y Nochevieja']]
export const Starters = ({ title }: { title: string }) => <section><h2>{title}</h2><div className="starters">{STARTERS.map(([k, t]) => <a key={k} href={'#/nuevo/~' + k}><Scene k={k} mini /><b>{t}</b></a>)}</div></section>
function Next({ d }: { d: Db }) {
  const u = upcoming(d), off = visible(d).filter(p => !isDone(p) && !u.includes(p))
  return <>{u.length ? <div className="posters">{u.map(p => <Poster key={p.id} p={p} d={d} />)}</div> : <div className="poster vacio"><World n="guagua" y={70} /><div><h3>La próxima parada la pones tú</h3><p>Todavía no hay nada previsto. Puede ser algo sencillo.</p></div></div>}
    <a className="btn" href="#/nuevo">Crear un plan</a><Starters title="Si no se te ocurre nada" />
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
    <div className="draw"><World n="parada" y={30} /><div><b>{ready ? 'Meses repartidos' : 'Los meses aún no tienen conductor'}</b><p>{ready ? boss ? 'Para cambiar dos meses, toca un nombre y después el otro.' : 'Si necesitas cambiar tu mes, pídelo a quien administra.' : 'Diez meses, diez personas. El sorteo respeta quién está fuera.'}</p></div>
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
  const list = d.ideas.filter(i => z < 0 || MUNIS[locate(i.muni)]?.[2] === z).sort((a, b) => b.likes.length - a.likes.length)
  return <><div className="chips"><button aria-pressed={z < 0} onClick={() => setZ(-1)}>Todas</button>{ZONES.map((q, i) => <button key={i} aria-pressed={z === i} onClick={() => setZ(i)}>{q.name}</button>)}</div>
    {list.map(i => <IdeaCard key={i.id} i={i} d={d} open={open === i.id} toggle={() => setOpen(open === i.id ? '' : i.id)} />)}{!list.length && <div className="empty"><b>{z < 0 ? 'Aún no hay ideas apuntadas' : 'Nada por esta zona'}</b><p>¿Se te ocurre algo? Con el título basta.</p></div>}
    <a className="btn" href="#/idea">Apuntar una idea</a></>
}
const safe = (u: string) => /^https?:\/\//i.test(u) ? u : ''
function IdeaCard({ i, d, open, toggle }: { i: Idea; d: Db; open: boolean; toggle: () => void }) {
  const plan = d.plans.find(p => p.ideaId === i.id), on = i.likes.includes(d.me), upd = (f: (q: Idea) => void) => act(x => f(x.ideas.find(q => q.id === i.id)!))
  return <article className="idea"><h3>{i.title}</h3>{i.note && <p>{i.note}</p>}<small><By id={i.by} d={d} s={24}>{['De ' + nameOf(d, i.by), i.muni, i.season && 'Época: ' + i.season.toLowerCase()].filter(Boolean).join('. ')}</By></small>
    {safe(i.link) && <a className="lnk" href={safe(i.link)} target="_blank" rel="noreferrer">Abrir enlace</a>}
    <div className="acts"><button aria-pressed={on} onClick={() => upd(q => { q.likes = on ? q.likes.filter(k => k !== d.me) : [...q.likes, d.me] })}>Me apunto, {i.likes.length}</button><button aria-expanded={open} onClick={toggle}>Comentar, {i.comments.length}</button>{plan ? <a href={'#/plan/' + plan.id}>Ver plan</a> : <a href={'#/nuevo/' + i.id}>Hacerla plan</a>}{i.by === d.me && <button onClick={() => { act(x => { x.ideas = x.ideas.filter(q => q.id !== i.id) }); toast('Idea quitada') }}>Quitar</button>}</div>
    {open && <Comments list={i.comments} d={d} add={t => upd(q => { q.comments.push({ id: uid(), by: d.me, text: t }) })} del={k => upd(q => { q.comments = q.comments.filter(c => c.id !== k) })} />}</article>
}
export function Comments({ list, d, add, del, label = 'Escribe un comentario' }: { list: { id: string; by: string; text: string }[]; d: Db; add: (t: string) => void; del: (id: string) => void; label?: string }) {
  return <div className="com">{list.map(c => <div className="say1" key={c.id}><Avatar m={d.members.find(m => m.id === c.by)} s={36} /><p><b>{nameOf(d, c.by)}</b> {c.text}{c.by === d.me && <button className="lnk" onClick={() => del(c.id)}>Quitar</button>}</p></div>)}<form onSubmit={e => { e.preventDefault(); const f = e.currentTarget, t = String(new FormData(f).get('t')).trim(); if (t) { add(t); f.reset() } }}><input name="t" aria-label={label} placeholder={label} maxLength={280} /><button>Enviar</button></form></div>
}
export function IdeaForm({ d }: { d: Db }) {
  return <form className="form" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? '').trim(); if (act(x => { x.ideas.push({ id: uid(), title: g('title'), note: g('note'), muni: g('muni'), link: g('link'), season: g('season'), by: d.me, likes: [d.me], comments: [] }) })) { toast('Idea guardada'); go('planes/ideas') } }}>
    <h1>Una idea</h1><p>Con el título basta. Lo demás, si lo tienes a mano.</p>
    <Field label="¿Qué se te ha ocurrido?"><input name="title" required maxLength={70} autoFocus /></Field><Field label="Enlace (Instagram, TikTok, mapa…)"><input name="link" type="url" placeholder="https://" /></Field>
    <Field label="Ubicación"><input name="muni" maxLength={80} placeholder="Si ya la sabes" /></Field>
    <Field label="Mejor época"><select name="season" defaultValue=""><option value="">Sin definir</option>{['Cualquiera', 'Invierno', 'Primavera', 'Verano', 'Otoño'].map(m => <option key={m}>{m}</option>)}</select></Field>
    <Field label="Nota"><textarea name="note" rows={3} maxLength={300} /></Field><button className="btn">Guardar idea</button></form>
}

/* ---------- portada ---------- */
type Pick = { cover?: string; coverPath?: string; art: SceneKey }
/** Elegir portada: una foto del móvil, una del plan o una escena de La Guagua. */
function CoverPicker({ now, set, d, photos = [] }: { now: Pick; set: (c: Pick) => void; d: Db; photos?: Plan['photos'] }) {
  const [busy, setBusy] = useState(false)
  return <div className="picker"><label className="btn">{busy ? 'Subiendo la foto…' : 'Subir una foto'}<input type="file" accept="image/*" disabled={busy} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setBusy(true); try { const src = await shrink(f); set({ ...now, cover: src, coverPath: cloud ? await upload(src, d.me) : undefined }) } catch { toast('No he podido subir esa foto. Prueba con otra.') } setBusy(false) }} /></label>
    {photos.length > 0 && <><p>Fotos de este plan</p><div>{photos.map(f => <button type="button" key={f.id} aria-label="Usar esta foto" aria-pressed={!!f.src && now.coverPath === f.path && now.cover === f.src} onClick={() => f.src ? set({ ...now, cover: f.src, coverPath: f.path }) : set({ art: f.art ?? now.art })}><Pic p={f} /></button>)}</div></>}
    <p>O una escena</p><div>{(Object.keys(WORLD) as SceneKey[]).map(k => <button type="button" key={k} aria-pressed={!now.cover && now.art === k} onClick={() => set({ art: k })}><Scene k={k} mini /><span>{WORLD[k][1]}</span></button>)}</div></div>
}
export function Hero({ p, d, edit, children, media }: { p: Plan; d: Db; edit: boolean; children: ReactNode; media?: ReactNode }) {
  const [open, setOpen] = useState(false)
  return <div className="hero">{media ?? <Cover p={p} />}{edit && <button className="glass change" onClick={() => setOpen(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z" /></svg>{p.cover ? 'Cambiar portada' : 'Poner portada'}</button>}<div className="hx">{children}</div>
    {open && <Sheet title="Portada" onClose={() => setOpen(false)}><CoverPicker d={d} photos={p.photos} now={{ cover: p.cover, coverPath: p.coverPath, art: p.art }} set={c => { act(x => { const q = x.plans.find(q => q.id === p.id)!; q.cover = c.cover; q.coverPath = c.coverPath; q.art = c.art }); setOpen(false); toast('Portada cambiada') }} /></Sheet>}</div>
}

/** Votar la fecha: cada persona marca todas las que le vienen bien; quien organiza fija una. */
export function Vote({ p, d, mine }: { p: Plan; d: Db; mine?: boolean }) {
  const upd = (f: (q: Plan) => void) => act(x => f(x.plans.find(q => q.id === p.id)!)), top = Math.max(1, ...p.votes.map(v => v.who.length))
  const pick = (date: string, on: boolean) => upd(q => { const v = q.votes.find(z => z.date === date); if (v) v.who = on ? v.who.filter(k => k !== d.me) : [...v.who, d.me] })
  const fix = (date: string, who: string[]) => { upd(q => { q.date = date; q.votes = []; q.state = 'planificando'; who.forEach(k => { q.rsvp[k] ??= 'si' }); settle(q) }); toast('Fecha fijada') }
  return <section className="voting"><h2>¿Qué fecha te viene bien?</h2><p className="muted">Marca todas las que puedas.</p>{p.votes.map(v => { const on = v.who.includes(d.me); return <div className="vote" key={v.date}><button aria-pressed={on} onClick={() => pick(v.date, on)}><i style={{ width: v.who.length / d.members.length * 100 + '%' }} /><span>{fmt(v.date)}{v.who.length > 0 && <People ids={v.who} d={d} />}</span><b className={v.who.length === top ? 'gana' : ''}>{v.who.length}</b></button>{mine && <button className="fix" onClick={() => fix(v.date, v.who)}>Fijar</button>}</div> })}{mine && <p className="muted">Cuando lo tengáis claro, pulsa «Fijar» en la buena.</p>}</section>
}
/* ---------- ficha y formulario ---------- */
export function PlanPage({ p, d }: { p: Plan; d: Db }) {
  const upd = (f: (q: Plan) => void) => act(x => f(x.plans.find(q => q.id === p.id)!)), n = p.date ? daysTo(p.date) : null, wait = d.members.filter(m => !p.rsvp[m.id]).map(m => m.name)
  const text = summary(p, d), mine = canEdit(p, d)
  return <article className={'plan ' + p.kind}><Hero p={p} edit={mine} d={d}><p className="when">{n === null || n < 0 ? STATE[p.state] : n === 0 ? 'Es hoy' : n === 1 ? 'Es mañana' : <><b>{n}</b> días para subirse</>}</p><h1>{p.title}</h1></Hero>
    <div className="ticket"><div className="facts"><p><small>Cuándo</small><b>{when(p)}</b>{p.time && <>A las {p.time}</>}</p><p><small>Dónde</small><b>{where(p)}</b>{p.place && p.muni && !p.place.includes(p.muni) && p.muni}</p><p><small>{KIND[p.kind]}, {STATE[p.state].toLowerCase()}</small><b>{p.org.length > 1 ? 'Conducen' : 'Conduce'} {p.org.map(o => nameOf(d, o)).join(' y ')}</b></p></div>
      <div className="tear"><Answer p={p} d={d} /><Seats p={p} d={d} />{wait.length > 0 && wait.length < 10 && <p className="muted">Por responder: {wait.join(', ')}</p>}</div></div>
    {p.votes.length > 0 && <Vote p={p} d={d} mine={mine} />}
    {p.desc && <p className="lead">{p.desc}</p>}
    {p.steps.length > 0 && <section><h2>El recorrido</h2><ol className="route">{p.steps.map((s, i) => <li key={i}><b>{s.t}</b>{s.x}</li>)}</ol></section>}
    <dl>{([['Punto de encuentro', p.meet], ['Precio por persona', p.cost], ['Qué llevar', p.bring], ['Plan B', p.planB], ['Permisos', p.permit]] as const).filter(x => x[1]).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    {safe(p.link) && <a className="lnk" href={safe(p.link)} target="_blank" rel="noreferrer">Abrir enlace del plan</a>}
    <Moments p={p} d={d} />
    <section className="stack" style={{ marginTop: 28 }}><a className="btn" href={'https://wa.me/?text=' + encodeURIComponent(text)} target="_blank" rel="noreferrer">Enviar por WhatsApp</a><button className="btn alt" onClick={() => copy(text)}>Copiar resumen</button>{p.date && <button className="btn alt" onClick={() => calendar(p)}>Añadir a mi calendario</button>}{mine && <><a className="btn alt" href={'#/editar/' + p.id}>Editar plan</a>
      <button className="btn alt" onClick={() => { if (!p.date) return toast('Primero ponle fecha'); upd(q => { q.state = 'realizado' }); toast('Ya es un recuerdo') }}>Ya lo hemos hecho</button></>}</section></article>
}
export function PlanForm({ d, id, ideaId }: { d: Db; id?: string; ideaId?: string }) {
  const old = d.plans.find(p => p.id === id), idea = d.ideas.find(i => i.id === ideaId), start = STARTERS.find(x => '~' + x[0] === ideaId)
  const [p] = useState<Plan>(() => old ?? { ...blank(), org: [d.me], by: d.me, ideaId: idea?.id, title: idea?.title ?? start?.[1] ?? '', desc: idea?.note ?? '', place: idea?.muni ?? '', muni: '', link: idea?.link ?? '' }), [more, setMore] = useState(!!old), [title, setTitle] = useState(p.title), [loc, setLoc] = useState(p.place || p.muni)
  const first = p.place || p.muni, [pick, setPick] = useState<Pick | null>(old ? { cover: p.cover, coverPath: p.coverPath, art: p.art } : start ? { art: start[0] } : null), [choose, setChoose] = useState(false), look = pick ?? { art: guess(title, loc) }, found = loc.trim() === first ? p.muni || locate(loc) : locate(loc)
  const [mode, setMode] = useState<'dia' | 'voto' | 'no'>(p.votes.length ? 'voto' : old && !p.date ? 'no' : 'dia'), [opts, setOpts] = useState<string[]>(() => { const v = p.votes.map(x => x.date); return [...v, ...Array(Math.max(0, 2 - v.length)).fill('')] })
  return <form className="form" onSubmit={e => {
    e.preventDefault(); const f = new FormData(e.currentTarget), g = (k: keyof Plan) => f.has(k) ? String(f.get(k)).trim() : String(p[k] ?? '')
    const place = String(f.get('place')).trim(), muni = place === first && p.muni ? p.muni : locate(place) || (place ? String(f.get('muni') ?? '') : ''), art = pick?.art ?? guess(g('title'), place)
    const dates = mode === 'voto' ? [...new Set(opts.filter(Boolean))].sort() : [], date = mode === 'dia' ? g('date') : '', state = g('state') as State
    if (mode === 'voto' && dates.length < 2) return toast('Pon al menos dos fechas distintas para votar')
    const n: Plan = { ...p, id: p.id || uid(), title: g('title'), kind: g('kind') as Kind, date, time: g('time'), muni, place, org: f.getAll('org').map(String), min: Math.min(10, Math.max(1, +g('min') || 4)), desc: g('desc'), cost: g('cost'), meet: g('meet'), bring: g('bring'), planB: g('planB'), permit: g('permit'), link: g('link'), art, cover: pick?.cover, coverPath: pick?.coverPath, state: !date && ['planificando', 'confirmado'].includes(state) ? 'sin-fecha' : date && state === 'sin-fecha' ? 'planificando' : state,
      steps: f.has('steps') ? String(f.get('steps')).split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(\d{1,2}:\d{2})\s*[-–]?\s*(.*)$/); return m ? { t: m[1], x: m[2] } : { t: '', x: l } }) : p.steps,
      votes: dates.map(v => p.votes.find(q => q.date === v) ?? { date: v, who: [] }) }
    if (!n.org.length) n.org = p.org
    if (!old) n.rsvp[d.me] = 'si'
    settle(n)
    if (act(x => { const i = x.plans.findIndex(q => q.id === n.id); if (i < 0) x.plans.push(n); else x.plans[i] = n })) { toast(old ? 'Cambios guardados' : 'Plan creado'); go('plan/' + n.id) }
  }}>
    <h1>{old ? isDone(old) ? 'Editar capítulo' : 'Editar plan' : 'Nuevo plan'}</h1>
    <div className="poster preview"><Cover p={{ ...p, state: 'planificando', ...{ cover: undefined }, ...look }} /><button type="button" className="glass" onClick={() => setChoose(true)}>Cambiar portada</button><div><h3>{title || 'Tu plan'}</h3><p>{loc || 'En algún sitio de la isla'}</p></div></div>
    {choose && <Sheet title="Portada" onClose={() => setChoose(false)}><CoverPicker d={d} photos={p.photos} now={look} set={c => { setPick(c); setChoose(false) }} /></Sheet>}
    <Field label="¿Qué vamos a hacer?"><input name="title" required maxLength={60} defaultValue={p.title} onChange={e => setTitle(e.target.value)} /></Field>
    <Field label="Ubicación"><input name="place" maxLength={90} defaultValue={first} placeholder="El Teide, casa de alguien, un charco…" onChange={e => setLoc(e.target.value)} /></Field>
    {loc.trim() && (found ? <p className="hint">En el mapa saldrá en {found}.</p> : <label className="hint">No sé situarla en el mapa. Si quieres que salga, elige municipio:<select name="muni" defaultValue={p.muni}><option value="">Sin mapa</option>{Object.keys(MUNIS).sort((a, b) => a.localeCompare(b, 'es')).map(m => <option key={m}>{m}</option>)}</select></label>)}
    <fieldset className="seg"><legend>Tipo</legend>{Object.entries(KIND).map(([k, t]) => <label key={k}><input type="radio" name="kind" value={k} defaultChecked={p.kind === k} />{t}</label>)}</fieldset>
    <fieldset className="seg"><legend>¿Cuándo?</legend>{([['dia', 'Ya hay día'], ['voto', 'Lo votamos'], ['no', 'Aún no sé']] as const).map(([k, t]) => <label key={k}><input type="radio" name="mode" value={k} checked={mode === k} onChange={() => setMode(k)} />{t}</label>)}</fieldset>
    {mode === 'dia' && <Field label="Fecha"><input type="date" name="date" required defaultValue={p.date} /></Field>}
    {mode === 'voto' && <div className="votes"><p className="hint">Propón las fechas y cada uno marca las que puede.</p>{opts.map((v, i) => <div key={i}><input type="date" aria-label={`Fecha propuesta ${i + 1}`} value={v} onChange={e => { const t = e.target.value; setOpts(o => o.map((x, k) => k === i ? t : x)) }} />{opts.length > 2 && <button type="button" className="lnk" onClick={() => setOpts(o => o.filter((_, k) => k !== i))}>Quitar</button>}</div>)}{opts.length < 6 && <button type="button" className="btn alt" onClick={() => setOpts(o => [...o, ''])}>Añadir otra fecha</button>}</div>}
    {mode !== 'no' && <Field label="Hora, si la sabes"><input type="time" name="time" defaultValue={p.time} /></Field>}
    {!more && <button type="button" className="btn alt" onClick={() => setMore(true)}>Añadir más detalles</button>}
    {more && <><Field label="Descripción"><textarea name="desc" rows={3} defaultValue={p.desc} /></Field>
      <fieldset className="orgs"><legend>Quién organiza</legend>{d.members.map(m => <label key={m.id}><input type="checkbox" name="org" value={m.id} defaultChecked={p.org.includes(m.id)} />{m.name}</label>)}</fieldset>
      <Field label="Recorrido, una parada por línea"><textarea name="steps" rows={5} placeholder={'09:00 Salida\nPrimera parada\n14:00 Almuerzo'} defaultValue={p.steps.map(s => `${s.t} ${s.x}`.trim()).join('\n')} /></Field>
      <div className="pair"><Field label="Mínimo para salir"><input type="number" name="min" min={1} max={10} defaultValue={p.min} /></Field><Field label="Precio aprox."><input name="cost" defaultValue={p.cost} /></Field></div>
      <Field label="Punto de encuentro"><input name="meet" defaultValue={p.meet} /></Field><Field label="Qué llevar"><input name="bring" defaultValue={p.bring} /></Field><Field label="Plan B si falla el tiempo"><input name="planB" defaultValue={p.planB} /></Field><Field label="Permisos o reservas"><input name="permit" defaultValue={p.permit} /></Field><Field label="Enlace"><input type="url" name="link" placeholder="https://" defaultValue={p.link} /></Field>
      <Field label="Estado"><select name="state" defaultValue={p.state}>{Object.entries(STATE).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field></>}
    <button className="btn">{old ? 'Guardar cambios' : 'Crear plan'}</button></form>
}
