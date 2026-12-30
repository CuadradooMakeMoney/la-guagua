import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Member } from './types'
import { act, cloud, shrink, toast } from './store'
import { upload } from './cloud'
import { Avatar, Sheet } from './ui'

const BOX = 280, OUT = 640
/** Encuadrar la cara: arrastrar con el dedo y acercar. Sale una foto cuadrada. */
function Frame({ src, close, save }: { src: string; close: () => void; save: (jpg: string) => Promise<void> }) {
  const img = useRef<HTMLImageElement>(null), drag = useRef<[number, number] | null>(null), [size, setSize] = useState<[number, number]>([1, 1]), [zoom, setZoom] = useState(1), [at, setAt] = useState<[number, number]>([0, 0]), [busy, setBusy] = useState(false)
  const base = BOX / Math.min(...size), k = base * zoom, fit = ([x, y]: [number, number], q: number): [number, number] => { const mx = (size[0] * q - BOX) / 2, my = (size[1] * q - BOX) / 2; return [Math.max(-mx, Math.min(mx, x)), Math.max(-my, Math.min(my, y))] }
  const near = (z: number) => { setZoom(z); setAt(fit([at[0] * z / zoom, at[1] * z / zoom], base * z)) }
  const move = (e: PointerEvent) => { if (!drag.current) return; const [x, y] = drag.current; drag.current = [e.clientX, e.clientY]; setAt(v => fit([v[0] + e.clientX - x, v[1] + e.clientY - y], k)) }
  const done = async () => {
    setBusy(true); const c = document.createElement('canvas'), s = BOX / k; c.width = c.height = OUT
    const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'
    g.drawImage(img.current!, size[0] / 2 - at[0] / k - s / 2, size[1] / 2 - at[1] / k - s / 2, s, s, 0, 0, OUT, OUT)
    await save(c.toDataURL('image/jpeg', .88)); setBusy(false)
  }
  return <Sheet title="Encuadra tu foto" onClose={close}><div className="frame">
    <div className="hole" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = [e.clientX, e.clientY] }} onPointerMove={move} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
      <img ref={img} src={src} alt="" draggable={false} onLoad={e => { setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight]); setAt([0, 0]) }} style={{ width: size[0] * k, height: size[1] * k, transform: `translate(calc(-50% + ${at[0]}px),calc(-50% + ${at[1]}px))` }} /></div>
    <p className="muted">Arrástrala con el dedo hasta centrar la cara.</p>
    <label className="zoom"><span>Acercar</span><input type="range" min="1" max="4" step=".01" value={zoom} onChange={e => near(+e.target.value)} /></label>
    <button className="btn" disabled={busy} onClick={() => void done()}>{busy ? 'Guardando…' : 'Usar esta foto'}</button></div></Sheet>
}
/** Tu cara en el perfil: elegir de la fototeca, hacerla en el momento o quitarla. */
export function Face({ me, on }: { me: Member; on: boolean }) {
  const [open, setOpen] = useState(false), [src, setSrc] = useState('')
  useEffect(() => { if (src) setOpen(false) }, [src])
  const pick = async (f?: File) => { if (f) try { setSrc(await shrink(f, 1600)) } catch { toast('Esa foto no se ha podido abrir') } }
  const set = (photo?: string, photoPath?: string) => act(x => { const m = x.members.find(q => q.id === me.id)!; m.photo = photo; m.photoPath = photoPath })
  const save = async (jpg: string) => { try { const path = cloud ? await upload(jpg, me.id) : undefined; if (set(jpg, path)) toast('Foto de perfil puesta'); setSrc('') } catch { toast('No se ha podido guardar. Prueba otra vez.') } }
  if (!on) return <Avatar m={me} s={92} />
  return <><button className="face" onClick={() => setOpen(true)} aria-label={me.photo ? 'Cambiar tu foto' : 'Poner tu foto'}><Avatar m={me} s={92} /><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.500" /></svg></i></button>
    {open && <Sheet title="Tu foto" onClose={() => setOpen(false)}><div className="facepick">
      <label className="btn">Elegir de la fototeca<input type="file" accept="image/*" onChange={e => void pick(e.target.files?.[0])} /></label>
      <label className="btn alt">Hacer una foto ahora<input type="file" accept="image/*" capture="user" onChange={e => void pick(e.target.files?.[0])} /></label>
      {me.photo && <button className="btn alt" onClick={() => { if (set()) toast('Vuelven tus iniciales'); setOpen(false) }}>Quitar la foto</button>}
      <p className="muted">Solo la ve el grupo. Sale en los planes, los comentarios y las frases.</p></div></Sheet>}
    {src && <Frame src={src} close={() => setSrc('')} save={save} />}</>
}
