import { expect, it } from 'vitest'
import { fbank } from '../../src/speech/fbank'
import fx from '../fixtures/fbank.json'

it('coincide con la referencia (lhotse) con la que se entrenó el modelo', () => {
  const pcm = Float32Array.from(fx.pcm, (v) => v / 32768)
  const { data, frames } = fbank(pcm)
  expect(frames).toBe(fx.frames)
  let worst = 0
  fx.fbank.forEach((v, i) => (worst = Math.max(worst, Math.abs(v - data[i]))))
  expect(worst).toBeLessThan(0.02)
})

it('no falla con audio vacío o más corto que una ventana', () => {
  expect(fbank(new Float32Array(0)).frames).toBe(0)
  const short = fbank(new Float32Array(100).fill(0.1))
  expect(short.data.every(Number.isFinite)).toBe(true)
})
