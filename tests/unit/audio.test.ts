import { expect, it, vi } from 'vitest'
import { loadModel, MODEL_BYTES, MODEL_URL } from '../../src/speech/modelStore'
import { resample, silenceTail } from '../../src/speech/audioMath'

function fakeCache() {
  const m = new Map<string, Uint8Array>()
  return {
    m,
    match: async (u: string) => (m.has(u) ? new Response(m.get(u)! as BodyInit) : undefined),
    put: async (u: string, r: Response) => void m.set(u, new Uint8Array(await r.arrayBuffer())),
    delete: async (u: string) => m.delete(u),
  }
}
const reply = (n: number) => vi.fn(async () => new Response(new Uint8Array(n)))

it('rechaza una descarga cortada y no la guarda; el reintento funciona', async () => {
  const cache = fakeCache()
  await expect(loadModel(() => {}, { fetch: reply(1000), cache })).rejects.toThrow(/incompleta/)
  expect(cache.m.size).toBe(0)
  const ok = reply(MODEL_BYTES)
  const seen: number[] = []
  expect((await loadModel((p) => seen.push(p), { fetch: ok, cache })).byteLength).toBe(MODEL_BYTES)
  expect(seen.at(-1)).toBe(1)
  await loadModel(() => {}, { fetch: ok, cache })
  expect(ok).toHaveBeenCalledTimes(1)
})
it('sustituye una copia guardada estropeada', async () => {
  const cache = fakeCache()
  cache.m.set(MODEL_URL, new Uint8Array(5))
  const ok = reply(MODEL_BYTES)
  await loadModel(() => {}, { fetch: ok, cache })
  expect(ok).toHaveBeenCalledTimes(1)
})
it('sigue adelante si el móvil no deja guardar', async () => {
  const cache = { ...fakeCache(), put: async () => Promise.reject(new Error('quota')) }
  expect((await loadModel(() => {}, { fetch: reply(MODEL_BYTES), cache })).byteLength).toBe(MODEL_BYTES)
})
it('avisa si el servidor falla', async () => {
  await expect(loadModel(() => {}, { fetch: async () => new Response('', { status: 503 }), cache: fakeCache() })).rejects.toThrow(/503/)
})

it('baja de 48 y 44,1 kHz a 16 kHz sin deformar un tono y quita lo que no cabe', () => {
  for (const rate of [48000, 44100]) {
    const tone = (f: number) => Float32Array.from({ length: rate }, (_, i) => Math.sin((2 * Math.PI * f * i) / rate))
    const y = resample(tone(440), rate)
    expect(Math.abs(y.length - 16000)).toBeLessThanOrEqual(1)
    let worst = 0
    for (let i = 500; i < 15500; i++) worst = Math.max(worst, Math.abs(y[i] - Math.sin((2 * Math.PI * 440 * i) / 16000)))
    expect(worst).toBeLessThan(0.02)
    expect(Math.max(...resample(tone(11000), rate).slice(500, 15500))).toBeLessThan(0.05)
  }
})
it('mide el silencio final solo después de haber oído voz', () => {
  expect(silenceTail([0.001, 0.001, 0.001], 0.1)).toBe(0)
  expect(silenceTail([0.001, 0.1, 0.12, 0.002, 0.001], 0.1)).toBeCloseTo(0.2)
})
