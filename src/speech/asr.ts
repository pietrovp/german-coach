import type { AsrOutput } from './sounds'

type Reply = { id?: number; ok?: boolean; out?: AsrOutput; error?: string; progress?: number }
export type AsrState = { status: 'parado' | 'cargando' | 'listo' | 'error'; progress: number; error?: string }

let worker: Worker | null = null
let next = 1
const waiting = new Map<number, { ok: (o?: AsrOutput) => void; fail: (e: Error) => void }>()
let state: AsrState = { status: 'parado', progress: 0 }
const listeners = new Set<() => void>()

function set(s: Partial<AsrState>) {
  state = { ...state, ...s }
  listeners.forEach((l) => l())
}
export const asrState = () => state
export const onAsrState = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))

function crash(message: string) {
  worker?.terminate()
  worker = null
  waiting.forEach((w) => w.fail(new Error(message)))
  waiting.clear()
}

function call(samples?: Float32Array, limit = 0): Promise<AsrOutput | undefined> {
  if (!worker) {
    worker = new Worker(new URL('./asr.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.progress !== undefined) return set({ progress: data.progress })
      const w = waiting.get(data.id!)
      waiting.delete(data.id!)
      if (data.ok) w?.ok(data.out)
      else w?.fail(new Error(data.error))
    }
    worker.onerror = (e) => {
      e.preventDefault()
      crash(e.message || 'El reconocimiento se ha cerrado')
    }
  }
  const id = next++
  return new Promise((ok, fail) => {
    const timer = limit ? setTimeout(() => crash('El móvil tarda demasiado'), limit) : undefined
    waiting.set(id, {
      ok: (o) => (clearTimeout(timer), ok(o)),
      fail: (e) => (clearTimeout(timer), fail(e)),
    })
    worker!.postMessage({ id, samples })
  })
}

let loading: Promise<void> | null = null
export function loadAsr(): Promise<void> {
  if (state.status === 'listo') return Promise.resolve()
  loading ??= (async () => {
    set({ status: 'cargando', progress: 0, error: undefined })
    try {
      await call()
      set({ status: 'listo', progress: 1 })
    } catch (e) {
      set({ status: 'error', error: (e as Error).message })
      throw e
    } finally {
      loading = null
    }
  })()
  return loading
}

export async function recognizeSpeech(samples: Float32Array): Promise<AsrOutput> {
  await loadAsr()
  try {
    return (await call(samples, 20000))!
  } catch (e) {
    set({ status: 'error', error: (e as Error).message })
    throw e
  }
}
