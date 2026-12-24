/** Filtros fbank tipo Kaldi: lo que el modelo de sonidos espera recibir. */
const RATE = 16000
const WIN = 400
const HOP = 160
const FFT = 512
export const MELS = 80
const EPS = 1.1920929e-7

const window_ = Float64Array.from({ length: WIN }, (_, i) =>
  Math.pow(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (WIN - 1)), 0.85),
)
const cos = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / FFT))
const sin = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / FFT))
const mel = (f: number) => 1127 * Math.log(1 + f / 700)

/** Cada filtro como primer bin y pesos, sin guardar ceros. */
const banks = (() => {
  const low = mel(20)
  const delta = (mel(RATE / 2 - 400) - low) / (MELS + 1)
  return Array.from({ length: MELS }, (_, m) => {
    const left = low + m * delta
    const weights: number[] = []
    let first = -1
    for (let k = 0; k < FFT / 2; k++) {
      const x = mel((k * RATE) / FFT)
      const w = Math.min((x - left) / delta, (left + 2 * delta - x) / delta)
      if (w > 0) {
        if (first < 0) first = k
        weights.push(w)
      }
    }
    return { first: Math.max(first, 0), weights }
  })
})()

function fft(re: Float64Array, im: Float64Array) {
  for (let i = 1, j = 0; i < FFT; i++) {
    let bit = FFT >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      const t = re[i]
      re[i] = re[j]
      re[j] = t
    }
  }
  for (let len = 2; len <= FFT; len <<= 1) {
    const half = len >> 1
    const step = FFT / len
    for (let i = 0; i < FFT; i += len) {
      for (let k = 0; k < half; k++) {
        const c = cos[k * step]
        const s = -sin[k * step]
        const a = i + k
        const b = a + half
        const tr = re[b] * c - im[b] * s
        const ti = re[b] * s + im[b] * c
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
      }
    }
  }
}

export function fbank(samples: Float32Array): { data: Float32Array; frames: number } {
  const n = samples.length
  const frames = Math.floor((n + HOP / 2) / HOP)
  const data = new Float32Array(frames * MELS)
  if (frames === 0) return { data, frames }
  // Bordes reflejados, repitiendo el reflejo si el audio es muy corto.
  const at = (i: number) => {
    const p = ((i % (2 * n)) + 2 * n) % (2 * n)
    return samples[p < n ? p : 2 * n - 1 - p]
  }
  const frame = new Float64Array(WIN)
  const re = new Float64Array(FFT)
  const im = new Float64Array(FFT)
  const offset = (WIN - HOP) / 2
  for (let f = 0; f < frames; f++) {
    let mean = 0
    for (let i = 0; i < WIN; i++) mean += frame[i] = at(f * HOP - offset + i)
    mean /= WIN
    re.fill(0)
    im.fill(0)
    for (let i = 0; i < WIN; i++) {
      const prev = frame[Math.max(i - 1, 0)] - mean
      re[i] = (frame[i] - mean - 0.97 * prev) * window_[i]
    }
    fft(re, im)
    for (let m = 0; m < MELS; m++) {
      const { first, weights } = banks[m]
      let e = 0
      for (let k = 0; k < weights.length; k++) {
        const b = first + k
        e += weights[k] * (re[b] * re[b] + im[b] * im[b])
      }
      data[f * MELS + m] = Math.log(Math.max(e, EPS))
    }
  }
  return { data, frames }
}
