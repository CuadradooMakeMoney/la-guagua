import { useEffect, useRef, useState } from 'react'
import type { Db, Plan } from './types'
import { Cover } from './art'
import { Field, Sheet, go } from './ui'
import { QuoteForm, addPhotos } from './memories'
import { today, uid, visible, when } from './store'
import { choices, day, groups } from './lista'
import { where } from './geo'
import { guess } from './palabras'
import { blank } from './seed'

const MANY = 8
const label = (p: Plan) => p.date ? day(p.date, today()) : when(p)
type To = { plan: Plan; fresh?: boolean }
/** El «+». Fotos y frases siempre preguntan de qué plan son: con el tiempo habrá muchos con el mismo nombre. */
export function Add({ d, close, open }: { d: Db; close: () => void; open?: string }) {
  const [what, setWhat] = useState<'fotos' | 'frase'>('fotos'), [step, setStep] = useState<'menu' | 'lista' | 'nuevo' | 'frase' | 'subiendo'>('menu'), [find, setFind] = useState(''), [to, setTo] = useState<To>()
  const files = useRef<HTMLInputElement>(null), aim = useRef<To>(undefined), here = useRef(true), all = visible(d), many = choices(all).length > MANY, list = groups(all, today(), open, many ? find : '')
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])
  useEffect(() => { document.querySelector('.sheet[open]')?.scrollTo(0, 0) }, [step])
  const start = (w: typeof what) => { setWhat(w); setStep('lista') }
  // la galería se abre en el mismo toque: en iPhone no vale hacerlo después
  const choose = (t: To) => { if (what === 'fotos') { aim.current = t; files.current!.value = ''; files.current!.click() } else { setTo(t); setStep('frase') } }
  const send = async (f: FileList | null) => {
    const t = aim.current; if (!t || !f?.length) return
    setTo(t); setStep('subiendo'); const n = await addPhotos(f, t.plan.id, d.me, t.fresh ? t.plan : undefined)
    if (!here.current) return // cerró la ventana mientras subían: no se le mueve de donde esté
    if (n) { close(); go('plan/' + t.plan.id) } else setStep('lista')
  }
  const back = (s: typeof step, t: string) => <button className="lnk volver" onClick={() => setStep(s)}>{t}</button>
  return <Sheet title={step === 'menu' ? 'Añadir' : step === 'frase' ? 'Frase célebre' : step === 'nuevo' ? 'No es de ningún plan' : step === 'subiendo' ? 'Subiendo fotos' : what === 'fotos' ? '¿De qué plan son las fotos?' : '¿De qué plan es la frase?'} onClose={close}>
    <input ref={files} className="oculto" type="file" accept="image/*" multiple tabIndex={-1} aria-hidden="true" onChange={e => void send(e.target.files)} />
    {step === 'menu' && <div className="adds"><button onClick={() => start('fotos')}>Fotos<small>Eliges de qué plan son</small></button><button onClick={() => start('frase')}>Frase<small>Antes de que se olvide</small></button><a href="#/idea" onClick={close}>Idea<small>En diez segundos</small></a><a href="#/nuevo" onClick={close}>Plan<small>Con fecha o sin ella</small></a></div>}
    {step === 'lista' && <div className={many ? 'elegir largo' : 'elegir'}>
      {many && <input type="search" className="busca" aria-label="Buscar un plan" placeholder="Busca por nombre, sitio o mes" value={find} onChange={e => setFind(e.target.value)} />}
      {list.map(g => <section key={g.name}><h3>{g.name}</h3>{g.plans.map(p => <button key={p.id} className={'prow ' + p.kind} onClick={() => choose({ plan: p })}><div className="thumb"><Cover p={p} mini /></div><div><b>{p.title}</b><span>{label(p)}</span><small>{where(p)}</small></div></button>)}</section>)}
      {!list.length && <p className="muted">{find ? `Ningún plan con «${find}».` : 'Todavía no hay ningún plan.'}</p>}
      <div className="otro"><button className="btn alt" onClick={() => setStep('nuevo')}>No es de ningún plan</button></div></div>}
    {step === 'nuevo' && <form className="form" onSubmit={e => {
      e.preventDefault(); const f = new FormData(e.currentTarget), title = String(f.get('title')).trim(), date = String(f.get('date')); if (!title) return
      choose({ fresh: true, plan: { ...blank(), id: uid(), title, date, kind: 'espontaneo', state: 'realizado', min: 1, muni: '', org: [d.me], by: d.me, art: guess(title, ''), rsvp: { [d.me]: 'si' } } })
    }}>{back('lista', 'Volver a los planes')}<p>Una cena que surgió, una tarde cualquiera. Se guarda en Recuerdos como plan espontáneo.</p>
      <Field label="¿Qué fue?"><input name="title" required maxLength={60} placeholder="Cena improvisada" /></Field><Field label="¿Qué día?"><input type="date" name="date" required max={today()} defaultValue={today()} /></Field>
      <button className="btn">{what === 'fotos' ? 'Elegir las fotos' : 'Escribir la frase'}</button></form>}
    {step === 'frase' && to && <>{back('lista', 'Cambiar de plan')}<QuoteForm d={d} plan={to.plan} fresh={to.fresh} done={() => { close(); go('plan/' + to.plan.id) }} /></>}
    {step === 'subiendo' && to && <p>Van a <b>{to.plan.title}</b>, {label(to.plan).toLowerCase()}. Si cierras esta ventana siguen subiendo, pero no cierres la app.</p>}
  </Sheet>
}
