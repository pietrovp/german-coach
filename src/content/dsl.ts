import type { Bridge, Build, Conversation, Dog, Joke, Lang, Line, Mission, Phrase, Reply, Scene, Speaker, TalkNode, CharacterId } from './types'

/**
 * Escribe variantes sin repetirse: `(Ja, )das [ist|war] gut` da las cuatro.
 * Dentro del paréntesis, `|` separa opciones que también se pueden omitir.
 * La primera variante es la que se enseña como modelo.
 */
export function expand(pattern: string): string[] {
  const m = /\(([^()]*)\)|\[([^[\]]*)\]/.exec(pattern)
  if (!m) return [pattern.replace(/\s+/g, ' ').replace(/ (?=[.,!?])/g, '').trim().replace(/^./, (c) => c.toUpperCase())]
  const options = m[1] !== undefined ? [...m[1].split('|'), ''] : m[2].split('|')
  return options.flatMap((o) => expand(pattern.slice(0, m.index) + o + pattern.slice(m.index + m[0].length)))
}
const all = (patterns: string[]) => [...new Set(patterns.flatMap(expand))]

export const p = (id: string, de: string, es: string, bridge?: [Lang, string] | null, tip?: string, dog?: Dog): Phrase => ({
  id, de, es, dog, tip, bridge: bridge ? ({ lang: bridge[0], text: bridge[1] } satisfies Bridge) : undefined,
})
export const b = (id: string, prompt: string, ...accept: string[]): Build => ({ id, prompt, accept: all(accept) })
export const l = (who: Speaker, de: string, es: string): Line => ({ who, de, es })
export const r = (intent: string, next: string, ...accept: string[]): Reply => ({ intent, next, accept: all(accept) })
export const rDog = (dog: Dog, intent: string, next: string, ...accept: string[]): Reply => ({ ...r(intent, next, ...accept), dog })
export const n = (who: CharacterId, de: string, es: string, ...replies: Reply[]): TalkNode => ({ who, de, es, replies })
export const talk = (id: string, title: string, place: string, starts: string[], nodes: Record<string, TalkNode>): Conversation => ({ id, title, place, starts, nodes })
export const scene = (intro: string, lines: Line[], question: string, options: string[], answer: number): Scene => ({ intro, lines, question, options, answer })
export const mission = (id: string, title: string, goal: string, s: Scene, phrases: Phrase[], builds: Build[], t: Conversation): Mission => ({ id, title, goal, scene: s, phrases, builds, talk: t })
export const joke = (id: string, who: CharacterId, setup: string, punch: string, es: string, why: string): Joke => ({ id, who, setup, punch, es, why })
