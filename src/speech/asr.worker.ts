import * as ort from 'onnxruntime-web/wasm'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { loadModel } from './modelStore'
import { createSession, recognize } from './recognize'

ort.env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href }
let session: Promise<ort.InferenceSession> | null = null

self.onmessage = async (e: MessageEvent<{ id: number; samples?: Float32Array }>) => {
  const { id, samples } = e.data
  try {
    session ??= loadModel((part) => self.postMessage({ progress: part })).then(createSession)
    const s = await session
    if (!samples) return self.postMessage({ id, ok: true })
    self.postMessage({ id, ok: true, out: await recognize(s, samples) })
  } catch (err) {
    if (!samples) session = null
    self.postMessage({ id, ok: false, error: String((err as Error)?.message ?? err) })
  }
}
