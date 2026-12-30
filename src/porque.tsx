import { useEffect, useRef, useState } from 'react'
import { World } from './art'

/** Por qué se llama así y cómo funciona, en cinco pantallas. */
const PAGES: [string, number, string, string][] = [
  ['guagua', 70, 'La guagua somos nosotros', 'Tranquilidad: no hay que alquilar ninguna. Es una forma de decirlo. En un coche caben cinco; en una guagua cabemos todos, y va parando para recoger a cada uno.'],
  ['dentro', 78, 'Cada mes conduce uno', 'Conducir es organizar el plan de ese mes: pensar el sitio, el día y cómo vamos. Los demás, a subirse. Así cada mes tiene el toque de alguien distinto.'],
  ['mapa', 45, 'Una isla, doce meses', 'Cada trimestre toca una zona de Tenerife, para llegar por fin a esos sitios a los que nunca vamos. Julio y agosto, vía libre.'],
  ['empujar', 80, 'Y si se atasca, empujamos', 'Es por y para nosotros, pero puede venir quien quiera. La condición es la misma para todos: echar una mano.'],
  ['vivac', 50, 'Lo vivido se queda aquí', 'Las fotos, las frases y lo mejor de cada día. Cuando acabe 2027, lo volvemos a recorrer entero.'],
]
const SEEN = 'guagua-porque'
export const seenWhy = () => { try { return !!localStorage.getItem(SEEN) } catch { return true } }
export function Why({ close }: { close: () => void }) {
  const [i, setI] = useState(0), dlg = useRef<HTMLDialogElement>(null), last = i === PAGES.length - 1, end = () => { try { localStorage.setItem(SEEN, '1') } catch { /* volverá a salir */ } close() }
  useEffect(() => { dlg.current?.showModal() }, [])
  const [n, y, t, x] = PAGES[i]
  return <dialog className="why" ref={dlg} aria-label="Por qué una guagua" onCancel={e => { e.preventDefault(); end() }}>
    <div className="pic" key={n}><World n={n} y={y} /></div>{!last && <link rel="prefetch" as="image" href={`./mundo/${PAGES[i + 1][0]}.webp`} />}
    <header><div className="prog">{PAGES.map((q, k) => <i key={q[0]} className={k <= i ? 'on' : ''} />)}</div><button className="glass" onClick={end}>{last ? 'Cerrar' : 'Saltar'}</button></header>
    <div className="say" aria-live="polite" key={i}><h1>{t}</h1><p>{x}</p><div>{i > 0 && <button className="btn clear" onClick={() => setI(i - 1)}>Atrás</button>}<button className="btn" onClick={() => last ? end() : setI(i + 1)}>{last ? 'Subirme' : 'Seguir'}</button></div></div></dialog>
}
