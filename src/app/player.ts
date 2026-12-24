import { audioUrl } from '../content/audio'
import type { Speaker } from '../content/types'

/** Un único reproductor: Safari solo deja sonar solo a los que ya se tocaron. */
const el = typeof Audio === 'undefined' ? null : new Audio()
let token = 0
let unlocked = false
let url = ''
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='

export function unlockAudio() {
  if (unlocked || !el) return
  unlocked = true
  el.src = SILENCE
  el.play().catch(() => (unlocked = false))
}

export function stopAudio() {
  token++
  el?.pause()
}

/** Resuelve al terminar. Devuelve false si se interrumpe o no puede sonar. */
export async function playBlob(blob: Blob | Promise<Blob>): Promise<boolean> {
  if (!el) return false
  stopAudio()
  const mine = token
  const data = await Promise.resolve(blob).catch(() => null)
  if (!data || mine !== token) return false
  if (url) URL.revokeObjectURL(url)
  url = URL.createObjectURL(data)
  el.src = url
  return new Promise<boolean>((done) => {
    el.onended = () => done(mine === token)
    el.onpause = () => mine !== token && done(false)
    el.onerror = () => done(false)
    el.play().catch(() => done(false))
  })
}

export const playLine = (who: Speaker, de: string, slow = false) =>
  playBlob(fetch(audioUrl(who, de, slow)).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('sin audio')))))
