import { useEffect, useState, type ReactNode } from 'react'
import type { Db, Member } from './types'
import { World } from './art'
import { Avatar, Field, go } from './ui'
import { admin, backup, invited, inviteLink, join, login, logout, newPassword, refresh, start, useStatus } from './cloud'
import { copy, toast } from './store'

const Door = ({ children }: { children: ReactNode }) => <div className="door"><World n="subir" y={60} /><div className="step"><h1>La Guagua</h1>{children}</div></div>
function Form({ send, label, fresh, children }: { send: (mail: string, pass: string) => Promise<string>; label: string; fresh?: boolean; children?: ReactNode }) {
  const [err, setErr] = useState(''), [wait, setWait] = useState(false)
  return <form className="form" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget); setWait(true); setErr(''); let r: string; try { r = await send(String(f.get('email')).trim(), String(f.get('password'))) } catch { r = 'No hay conexión. Prueba otra vez.' } setErr(r); setWait(false) }}>
    <Field label="Correo"><input name="email" type="email" required autoComplete="email" /></Field><Field label={fresh ? 'Crea una contraseña, mínimo 8 caracteres' : 'Contraseña'}><input name="password" type="password" required minLength={fresh ? 8 : undefined} autoComplete={fresh ? 'new-password' : 'current-password'} /></Field>
    {err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={wait}>{wait ? 'Un momento…' : label}</button>{children}</form>
}
function Invitation({ token }: { token: string }) {
  const [name, setName] = useState<string | null | undefined>(), [off, setOff] = useState(false), [n, again] = useState(0)
  useEffect(() => { let on = true; setName(undefined); setOff(false); invited(token).then(x => { if (on) setName(x) }, () => { if (on) setOff(true) }); return () => { on = false } }, [token, n])
  // un fallo de red no dice nada sobre la invitación
  if (off) return <Door><p>No hay conexión. Prueba otra vez.</p><button className="btn" onClick={() => again(n + 1)}>Probar otra vez</button></Door>
  if (name === undefined) return <Door><p>Mirando tu invitación…</p></Door>
  if (!name) return <Door><p>Esta invitación no vale, ha caducado o ya se ha usado. Pide otra en el grupo.</p><a className="btn alt" href="#/">Ya tengo cuenta</a></Door>
  return <Door><p>Hola, {name}. Tienes sitio guardado.</p><Form fresh label="Subirme" send={async (a, b) => { const r = await join(token, a, b); if (!r) go(''); return r }}><p className="muted" style={{ marginTop: 14 }}>Después añade la app a tu pantalla de inicio. En iPhone te pedirá entrar una vez más con este correo.</p></Form></Door>
}
let started = false
export function Gate({ hash, children }: { hash: string; children: ReactNode }) {
  const s = useStatus(), [a, token] = hash.split('/')
  useEffect(() => { if (!started) { started = true; void start() } }, [])
  // la entrada animada espera a saber qué hay detrás
  useEffect(() => { if (s !== 'loading') (window as { guaguaLista?: () => void }).guaguaLista?.() }, [s])
  if (s === 'ready') return children
  if (a === 'invitacion' && token && s === 'out') return <Invitation token={token} />
  if (s === 'loading') return <Door><p>Arrancando…</p></Door>
  if (s === 'error') return <Door><p>No hay conexión con la app.</p><button className="btn" onClick={() => void refresh()}>Probar otra vez</button></Door>
  if (s === 'denied') return <Door><p>Esta cuenta no tiene acceso al grupo. Pide una invitación nueva.</p><button className="btn alt" onClick={() => void logout()}>Salir</button></Door>
  return <Door><Form label="Entrar" send={login}><p className="muted" style={{ marginTop: 14 }}>Se entra solo con invitación. Si has olvidado la contraseña, pide una nueva a quien administra.</p></Form>
    <form className="form" onSubmit={e => { e.preventDefault(); const t = String(new FormData(e.currentTarget).get('code')).trim().split('/').pop(); if (t) go('invitacion/' + t) }}><Field label="¿Primera vez? Pega tu código o enlace de invitación"><input name="code" required autoComplete="off" autoCapitalize="none" /></Field><button className="btn alt">Usar invitación</button></form></Door>
}
/** Pide un segundo toque antes de algo delicado. */
function Sure({ t, ask, run }: { t: string; ask: string; run: () => void }) { const [on, set] = useState(false); useEffect(() => { if (!on) return; const x = setTimeout(() => set(false), 4000); return () => clearTimeout(x) }, [on]); return <button className={on ? 'warn' : ''} onClick={() => { if (on) run(); set(!on) }}>{on ? ask : t}</button> }
export function Account({ d }: { d: Db }) {
  const me = d.members.find(m => m.id === d.me), [busy, setBusy] = useState(false)
  const invite = async (m: Member) => { const t = await admin('create_invite', { member: m.id }); if (t) await copy(`${m.name}, este es tu sitio en La Guagua. El enlace es solo tuyo y caduca en 14 días:\n${inviteLink(t)}`, `Invitación de ${m.name} copiada`) }
  return <>{me?.admin && <><h2>El grupo</h2><p className="muted">Pon los nombres en Planes, El año, Hacer el sorteo. Cada invitación es personal: mándala por privado.</p>
    {d.members.map(m => <div className="member" key={m.id}><Avatar m={m} /><div><b>{m.name}</b><small>{!m.active ? 'Acceso retirado' : m.joined ? m.admin ? 'Dentro, administra' : 'Dentro' : 'Sin entrar todavía'}</small></div>
      {m.id !== d.me && <div className="acts">{m.joined ? <Sure t="Nueva invitación" ask="Cierra su cuenta actual. ¿Seguro?" run={() => void invite(m)} /> : <button onClick={() => void invite(m)}>Invitar</button>}
        {m.joined && m.active && <><button onClick={() => void admin('set_admin', { member: m.id, admin: !m.admin })}>{m.admin ? 'Quitar administración' : 'Que administre'}</button><Sure t="Retirar acceso" ask="¿Retirar acceso?" run={() => void admin('set_access', { member: m.id, allowed: false })} /></>}{m.joined && !m.active && <button onClick={() => void admin('set_access', { member: m.id, allowed: true })}>Devolver acceso</button>}</div>}</div>)}</>}
    <h2>Tu cuenta</h2><form className="com" onSubmit={async e => { e.preventDefault(); const f = e.currentTarget; toast(await newPassword(String(new FormData(f).get('p'))) ? 'Contraseña cambiada' : 'No se ha podido cambiar'); f.reset() }}><Field label="Cambiar contraseña"><input name="p" type="password" minLength={8} required autoComplete="new-password" /></Field><button className="btn alt">Cambiar</button></form>
    <button className="btn alt" disabled={busy} onClick={async () => { setBusy(true); try { await backup(d) } catch { toast('No se ha podido hacer la copia') } setBusy(false) }}>{busy ? 'Preparando la copia…' : 'Descargar todo: fotos y textos'}</button><button className="btn alt" onClick={() => void logout()}>Salir de mi cuenta</button></>
}
