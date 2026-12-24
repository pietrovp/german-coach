/** Lectura de la salida del modelo (CTC, el blanco es el índice 0). */
export function greedy(logProbs: Float32Array, frames: number, vocab: string[]): string[] {
  const size = vocab.length
  const out: string[] = []
  let prev = -1
  for (let t = 0; t < frames; t++) {
    let best = 0
    for (let k = 1; k < size; k++) if (logProbs[t * size + k] > logProbs[t * size + best]) best = k
    if (best !== prev && best !== 0) out.push(vocab[best])
    prev = best
  }
  return out
}

const add = (a: number, b: number) => {
  if (a === -Infinity) return b
  if (b === -Infinity) return a
  return a > b ? a + Math.log1p(Math.exp(b - a)) : b + Math.log1p(Math.exp(a - b))
}

/** Cuánto encaja el audio con una secuencia exacta de sonidos. */
export function ctcLogLik(logProbs: Float32Array, frames: number, size: number, ids: number[]): number {
  const n = 2 * ids.length + 1
  let cur = new Float64Array(n).fill(-Infinity)
  let next = new Float64Array(n)
  const label = (s: number) => (s % 2 ? ids[(s - 1) / 2] : 0)
  for (let t = 0; t < frames; t++) {
    for (let s = 0; s < n; s++) {
      let v: number
      if (t === 0) v = s < 2 ? 0 : -Infinity
      else {
        v = cur[s]
        if (s > 0) v = add(v, cur[s - 1])
        if (s > 1 && s % 2 && label(s) !== label(s - 2)) v = add(v, cur[s - 2])
      }
      next[s] = v === -Infinity ? v : v + logProbs[t * size + label(s)]
    }
    ;[cur, next] = [next, cur]
  }
  return n > 1 ? add(cur[n - 1], cur[n - 2]) : cur[0]
}
