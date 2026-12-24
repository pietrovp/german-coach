import { phonesOf } from '../content/phonesOf'
import { RESCUE } from '../content/rescue'
import type { Reply } from '../content/types'
import { hasSpeech, matchTurn, scorePhrase, UNDERSTOOD, type Level } from '../speech/score'
import { findSoundIssues, type AsrOutput, type SoundIssue } from '../speech/sounds'

export type Verdict = { words: { w: string; level: Level }[]; issues: SoundIssue[]; ok: boolean }

export const heardSpeech = (samples: Float32Array, out: AsrOutput) => hasSpeech(samples, out.heard)

export function judge(out: AsrOutput, de: string): Verdict {
  const target = phonesOf(de)
  const { words, cost } = scorePhrase(out.heard, target)
  const understood = cost <= UNDERSTOOD
  return {
    words,
    // Si ha dicho otra cosa, no tiene sentido corregir sonidos sueltos.
    issues: understood ? findSoundIssues(out, target) : [],
    ok: understood && words.filter((w) => w.level === 'repite').length === 0,
  }
}

/** Se exige más parecido que a una respuesta: valen siempre y no deben tapar otra frase. */
const SURE_RESCUE = 0.34

export type Heard = { kind: 'respuesta'; reply: Reply; de: string } | { kind: 'rescate' } | { kind: 'nada' }

export function understand(out: AsrOutput, replies: Reply[]): Heard {
  const options = [
    ...replies.flatMap((reply) => reply.accept.map((de) => ({ reply, de }))),
    ...RESCUE.map((de) => ({ reply: null, de })),
  ]
  const hit = matchTurn(out.heard, options.map((o) => phonesOf(o.de)))
  if (!hit) return { kind: 'nada' }
  const { reply, de } = options[hit.index]
  if (!reply && hit.cost > SURE_RESCUE) return { kind: 'nada' }
  return reply ? { kind: 'respuesta', reply, de } : { kind: 'rescate' }
}

/** Frase parecida entre varias posibles, para ejercicios con más de una respuesta. */
export function bestOf(out: AsrOutput, accept: string[]): string | null {
  const hit = matchTurn(out.heard, accept.map(phonesOf))
  return hit ? accept[hit.index] : null
}
