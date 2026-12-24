import * as ort from 'onnxruntime-web/wasm'
import { greedy } from './ctc'
import { fbank, MELS } from './fbank'
import { simplify } from './phones'
import type { AsrOutput } from './sounds'
import { VOCAB } from './vocab'

export async function createSession(model: Uint8Array): Promise<ort.InferenceSession> {
  // Un solo hilo: evita los problemas de memoria compartida del iPhone y basta de sobra.
  ort.env.wasm.numThreads = 1
  return ort.InferenceSession.create(model, { executionProviders: ['wasm'], enableCpuMemArena: false })
}

export async function recognize(session: ort.InferenceSession, samples: Float32Array): Promise<AsrOutput> {
  const { data, frames } = fbank(samples)
  if (frames < 10) return { logProbs: new Float32Array(0), frames: 0, vocab: VOCAB, heard: [], raw: [] }
  const out = await session.run({
    x: new ort.Tensor('float32', data, [1, frames, MELS]),
    x_lens: new ort.Tensor('int64', BigInt64Array.from([BigInt(frames)]), [1]),
  })
  const logProbs = out.log_probs.data as Float32Array
  const n = out.log_probs.dims[1]
  const raw = greedy(logProbs, n, VOCAB)
  return { logProbs, frames: n, vocab: VOCAB, heard: simplify(raw), raw: raw.filter((t) => t !== '▁') }
}
