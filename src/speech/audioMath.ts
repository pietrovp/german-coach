export const RATE = 16000

/** Remuestreo con filtro (sinc enventanado), para que los agudos no ensucien la voz. */
export function resample(x: Float32Array, from: number, to = RATE): Float32Array {
  if (from === to) return x
  const ratio = from / to
  const cutoff = Math.min(1, 1 / ratio) * 0.94
  const half = Math.ceil(24 * Math.max(1, ratio))
  const out = new Float32Array(Math.floor(x.length / ratio))
  for (let i = 0; i < out.length; i++) {
    const c = i * ratio
    const first = Math.max(0, Math.ceil(c - half))
    const last = Math.min(x.length - 1, Math.floor(c + half))
    let sum = 0
    let norm = 0
    for (let k = first; k <= last; k++) {
      const d = k - c
      const a = Math.PI * d * cutoff
      const w = (Math.abs(a) < 1e-9 ? 1 : Math.sin(a) / a) * (0.5 + 0.5 * Math.cos((Math.PI * d) / half))
      sum += x[k] * w
      norm += w
    }
    out[i] = norm ? sum / norm : 0
  }
  return out
}

/** Segundos de silencio al final, o 0 si todavía no se ha oído voz. */
export function silenceTail(levels: number[], secondsPerLevel: number): number {
  const peak = Math.max(...levels, 0)
  if (peak < 0.01) return 0
  const limit = Math.max(peak * 0.12, 0.004)
  let n = 0
  for (let i = levels.length - 1; i >= 0 && levels[i] < limit; i--) n++
  return n * secondsPerLevel
}

export function toWav(x: Float32Array): Blob {
  const b = new DataView(new ArrayBuffer(44 + x.length * 2))
  const text = (o: number, s: string) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  b.setUint32(4, 36 + x.length * 2, true)
  text(8, 'WAVEfmt ')
  b.setUint32(16, 16, true)
  b.setUint16(20, 1, true)
  b.setUint16(22, 1, true)
  b.setUint32(24, RATE, true)
  b.setUint32(28, RATE * 2, true)
  b.setUint16(32, 2, true)
  b.setUint16(34, 16, true)
  text(36, 'data')
  b.setUint32(40, x.length * 2, true)
  // Igualamos el volumen para que se oiga bien junto a la voz modelo.
  let peak = 0.01
  for (const v of x) peak = Math.max(peak, Math.abs(v))
  x.forEach((v, i) => b.setInt16(44 + i * 2, Math.round((v / peak) * 0.9 * 32767), true))
  return new Blob([b], { type: 'audio/wav' })
}
