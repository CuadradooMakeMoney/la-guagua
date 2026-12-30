// A qué plan van una foto o una frase: orden, búsqueda y fechas. node --test tests/lista.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { choices, day, groups } from '../src/lista.ts'
const now = '2027-06-15', p = (id, title, date, extra = {}) => ({ id, title, date, place: '', muni: '', state: date && date <= now ? 'realizado' : 'planificando', votes: [], ...extra })
const L = [p('c1', 'Chuletada', '2027-03-14', { place: 'Las Raíces' }), p('c2', 'Chuletada', '2027-06-07', { place: 'La Esperanza' }), p('c3', 'Chuletada', '2027-07-20'), p('k', 'Kayak', '2027-03-28'), p('h', 'Puzzle', now), p('n', 'Taller', ''), p('v', 'Vivac', '', { votes: [{ date: '2027-08-08', who: [] }] }), p('x', 'Anulado', '2027-06-01', { state: 'cancelado' }), p('b', 'A medias', '', { state: 'borrador' }), p('o', 'Cena', '2026-12-30')]
const see = (...a) => groups(L, now, ...a).map(g => [g.name, g.plans.map(x => x.id).join()])
test('lo último, luego por meses y al final lo que falta por hacer', () => assert.deepEqual(see(), [['Lo último', 'h,c2'], ['Marzo de 2027', 'k,c1'], ['Diciembre de 2026', 'o'], ['Por hacer', 'c3,n,v']]))
test('el plan abierto sale primero y una sola vez', () => assert.deepEqual(see('c1').slice(0, 3), [['El plan que tienes abierto', 'c1'], ['Lo último', 'h,c2'], ['Marzo de 2027', 'k']]))
test('busca por nombre, sitio y fecha, sin tildes', () => { const f = q => groups(L, now, undefined, q).flatMap(g => g.plans.map(x => x.id)).join(); assert.equal(f('CHULETADA'), 'c2,c1,c3'); assert.equal(f('raices'), 'c1'); assert.equal(f('chuletada marzo'), 'c1'); assert.equal(f('agosto'), 'v'); assert.equal(f('zzz'), '') })
test('ni cancelados ni borradores', () => assert.equal(choices(L).length, 8))
test('un plan pasado que nadie ha marcado como hecho también vale', () => assert.equal(groups([p('q', 'Ayer', '2027-06-14', { state: 'planificando' })], now)[0].name, 'Lo último'))
test('fechas', () => { assert.match(day(now, now), /^Hoy, 15 jun/); assert.match(day('2027-06-14', now), /^Ayer, 14/); assert.match(day('2027-03-14', now), /^Dom 14 mar$/); assert.match(day('2026-12-30', now), /2026$/) })
