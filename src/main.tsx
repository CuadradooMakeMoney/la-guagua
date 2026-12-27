import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/figtree/latin-400.css'
import '@fontsource/figtree/latin-600.css'
import '@fontsource/courier-prime/latin-400.css'
import '@fontsource/reenie-beanie/latin-400.css'
import './styles.css'
import type { Db, Look } from './types'
import { Cover, Pic } from './art'
import { Answer, Avatar, Field, Seats, Sheet, go, nameOf, useHash } from './ui'
import { IdeaForm, PlanForm, PlanPage, PlanRow, Plans } from './plans'
import { Chapter, MapPage, Memories, QuoteForm, Recap, Stamps, addPhotos } from './memories'
import { Account, Gate } from './access'
import { DRAW_MONTHS, KIND, MONTHS, act, canEdit, cloud, daysTo, fmt, going, isDone, lived, reset, toast, today, upcoming, useDb, useToast, visible } from './store'
import { zoneOfMonth } from './geo'

function Home({ d, play }: { d: Db; play: () => void }) {
  const u = upcoming(d), p = u.find(x => x.date) ?? u[0], l = lived(d), now = new Date(), m = now.getFullYear() < 2027 ? 1 : now.getMonth() + 1, who = d.drivers[m], z = zoneOfMonth(m)
  const n = p?.date ? daysTo(p.date) : null, y = l.filter(x => x.date.startsWith('2027')), last = l.slice(-3).reverse().flatMap(x => x.photos.slice(0, 2).map(f => ({ f, x })))
  return <>
    {p ? <article className={'next ' + p.kind}><a href={'#/plan/' + p.id}><div className="cover"><Cover p={p} />{n !== null && <strong>{n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : <>{n}<small>días</small></>}</strong>}</div><div className="tk"><small>Próxima parada. {KIND[p.kind]}</small><h1>{p.title}</h1><p>{fmt(p.date)}{p.time && `, ${p.time}`}<br />{p.place || p.muni}. Organiza {p.org.map(o => nameOf(d, o)).join(' y ')}</p></div></a><div className="tear"><Answer p={p} d={d} /><Seats p={p} d={d} /></div></article>
      : d.view === 'final' ? <div className="empty big"><h1>Fin de trayecto</h1><p>Vista de ejemplo, con un 2027 inventado.</p><button className="btn" onClick={play}>Volver a recorrer el año</button></div>
        : <div className="empty big"><h1>No hay nada previsto</h1><p>{l.length ? daysTo(l.at(-1)!.date) < -1 ? `Llevamos ${-daysTo(l.at(-1)!.date)} días sin plan.` : 'El último está recién hecho.' : 'El primero puede ser algo sencillo.'}{d.ideas.length > 0 && ' ¿Y si sale alguna de estas?'}</p>{d.ideas.slice(0, 3).map(i => <a key={i.id} href={'#/nuevo/' + i.id}>{i.title}</a>)}<a className="btn" href="#/nuevo">Proponer un plan</a></div>}
    {d.view === 'hoy' && <a className="month" href="#/planes/ano" style={{ background: z.color }}><span>{MONTHS[m - 1]}, zona {z.name.toLowerCase()}</span><b>{who ? `Conduce ${nameOf(d, who)}` : m === 7 || m === 8 ? 'Vía libre para todos' : 'Falta sortear quién conduce'}</b></a>}
    {d.view === 'hoy' && visible(d).filter(x => x.date && x.date < today() && !isDone(x) && !['cancelado', 'aplazado', 'borrador'].includes(x.state) && canEdit(x, d)).slice(0, 2).map(x => <a key={x.id} className="month asked" href={'#/plan/' + x.id}><span>Ya ha pasado</span><b>¿Al final fuisteis a {x.title}?</b></a>)}
    {u.filter(x => x !== p).length > 0 && <><h2>Después</h2>{u.filter(x => x !== p).slice(0, 3).map(x => <PlanRow key={x.id} p={x} />)}</>}
    {last.length > 0 && <><h2>Últimos recuerdos</h2><div className="strip">{last.map(({ f, x }) => <a key={f.id} href={'#/plan/' + x.id} aria-label={x.title}><Pic p={f} /></a>)}</div></>}
    <h2>Nuestro 2027</h2><div className="sum">{([[y.length, 'planes vividos'], [new Set(y.map(x => x.muni)).size, 'municipios'], [y.filter(x => x.kind === 'grande').length, 'grandes planes']] as const).map(([a, b]) => <p key={b}><b>{a}</b>{b}</p>)}</div></>
}
const LOOKS: [Look, string, string[]][] = [['inicial', 'Inicial', ['#0f4b3c', '#d81e6b', '#e6f0ea']], ['volcan', 'Volcán', ['#26211f', '#c2410c', '#ecdcc0']]]
// una paleta retirada o desconocida cae en la inicial
const lookOf = (d: Db): Look => d.look === 'volcan' ? 'volcan' : 'inicial'
function Profile({ d }: { d: Db }) {
  const i = d.members.findIndex(m => m.id === d.me), me = d.members[i], mine = lived(d).filter(p => going(p).includes(d.me)), month = Object.entries(d.drivers).find(([, v]) => v === d.me)?.[0]
  const works = ['Crear, editar y votar planes', 'Responder si vas y mínimo para salir', 'Sorteo con ausencias y cambio de meses', 'Ideas y convertirlas en plan', 'Fotos, frases y comentarios', 'Mapa, pasaporte y recapitulación'], not = ['Compartir entre móviles: cada uno ve lo suyo', 'Entrar con usuario y contraseña', 'Copias de seguridad y originales', 'Vídeos y exportar a MP4', 'Avisos']
  return <><div className="me"><Avatar m={me} s={76} /><div><Field label="Tu nombre"><input defaultValue={me.name} maxLength={16} onBlur={e => { const v = e.target.value.trim(); if (v && v !== me.name) act(x => { x.members[i].name = v }) }} /></Field><p>{month ? `Conduces ${MONTHS[+month - 1].toLowerCase()}` : 'Aún sin mes asignado'}</p></div></div>
    <h2>Tu pasaporte</h2>{mine.length ? <Stamps list={mine} /> : <p>Los sellos llegan con los planes que hagas.</p>}
    <h2>Meses que estás fuera</h2><div className="away solo"><div>{DRAW_MONTHS.map(k => <button key={k} aria-pressed={me.away.includes(k)} onClick={() => act(x => { const a = x.members[i].away; x.members[i].away = a.includes(k) ? a.filter(q => q !== k) : [...a, k].sort((p, q) => p - q) })}>{MONTHS[k - 1].slice(0, 3)}</button>)}</div></div>
    {!cloud && <><h2>Ver la demo en</h2><div className="answer"><button className="si" aria-pressed={d.view === 'hoy'} onClick={() => act(x => { x.view = 'hoy' })}>Hoy</button><button className="si" aria-pressed={d.view === 'final'} onClick={() => { act(x => { x.view = 'final' }); toast('Año completo de ejemplo'); go('') }}>Diciembre de 2027</button></div><p className="muted">La segunda llena la app con un año inventado para ver el mapa y la recapitulación.</p></>}
    <h2>Diseño</h2><div className="looks">{LOOKS.map(([k, t, c]) => <button key={k} aria-pressed={lookOf(d) === k} onClick={() => act(x => { x.look = k })}><span>{c.map(q => <i key={q} style={{ background: q }} />)}</span>{t}</button>)}</div>
    <h2>Instalar en el móvil</h2><p><b>iPhone:</b> en Safari, Compartir y «Añadir a pantalla de inicio».<br /><b>Android:</b> en Chrome, menú y «Instalar aplicación».</p>
    {cloud ? <Account d={d} /> : <><h2>Funciona en esta demo</h2><ul>{works.map(x => <li key={x}>{x}</li>)}</ul><h2>Todavía no</h2><ul>{not.map(x => <li key={x}>{x}</li>)}</ul>
    <button className="btn alt" onClick={() => { reset(); toast('Demo reiniciada'); go('') }}>Borrar mis pruebas y reiniciar</button></>}</>
}
function Add({ d, close }: { d: Db; close: () => void }) {
  const now = today(), all = visible(d).filter(p => p.state !== 'cancelado' && p.state !== 'borrador'), past = all.filter(p => isDone(p) || (p.date && p.date <= now)).sort((a, b) => b.date.localeCompare(a.date)), cand = [...past, ...all.filter(p => !past.includes(p)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))], [pid, setPid] = useState(cand[0]?.id), [q, setQ] = useState(false), p = cand.find(x => x.id === pid)
  if (q && p) return <Sheet title="Frase célebre" onClose={close}><QuoteForm d={d} plan={p} done={() => { close(); go('plan/' + p.id) }} /></Sheet>
  return <Sheet title="Añadir" onClose={close}><div className="adds">{p && <><label>Fotos<small>De cualquier plan</small><input type="file" accept="image/*" multiple onChange={async e => { await addPhotos(e.target.files, p.id, d.me); close(); go('plan/' + p.id) }} /></label><button onClick={() => setQ(true)}>Frase<small>Antes de que se olvide</small></button></>}<a href="#/idea" onClick={close}>Idea<small>En diez segundos</small></a><a href="#/nuevo" onClick={close}>Plan<small>Con fecha o sin ella</small></a></div>
    {p && <Field label="Fotos y frases se guardan en"><select value={pid} onChange={e => setPid(e.target.value)}>{cand.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>}{!p && <p className="muted">Las fotos y las frases se guardan dentro de un plan. Crea el primero y aparecerán aquí.</p>}</Sheet>
}
// popover: así se ve también por encima de las ventanas modales
const Toast = ({ t }: { t: string }) => <div className="toast" role="status" popover="manual" ref={e => { if (e && !e.matches(':popover-open')) e.showPopover() }}>{t}</div>
const ICON: Record<string, string> = { '': 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', planes: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4', mapa: 'M12 21s7-6.5 7-11.5a7 7 0 0 0-14 0C5 14.5 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', recuerdos: 'M4 5h16v14H4zM4 15l5-5 5 5 2-2 4 4' }
const Tab = ({ k, t, on }: { k: string; t: string; on: boolean }) => <a href={'#/' + k} aria-current={on ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[k]} /></svg>{t}</a>
function App() {
  const h = useHash(), look = lookOf(useDb())
  useEffect(() => { document.documentElement.dataset.look = look; document.querySelector('meta[name=theme-color]')?.setAttribute('content', LOOKS.find(l => l[0] === look)![2][0]) }, [look])
  const t = useToast()
  return <>{cloud ? <Gate hash={h}><Shell h={h} /></Gate> : <Shell h={h} />}{t && <Toast key={t} t={t} />}</>
}
function Shell({ h }: { h: string }) {
  const d = useDb(), [a, b = ""] = h.split('/'), [add, setAdd] = useState(false), [film, setFilm] = useState(false), p = a === 'plan' ? visible(d).find(x => x.id === b) : undefined
  const mem = a === 'recuerdos' || (p && isDone(p)), play = () => setFilm(true)
  return <div className={mem ? 'app night' : 'app'}>
    <header className="top">{['plan', 'nuevo', 'editar', 'idea'].includes(a) ? <button onClick={() => history.length > 1 ? history.back() : go('')}>Volver</button> : <a href="#/" className="logo">La Guagua</a>}{!cloud && <span className="demo">Demostración</span>}<a href="#/perfil" aria-label="Tu perfil"><Avatar m={d.members.find(m => m.id === d.me)} /></a></header>
    <main key={h + d.view}>{a === 'planes' ? <Plans d={d} tab={b} /> : a === 'mapa' ? <MapPage d={d} all={visible(d)} /> : a === 'recuerdos' ? <Memories d={d} play={play} /> : a === 'perfil' ? <Profile d={d} /> : a === 'idea' ? <IdeaForm d={d} /> : a === 'nuevo' ? <PlanForm d={d} ideaId={b} /> : a === 'editar' ? <PlanForm d={d} id={b} /> : a === 'plan' ? p ? isDone(p) ? <Chapter p={p} d={d} /> : <PlanPage p={p} d={d} /> : <div className="empty big"><h1>Este plan no está aquí</h1><a className="btn" href="#/planes">Ver planes</a></div> : <Home d={d} play={play} />}</main>
    <nav className="bar" aria-label="Principal"><Tab k="" t="Inicio" on={!a} /><Tab k="planes" t="Planes" on={['planes', 'nuevo', 'editar', 'idea'].includes(a) || (!!p && !isDone(p))} /><button onClick={() => setAdd(true)} aria-label="Añadir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button><Tab k="mapa" t="Mapa" on={a === 'mapa'} /><Tab k="recuerdos" t="Recuerdos" on={!!mem} /></nav>
    {add && <Add d={d} close={() => setAdd(false)} />}{film && <Recap d={d} close={() => setFilm(false)} />}</div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', async () => {
  try {
    await navigator.serviceWorker.register('./sw.js'); await navigator.serviceWorker.ready
    // guarda lo ya cargado, para que funcione sin conexión desde la primera visita
    const own = performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(location.origin) && !u.endsWith('sw.js'))
    await (await caches.open('guagua-v3')).addAll([...new Set(own)])
  } catch { /* sin modo sin conexión */ }
})
