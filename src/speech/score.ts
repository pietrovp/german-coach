import { dropCost, extraCost, subCost, type PhoneWord } from './phones'

export type Level = 'clara' | 'casi' | 'repite'
export type PhraseScore = {
  cost: number
  words: { w: string; level: Level }[]
  /** Para cada sonido esperado, la posición en lo oído, o -1 si falta. */
  at: number[]
}

const CLEAR = 0.24
const ALMOST = 0.5
export const UNDERSTOOD = 0.44

export function scorePhrase(heard: string[], target: PhoneWord[]): PhraseScore {
  const ref = target.flatMap((word, w) => word.p.map((p) => ({ p, w })))
  const R = ref.length
  const H = heard.length
  const cols = H + 1
  const d = new Float64Array((R + 1) * cols)
  for (let i = 1; i <= R; i++) d[i * cols] = d[(i - 1) * cols] + dropCost(ref[i - 1].p)
  for (let j = 1; j <= H; j++) d[j] = d[j - 1] + extraCost(heard[j - 1])
  for (let i = 1; i <= R; i++)
    for (let j = 1; j <= H; j++)
      d[i * cols + j] = Math.min(
        d[(i - 1) * cols + j - 1] + subCost(ref[i - 1].p, heard[j - 1]),
        d[(i - 1) * cols + j] + dropCost(ref[i - 1].p),
        d[i * cols + j - 1] + extraCost(heard[j - 1]),
      )

  const at = new Array<number>(R).fill(-1)
  const costs = target.map(() => 0)
  let i = R
  let j = H
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9
  while (i > 0 || j > 0) {
    const here = d[i * cols + j]
    if (i > 0 && j > 0) {
      const c = subCost(ref[i - 1].p, heard[j - 1])
      if (eq(here, d[(i - 1) * cols + j - 1] + c)) {
        costs[ref[i - 1].w] += c
        at[--i] = --j
        continue
      }
    }
    if (i > 0 && eq(here, d[(i - 1) * cols + j] + dropCost(ref[i - 1].p))) {
      i--
      costs[ref[i].w] += dropCost(ref[i].p)
    } else {
      j--
      // Un sonido de más se reparte: entre palabras no se culpa a ninguna entera.
      const w = ref[Math.min(Math.max(i - 1, 0), R - 1)].w
      const border = i === 0 || i === R || ref[i].w !== ref[i - 1].w
      costs[w] += extraCost(heard[j]) * (border ? 0.5 : 1)
    }
  }
  return {
    cost: R ? d[R * cols + H] / R : Infinity,
    at,
    words: target.map(({ w, p }, k) => {
      const c = costs[k] / Math.max(p.length, 2)
      return { w, level: c <= CLEAR ? 'clara' : c <= ALMOST ? 'casi' : 'repite' }
    }),
  }
}

/** Qué opción se ha dicho, o null si no se parece lo suficiente a ninguna. */
export function matchTurn(heard: string[], options: PhoneWord[][]): { index: number; cost: number } | null {
  if (!heard.length) return null
  let best: { index: number; cost: number } | null = null
  options.forEach((o, index) => {
    const { cost } = scorePhrase(heard, o)
    if (cost <= UNDERSTOOD && (!best || cost < best.cost)) best = { index, cost }
  })
  return best
}

/** ¿Hay voz, o es silencio, ruido o un toque sin querer? */
export function hasSpeech(samples: Float32Array, heard: string[]): boolean {
  if (samples.length < 16000 * 0.25 || heard.length < 2) return false
  let sum = 0
  for (const s of samples) sum += s * s
  return Math.sqrt(sum / samples.length) > 0.002
}
