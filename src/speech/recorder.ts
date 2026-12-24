import { resample, silenceTail } from './audioMath'

export class MicError extends Error {
  constructor(public kind: 'denegado' | 'falta' | 'otro') {
    super(kind)
  }
}
export type Recording = { stop(): Promise<Float32Array>; cancel(): void; done: Promise<void> }

const MAX_SECONDS = 12
const BLOCK = 2048
const TAP = `registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(${BLOCK}); this.n = 0 }
  process(inputs) {
    const c = inputs[0][0]
    if (c) for (const v of c) { this.b[this.n++] = v; if (this.n === ${BLOCK}) { this.port.postMessage(this.b.slice()); this.n = 0 } }
    return true
  }
})`

let ctx: AudioContext | null = null
let tapReady: Promise<void> | null = null

/** En iPhone, el tipo de sesión decide si el altavoz suena fuerte o como una llamada. */
function audioSession(type: 'playback' | 'play-and-record') {
  const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (s) s.type = type
}

export async function record(onLevel: (level: number) => void = () => {}): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia) throw new MicError('falta')
  // Dentro del toque del usuario: Safari lo exige.
  if (!ctx || ctx.state === 'closed') {
    ctx = new AudioContext()
    tapReady = null
  }
  const c = ctx
  const resumed = c.resume()
  audioSession('play-and-record')
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    })
  } catch (e) {
    audioSession('playback')
    const name = (e as DOMException).name
    throw new MicError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denegado' : name === 'NotFoundError' ? 'falta' : 'otro')
  }
  const release = () => {
    stream.getTracks().forEach((t) => t.stop())
    void c.suspend().catch(() => {})
    audioSession('playback')
  }
  try {
    await resumed
    tapReady ??= c.audioWorklet.addModule(URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })))
    await tapReady
  } catch {
    tapReady = null
    release()
    throw new MicError('otro')
  }
  const source = c.createMediaStreamSource(stream)
  const tap = new AudioWorkletNode(c, 'tap', { numberOfOutputs: 1 })
  source.connect(tap).connect(c.destination)
  const chunks: Float32Array[] = []
  const levels: number[] = []
  let finished!: () => void
  const done = new Promise<void>((r) => (finished = r))
  let ended = false
  const end = () => {
    if (ended) return
    ended = true
    tap.port.onmessage = null
    source.disconnect()
    tap.disconnect()
    release()
    finished()
  }
  stream.getAudioTracks()[0]?.addEventListener('ended', end)
  tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
    chunks.push(data)
    let sum = 0
    for (const v of data) sum += v * v
    const level = Math.sqrt(sum / data.length)
    levels.push(level)
    onLevel(level)
    const dt = BLOCK / c.sampleRate
    if (levels.length * dt > MAX_SECONDS || silenceTail(levels, dt) > 1.8) end()
  }
  return {
    done,
    cancel: end,
    async stop() {
      // Un respiro para no cortar la última consonante.
      if (!ended) await new Promise((r) => setTimeout(r, 150))
      end()
      const all = new Float32Array(chunks.reduce((n, x) => n + x.length, 0))
      let o = 0
      for (const x of chunks) all.set(x, (o += x.length) - x.length)
      return resample(all, c.sampleRate)
    },
  }
}
