import { expect, it } from 'vitest'
import { fromEspeak, simplify } from '../../src/speech/phones'
import { contrastScores, type AsrOutput } from '../../src/speech/sounds'
import { VOCAB } from '../../src/speech/vocab'

/** Salida del modelo casi segura de haber oído exactamente estos sonidos. */
function said(s: string): AsrOutput {
  const raw = [...s]
  const frames = raw.length * 2 + 1
  const logProbs = new Float32Array(frames * VOCAB.length).fill(-9)
  for (let t = 0; t < frames; t++) logProbs[t * VOCAB.length + (t % 2 ? VOCAB.indexOf(raw[(t - 1) / 2]) : 0)] = -0.01
  return { logProbs, frames, vocab: VOCAB, raw, heard: simplify(raw) }
}
const ruede = fromEspeak('Hier Rüde', 'hiːɾ ʁyːdə')

it('localiza el sonido aunque haya marcas de duración antes', () => {
  expect(contrastScores(said('hiːːɐʁuːdə'), ruede, 'ue')).toMatchObject([{ word: 'Rüde', said: 'u' }])
  expect(contrastScores(said('hiːːɐʁuːdə'), ruede, 'ue')[0].score).toBeGreaterThan(2)
  expect(contrastScores(said('hiːːɐʁyːdə'), ruede, 'ue')[0].score).toBeLessThan(0)
})
it('nota la h que falta', () => {
  expect(contrastScores(said('iːɐʁyːdə'), ruede, 'h')[0].score).toBeGreaterThan(2)
  expect(contrastScores(said('hiːɐʁyːdə'), ruede, 'h')[0].score).toBeLessThan(0)
})
