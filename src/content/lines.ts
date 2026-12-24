import { allJokes, allMissions, allTalks } from './index'
import { MISHEARD, RESCUE } from './rescue'
import { SOUND_GUIDE } from './soundGuide'
import type { CharacterId, Speaker } from './types'

/** Todo lo que necesita audio. */
export function spokenLines(): { who: Speaker; de: string }[] {
  const out: { who: Speaker; de: string }[] = []
  for (const m of allMissions) {
    out.push(...m.scene.lines, ...m.phrases.map((p) => ({ who: 'tu' as const, de: p.de })), ...m.builds.map((b) => ({ who: 'tu' as const, de: b.accept[0] })))
  }
  for (const t of allTalks) for (const node of Object.values(t.nodes)) {
    out.push(node, ...node.replies.map((r) => ({ who: 'tu' as const, de: r.accept[0] })))
  }
  for (const j of allJokes) for (const who of ['tu', j.who] as const) out.push({ who, de: j.setup }, { who, de: j.punch })
  for (const who of ['huber', 'brandl', 'jana', 'murat'] as CharacterId[]) out.push({ who, de: MISHEARD.de })
  out.push({ who: 'tu', de: RESCUE[0] }, ...Object.values(SOUND_GUIDE).map((s) => ({ who: 'tu' as const, de: s.example })))
  return [...new Map(out.map(({ who, de }) => [`${who}|${de}`, { who, de }])).values()]
}

/** Todo lo que puede decir quien aprende y hay que saber reconocer. */
export function sayable(): string[] {
  const out = [...RESCUE]
  for (const m of allMissions) out.push(...m.phrases.map((p) => p.de), ...m.builds.flatMap((b) => b.accept))
  for (const t of allTalks) for (const node of Object.values(t.nodes)) out.push(...node.replies.flatMap((r) => r.accept))
  for (const j of allJokes) out.push(j.setup, j.punch)
  return [...new Set(out)]
}
