import { audioUrl } from '../content/audio'
import { spokenLines } from '../content/lines'

const CACHE = 'voces'
const urls = () => spokenLines().flatMap(({ who, de }) => [audioUrl(who, de), audioUrl(who, de, true)])
let state = { done: 0, all: spokenLines().length * 2 }
const listeners = new Set<() => void>()
export const audioSaved = () => state
export const onAudioSaved = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))

let running = false
/** Guarda poco a poco todas las voces para practicar sin conexión. */
export async function saveAudio() {
  if (running || typeof caches === 'undefined') return
  running = true
  try {
    const cache = await caches.open(CACHE)
    const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname))
    const missing = urls().filter((u) => !have.has(u))
    const step = (done: number) => {
      state = { ...state, done }
      listeners.forEach((l) => l())
    }
    step(state.all - missing.length)
    const worker = async () => {
      for (let u = missing.shift(); u; u = missing.shift()) {
        await cache.add(u)
        step(state.done + 1)
      }
    }
    await Promise.all([worker(), worker(), worker()])
  } catch { /* sin conexión o sin espacio: sigue la próxima vez */ } finally {
    running = false
  }
}
