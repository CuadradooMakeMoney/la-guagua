import { useId, type ReactNode } from 'react'
import type { Photo, Plan, SceneKey } from './types'
import { COAST, ZONES, ZONE_POLY, path, project } from './geo'

/** Ilustraciones provisionales: ocupan el sitio de las fotos reales. */
const PAL: Record<SceneKey, string[]> = {
  drago: ['#8fd0e6', '#e9f3e6', '#5f8f86', '#2f6b4f', '#174536', '#fff4d0'], mar: ['#f2a47c', '#fde3b0', '#4d86a0', '#1f6685', '#123f57', '#fff3cf'],
  monte: ['#bcd9d2', '#eef4e4', '#7fac95', '#3c7a5c', '#1c4a39', '#ffffff'], teide: ['#e8956d', '#f7d9a8', '#a5647a', '#7a4a52', '#35252f', '#fff0c9'],
  pueblo: ['#7cc3df', '#f6ead0', '#5c94a0', '#e8c98c', '#2f5f4c', '#fff4d0'], noche: ['#101f3a', '#41577f', '#2b3f5e', '#1c2c45', '#0b1424', '#f3efd8'],
}
export function Scene({ k }: { k: SceneKey }) {
  const g = useId(), c = PAL[k]
  return <svg className="scene" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id={g} x2="0" y2="1"><stop stopColor={c[0]} /><stop offset="1" stopColor={c[1]} /></linearGradient></defs>
    <path fill={`url(#${g})`} d="M0 0h400v300H0z" />
    <circle cx={k === 'mar' ? 270 : 312} cy={k === 'mar' ? 150 : 70} r={k === 'mar' ? 38 : 24} fill={c[5]} />
    {k === 'noche' && <g fill="#f3efd8">{[[40, 40], [90, 80], [140, 30], [190, 66], [230, 24], [60, 120], [350, 130], [370, 34], [170, 110], [265, 100]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.6} />)}</g>}
    {k === 'mar' ? <><path fill={c[2]} d="M0 160h400v140H0z" /><path fill={c[5]} opacity=".55" d="M238 168h64v5h-64zM250 184h44v4h-44zM232 200h70v5h-70zM256 218h30v4h-30z" /><path fill={c[4]} d="M0 118l44-8 34 26 22 44 40 24v96H0z" /><path fill={c[3]} d="M44 110l34 26 22 44 40 24-52-6-30-40z" /><path fill={c[3]} d="M0 262q100-30 200-8t200-16v62H0z" /></>
      : <><path fill={c[2]} d="M0 210Q96 178 156 100l28-24 30 26q58 76 186 104v94H0z" /><path fill={c[3]} opacity=".5" d="M184 76l30 26q58 76 186 104v40H226q-36-76-42-170z" />
        {k === 'teide' && <path fill="#fff" d="M166 91l18-15 20 17 6 20-14-8-12 10-10-12-14 8z" />}
        <path fill={c[3]} d="M0 226q110-40 214 4t186-16v86H0z" /></>}
    {k === 'pueblo' && [[40, 214, 54, '#fff'], [100, 204, 46, '#f3b6a0'], [152, 216, 60, '#fff'], [220, 206, 44, '#a9d3dd'], [270, 218, 58, '#fff']].map(([x, y, w, f], i) => <g key={i}><path fill={f as string} d={`M${x} ${y}h${w}v60h-${w}z`} /><path fill="#b8553a" d={`M${+x - 5} ${y}l12-16h${+w - 14}l12 16z`} /><path fill="#24443a" d={`M${+x + 9} ${+y + 14}h10v15h-10zM${+x + +w - 20} ${+y + 14}h10v15h-10z`} /></g>)}
    {k !== 'mar' && <path fill={c[4]} d="M0 268q120-34 400 6v26H0z" />}
    {k === 'drago' && <g fill={c[4]}><path d="M84 274q8-40-4-72h26q-6 32 2 72z" /><path d="M94 214q-34-16-40-40h8q12 20 32 26zM94 214q34-16 42-40h-8q-14 20-34 26z" /><path d="M20 180q8-50 74-54 66 4 76 54-20-14-40-6-18-12-36 0-18-12-36 0-20-8-38 6z" /></g>}
    {k === 'monte' && <g fill={c[4]}>{[24, 66, 330, 368].map((x, i) => <path key={x} d={`M${x} ${276 - i % 2 * 10}v-40q-26-4-22-28 2-24 24-26 24 2 24 28 0 22-22 26v40z`} />)}</g>}
  </svg>
}
export const Pic = ({ p }: { p: Photo }) => p.src ? <img src={p.src} alt="" loading="lazy" /> : <Scene k={p.art ?? 'monte'} />
export const Cover = ({ p }: { p: Plan }) => p.cover ? <img className="scene" src={p.cover} alt="" /> : <Scene k={p.art} />

export const Bus = ({ flip = false }: { flip?: boolean }) => <g>
  <ellipse cy="1" rx="40" ry="6" fill="#0004" />
  <g transform={flip ? 'scale(-1 1)' : undefined}><g className="bus-a"><rect x="-39" y="-44" width="78" height="38" rx="8" fill="#e0246f" /><path fill="#fff" d="M-39-19h78v6h-78z" /><path d="M-32-37h14v14h-14zM-15-37H-1v14h-14zM2-37h14v14H2zM20-37h13q3 0 3 5v13H20z" fill="#d8f1f7" />{[-22, 22].map(x => <g key={x}><circle cx={x} cy="-5" r="8" fill="#14191c" /><circle cx={x} cy="-5" r="3" fill="#cfd8dc" /></g>)}</g><g className="bus-b"><path d="M-34-44H8" stroke="#3a2a22" strokeWidth="2"/><rect x="-31" y="-52" width="13" height="8" rx="2" fill="#8a5a3a"/><path d="M-14-47q16-7 32 0-16 5-32 0z" fill="#ffd166"/><path fill="var(--hot)" d="M-41-8v-26q0-8 8-8h47q7 0 10 7l4 9h8q6 0 6 7v11z"/><path fill="#fff1d6" d="M-41-23v-11q0-8 8-8h47q7 0 10 7l5 12z"/><path fill="#234a5c" d="M-35-37h11v10h-11zM-20-37H-9v10h-11zM-5-37H6v10H-5zM10-37h4q4 0 6 5l2 5H10z"/><circle cx="39" cy="-16" r="3" fill="#ffe9a8"/><circle cx="-24" cy="-6" r="8" fill="#1a1716"/><circle cx="-24" cy="-6" r="3.5" fill="#fff1d6"/><circle cx="25" cy="-6" r="8" fill="#1a1716"/><circle cx="25" cy="-6" r="3.5" fill="#fff1d6"/></g></g>
</g>
const [tx, ty] = project(-16.642, 28.272)
export function Island({ children, viewBox = '0 0 780 640', plain = false }: { children?: ReactNode; viewBox?: string; plain?: boolean }) {
  const id = useId()
  return <svg viewBox={viewBox} className="island" role="img" aria-label="Mapa ilustrado de Tenerife">
    <defs><clipPath id={id}><path d={path(COAST)} /></clipPath></defs>
    <path d={path(COAST)} fill="#1d2327" transform="translate(7 10)" />
    <g clipPath={`url(#${id})`}>{ZONE_POLY.map((z, i) => <path key={i} d={path(z)} fill={plain ? ['#5c574a', '#4c5a52', '#58655d', '#665349'][i] : ZONES[i].color} />)}
      <path d={`M${tx - 52} ${ty + 30}Q${tx - 14} ${ty + 8} ${tx - 7} ${ty - 28}h15Q${tx + 18} ${ty + 10} ${tx + 56} ${ty + 30}Z`} fill="#5a4a45" /><path d={`M${tx + 1} ${ty - 28}h7Q${tx + 18} ${ty + 10} ${tx + 56} ${ty + 30}h-42Z`} fill="#3b302e" /><path d={`M${tx - 9} ${ty - 20}l2-8h15l5 14-7-4-6 6-4-7z`} fill="#fff" /></g>
    {children}
  </svg>
}
