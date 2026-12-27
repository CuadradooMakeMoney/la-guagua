// Dos móviles de verdad (Chrome aislado) usando la app real contra el servidor de pruebas.
// node tests/dos-moviles.mjs <carpeta para capturas>
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
const S = process.argv[2], B = 'http://127.0.0.1:5399/', sleep = ms => new Promise(r => setTimeout(r, ms)), { code } = await (await fetch(B + '_prueba')).json()
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9399', '--user-data-dir=' + join(S, 'chrome-dos'), '--no-first-run', 'about:blank'], { stdio: 'ignore' })
let bad = 0; const ok = (t, v, extra = '') => { if (!v) bad++; console.log(v ? '✔' : '✖', t, v ? '' : extra) }
try {
  let v; for (let i = 0; i < 60 && !v; i++) { await sleep(200); try { v = await (await fetch('http://127.0.0.1:9399/json/version')).json() } catch { } }
  const ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  let n = 0; const w = {}, err = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) w[d.id]?.(d.result ?? { error: d.error }); else if (d.method === 'Runtime.exceptionThrown') err.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text) }
  const send = (method, params = {}, sessionId) => new Promise(r => { w[++n] = r; ws.send(JSON.stringify({ id: n, method, params, sessionId })) })
  const phone = async () => {
    const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
    const s = (m, p) => send(m, p, sessionId), js = async e => { const r = await s('Runtime.evaluate', { expression: `(async()=>{const S=ms=>new Promise(r=>setTimeout(r,ms)),$=q=>document.querySelector(q),B=t=>[...document.querySelectorAll('button,a,label')].find(b=>b.textContent.trim().startsWith(t)),T=()=>document.body.innerText;${e}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value }
    await s('Page.enable'); await s('Runtime.enable'); await s('Network.enable'); await s('DOM.enable'); await s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    await s('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__c=t}}});const m=Storage.prototype.setItem;URL.createObjectURL=(o=>b=>{window.__blob=b;return o(b)})(URL.createObjectURL.bind(URL))` })
    const until = async (t, e, ms = 6000) => { for (const z = Date.now(); Date.now() - z < ms;) { if (await js(`return !!(${e})`)) return ok(t, true); await sleep(100) } ok(t, false, '· en pantalla: ' + (await js('return T()')).slice(0, 220).replaceAll('\n', ' / ')) }
    return { s, js, until, open: async h => { await s('Page.navigate', { url: B + h }); await sleep(900) }, go: h => js(`location.hash='#/${h}';await S(250)`), sync: () => js(`document.dispatchEvent(new Event('visibilitychange'));await S(900)`), shot: async f => { await sleep(300); writeFileSync(join(S, f), Buffer.from((await s('Page.captureScreenshot')).data, 'base64')) }, wide: () => js('return document.documentElement.scrollWidth') }
  }
  const enter = (p, mail) => p.js(`$('[name=email]').value='${mail}';$('[name=password]').value='prueba-local-1';$('form .btn').click();await S(1200)`)
  const a = await phone(), b = await phone()
  await a.open(''); await a.until('sin cuenta solo se ve la puerta', `$('.door')&&!$('.bar')`); await a.shot('n1.png')
  await enter(a, 'nadie@example.com'); await a.until('contraseña mala: lo explica', `$('.err')?.innerText.includes('no coinciden')`)
  await a.go('invitacion/falsa'); await a.until('invitación falsa: no entra', `T().includes('no vale')`)
  await a.go(''); await a.js(`$('[name=code]').value='${code}';B('Usar invitación').click();await S(400)`); await a.until('invitación buena: saluda', `T().includes('Tienes sitio guardado')`); await a.shot('n2.png')
  await enter(a, 'a@example.com'); await a.until('A entra', `$('.bar')`); await a.shot('n3.png')
  await a.go('perfil'); await a.js(`B('Invitar').click();await S(700)`); const l = (await a.js('return window.__c')).split('\n')[1]; ok('A copia la invitación de B', l?.includes('#/invitacion/'))
  await b.open(new URL(l).hash); await b.until('B ve su invitación', `T().includes('Tienes sitio guardado')`); await enter(b, 'b@example.com'); await b.until('B entra', `$('.bar')`)
  await b.go('perfil'); ok('B no ve la administración', !(await b.js(`return T().includes('Retirar acceso')||T().includes('El grupo')`))); await b.js(`const i=$('.me input');i.focus();i.value='Bea';i.blur();await S(600)`)
  await a.sync(); await a.go('perfil'); await a.until('A ve el nombre nuevo de B', `T().includes('Bea')`); await a.shot('n4.png')
  await a.go('nuevo'); await a.js(`$('[name=title]').value='Barranco';$('[name=date]').value='2027-01-23';B('Añadir más').click();await S(200);$('[name=min]').value=2;$('[name=steps]').value='09:00 Salida';$('form .btn:last-child').click();await S(700)`); await a.until('A crea un plan', `T().includes('Barranco')&&T().includes('Va 1 de 10')`)
  const plan = await a.js('return location.hash.slice(2)')
  await b.sync(); await b.go(plan); await b.until('B lo ve', `T().includes('Barranco')`); ok('B no puede editarlo', !(await b.js(`return !!B('Editar plan')`)))
  await b.js(`B('Me subo').click();await S(900)`); await b.until('B se sube y el plan se confirma solo', `/confirmado/i.test(T())`); await a.sync(); await a.until('A lo ve confirmado', `/confirmado/i.test(T())&&T().includes('Van 2')`); await a.shot('n5.png')
  await b.js(`$('.bar button').click();await S(300)`); await b.until('antes de hacerlo ya se pueden añadir fotos y frases', `B('Fotos')&&B('Frase')&&$('.adds input[type=file]')`); await b.shot('n9.png'); await b.js(`B('Frase').click();await S(300);$('[name=text]').value='Yo no madrugo';B('Guardar frase').click();await S(800)`); await a.sync(); await a.until('A ve la frase de B en el plan', `T().includes('Yo no madrugo')&&B('Añadir fotos')`); await a.js(`$('.moments').scrollIntoView()`); await a.shot('n10.png')
  await b.go('idea'); await b.js(`$('[name=title]').value='Dormir en el Teide';$('form .btn').click();await S(600)`); await a.sync(); await a.go('planes/ideas'); await a.until('A ve la idea de B', `T().includes('Dormir en el Teide')&&T().includes('Bea')`)
  await a.js(`B('Me apunto').click();B('Comentar').click();await S(300);$('.com input').value='Yo llevo mantas';$('.com form button').click();await S(700)`); await b.sync(); await b.until('B ve apoyo y comentario', `T().includes('Me apunto, 2')&&T().includes('Comentar, 1')`)
  await a.go('planes/ano'); await a.js(`B('Hacer el sorteo').click();await S(300);B('Sortear').click();await S(300);B('Guardar reparto').click();await S(900)`); await b.sync(); await b.go('planes/ano'); await b.until('B ve el sorteo de A', `T().includes('Meses repartidos')`); ok('B no puede repetirlo', !(await b.js(`return !!B('Repetir sorteo')`)))
  await a.go(plan); await a.js(`B('Ya lo hemos hecho').click();await S(900)`); await b.sync(); await b.go(plan); await b.until('plan hecho: B puede añadir fotos', `$('input[type=file]')`)
  const { root } = await b.s('DOM.getDocument'), { nodeId } = await b.s('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file]' }); await b.s('DOM.setFileInputFiles', { nodeId, files: [join(process.cwd(), 'public/icons/icon-512.png')] }); await sleep(1800)
  ok('la foto llega al almacén', (await (await fetch(B + '_prueba')).json()).fotos === 1); await a.sync(); await a.until('A ve la foto de B', `[...document.querySelectorAll('main img')].some(i=>i.src.includes('/storage/')&&i.naturalWidth>0)`); await a.shot('n6.png')
  await a.go('perfil'); await a.js(`B('Descargar todo').click();await S(1200)`); const z = await a.js(`return {n:window.__blob?.size,t:$('.toast')?.innerText}`); ok('copia de seguridad con la foto', z.n > 3000 && z.t === 'Copia descargada', JSON.stringify(z))
  const W = []; for (const h of ['', 'planes', 'planes/ano', 'planes/ideas', plan, 'mapa', 'recuerdos', 'perfil', 'nuevo', 'idea']) { await a.go(h); W.push(await a.wide()) } ok('ninguna pantalla se sale', W.every(x => x === 390), W.join())
  await a.open('?r=1'); await a.until('A sigue dentro al reabrir', `$('.bar')`)
  await a.go('perfil'); await a.js(`B('Retirar acceso').click();await S(200);B('¿Retirar acceso?').click();await S(900)`); await b.sync(); await b.until('B, sin acceso, se queda fuera', `T().includes('no tiene acceso')&&!$('.bar')`); ok('y no queda copia en su móvil', !(await b.js(`return localStorage.getItem('guagua-copia')`))); await b.shot('n7.png')
  await a.go(''); await a.s('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await a.s('Page.reload'); await sleep(2500); await a.until('sin red: A ve lo último guardado', `$('.bar')&&T().includes('Dormir en el Teide')`, 12000); await a.shot('n8.png')
  await a.go('idea'); await a.js(`$('[name=title]').value='Sin red';$('form .btn').click();await S(600)`); await a.until('sin red: avisa de que no se guarda', `$('.toast')?.innerText.includes('no se ha guardado')`, 9000)
  ok('sin errores en la app', !err.length, [...new Set(err)].slice(0, 3).join(' | ')); console.log(bad ? `FALLAN ${bad}` : 'TODO BIEN')
} finally { c.kill() }
