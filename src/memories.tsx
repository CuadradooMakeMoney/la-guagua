import { useEffect, useId, useRef, useState } from 'react'
import type { Db, Plan } from './types'
import { Bus, Cover, Island, Pic, World, bestPhoto } from './art'
import { Avatar, By, Field, People, Sheet, nameOf } from './ui'
import { Comments, Hero, PlanRow } from './plans'
import { act, canEdit, cloud, copy, download, fmt, going, lived, short, shrink, toast, today, turned, uid, when } from './store'
import { day } from './lista'
import { MUNIS, at, locate, where } from './geo'
import { upload } from './cloud'

export function Memories({ d, play }: { d: Db; play: () => void }) {
  const [t, setT] = useState('cap'), l = lived(d), quotes = l.flatMap(p => p.quotes.map(q => ({ q, p }))), favs = l.flatMap(p => p.photos.filter(f => f.fav.length).map(f => ({ f, p })))
  const n = l.reduce((a, p) => a + p.photos.length, 0), top = [...l].reverse().find(p => p.cover || p.photos.length) ?? l.at(-1)
  return <div className="dark"><div className="hero short">{top ? <Cover p={top} /> : <World n="vivac" y={50} />}<div className="hx"><h1>Recuerdos</h1><p>{l.length ? `${l.length === 1 ? 'Un plan vivido' : `${l.length} planes vividos`}, ${n === 1 ? 'una foto' : `${n} fotos`} y ${quotes.length === 1 ? 'una frase' : `${quotes.length} frases`}` : 'Aquí se queda todo lo que hagamos'}</p></div></div>
    {l.length > 0 && <button className="recap" onClick={play}><World n="mapa" y={42} /><span><b>Volver a recorrer el año</b>{d.view === 'final' ? 'Todo 2027, parada a parada' : 'La guagua pasa por cada plan. Se va llenando sola.'}</span></button>}
    <nav className="tabs">{[['cap', 'Capítulos'], ['fra', 'Frases'], ['fav', 'Fotos favoritas']].map(([k, n]) => <button key={k} aria-pressed={t === k} onClick={() => setT(k)}>{n}</button>)}</nav>
    {!l.length && <div className="empty"><b>Aún no hay recuerdos</b><p>El primero llega con el próximo plan: cuando lo hagáis, pulsad «Ya lo hemos hecho» y se convierte en capítulo.</p></div>}
    {t === 'cap' && l.length > 0 && l.length < 6 && <p className="como">Para traer un plan aquí, ábrelo y pulsa «Ya lo hemos hecho».</p>}
    {t === 'cap' && [...l].reverse().map(p => { const side = p.photos.filter(f => f.id !== (p.cover ? '' : bestPhoto(p)?.id)).slice(0, 2); return <a className={'tale n' + side.length} key={p.id} href={'#/plan/' + p.id}><div className="mosaic"><div><Cover p={p} /></div>{side.map(f => <div key={f.id}><Pic p={f} /></div>)}</div><h3>{p.title}</h3><p>{fmt(p.date)}. {where(p)}</p>{p.quotes[0] && <q>{p.quotes[0].text}</q>}</a> })}
    {t === 'fra' && l.length > 0 && !quotes.length && <div className="empty"><b>Nadie ha dicho nada memorable todavía</b><p>Las frases se apuntan dentro de cada plan.</p></div>}{t === 'fav' && l.length > 0 && !favs.length && <div className="empty"><b>Aquí van las mejores fotos de todos los planes</b><p>Abre cualquier foto, pulsa «Favorita» y aparecerá aquí para todo el grupo.</p></div>}
    {t === 'fra' && quotes.map(({ q, p }) => <blockquote key={q.id}><p>{q.text}</p><footer><By id={q.said} d={d}>{nameOf(d, q.said)}, en <a href={'#/plan/' + p.id}>{p.title}</a>, {day(p.date, today()).toLowerCase()}</By></footer></blockquote>)}
    {t === 'fav' && <div className="grid">{favs.map(({ f, p }) => <a key={f.id} href={'#/plan/' + p.id} aria-label={`Foto de ${p.title}, ${day(p.date, today()).toLowerCase()}`}><Pic p={f} /></a>)}</div>}</div>
}
/** Sube fotos a un plan y dice cuántas han entrado. Con `fresh`, el plan se crea junto a la primera foto, así nunca queda uno vacío. */
export async function addPhotos(files: FileList | null, planId: string, me: string, fresh?: Plan) {
  let n = 0; const all = Array.from(files ?? [])
  for (const [i, f] of all.entries()) { if (cloud) toast(all.length > 1 ? `Subiendo ${i + 1} de ${all.length}…` : 'Subiendo la foto…'); try { const src = await shrink(f), path = cloud ? await upload(src, me) : undefined; let on = false; if (!act(x => { if (fresh && !n) x.plans.push(structuredClone(fresh)); const p = x.plans.find(p => p.id === planId); if (p) { on = true; p.photos.push({ id: uid(), by: x.me, src, path, fav: [], comments: [] }) } })) break; if (!on) { toast('Ese plan ya no está'); break } n++ } catch { toast('Una foto no se ha podido añadir') } }
  if (n) toast(n === 1 ? 'Foto añadida' : `${n} fotos añadidas`)
  return n
}
export function QuoteForm({ d, plan, fresh, done }: { d: Db; plan: Plan; fresh?: boolean; done: () => void }) {
  return <form className="form" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k)).trim(); if (!fresh && !d.plans.some(p => p.id === plan.id)) return toast('Ese plan ya no está'); if (act(x => { if (fresh) x.plans.push(structuredClone(plan)); x.plans.find(p => p.id === plan.id)!.quotes.push({ id: uid(), by: d.me, said: g('said'), text: g('text'), ctx: g('ctx') }) })) { toast('Frase guardada'); done() } }}>
    <p>En <b>{plan.title}</b>, {(plan.date ? day(plan.date, today()) : when(plan)).toLowerCase()}</p><Field label="La frase"><textarea name="text" required rows={2} maxLength={200} autoFocus /></Field><Field label="¿Quién la dijo?"><select name="said">{d.members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field><Field label="Contexto, para entenderla en diez años"><input name="ctx" maxLength={140} /></Field><button className="btn">Guardar frase</button></form>
}
/** Fotos y frases de un plan, antes o después de hacerlo. */
export function Moments({ p, d }: { p: Plan; d: Db }) {
  const [view, setView] = useState(-1), [q, setQ] = useState(false), upd = (f: (x: Plan) => void) => act(x => f(x.plans.find(y => y.id === p.id)!))
  return <div className="moments">
    <h2>Fotos</h2><div className={'grid album' + (p.photos.length ? '' : ' none')}>{p.photos.map((f, i) => <button key={f.id} onClick={() => setView(i)} aria-label={`Abrir foto ${i + 1}`}><Pic p={f} /></button>)}<label className="add"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Añadir fotos<input type="file" accept="image/*" multiple onChange={e => { void addPhotos(e.target.files, p.id, d.me); e.target.value = '' }} /></label></div>
    <h2>Frases célebres</h2>{!p.quotes.length && <p className="muted">Lo que se dijo y no se puede olvidar.</p>}{p.quotes.map(x => <blockquote key={x.id}><p>{x.text}</p><footer><By id={x.said} d={d}>{nameOf(d, x.said)}{x.ctx && '. ' + x.ctx}{(x.by === d.me || x.said === d.me) && <button className="lnk" onClick={() => upd(y => { y.quotes = y.quotes.filter(z => z.id !== x.id) })}>Quitar</button>}</By></footer></blockquote>)}<button className="btn alt" onClick={() => setQ(true)}>Añadir una frase</button>
    {q && <Sheet title="Frase célebre" onClose={() => setQ(false)}><QuoteForm d={d} plan={p} done={() => setQ(false)} /></Sheet>}
    {view >= 0 && p.photos[view] && <Viewer p={p} d={d} start={view} close={() => setView(-1)} />}</div>
}
/** Portada viva: pasa despacio por las fotos del día. La elegida como portada va primero. */
function Slides({ p }: { p: Plan }) {
  const fs = p.photos.filter(f => f.path !== p.coverPath || !p.coverPath).slice(0, 6), [i, setI] = useState(0), first = p.cover ? 1 : 0, n = first + (first ? fs.length : Math.max(1, fs.length)), best = bestPhoto(p), list = first ? fs : [...fs].sort((a, b) => +(b.id === best?.id) - +(a.id === best?.id))
  useEffect(() => { if (n < 2 || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const t = setInterval(() => setI(k => (k + 1) % n), 5200); return () => clearInterval(t) }, [n])
  return <div className="slides">{(first || !list.length) && <div className={i === 0 ? 'on' : ''}><Cover p={p} /></div>}{list.map((f, k) => <div key={f.id} className={i === k + first ? 'on' : ''}><Pic p={f} /></div>)}</div>
}
export function Chapter({ p, d }: { p: Plan; d: Db }) {
  const [who, setWho] = useState(false), upd = (f: (x: Plan) => void) => act(x => f(x.plans.find(y => y.id === p.id)!))
  return <article className="dark chapter"><Hero p={p} d={d} edit={canEdit(p, d)} media={<Slides p={p} />}><p className="when">{fmt(p.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p><h1>{p.title}</h1><p>{where(p)}</p></Hero>
    <div className="crew"><People ids={going(p)} d={d} /><p>{going(p).length ? going(p).map(i => nameOf(d, i)).join(', ').replace(/, ([^,]*)$/, ' y $1') : 'Falta apuntar quién estuvo'}</p>{canEdit(p, d) && <button className="lnk" onClick={() => setWho(true)}>Quién estuvo</button>}</div>
    {p.desc && <p className="lead">{p.desc}</p>}
    <Moments p={p} d={d} />
    <h2>Lo mejor del día</h2>{!p.best.length && <p className="muted">¿Con qué momento te quedas?</p>}<Comments list={p.best} d={d} label="Tu momento favorito" add={t => upd(x => { x.best.push({ id: uid(), by: d.me, text: t }) })} del={k => upd(x => { x.best = x.best.filter(c => c.id !== k) })} />
    {canEdit(p, d) && <p className="stack" style={{ marginTop: 24 }}><a className="btn alt" href={'#/editar/' + p.id}>Editar capítulo</a></p>}
    {who && <Sheet title="Quién estuvo" onClose={() => setWho(false)}><div className="who">{d.members.map(m => { const on = p.rsvp[m.id] === 'si'; return <button key={m.id} aria-pressed={on} onClick={() => upd(x => { x.rsvp[m.id] = on ? 'no' : 'si' })}><Avatar m={m} />{m.name}</button> })}</div></Sheet>}</article>
}
function Viewer({ p, d, start, close }: { p: Plan; d: Db; start: number; close: () => void }) {
  const [i, setI] = useState(start), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), box = useRef<HTMLDivElement>(null), dlg = useRef<HTMLDialogElement>(null), f = p.photos[Math.min(i, p.photos.length - 1)]
  useEffect(() => { dlg.current?.showModal(); box.current?.children[start]?.scrollIntoView({ behavior: 'instant' as ScrollBehavior }) }, [start])
  const upd = (g: (x: typeof f) => void) => act(x => g(x.plans.find(y => y.id === p.id)!.photos.find(y => y.id === f.id)!)), on = f.fav.includes(d.me)
  const step = (n: number) => box.current?.children[Math.max(0, Math.min(p.photos.length - 1, i + n))]?.scrollIntoView({ behavior: 'smooth' })
  return <dialog className="viewer" ref={dlg} aria-label="Fotos" onCancel={e => { e.preventDefault(); close() }} onKeyDown={e => { if ((e.target as HTMLElement).tagName === 'INPUT') return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}>
    <header><By id={f.by} d={d} s={28}>{i + 1} de {p.photos.length}. De {nameOf(d, f.by)}</By><button onClick={close}>Cerrar</button></header>
    <div className="roll" ref={box} onScroll={e => { const b = e.currentTarget; setI(Math.round(b.scrollLeft / b.clientWidth)) }}>{p.photos.map(x => <div key={x.id}><Pic p={x} /></div>)}</div>
    <footer><button aria-pressed={on} onClick={() => upd(x => { x.fav = on ? x.fav.filter(k => k !== d.me) : [...x.fav, d.me] })}>Favorita, {f.fav.length}</button><button onClick={() => setOpen(!open)} aria-expanded={open}>Comentar, {f.comments.length}</button>{f.src && <button onClick={async () => { try { download(`la-guagua-${p.date}-${i + 1}.jpg`, await (await fetch(f.src!)).blob()) } catch { toast('No se ha podido descargar') } }}>Descargar</button>}{f.by === d.me && f.src && f.fav.every(k => k === d.me) && f.comments.every(c => c.by === d.me) && <button disabled={busy} onClick={async () => { setBusy(true); try { const src = await turned(await (await fetch(f.src!)).blob()), path = cloud ? await upload(src, d.me) : undefined; act(x => { const y = x.plans.find(z => z.id === p.id)!, k = y.photos.findIndex(z => z.id === f.id); y.photos[k] = { ...f, id: uid(), src, path, comments: f.comments.map(c => ({ ...c, id: uid() })) }; if (f.path && y.coverPath === f.path && canEdit(y, x)) { y.coverPath = path; y.cover = src } }) } catch { toast('No se ha podido girar') } setBusy(false) }}>{busy ? 'Girando…' : 'Girar'}</button>}{f.by === d.me && <button onClick={() => { const last = p.photos.length === 1; act(x => { const y = x.plans.find(z => z.id === p.id)!; y.photos = y.photos.filter(z => z.id !== f.id) }); if (last) close(); else setI(Math.max(0, i - 1)) }}>Borrar</button>}</footer>
    {open && <Comments list={f.comments} d={d} add={t => upd(x => { x.comments.push({ id: uid(), by: d.me, text: t }) })} del={k => upd(x => { x.comments = x.comments.filter(c => c.id !== k) })} />}</dialog>
}

/* ---------- recapitulación ---------- */
const FULL = [0, 0, 780, 640], ease = (k: number) => k * k * (3 - 2 * k)
export function Recap({ d, close }: { d: Db; close: () => void }) {
  const [stops] = useState(() => lived(d).filter(p => d.view === 'hoy' || p.date.startsWith('2027'))), [i, setI] = useState(-1), [show, setShow] = useState(false), [paused, setPaused] = useState(false)
  const [cam, setCam] = useState({ box: FULL, x: at('La Laguna')[0], y: at('La Laguna')[1], flip: false }), camR = useRef(cam), dlg = useRef<HTMLDialogElement>(null), end = i >= stops.length, p = stops[i]
  useEffect(() => { dlg.current?.showModal() }, [])
  // viaje: la guagua se mueve mientras la cámara se abre y vuelve a cerrarse sobre el destino
  useEffect(() => {
    if (i < 0) return
    setShow(false)
    const from = camR.current, [x, y] = end || !stops[i].muni ? [from.x, from.y] : at(stops[i].muni), to = end ? FULL : [x - 130, y - 125, 260, 213], still = matchMedia('(prefers-reduced-motion:reduce)').matches, dur = still ? 1 : 2600, t0 = performance.now()
    let id = 0
    const f = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / dur)), a = ease(Math.min(1, k / .3)), m = ease(Math.min(1, Math.max(0, (k - .2) / .55))), z = ease(Math.max(0, (k - .65) / .35))
      const c = { box: FULL.map((v, n) => { const o = from.box[n] + (v - from.box[n]) * a; return o + (to[n] - o) * z }), x: from.x + (x - from.x) * m, y: from.y + (y - from.y) * m - Math.sin(m * Math.PI) * 26, flip: x < from.x }
      camR.current = c; setCam(c); if (k < 1) id = requestAnimationFrame(f); else setShow(true)
    }
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id)
  }, [i, end, stops])
  useEffect(() => { if (!show || paused || end || i < 0) return; const t = setTimeout(() => setI(i + 1), 5200); return () => clearTimeout(t) }, [show, paused, i, end])
  const munis = new Set(stops.map(s => s.muni).filter(Boolean)).size, photos = stops.reduce((n, s) => n + s.photos.length, 0)
  return <dialog className="film" ref={dlg} aria-label="Recapitulación del año" onCancel={e => { e.preventDefault(); close() }}>
    <Island plain viewBox={cam.box.map(v => v.toFixed(1)).join(' ')}>{stops.slice(0, Math.max(0, i)).filter(s => s.muni).map(s => { const [x, y] = at(s.muni); return <circle key={s.id} cx={x} cy={y} r="7" fill="var(--hot)" stroke="#fff" strokeWidth="2" /> })}<g transform={`translate(${cam.x} ${cam.y})`}><Bus flip={cam.flip} /></g></Island>
    <header><div className="prog">{stops.map((s, n) => <i key={s.id} className={n <= i ? 'on' : ''} />)}</div><button onClick={close}>Salir</button></header>
    {i < 0 && <div className="title"><h1>Nuestro año</h1><p>{stops.length === 1 ? 'Una parada' : `${stops.length} paradas`}. {d.view === 'final' ? 'Ejemplo de cómo terminaría 2027.' : 'Lo que llevamos vivido.'}</p><button className="btn" onClick={() => setI(0)} disabled={!stops.length}>Arrancar</button></div>}
    {show && p && <div className="scene-card" key={p.id}><div className="shots">{p.photos.slice(0, 3).map((f, n) => <div key={f.id} style={{ rotate: [-5, 4, -2][n] + 'deg', animationDelay: n * .45 + 's' }}><Pic p={f} /></div>)}</div><small>{fmt(p.date)}</small><h1>{p.title}</h1>{p.quotes[0] && <p className="hand">«{p.quotes[0].text}»<br /><span>{nameOf(d, p.quotes[0].said)}</span></p>}</div>}
    {show && end && <div className="title"><h1>Y todo esto, juntos</h1><p>{stops.length} planes, {munis} {munis === 1 ? 'municipio' : 'municipios'}, {photos} fotos.</p><button className="btn" onClick={() => setI(0)}>Otra vez</button><button className="btn alt" onClick={() => copy(`Nuestro año en La Guagua: ${stops.length} planes, ${munis} municipios y ${photos} fotos.`)}>Copiar resumen</button></div>}
    {i >= 0 && !end && <footer><button onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>Anterior</button><button onClick={() => setPaused(!paused)}>{paused ? 'Seguir' : 'Pausar'}</button><button onClick={() => setI(i + 1)}>Siguiente</button></footer>}</dialog>
}

/* ---------- mapa y pasaporte ---------- */
export function MapPage({ d, all }: { d: Db; all: Plan[] }) {
  const [f, setF] = useState('todo'), [sel, setSel] = useState(''), [until, setUntil] = useState(12), l = lived(d), seen = new Set(l.map(p => p.muni).filter(Boolean))
  const inTime = (p: Plan) => !p.date || p.date < '2027' || +p.date.slice(5, 7) <= until
  const past = f === 'ideas' || f === 'prox' ? [] : l.filter(inTime), next = f === 'ideas' || f === 'vis' ? [] : all.filter(p => p.state !== 'realizado' && !['cancelado', 'borrador'].includes(p.state) && inTime(p)), ideas = f === 'ideas' || f === 'todo' ? d.ideas.filter(i => locate(i.muni) && !d.plans.some(p => p.ideaId === i.id)).map(i => ({ ...i, muni: locate(i.muni) })) : [], lost = [...past, ...next].filter(p => !p.muni)
  const here = { past: past.filter(p => p.muni === sel), next: next.filter(p => p.muni === sel), ideas: ideas.filter(i => i.muni === sel) }, spots = [...new Set([...ideas, ...next, ...past].map(x => x.muni).filter(Boolean))]
  return <><div className="sea"><h1>Mapa</h1><div className="chips">{[['todo', 'Todo'], ['vis', 'Visitado'], ['prox', 'Próximo'], ['ideas', 'Ideas']].map(([k, t]) => <button key={k} aria-pressed={f === k} onClick={() => { setF(k); setSel('') }}>{t}</button>)}</div>
    <Island>{spots.map(m => { const [x, y] = at(m), v = past.some(p => p.muni === m), n = next.some(p => p.muni === m), name = `${m}: ${v ? 'visitado' : n ? 'próximo' : 'idea'}`; return <g key={m} role="button" tabIndex={0} aria-label={name} className="pin" onClick={() => setSel(m)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(m) } }}><circle cx={x} cy={y} r="40" fill="transparent" /><Pin x={x} y={y} on={sel === m} color={v ? 'var(--hot)' : n ? '#fff' : '#ffd75e'} plan={past.find(p => p.muni === m)} /></g> })}</Island>
    <p className="key"><i style={{ background: 'var(--hot)' }} />Visitado <i style={{ background: '#fff' }} />Próximo <i style={{ background: '#ffd75e' }} />Idea</p></div>
    {d.view === 'final' && <label className="field"><span>Hasta {['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][until - 1]}</span><input type="range" min={1} max={12} value={until} onChange={e => setUntil(+e.target.value)} /></label>}
    {sel ? <section aria-live="polite"><h2>{sel}</h2>{[...here.past, ...here.next].map(p => <a className={'prow ' + p.kind} key={p.id} href={'#/plan/' + p.id}><div className="thumb"><Cover p={p} /></div><div><small>{p.date ? short(p.date) : 'Buscando fecha'}</small><b>{p.title}</b><span>{p.photos.length} {p.photos.length === 1 ? 'foto' : 'fotos'}, {p.quotes.length} {p.quotes.length === 1 ? 'frase' : 'frases'}</span></div></a>)}{here.ideas.map(i => <a className="prow" key={i.id} href="#/planes/ideas"><div><small>Idea</small><b>{i.title}</b></div></a>)}</section> : <p className="muted" style={{ marginTop: 16 }}>{spots.length ? 'Toca un punto para ver qué pasó allí.' : 'Los puntos aparecen solos cuando un plan o una idea tiene ubicación.'}</p>}
    {!sel && lost.length > 0 && <section><h2>Sin sitio en el mapa</h2>{lost.map(p => <PlanRow key={p.id} p={p} />)}</section>}
    <h2>Pasaporte del grupo</h2><p><b className="num">{seen.size}</b> de 31 municipios. Sin prisa: no hace falta completarlos.</p><div className="munis">{Object.keys(MUNIS).map(m => <span key={m} className={seen.has(m) ? 'on' : ''}>{m}</span>)}</div>
    <Stamps list={l} /></>
}
/** Chincheta: si el sitio ya tiene foto, la enseña. */
function Pin({ x, y, on, color, plan }: { x: number; y: number; on: boolean; color: string; plan?: Plan }) {
  const src = plan && (plan.cover ?? bestPhoto(plan)?.src), id = useId(), r = src ? 27 : 15, up = src ? 46 : 30
  return <g transform={`translate(${x} ${y})${on ? ' scale(1.25)' : ''}`}><ellipse rx="9" ry="4" fill="#0006" /><path d={`M0 0L${-r * .55} ${-up + r * .62}h${r * 1.1}z`} fill={color} /><circle cy={-up} r={r} fill={color} />{src ? <><clipPath id={id}><circle cy={-up} r={r - 4} /></clipPath><image href={src} x={-r} y={-up - r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} /></> : <circle cy={-up} r="5.500" fill="#10262b" />}</g>
}
export const Stamps = ({ list }: { list: Plan[] }) => <div className="stamps">{list.map((p, i) => <a key={p.id} href={'#/plan/' + p.id} style={{ rotate: [-6, 4, -2, 7][i % 4] + 'deg', color: ['#0f4b3c', '#b3124f', '#1b6f94', '#9a4a12'][i % 4] }}><b>{p.muni || p.title}</b><span>{short(p.date)}</span></a>)}</div>
