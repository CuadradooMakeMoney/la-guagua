export const project = (lon: number, lat: number): [number, number] => [(lon + 16.95) * 880 + 12, (28.61 - lat) * 1000 + 12]

/** Los 31 municipios con una posición aproximada [lon, lat] y su zona del año. */
export const MUNIS: Record<string, [number, number, number]> = {
  'Candelaria': [-16.375, 28.356, 0], 'Arafo': [-16.42, 28.34, 0], 'Güímar': [-16.41, 28.313, 0], 'Fasnia': [-16.44, 28.236, 0], 'Arico': [-16.48, 28.18, 0], 'Granadilla de Abona': [-16.56, 28.09, 0],
  'Santa Cruz de Tenerife': [-16.22, 28.55, 1], 'La Laguna': [-16.316, 28.488, 1], 'Tegueste': [-16.338, 28.522, 1], 'El Rosario': [-16.35, 28.44, 1], 'Tacoronte': [-16.41, 28.482, 1], 'El Sauzal': [-16.435, 28.478, 1], 'La Matanza de Acentejo': [-16.447, 28.452, 1], 'La Victoria de Acentejo': [-16.465, 28.435, 1], 'Santa Úrsula': [-16.49, 28.425, 1],
  'La Orotava': [-16.523, 28.39, 2], 'Puerto de la Cruz': [-16.548, 28.413, 2], 'Los Realejos': [-16.583, 28.385, 2], 'San Juan de la Rambla': [-16.65, 28.391, 2], 'La Guancha': [-16.65, 28.372, 2], 'Icod de los Vinos': [-16.712, 28.367, 2], 'Garachico': [-16.764, 28.371, 2], 'El Tanque': [-16.78, 28.355, 2], 'Los Silos': [-16.815, 28.366, 2], 'Buenavista del Norte': [-16.855, 28.37, 2],
  'San Miguel de Abona': [-16.617, 28.098, 3], 'Arona': [-16.68, 28.1, 3], 'Adeje': [-16.726, 28.122, 3], 'Vilaflor': [-16.636, 28.158, 3], 'Guía de Isora': [-16.78, 28.21, 3], 'Santiago del Teide': [-16.815, 28.297, 3],
}
export const ZONES = [
  { name: 'Sureste', months: 'Enero a marzo', color: '#e8c98c' },
  { name: 'Noreste y cumbres', months: 'Abril a junio', color: '#6fb393' },
  { name: 'Norte y noroeste', months: 'Julio a septiembre', color: '#a9d8c4' },
  { name: 'Sur y suroeste', months: 'Octubre a diciembre', color: '#f0a07c' },
]
export const zoneOfMonth = (m: number) => ZONES[Math.floor((m - 1) / 3)]
const T = [-16.642, 28.272], E = [-16.47, 28.39], S = [-16.335, 28.395]
export const ZONE_POLY: number[][][] = [
  [T, E, S, [-16, 28.36], [-16, 27.9], [-16.6, 27.9], [-16.6, 28.02]],
  [T, E, [-16.51, 28.46], [-16.6, 28.7], [-16, 28.7], [-16, 28.36], S],
  [T, E, [-16.51, 28.46], [-16.6, 28.7], [-17, 28.7], [-17, 28.315], [-16.88, 28.315]],
  [T, [-16.88, 28.315], [-17, 28.315], [-17, 27.9], [-16.6, 27.9], [-16.6, 28.02]],
]
/** Silueta aproximada, dibujada a mano: decorativa, no cartográfica. */
export const COAST = [[-16.92, 28.34], [-16.89, 28.368], [-16.86, 28.38], [-16.82, 28.385], [-16.765, 28.375], [-16.725, 28.382], [-16.65, 28.397], [-16.6, 28.4], [-16.55, 28.42], [-16.5, 28.437], [-16.45, 28.475], [-16.42, 28.507], [-16.395, 28.543], [-16.32, 28.578], [-16.27, 28.565], [-16.21, 28.575], [-16.15, 28.588], [-16.12, 28.568], [-16.15, 28.525], [-16.19, 28.502], [-16.245, 28.465], [-16.29, 28.42], [-16.325, 28.4], [-16.37, 28.355], [-16.365, 28.305], [-16.4, 28.25], [-16.415, 28.21], [-16.43, 28.165], [-16.47, 28.11], [-16.5, 28.065], [-16.535, 28.045], [-16.55, 28.028], [-16.61, 28.02], [-16.66, 28.003], [-16.695, 28], [-16.715, 28.05], [-16.755, 28.1], [-16.785, 28.125], [-16.815, 28.18], [-16.84, 28.235], [-16.86, 28.285]]
export const path = (a: number[][]) => 'M' + a.map(([x, y]) => project(x, y).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z'
export const at = (muni: string): [number, number] => { const m = MUNIS[muni] ?? MUNIS['La Orotava']; return project(m[0], m[1]) }

/* ---------- ubicación escrita a mano ---------- */
const flat = (s: string) => ` ${s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `
/** Sitios que se nombran sin decir el municipio. El primero que aparece manda. */
const SITES: Record<string, string> = {
  'La Laguna': 'punta del hidalgo,bajamar,valle de guerra,cruz del carmen,chinamada,el batan,tejina,la cuesta,laguna', 'Santa Cruz de Tenerife': 'santa cruz,taganana,benijo,almaciga,san andres,teresitas,igueste,roque de las bodegas,anaga,parque garcia sanabria',
  'Buenavista del Norte': 'masca,teno,buenavista', 'Santiago del Teide': 'los gigantes,puerto santiago', 'Granadilla de Abona': 'medano,tejita,montana roja,los abrigos,granadilla', 'Arona': 'los cristianos,las americas,las galletas,palm mar', 'Adeje': 'la caleta,barranco del infierno,siam park',
  'Guía de Isora': 'playa san juan,alcala,guia de isora', 'Arico': 'abades,poris', 'Garachico': 'caleton', 'Icod de los Vinos': 'icod,san marcos,drago,cueva del viento', 'La Guancha': 'charco del viento', 'Puerto de la Cruz': 'playa jardin,martianez,loro parque', 'Los Realejos': 'realejos,rambla de castro,el socorro',
  'Tacoronte': 'mesa del mar,el pris', 'El Rosario': 'tabaiba,radazul,la esperanza,el rosario', 'Vilaflor': 'paisaje lunar', 'La Matanza de Acentejo': 'la matanza', 'La Victoria de Acentejo': 'la victoria', 'San Miguel de Abona': 'san miguel', 'La Orotava': 'orotava,teide,canadas,roques de garcia,izana,aguamansa,bollullo',
}
/** Municipio al que corresponde un texto libre, o '' si no se reconoce. */
export function locate(text: string): string {
  const t = flat(text)
  if (!t.trim()) return ''
  return Object.keys(MUNIS).find(m => t.includes(flat(m))) ?? Object.keys(SITES).find(m => SITES[m].split(',').some(s => t.includes(` ${s} `))) ?? ''
}
/** Lo que se enseña como ubicación de un plan. */
export const where = (p: { place: string; muni: string }) => p.place || p.muni || 'Ubicación por decidir'
