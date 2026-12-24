import { ZONES } from '../content/index'
import type { CharacterId, Dog, ZoneId } from '../content/types'
import { answer, today, type Card } from './srs'

export const STEPS = ['Escucha', 'Puente', 'Dilo', 'Constrúyelo', 'Conversa'] as const
export type Progress = {
  dog: Dog
  /** Pasos completados de cada misión. */
  steps: Record<string, number>
  /** Conversaciones terminadas. */
  talks: string[]
  trust: Record<CharacterId, number>
  cards: Record<string, Card>
  reviewed: { day: number; count: number }
  /** Turnos que se contestaron tocando: frase → intención. */
  turns: Record<string, string>
  jokes: string[]
  challenge: { day: number; index: number; done: boolean }
  diary: { day: number; text: string; how: 'bien' | 'costó'; answer: string }[]
  saved: { day: number; kind: 'intento' | 'raro'; text: string }[]
  unlockAll: boolean
  earMode: boolean
}

export const newProgress = (dog: Dog): Progress => ({
  dog, steps: {}, talks: [], trust: { huber: 0, brandl: 0, jana: 0, murat: 0 }, cards: {}, reviewed: { day: 0, count: 0 }, turns: {},
  jokes: [], challenge: { day: 0, index: 0, done: false }, diary: [], saved: [], unlockAll: false, earMode: false,
})

export const currentStep = (p: Progress, mission: string) => p.steps[mission] ?? 0
export const completeStep = (p: Progress, mission: string, step: number): Progress => ({
  ...p, steps: { ...p.steps, [mission]: Math.max(currentStep(p, mission), step + 1) },
})

export function completeTalk(p: Progress, talk: string, who: CharacterId): Progress {
  if (p.talks.includes(talk)) return p
  return { ...p, talks: [...p.talks, talk], trust: { ...p.trust, [who]: Math.min(5, p.trust[who] + 1) } }
}

export const finalDone = (p: Progress, zone: ZoneId) => p.talks.includes(`f-${zone}`)

/** `id` es una misión (parque-2) o una conversación final (f-parque). */
export function isOpen(p: Progress, id: string): boolean {
  if (p.unlockAll) return true
  for (const [z, zone] of ZONES.entries()) {
    if (z > 0 && !finalDone(p, ZONES[z - 1].id)) return false
    for (const m of zone.missions) {
      if (m.id === id) return true
      if (!p.talks.includes(m.talk.id)) return false
    }
    if (zone.final.id === id) return true
  }
  return false
}

/** Parte de niebla que ya se ha ido de una zona, de 0 a 1. */
export function cleared(p: Progress, zone: ZoneId): number {
  const z = ZONES.find((x) => x.id === zone)!
  return [...z.missions.map((m) => m.talk.id), z.final.id].filter((id) => p.talks.includes(id)).length / (z.missions.length + 1)
}

export function noteTurn(p: Progress, de: string, intent: string, now: number): Progress {
  return answer({ ...p, turns: { ...p.turns, [de]: intent } }, `turno:${de}`, false, now)
}

/** El reto cambia cada día y sale de las zonas abiertas. */
export function challengeOf(p: Progress, now: number): { text: string; done: boolean; index: number } {
  const all = ZONES.filter((z) => isOpen(p, z.missions[0].id)).flatMap((z) => z.challenges)
  const day = today(now)
  const index = p.challenge.day === day ? p.challenge.index % all.length : day % all.length
  return { text: all[index], index, done: p.challenge.day === day && p.challenge.done }
}

const APP = 'barrio'
const VERSION = 1
export const exportBackup = (progress: Progress) => JSON.stringify({ app: APP, version: VERSION, progress })

export function importBackup(text: string): Progress {
  const fail = (): never => {
    throw new Error('Este archivo no es una copia de Barrio')
  }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    fail()
  }
  const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
  if (!obj(data) || data.app !== APP || data.version !== VERSION || !obj(data.progress)) return fail()
  const p = data.progress as Partial<Progress>
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
  const str = (v: unknown) => typeof v === 'string'
  const base = newProgress('m')
  const ok =
    (p.dog === 'm' || p.dog === 'f') &&
    obj(p.steps) && Object.values(p.steps).every(num) &&
    Array.isArray(p.talks) && p.talks.every(str) &&
    obj(p.trust) && Object.keys(base.trust).every((k) => num(p.trust![k as CharacterId])) &&
    obj(p.cards) && Object.values(p.cards).every((c) => obj(c) && num(c.box) && num(c.due) && num(c.last)) &&
    obj(p.reviewed) && num(p.reviewed.day) && num(p.reviewed.count) &&
    obj(p.turns) && Object.values(p.turns).every(str) &&
    Array.isArray(p.jokes) && p.jokes.every(str) &&
    obj(p.challenge) && num(p.challenge.day) && num(p.challenge.index) &&
    Array.isArray(p.diary) && p.diary.every((d) => obj(d) && num(d.day) && str(d.text) && str(d.answer)) &&
    Array.isArray(p.saved) && p.saved.every((s) => obj(s) && num(s.day) && str(s.text))
  if (!ok) return fail()
  return { ...base, ...(p as Progress), unlockAll: !!p.unlockAll, earMode: !!p.earMode }
}
