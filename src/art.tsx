import { useId, type ReactNode } from 'react'
import type { Photo, Plan, SceneKey } from './types'
import { COAST, ZONES, ZONE_POLY, path, project } from './geo'

/** El mundo de La Guagua: las mismas escenas del vídeo. [archivo, nombre, altura del encuadre en %] */
export const WORLD: Record<SceneKey, [string, string, number]> = {
  mar: ['charco', 'Charco', 72], monte: ['anaga', 'Bosque', 68], teide: ['teide', 'Atardecer', 66], pueblo: ['guachinche', 'Guachinche', 78], noche: ['acampada', 'Acampada', 78], vivac: ['vivac', 'Vivac', 50],
  kayak: ['kayak', 'Kayak', 82], playa: ['playa', 'Playa', 66], carnaval: ['carnaval', 'Fiesta', 66], drago: ['calle', 'Pueblo', 62], juntos: ['dentro', 'Juntos', 78], guagua: ['guagua', 'La Guagua', 70],
}
const HINTS: [SceneKey, RegExp][] = [['vivac', /vivac|dormir|saco/], ['noche', /acampa|camping|estrella|noche|hoguera/], ['kayak', /kayak|barco|remo|paddle|delfin/], ['carnaval', /carnaval|fiesta|verbena|romeria|disfra|concierto|cumple/], ['pueblo', /guachinche|comida|cena|almuerzo|asadero|barbacoa|vino|bodega|comer/], ['mar', /charco|piscina natural|snorkel|buceo|caleton/], ['playa', /playa|surf|medano|teresitas|benijo/], ['monte', /anaga|bosque|ruta|sendero|laurisilva|barranco|caminata|monte/], ['teide', /teide|canadas|atardecer|mirador|cumbre|amanecer/], ['drago', /pueblo|casco|drago|laguna|orotava|garachico|icod/], ['juntos', /puzzle|juego|casa|peli|karaoke|cafe/]]
/** Portada que mejor pega con lo que se ha escrito. */
export const guess = (t: string): SceneKey => { const x = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return HINTS.find(h => h[1].test(x))?.[0] ?? 'guagua' }
export const World = ({ n, y = 60 }: { n: string; y?: number }) => <img className="scene" src={`./mundo/${n}.webp`} alt="" loading="lazy" decoding="async" style={{ objectPosition: `50% ${y}%` }} />
export function Scene({ k }: { k: SceneKey }) { const [n, , y] = WORLD[k] ?? WORLD.guagua; return <World n={n} y={y} /> }
export const Pic = ({ p }: { p: Photo }) => p.src ? <img src={p.src} alt="" loading="lazy" decoding="async" /> : <Scene k={p.art ?? 'monte'} />
/** La foto que mejor representa un plan vivido: la más marcada como favorita. */
export const bestPhoto = (p: Plan) => p.state === 'realizado' ? [...p.photos].sort((a, b) => b.fav.length - a.fav.length)[0] : undefined
export function Cover({ p }: { p: Plan }) { const f = bestPhoto(p); return p.cover ? <img className="scene" src={p.cover} alt="" /> : f ? <Pic p={f} /> : <Scene k={p.art} /> }

export const Bus = ({ flip = false }: { flip?: boolean }) => <g>
  <ellipse cy="1" rx="40" ry="6" fill="#0004" />
  <g transform={flip ? 'scale(-1 1)' : undefined}><g className="bus-a"><rect x="-39" y="-44" width="78" height="38" rx="8" fill="#e0246f" /><path fill="#fff" d="M-39-19h78v6h-78z" /><path d="M-32-37h14v14h-14zM-15-37H-1v14h-14zM2-37h14v14H2zM20-37h13q3 0 3 5v13H20z" fill="#d8f1f7" />{[-22, 22].map(x => <g key={x}><circle cx={x} cy="-5" r="8" fill="#14191c" /><circle cx={x} cy="-5" r="3" fill="#cfd8dc" /></g>)}</g><g className="bus-b"><path d="M-34-44H8" stroke="#3a2a22" strokeWidth="2"/><rect x="-31" y="-52" width="13" height="8" rx="2" fill="#8a5a3a"/><path d="M-14-47q16-7 32 0-16 5-32 0z" fill="#ffd166"/><path fill="var(--hot)" d="M-41-8v-26q0-8 8-8h47q7 0 10 7l4 9h8q6 0 6 7v11z"/><path fill="#fff1d6" d="M-41-23v-11q0-8 8-8h47q7 0 10 7l5 12z"/><path fill="#234a5c" d="M-35-37h11v10h-11zM-20-37H-9v10h-11zM-5-37H6v10H-5zM10-37h4q4 0 6 5l2 5H10z"/><circle cx="39" cy="-16" r="3" fill="#ffe9a8"/><circle cx="-24" cy="-6" r="8" fill="#1a1716"/><circle cx="-24" cy="-6" r="3.5" fill="#fff1d6"/><circle cx="25" cy="-6" r="8" fill="#1a1716"/><circle cx="25" cy="-6" r="3.5" fill="#fff1d6"/></g></g>
</g>
const [tx, ty] = project(-16.642, 28.272)
export function Island({ children, viewBox = '0 0 780 640', plain = false }: { children?: ReactNode; viewBox?: string; plain?: boolean }) {
  const id = useId()
  return <svg viewBox={viewBox} className="island" role="img" aria-label="Mapa ilustrado de Tenerife">
    <defs><clipPath id={id}><path d={path(COAST)} /></clipPath></defs>
    {[70, 44, 22].map((w, i) => <path key={w} d={path(COAST)} fill="none" stroke="#9fe3e0" strokeOpacity={.07 + i * .08} strokeWidth={w} strokeLinejoin="round" />)}
    <path d={path(COAST)} fill="#06222b" opacity=".55" transform="translate(7 12)" />
    <g clipPath={`url(#${id})`}>{ZONE_POLY.map((z, i) => <path key={i} d={path(z)} fill={plain ? ['#5c574a', '#4c5a52', '#58655d', '#665349'][i] : ZONES[i].color} />)}
      <g stroke="#10231d" strokeWidth="9" strokeLinecap="round" opacity=".07">{COAST.map(([a, b], i) => { const [x, y] = project(a, b), k = .34 + i % 3 * .1; return <path key={i} d={`M${tx + (x - tx) * k} ${ty + (y - ty) * k}Q${tx + (x - tx) * .7 + (i % 2 ? 9 : -9)} ${ty + (y - ty) * .7} ${x} ${y}`} fill="none" /> })}</g><path d={path(COAST)} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="7" />
      <path d={`M${tx - 52} ${ty + 30}Q${tx - 14} ${ty + 8} ${tx - 7} ${ty - 28}h15Q${tx + 18} ${ty + 10} ${tx + 56} ${ty + 30}Z`} fill="#5a4a45" /><path d={`M${tx + 1} ${ty - 28}h7Q${tx + 18} ${ty + 10} ${tx + 56} ${ty + 30}h-42Z`} fill="#3b302e" /><path d={`M${tx - 9} ${ty - 20}l2-8h15l5 14-7-4-6 6-4-7z`} fill="#fff" /></g>
    {children}
  </svg>
}
