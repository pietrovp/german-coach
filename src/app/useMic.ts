import { useCallback, useEffect, useRef, useState } from 'react'
import { loadAsr, recognizeSpeech } from '../speech/asr'
import { MicError, record, type Recording } from '../speech/recorder'
import type { AsrOutput } from '../speech/sounds'
import { heardSpeech } from './evaluate'
import { stopAudio } from './player'

export type MicPhase = 'quieto' | 'abriendo' | 'grabando' | 'pensando'
export type MicProblem = 'denegado' | 'falta' | 'otro' | 'silencio' | 'modelo' | null
/** `ms`: lo que se ha tardado en entender la grabación. */
export type Take = { samples: Float32Array; out: AsrOutput | null; ms: number }

/** Un botón de hablar: tocar para empezar, tocar o callarse para terminar. */
export function useMic(onTake: (t: Take) => void, needsModel: boolean) {
  const [phase, setPhase] = useState<MicPhase>('quieto')
  const [problem, setProblem] = useState<MicProblem>(null)
  const [level, setLevel] = useState(0)
  const rec = useRef<Recording | null>(null)
  const alive = useRef(true)
  const busy = useRef(false)
  const cb = useRef(onTake)
  cb.current = onTake

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      rec.current?.cancel()
    }
  }, [])

  const press = useCallback(async () => {
    if (rec.current) {
      // Un respiro para no cortar la última consonante.
      const r = rec.current
      return void setTimeout(() => r.cancel(), 180)
    }
    if (busy.current) return
    busy.current = true
    stopAudio()
    setProblem(null)
    setPhase('abriendo')
    try {
      const r = await record((l) => alive.current && setLevel(l))
      if (!alive.current) return r.cancel()
      rec.current = r
      setPhase('grabando')
      await r.done
      rec.current = null
      const samples = await r.stop()
      if (!alive.current) return
      setPhase('pensando')
      if (!needsModel) return cb.current({ samples, out: null, ms: 0 })
      let out: AsrOutput
      let began = 0
      try {
        await loadAsr()
        began = performance.now()
        out = await recognizeSpeech(samples)
      } catch {
        if (alive.current) setProblem('modelo')
        return
      }
      if (!alive.current) return
      if (heardSpeech(samples, out)) cb.current({ samples, out, ms: Math.round(performance.now() - began) })
      else setProblem('silencio')
    } catch (e) {
      if (alive.current) setProblem(e instanceof MicError ? e.kind : 'otro')
    } finally {
      rec.current = null
      busy.current = false
      if (alive.current) {
        setPhase('quieto')
        setLevel(0)
      }
    }
  }, [needsModel])

  return { phase, problem, level, press }
}
export type Mic = ReturnType<typeof useMic>
