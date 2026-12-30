import type { SceneKey } from './types'

/** Qué portada pega con lo que se escribe. Sin tildes ni mayúsculas; valen el singular y el plural.
 *  `palabra` es la palabra entera y `palab*` todo lo que empiece así. Manda la primera lista que acierte,
 *  así que lo concreto (un festival en la playa) va antes que el sitio (la playa). */
const CLARAS: [SceneKey, string][] = [
  ['festival', 'festival*, festi, concierto*, musica en directo, musica en vivo, dj, escenario*, gira, rave, recital, orquesta, macrofiesta, tomorrowland, granca live, reggaeton beach'],
  ['cumple', 'cumple*, cumpleano*, tarta*, velas, globos, aniversario, fiesta sorpresa, regalo*, soplar'],
  ['navidad', 'navidad*, navideno*, nochevieja*, nochebuena, fin de ano, ano nuevo, campanada*, uvas, cotillon*, amigo invisible, villancico*, papa noel, reyes magos, noche de reyes, dia de reyes, cabalgata*, roscon*, turron*'],
  ['romeria', 'romeri*, mago, maga, baile de magos, traje tipico, traje de mago, timple*, parranda*, folclore, folklore, isas, carreta, virgen de candelaria'],
  ['juegos', 'maraton* de peli*, maraton* de serie*, maraton* de cine, maraton* de juego*'],
  ['correr', 'correr, corremos, corriendo, corredor*, running, runner*, run, trote, trotar, footing, jogging, media maraton, maraton, maratones, maratoniano*, 5k, 10k, 15k, 21k, 42k, 5 k, 10 k, 5km, 10km, 21km, 5 km, 10 km, 21 km, cinco kilometro*, diez kilometro*, diez k, carrera* popular*, carrera* solidaria*, carrera* benefica*, carrera* nocturna*, carrera de la mujer, carrera de montana, carrera a pie, carrera de 10, san silvestre, trail, trail running, ultratrail, bluetrail, dorsal*, zapatillas de correr, series de correr, rodaje, entrenar para la carrera, entreno de carrera, entrenamiento de carrera, cardio'],
  ['deporte', 'padel*, futbol*, futbito, partido*, partidillo*, pachanga*, voley*, voleibol, baloncesto, basket*, tenis, torneo*, liga, deporte*, deportiv*, ping pong, badminton, rugby, gimnasio, gym, entren*, crossfit, estadio, heliodoro, tete, cd tenerife, patinar, patinaje, skate*, yoga, mundial, champions, eurocopa, copa del rey, copa del mundo'],
  ['disco', 'disco*, garito*, pub, copa, copas, copeo, cubata*, bailar, bailoteo, bailable*, regueton, reggaeton, salsa, bachata, tecno, techno, after, afterparty, club, salir de noche, salir de copas, noche de fiesta, chupito*, neon*, papagayo, botellon'],
  ['carnaval', 'carnaval*, disfra*, verbena*, murga*, comparsa*, coso, mogollon'],
  ['barranquismo', 'barranquismo, barranquista*, escalada, escalar, rapel*, rappel*, via ferrata, ferrata*, tirolina*, multiaventura*, rocodromo, boulder*, bulder, espeleo*, puenting, forestal park, arneses'],
  ['parapente', 'parapente*, paracaid*, volar, vuelo libre, ala delta, taucho, ifonche, globo aerostatico, tandem, skydive*, helicoptero'],
  ['kayak', 'kayak*, piragua*, canoa*, remar, remo, paddle*, paddel surf, padel surf, sup'],
  ['barco', 'barco*, barca*, barquito*, catamaran*, velero*, vela, yate*, lancha*, moto de agua, motos de agua, ballena*, cetaceo*, calderon*, delfin*, avistamiento*, navegar, pescar, pesca, los gigantes'],
  ['juntos', 'karaoke*, roadtrip, road trip, vuelta a la isla, vuelta en coche, ruta en coche'],
  ['karts', 'kart*, carrera*, circuito*, coche, coches, moto, motos, quad*, buggy*, rally*, motor'],
  ['acuatico', 'parque acuatico, parques acuaticos, siam, siam park, aqualand, aquapark, tobogan*, flotador*, piscineo, acuatico*'],
  ['mar', 'charco*, charcon*, piscina* natural*, snorkel*, snorquel*, buceo, bucear, caleton, bautismo de mar, cala, calas, tortuga*'],
  ['acuatico', 'piscina*, pool party, lago martianez'],
  ['rural', 'casa rural, casas rurales, rural*, finca*, chalet*, cabana*, airbnb, booking, alquilar casa, alquilar una casa, casa alquilada, alojamiento, apartamento*, hotel*, bungalow*'],
  ['asadero', 'asadero*, asado*, chuletada*, chuleton*, barbacoa*, bbq, parrilla*, parrillada*, picnic, pic nic, merendero*, tenderete*, carne, papas, pinchito*, chorizo*, area recreativa, chicharrada, las raices, las lajas'],
  ['pueblo', 'guachinche*, bodega*, bodegon, vino, vinos, cata, viticultor*, puchero, conejo, escaldon, vendimia*, tascas y vinos'],
  ['juegos', 'juego*, cartas, baraja, poker, mus, parchis, monopoly, catan, trivial, rol, puzzle*, puzle*, cine*, peli, pelis, pelicula*, serie, series, maraton de peli*, netflix, pizza, palomita*, play, playstation, ps4, ps5, consola*, nintendo, switch, videojuego*, sofa, manta, pijamada, escape room, escape, bolera, bolos, billar, dardos, futbolin, recreativo*, just dance'],
  ['tapas', 'tapa, tapas, tapeo, tapear, ruta de la tapa, terraza*, terraceo, cana, canas, cerveza*, birra*, cervecita*, vermut*, vermu*, tardeo*, brunch*, bar, bares, restaurante*, sushi, japones, mexicano, italiano, pizzeria*, hamburgues*, burger*, desayun*, merienda*, merendar, cafe, cafes, cafeteria*, cafelito, barraquito*, helado*, arepa*, arepera*, tasca*, chiringuito*, picoteo, coctel*, mojito*'],
  ['ferry', 'ferry*, la gomera, gomera, el hierro, la palma, isla bonita, gran canaria, las palmas, lanzarote, fuerteventura, la graciosa, otra isla, avion*, vuelo*, volamos, aeropuerto*, maleta*, crucero*, peninsula, madrid, barcelona, sevilla, lisboa, londres, roma, fred olsen, naviera armas, extranjero'],
  ['vivac', 'vivac*, vivak, vivaquear, saco de dormir, sacos, dormir al raso, dormir bajo'],
  ['noche', 'acampa*, camping*, campamento*, tienda de campana, hoguera*, fogata*, noche de san juan, estrella*, perseida*, astro*, constelacion*, planetario, luna llena, caravana*, camper*'],
  ['playa', 'playa*, playita*, surf*, bodyboard, windsurf, kitesurf, medano, teresitas, benijo, almaciga, bollullo, las vistas, tejita, arena, tomar el sol, sombrilla*, las americas, los cristianos'],
  ['monte', 'anaga, bosque*, ruta*, sender*, laurisilva, barranco*, caminata*, caminar, monte, montes, montana*, trekking, hiking, masca, bici*, mtb, ciclis*, caballo*, cabalgar, cueva*, chinyero, esperanza, cascada*, naturaleza, senda*'],
  ['teide', 'teide, canadas, atardecer*, puesta de sol, mirador*, cumbre*, amanecer*, nieve, nevada*, nevar, trineo*, teleferico, izana, pico viejo, mar de nubes, sunset, eclipse*'],
  ['drago', 'pueblo*, casco, drago*, la laguna, orotava, garachico, icod, puerto de la cruz, museo*, exposicion*, teatro*, mercadillo*, mercado*, compras, shopping, rastro, rastrillo, turismo, turistear, artesania, alfombras, loro parque, santa cruz, candelaria, basilica, san juan de la rambla, buenavista, tegueste, guimar, vilaflor'],
  ['juntos', 'cantar, guagua*, carretera*'],
]
/** Palabras que dicen poco: solo cuentan si no hay ninguna de las de arriba. */
const VAGAS: [SceneKey, string][] = [
  ['carnaval', 'fiesta*, fiestita*, fieston*, celebra*, boda*, despedida*, graduacion*, feria*'],
  ['ferry', 'viaj*, escapad*'],
  ['pueblo', 'comida*, comilona*, cena, cenas, cenita, cenar, almuerzo*, almorzar, comer'],
  ['juegos', 'casa, casita, piso, tarde tranquila'],
  ['rural', 'finde*, fin de semana, puente, villa'],
  ['vivac', 'dormir'], ['noche', 'noche*, nochecita'], ['monte', 'excursion*, paseo*, pasear, andar, aventura*'],
  ['mar', 'bano*, banarnos, banarse, nadar, chapuzon*, mar'],
  ['festival', 'entrada*, musica'], ['romeria', 'san benito, san isidro'],
]
const limpia = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const regla = ([k, l]: [SceneKey, string]) => [k, new RegExp('(?:^|[^a-z0-9])(?:' + l.split(',').map(w => w.trim().replaceAll('* ', '[a-z]* ')).map(w => w.endsWith('*') ? w.slice(0, -1) + '[a-z]*' : w + '(?:e?s)?').join('|') + ')(?![a-z0-9])')] as const
const A = CLARAS.map(regla), B = VAGAS.map(regla)
const busca = (t: string, r: typeof A) => r.find(x => x[1].test(t))?.[0]
/** Portada que mejor pega: manda lo que se va a hacer y, si no dice nada, el sitio. */
export const guess = (title: string, place = ''): SceneKey => {
  const t = limpia(title), p = limpia(place)
  return busca(t, A) ?? busca(t, B) ?? busca(p, A) ?? busca(p, B) ?? 'guagua'
}
