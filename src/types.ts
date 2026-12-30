/** Modelo de datos. Está pensado para pasar tal cual a tablas de Supabase. */
export type Kind = 'mensual' | 'grande' | 'espontaneo'
export type State = 'borrador' | 'propuesto' | 'sin-fecha' | 'planificando' | 'confirmado' | 'realizado' | 'aplazado' | 'cancelado'
export type Rsvp = 'si' | 'quiza' | 'no'
export type Look = 'inicial' | 'volcan'
export type SceneKey = 'drago' | 'mar' | 'monte' | 'teide' | 'pueblo' | 'noche' | 'kayak' | 'playa' | 'vivac' | 'carnaval' | 'guagua' | 'juntos'
  | 'festival' | 'disco' | 'romeria' | 'cumple' | 'asadero' | 'rural' | 'juegos' | 'tapas' | 'deporte' | 'barranquismo' | 'parapente' | 'karts' | 'barco' | 'acuatico' | 'ferry' | 'navidad' | 'correr'

export interface Member { id: string; name: string; color: string; away: number[]; admin?: boolean; active?: boolean; joined?: boolean; photo?: string; photoPath?: string }
export interface Step { t: string; x: string }
export interface Comment { id: string; by: string; text: string }
export interface Photo { id: string; by: string; src?: string; path?: string; art?: SceneKey; fav: string[]; comments: Comment[] }
export interface Quote { id: string; by: string; said: string; text: string; ctx: string }
export interface Plan {
  id: string; title: string; kind: Kind; state: State
  date: string; time: string; muni: string; place: string
  org: string[]; min: number; desc: string; cost: string; meet: string
  bring: string; planB: string; permit: string; link: string
  steps: Step[]; art: SceneKey; cover?: string; coverPath?: string
  by?: string; ideaId?: string
  rsvp: Record<string, Rsvp>
  votes: { date: string; who: string[] }[]
  photos: Photo[]; quotes: Quote[]; best: Comment[]
  /** Solo se enseña en la vista de ejemplo «diciembre de 2027» */
  future?: boolean
  sample?: boolean
}
export interface Idea {
  id: string; title: string; note: string; muni: string; link: string; season: string
  by: string; likes: string[]; comments: Comment[]; sample?: boolean
}
export interface Db {
  me: string; view: 'hoy' | 'final'; look?: Look
  members: Member[]; plans: Plan[]; ideas: Idea[]
  /** mes (1-12) -> integrante */
  drivers: Record<number, string>
}
