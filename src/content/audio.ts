import type { Speaker } from './types'

/** Nombre de archivo estable a partir de quién habla y qué dice. */
export function audioId(who: Speaker, de: string): string {
  let h = 0x811c9dc5
  for (const c of de) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0
  return `${who}-${h.toString(36)}`
}
export const audioUrl = (who: Speaker, de: string, slow = false) => `${import.meta.env.BASE_URL}audio/${audioId(who, de)}${slow ? '-s' : ''}.mp3`
