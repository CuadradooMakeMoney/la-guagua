import type { Db, Idea, Kind, Plan, Rsvp, SceneKey } from './types'
/** Todo lo de este archivo es inventado: personas, planes, fotos y frases. */
const names = ['Tú', 'Marta', 'Dani', 'Yaiza', 'Airam', 'Nerea', 'Echedey', 'Carla', 'Jonay', 'Lucía']
const colors = ['#d81e6b', '#0f7a5c', '#1b6f94', '#c2571a', '#6b4a9c', '#9a7410', '#2e5fb3', '#a83d52', '#4a7a2c', '#5a5f66']
const ids = names.map((_, i) => 'm' + i)
const yes = (n: number, from = 0): Record<string, Rsvp> => Object.fromEntries(ids.slice(from, from + n).map(i => [i, 'si' as Rsvp]))
export const blank = (): Plan => ({ id: '', title: '', kind: 'mensual', state: 'planificando', date: '', time: '', muni: 'La Orotava', place: '', org: ['m0'], min: 4, desc: '', cost: '', meet: '', bring: '', planB: '', permit: '', link: '', steps: [], art: 'monte', rsvp: {}, votes: [], photos: [], quotes: [], best: [] })
const p = (id: string, title: string, kind: Kind, date: string, muni: string, place: string, art: SceneKey, extra: Partial<Plan> = {}): Plan => ({ ...blank(), id, title, kind, date, muni, place, art, sample: true, state: 'confirmado', ...extra })
const done = (id: string, arts: SceneKey[], quote: [string, string], best: string, n = 7): Partial<Plan> => ({
  state: 'realizado', future: true, rsvp: yes(n, n > 7 ? 0 : id.charCodeAt(1) % 3),
  photos: arts.map((art, i) => ({ id: id + i, by: ids[(i + 2) % 10], art, fav: i ? [] : ['m1', 'm4'], comments: [] })),
  quotes: [{ id: id + 'q', by: 'm3', said: ids[(id.charCodeAt(1) + 4) % 10], text: quote[0], ctx: quote[1] }], best: [{ id: id + 'b', by: 'm5', text: best }],
})
const plans: Plan[] = [
  p('a0', 'Atardecer en la Punta', 'espontaneo', '2026-12-19', 'La Laguna', 'Punta del Hidalgo', 'mar', { ...done('a0', ['mar', 'noche', 'monte'], ['Yo no me pierdo, yo exploro', 'Tercera vuelta a la misma rotonda'], 'Las papas arrugadas después del charco', 6), future: false, org: ['m4'], desc: 'Capítulo de ejemplo para ver cómo queda un recuerdo.' }),
  p('b1', 'Icod y su drago', 'mensual', '2027-01-23', 'Icod de los Vinos', 'Parque del Drago', 'drago', { org: ['m1'], time: '09:00', rsvp: { ...yes(5, 1), m7: 'quiza', m8: 'no' }, state: 'confirmado', cost: '20 €', meet: 'Intercambiador de La Laguna, 09:00', bring: 'Calzado cómodo, abrigo y bañador por si acaso', planB: 'Si llueve, bodega y guachinche', desc: 'Un día entero sin prisas por el noroeste: el drago, el casco antiguo, comida larga y un mirador para terminar.', steps: [{ t: '09:00', x: 'Salida todos juntos' }, { t: '10:15', x: 'Parque del Drago' }, { t: '12:00', x: 'Paseo por el casco' }, { t: '14:00', x: 'Almuerzo' }, { t: '17:30', x: 'Mirador y vuelta' }] }),
  p('b2', 'Carnaval en la calle', 'espontaneo', '2027-02-20', 'Santa Cruz de Tenerife', 'Santa Cruz', 'noche', { org: ['m6'], state: 'planificando', rsvp: yes(3, 5), desc: 'Falta decidir el disfraz de grupo.', min: 3 }),
  p('b3', 'Casa rural en Arico', 'grande', '', 'Arico', 'Arico', 'pueblo', { org: ['m2', 'm3'], state: 'sin-fecha', min: 8, cost: '45 €', desc: 'El primer gran plan del año: dos días, una casa para diez y cero prisas.', votes: [{ date: '2027-03-06', who: ['m1', 'm2', 'm5'] }, { date: '2027-03-13', who: ['m1', 'm2', 'm3', 'm4', 'm6', 'm9'] }, { date: '2027-03-20', who: ['m3', 'm7'] }] }),
]
// Resto del año: solo aparece en la vista de ejemplo «diciembre de 2027»
const later: Plan[] = [
  p('c4', 'Ruta entre laurisilva', 'mensual', '2027-04-17', 'Tegueste', 'Bosque de Anaga', 'monte', done('c4', ['monte', 'mar', 'pueblo'], ['Esto en el mapa era llano', 'Subida número cuatro'], 'La niebla entrando entre los árboles')),
  p('c5', 'Noche de estrellas', 'grande', '2027-05-15', 'La Orotava', 'Cañadas del Teide', 'noche', done('c5', ['noche', 'teide', 'teide'], ['¿Y si la manta la traía otro?', 'Diez personas, dos mantas'], 'El silencio de las doce', 10)),
  p('c6', 'Alfombras y casco antiguo', 'mensual', '2027-06-05', 'La Orotava', 'La Orotava', 'pueblo', done('c6', ['pueblo', 'teide'], ['Solo un helado más', 'Fueron tres'], 'Perdernos por las calles de arriba')),
  p('c7', 'Barco al atardecer', 'grande', '2027-07-17', 'Puerto de la Cruz', 'Costa norte', 'mar', done('c7', ['mar', 'mar', 'noche'], ['Yo no me mareo nunca', 'Dicho en el minuto dos'], 'Saltar todos a la vez', 10)),
  p('c8', 'Charcos de Garachico', 'espontaneo', '2027-08-07', 'Garachico', 'El Caletón', 'mar', done('c8', ['mar', 'pueblo'], ['Cinco minutos y nos vamos', 'Nos fuimos a las nueve'], 'El último baño', 8)),
  p('c9', 'Camino al faro', 'mensual', '2027-09-18', 'Buenavista del Norte', 'Punta de Teno', 'mar', done('c9', ['mar', 'monte'], ['La playlist la llevo yo', 'Nadie volvió a dejarle'], 'El viento en el faro', 6)),
  p('d1', 'Pinar y pueblo alto', 'mensual', '2027-10-16', 'Vilaflor', 'Vilaflor', 'monte', done('d1', ['monte', 'teide'], ['Huele a que hay queso cerca', 'Lo había'], 'La mesa al sol', 7)),
  p('d2', 'Acantilados', 'mensual', '2027-11-13', 'Santiago del Teide', 'Los Gigantes', 'mar', done('d2', ['mar', 'teide'], ['Desde aquí parecemos pequeños', 'Mirando arriba'], 'Quedarnos callados un rato', 7)),
  p('d3', 'Último atardecer del año', 'grande', '2027-12-18', 'Granadilla de Abona', 'El Médano', 'mar', done('d3', ['mar', 'noche', 'pueblo'], ['El año que viene, más', 'Todos a la vez'], 'Leer las cartas de enero', 10)),
]
// En la vista final, los planes de enero a marzo aparecen ya vividos (copias aparte)
const finale: Record<string, Partial<Plan>> = {
  b1: done('b1', ['drago', 'pueblo', 'mar'], ['Es más viejo que tus chistes', 'Delante del drago'], 'La comida que duró tres horas', 6),
  b2: done('b2', ['noche', 'pueblo'], ['¿De qué se supone que vamos?', 'Lo preguntaron doce veces'], 'La vuelta andando', 8),
  b3: { ...done('b3', ['pueblo', 'noche', 'monte'], ['Yo friego mañana', 'Nadie le vio fregar'], 'El desayuno del domingo', 10), date: '2027-03-13' },
}
const lived = plans.filter(x => finale[x.id]).map(x => ({ ...x, ...finale[x.id], id: x.id + 'f' }) as Plan)
const idea = (id: string, title: string, note: string, muni: string, season: string, by: string, likes: string[]): Idea => ({ id, title, note, muni, season, by, likes, link: '', comments: [], sample: true })
export const seed = (): Db => ({
  me: 'm0', view: 'hoy', drivers: {},
  members: names.map((name, i) => ({ id: ids[i], name, color: colors[i], away: [] })),
  plans: [...plans, ...lived, ...later],
  ideas: [
    idea('i1', 'Desayuno en el Teide', 'Subir de noche, ver amanecer y desayunar allí', 'La Orotava', 'Cualquiera', 'm4', ['m1', 'm2', 'm6', 'm8']),
    idea('i2', 'Barranco en Güímar', 'Mirar antes si algún sendero necesita permiso', 'Güímar', 'Invierno', 'm7', ['m3', 'm5']),
    idea('i3', 'Ruta de guachinches', 'Cada uno elige uno, sin mirar reseñas', 'La Victoria de Acentejo', 'Otoño', 'm9', ['m0', 'm1', 'm3', 'm4', 'm5']),
  ],
})
