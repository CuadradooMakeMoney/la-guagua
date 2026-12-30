import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/figtree/latin-400.css'
import '@fontsource/figtree/latin-600.css'
import '@fontsource/reenie-beanie/latin-400.css'
import './styles.css'
import './mundo.css'
import type { Db, Look } from './types'
import { Cover, World } from './art'
import { Face } from './cara'
import { faces } from './cloud'
import { Answer, Avatar, Field, Seats, Sheet, go, nameOf, useHash } from './ui'
import { Hero, IdeaForm, PlanForm, PlanPage, Plans, Poster, Starters, Vote } from './plans'
import { Why, seenWhy } from './porque'
import { Chapter, MapPage, Memories, QuoteForm, Recap, Stamps, addPhotos } from './memories'
import { Account, Gate } from './access'
import { DRAW_MONTHS, MONTHS, act, canEdit, cloud, daysTo, fmt, going, isDone, lived, reset, toast, today, upcoming, useDb, useToast, visible, when } from './store'
import { where, zoneOfMonth } from './geo'

function Home({ d, play, why }: { d: Db; play: () => void; why: () => void }) {
  const u = upcoming(d), p = u.find(x => x.date) ?? u[0], l = lived(d), now = new Date(), m = now.getFullYear() < 2027 ? 1 : now.getMonth() + 1, who = d.drivers[m], z = zoneOfMonth(m)
  const n = p?.date ? daysTo(p.date) : null, rest = u.filter(x => x !== p), last = [...l].reverse().slice(0, 6), gap = l.length ? -daysTo(l.at(-1)!.date) : 0
  return <>
    {p ? <><Hero p={p} d={d} edit={false}><p className="when">{n === null ? p.votes.length ? 'Próxima parada, falta votar el día' : 'Próxima parada, buscando fecha' : n === 0 ? 'Es hoy' : n === 1 ? 'Es mañana' : <>Próxima parada en <b>{n}</b> días</>}</p><h1><a href={'#/plan/' + p.id}>{p.title}</a></h1><p>{when(p)}{p.time && `, ${p.time}`}. {where(p)}<br />{p.org.length > 1 ? 'Conducen' : 'Conduce'} {p.org.map(o => nameOf(d, o)).join(' y ')}</p></Hero><div className="ticket"><div className="tear"><Answer p={p} d={d} /><Seats p={p} d={d} /></div>{p.votes.length > 0 && <Vote p={p} d={d} />}<a className="lnk" href={'#/plan/' + p.id}>Ver el plan completo</a></div></>
      : <div className="hero"><World n="guagua" y={72} /><div className="hx">{d.view === 'final' ? <><h1>Fin de trayecto</h1><p>Vista de ejemplo, con un 2027 inventado.</p><button className="btn" onClick={play}>Volver a recorrer el año</button></>
        : <><h1>¿Cuál es la próxima parada?</h1><p>{l.length ? gap > 1 ? `Llevamos ${gap} días sin plan y ya se nota.` : 'El último está recién hecho. Hay que pensar en el siguiente.' : 'No hay nada previsto. El primero puede ser algo sencillo.'}</p><a className="btn" href="#/nuevo">Proponer un plan</a></>}</div></div>}
    {u.filter(x => x !== p && x.votes.length > 0 && !x.votes.some(v => v.who.includes(d.me))).slice(0, 2).map(x => <a key={x.id} className="month asked" href={'#/plan/' + x.id}><span>Falta tu voto</span><b>¿Qué día te viene bien para {x.title}?</b></a>)}
    {d.view === 'hoy' && visible(d).filter(x => x.date && x.date < today() && !isDone(x) && !['cancelado', 'aplazado', 'borrador'].includes(x.state) && canEdit(x, d)).slice(0, 2).map(x => <a key={x.id} className="month asked" href={'#/plan/' + x.id}><span>Ya ha pasado</span><b>¿Al final fuisteis a {x.title}?</b></a>)}
    {rest.length > 0 && <><h2>Después</h2><div className="posters row">{rest.slice(0, 4).map(x => <Poster key={x.id} p={x} d={d} />)}</div></>}
    {!p && d.view === 'hoy' && d.ideas.length > 0 && <><h2>¿Y si sale alguna de estas?</h2><div className="tips">{d.ideas.slice(0, 3).map(i => <a key={i.id} href={'#/nuevo/' + i.id}><b>{i.title}</b><small>De {nameOf(d, i.by)}. Hacerla plan</small></a>)}</div></>}
    {!p && d.view === 'hoy' && <Starters title="Empieza por aquí" />}
    {last.length > 0 && <><h2>Últimos recuerdos</h2><div className="reel">{last.map(x => <a key={x.id} href={'#/plan/' + x.id}><Cover p={x} /><div><b>{x.title}</b><span>{fmt(x.date, { day: 'numeric', month: 'long' })}</span></div></a>)}</div></>}
    <Route d={d} now={now.getFullYear() < 2027 ? 0 : m} />
    {d.view === 'hoy' && <a className="turn" href="#/planes/ano"><World n="parada" y={22} /><div><span>{MONTHS[m - 1]}, zona {z.name.toLowerCase()}</span><b>{who ? `Conduce ${nameOf(d, who)}` : m === 7 || m === 8 ? 'Vía libre para todos' : 'Falta sortear quién conduce'}</b></div>{who && <Avatar m={d.members.find(q => q.id === who)} s={46} />}</a>}
    <button className="turn whycard" onClick={why}><World n="dentro" y={72} /><div><b>¿Por qué una guagua?</b><span>No, no vamos a alquilar ninguna. Te lo contamos en un minuto.</span></div></button></>
}
/** El año como una línea de guagua con doce paradas. */
function Route({ d, now }: { d: Db; now: number }) {
  const y = lived(d).filter(x => x.date.startsWith('2027')), towns = new Set(y.map(x => x.muni).filter(Boolean)).size
  return <section className="line"><h2>La línea 2027</h2><p>{y.length ? `${y.length === 1 ? 'Un plan vivido' : `${y.length} planes vividos`} y ${towns === 1 ? 'un municipio' : `${towns} municipios`}.` : 'Doce paradas, una por mes. Arranca en enero.'}</p>
    <ol>{MONTHS.map((t, i) => { const m = i + 1, done = y.some(x => +x.date.slice(5, 7) === m), who = d.members.find(q => q.id === d.drivers[m]); return <li key={t} className={(done ? 'done' : '') + (now === m ? ' now' : '')}><i>{who ? <Avatar m={who} s={26} /> : null}</i><span>{t.slice(0, 3)}</span></li> })}</ol></section>
}
const LOOKS: [Look, string, string[]][] = [['inicial', 'Inicial', ['#0f4b3c', '#d81e6b', '#e6f0ea']], ['volcan', 'Volcán', ['#26211f', '#c2410c', '#ecdcc0']]]
// una paleta retirada o desconocida cae en la inicial
const lookOf = (d: Db): Look => d.look === 'volcan' ? 'volcan' : 'inicial'
function Profile({ d, why }: { d: Db; why: () => void }) {
  const i = d.members.findIndex(m => m.id === d.me), me = d.members[i], mine = lived(d).filter(p => going(p).includes(d.me)), month = Object.entries(d.drivers).find(([, v]) => v === d.me)?.[0]
  const works = ['Crear, editar y votar planes', 'Responder si vas y mínimo para salir', 'Sorteo con ausencias y cambio de meses', 'Ideas y convertirlas en plan', 'Fotos, frases y comentarios', 'Mapa, pasaporte y recapitulación'], not = ['Compartir entre móviles: cada uno ve lo suyo', 'Entrar con usuario y contraseña', 'Copias de seguridad y originales', 'Vídeos y exportar a MP4', 'Avisos']
  return <><div className="me"><Face me={me} on={!cloud || faces} /><div><Field label="Tu nombre"><input defaultValue={me.name} maxLength={16} onBlur={e => { const v = e.target.value.trim(); if (v && v !== me.name) act(x => { x.members[i].name = v }) }} /></Field><p>{month ? `Conduces ${MONTHS[+month - 1].toLowerCase()}` : 'Aún sin mes asignado'}</p></div></div>
    <h2>Tu pasaporte</h2>{mine.length ? <Stamps list={mine} /> : <p>Los sellos llegan con los planes que hagas.</p>}
    <h2>Meses que estás fuera</h2><div className="away solo"><div>{DRAW_MONTHS.map(k => <button key={k} aria-pressed={me.away.includes(k)} onClick={() => act(x => { const a = x.members[i].away; x.members[i].away = a.includes(k) ? a.filter(q => q !== k) : [...a, k].sort((p, q) => p - q) })}>{MONTHS[k - 1].slice(0, 3)}</button>)}</div></div>
    {!cloud && <><h2>Ver la demo en</h2><div className="answer"><button className="si" aria-pressed={d.view === 'hoy'} onClick={() => act(x => { x.view = 'hoy' })}>Hoy</button><button className="si" aria-pressed={d.view === 'final'} onClick={() => { act(x => { x.view = 'final' }); toast('Año completo de ejemplo'); go('') }}>Diciembre de 2027</button></div><p className="muted">La segunda llena la app con un año inventado para ver el mapa y la recapitulación.</p></>}
    <h2>Diseño</h2><div className="looks">{LOOKS.map(([k, t, c]) => <button key={k} aria-pressed={lookOf(d) === k} onClick={() => act(x => { x.look = k })}><span>{c.map(q => <i key={q} style={{ background: q }} />)}</span>{t}</button>)}</div>
    <h2>La idea</h2><button className="btn alt" onClick={why}>¿Por qué una guagua?</button>
    <h2>Instalar en el móvil</h2><p><b>iPhone:</b> en Safari, Compartir y «Añadir a pantalla de inicio».<br /><b>Android:</b> en Chrome, menú y «Instalar aplicación».</p>
    {cloud ? <Account d={d} /> : <><h2>Funciona en esta demo</h2><ul>{works.map(x => <li key={x}>{x}</li>)}</ul><h2>Todavía no</h2><ul>{not.map(x => <li key={x}>{x}</li>)}</ul>
    <button className="btn alt" onClick={() => { reset(); toast('Demo reiniciada'); go('') }}>Borrar mis pruebas y reiniciar</button></>}</>
}
function Add({ d, close, open }: { d: Db; close: () => void; open?: string }) {
  const now = today(), all = visible(d).filter(p => p.state !== 'cancelado' && p.state !== 'borrador'), past = all.filter(p => isDone(p) || (p.date && p.date <= now)).sort((a, b) => b.date.localeCompare(a.date)), cand = [...past, ...all.filter(p => !past.includes(p)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))], [pid, setPid] = useState(cand.find(x => x.id === open)?.id ?? cand[0]?.id), [q, setQ] = useState(false), p = cand.find(x => x.id === pid)
  if (q && p) return <Sheet title="Frase célebre" onClose={close}><QuoteForm d={d} plan={p} done={() => { close(); go('plan/' + p.id) }} /></Sheet>
  return <Sheet title="Añadir" onClose={close}><div className="adds">{p && <><label>Fotos<small>De cualquier plan</small><input type="file" accept="image/*" multiple onChange={async e => { await addPhotos(e.target.files, p.id, d.me); close(); go('plan/' + p.id) }} /></label><button onClick={() => setQ(true)}>Frase<small>Antes de que se olvide</small></button></>}<a href="#/idea" onClick={close}>Idea<small>En diez segundos</small></a><a href="#/nuevo" onClick={close}>Plan<small>Con fecha o sin ella</small></a></div>
    {p && <Field label="Fotos y frases se guardan en"><select value={pid} onChange={e => setPid(e.target.value)}>{cand.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>}{!p && <p className="muted">Las fotos y las frases se guardan dentro de un plan. Crea el primero y aparecerán aquí.</p>}</Sheet>
}
// popover: así se ve también por encima de las ventanas modales
const Toast = ({ t }: { t: string }) => <div className="toast" role="status" popover="manual" ref={e => { if (e && !e.matches(':popover-open')) e.showPopover() }}>{t}</div>
/** Iconos de la barra, dibujados como aplicaciones. */
const ICON: Record<string, ReactNode> = {
  '': <><rect x="7" y="9" width="26" height="21" rx="5" fill="#fff" /><rect x="10" y="13" width="9" height="8" rx="1.500" fill="#a81250" /><rect x="21" y="13" width="9" height="8" rx="1.500" fill="#a81250" /><rect x="15" y="5.500" width="10" height="5" rx="1.500" fill="#ffd166" /><circle cx="12" cy="25.500" r="2" fill="#ffd166" /><circle cx="28" cy="25.500" r="2" fill="#ffd166" /><rect x="9" y="30" width="5" height="4" rx="1.500" fill="#5b0b2d" /><rect x="26" y="30" width="5" height="4" rx="1.500" fill="#5b0b2d" /></>,
  planes: <><rect x="7" y="8" width="26" height="25" rx="5" fill="#fff" /><path d="M7 16v-3a5 5 0 0 1 5-5h16a5 5 0 0 1 5 5v3z" fill="#ff5a4f" /><path d="M14 5.500v5M26 5.500v5" stroke="#7b1d18" strokeWidth="2.500" strokeLinecap="round" /><path d="M13.500 24.500l4.500 4 8.500-8" fill="none" stroke="#12664f" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" /></>,
  mapa: <><path d="M5 26q9-3 12-9l4-6 4 6q3 5 10 8-4 9-16 9-10 0-14-8z" fill="#7fc79c" /><path d="M17 17l4-6 4 6-2.500-1L21 18l-1.500-2z" fill="#fff" /><path d="M28 6a5.500 5.500 0 0 1 5.500 5.500C33.500 15.500 28 21 28 21s-5.500-5.500-5.500-9.500A5.500 5.500 0 0 1 28 6z" fill="#e0246f" /><circle cx="28" cy="11.500" r="2.200" fill="#fff" /></>,
  recuerdos: <><rect x="12" y="6" width="20" height="23" rx="2" fill="#fbe3b5" transform="rotate(9 22 17)" /><rect x="8" y="8" width="21" height="25" rx="2" fill="#fff" transform="rotate(-6 18 20)" /><g transform="rotate(-6 18 20)"><path d="M10.500 10.500h16v15h-16z" fill="#f4915f" /><circle cx="21.500" cy="15" r="2.500" fill="#ffe7a3" /><path d="M10.500 25.500l5.500-8 4 5 2.500-2.500 4 5.500z" fill="#5a2a4f" /></g></>,
}
const Tab = ({ k, t, on }: { k: string; t: string; on: boolean }) => <a href={'#/' + k} className={'app-' + (k || 'inicio')} aria-current={on ? 'page' : undefined}><svg viewBox="0 0 40 40" aria-hidden="true">{ICON[k]}</svg><span>{t}</span></a>
function App() {
  const h = useHash(), look = lookOf(useDb())
  useEffect(() => { document.documentElement.dataset.look = look
    const f = () => { document.querySelector('meta[name=theme-color]')?.setAttribute('content', LOOKS.find(l => l[0] === look)![2][0]) }
    if (document.querySelector('.entrando')) addEventListener('guagua-dentro', f, { once: true }); else f()
    return () => removeEventListener('guagua-dentro', f) }, [look])
  const t = useToast()
  useEffect(() => { if (!cloud) (window as { guaguaLista?: () => void }).guaguaLista?.() }, [])
  return <>{cloud ? <Gate hash={h}><Shell h={h} /></Gate> : <Shell h={h} />}{t && <Toast key={t} t={t} />}</>
}
function Shell({ h }: { h: string }) {
  const d = useDb(), [a, b = ""] = h.split('/'), [add, setAdd] = useState(false), [film, setFilm] = useState(false), p = a === 'plan' ? visible(d).find(x => x.id === b) : undefined, [why, setWhy] = useState(false), [deep, setDeep] = useState(false), over = !a || a === 'recuerdos' || !!p
  // la primera vez en este móvil se cuenta la idea, cuando la guagua ya ha pasado
  useEffect(() => { if (seenWhy()) return; const f = () => setWhy(true); if (!document.getElementById('intro')) return f(); addEventListener('guagua-dentro', f, { once: true }); return () => removeEventListener('guagua-dentro', f) }, [])
  // la cabecera es transparente sobre la portada y se vuelve sólida al bajar
  useEffect(() => { const f = () => setDeep(scrollY > 220); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [h])
  const mem = a === 'recuerdos' || (p && isDone(p)), play = () => setFilm(true)
  return <div className={(mem ? 'app night' : 'app') + (over ? ' over' : '') + (over && !deep ? ' clear' : '')}>
    <header className="top">{['plan', 'nuevo', 'editar', 'idea'].includes(a) ? <button className="back" onClick={() => history.length > 1 ? history.back() : go('')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>Volver</button> : <a href="#/" className="logo">La Guagua</a>}{!cloud && <span className="demo">Demostración</span>}<a href="#/perfil" aria-label="Tu perfil"><Avatar m={d.members.find(m => m.id === d.me)} /></a></header>
    <main key={h + d.view}>{a === 'planes' ? <Plans d={d} tab={b} /> : a === 'mapa' ? <MapPage d={d} all={visible(d)} /> : a === 'recuerdos' ? <Memories d={d} play={play} /> : a === 'perfil' ? <Profile d={d} why={() => setWhy(true)} /> : a === 'idea' ? <IdeaForm d={d} /> : a === 'nuevo' ? <PlanForm d={d} ideaId={b} /> : a === 'editar' ? <PlanForm d={d} id={b} /> : a === 'plan' ? p ? isDone(p) ? <Chapter p={p} d={d} /> : <PlanPage p={p} d={d} /> : <div className="empty big"><h1>Este plan no está aquí</h1><a className="btn" href="#/planes">Ver planes</a></div> : <Home d={d} play={play} why={() => setWhy(true)} />}</main>
    <nav className="bar" aria-label="Principal"><Tab k="" t="Inicio" on={!a} /><Tab k="planes" t="Planes" on={['planes', 'nuevo', 'editar', 'idea'].includes(a) || (!!p && !isDone(p))} /><button onClick={() => setAdd(true)} className="app-mas"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 10v20M10 20h20" fill="none" stroke="#fff" strokeWidth="4.500" strokeLinecap="round" /></svg><span>Añadir</span></button><Tab k="mapa" t="Mapa" on={a === 'mapa'} /><Tab k="recuerdos" t="Recuerdos" on={!!mem} /></nav>
    {add && <Add d={d} close={() => setAdd(false)} open={p?.id} />}{film && <Recap d={d} close={() => setFilm(false)} />}{why && <Why close={() => setWhy(false)} />}</div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', async () => {
  try {
    await navigator.serviceWorker.register('./sw.js'); await navigator.serviceWorker.ready
    // guarda lo ya cargado, para que funcione sin conexión desde la primera visita
    const own = performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(location.origin) && !u.endsWith('sw.js'))
    await (await caches.open('guagua-v5')).addAll([...new Set(own)])
  } catch { /* sin modo sin conexión */ }
})
