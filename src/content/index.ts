import type { CharacterId, Conversation, Dog, Joke, Mission, Phrase, Reply, Speaker, Zone, ZoneId } from './types'
import { parque } from './zones/parque'
import { escalera } from './zones/escalera'
import { oficina } from './zones/oficina'

export const ZONES: Zone[] = [parque, escalera, oficina]
export const CHARACTERS: Record<CharacterId, { name: string; about: string }> = {
  huber: { name: 'Frau Huber', about: 'Pasea a Wastl, su teckel, dos veces al día' },
  brandl: { name: 'Herr Brandl', about: 'Primer piso. Colecciona chistes malos' },
  jana: { name: 'Jana', about: 'Lo organiza todo, menos la leche' },
  murat: { name: 'Murat', about: 'Dueño de Bruno, el perro más grande del parque' },
}
/** Voz de Piper de cada personaje. */
export const VOICES: Record<Speaker, string> = {
  tu: 'thorsten-high', huber: 'kerstin-medium', brandl: 'karlsson-low', jana: 'eva_k-x_low', murat: 'thorsten-medium',
}
export const forDog = <T extends { dog?: Dog }>(items: T[], dog: Dog) => items.filter((i) => !i.dog || i.dog === dog)
export const phrasesOf = (m: Mission, dog: Dog): Phrase[] => forDog(m.phrases, dog)
export const repliesOf = (replies: Reply[], dog: Dog) => forDog(replies, dog)
export const zoneById = (id: ZoneId) => ZONES.find((z) => z.id === id)!
export const allMissions = ZONES.flatMap((z) => z.missions)
export const allTalks: Conversation[] = ZONES.flatMap((z) => [...z.missions.map((m) => m.talk), z.final])
export const allPhrases = allMissions.flatMap((m) => m.phrases)
export const allJokes: Joke[] = ZONES.flatMap((z) => z.jokes)
