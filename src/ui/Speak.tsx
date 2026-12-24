import { useState } from 'react'
import { judge, type Verdict } from '../app/evaluate'
import { playBlob, playLine } from '../app/player'
import { useAsr, useGame } from '../app/game'
import { useMic } from '../app/useMic'
import { SOUND_GUIDE } from '../content/soundGuide'
import { toWav } from '../speech/audioMath'
import type { SoundIssue } from '../speech/sounds'
import { Listen, MicButton, Rich, Words } from './bits'

export function SoundTips({ issues }: { issues: SoundIssue[] }) {
  if (!issues.length) return null
  return (
    <ul className="tips">
      {issues.map((i) => (
        <li key={i.sound}>
          <strong>La {SOUND_GUIDE[i.sound].name} de «<span lang="de">{i.word.replace(/[.,!?]/g, '')}</span>»</strong>
          <span>{SOUND_GUIDE[i.sound].how} <Rich>{SOUND_GUIDE[i.sound].like}</Rich></span>
        </li>
      ))}
    </ul>
  )
}

/** Decir una frase concreta: grabar, comparar y corregir. */
export function Speak({ de, onDone, hideModel = false }: { de: string; onDone: (ok: boolean) => void; hideModel?: boolean }) {
  const { p } = useGame()
  const asr = useAsr()
  const [take, setTake] = useState<{ wav: Blob; verdict: Verdict | null } | null>(null)
  const ear = p.earMode
  const mic = useMic(({ samples, out }) => setTake({ wav: toWav(samples), verdict: out && judge(out, de) }), !ear)

  return (
    <div className="speak">
      {!hideModel && <Listen who="tu" de={de} />}
      <MicButton mic={mic} idle={take ? 'Otra vez' : hideModel ? 'Toca y dilo en alemán' : 'Toca y repite'} />
      {!ear && asr.status === 'cargando' && mic.phase !== 'grabando' && <ModelProgress />}
      {take && (
        <div className="result">
          {take.verdict && <Words words={take.verdict.words} />}
          {take.verdict && <SoundTips issues={take.verdict.issues.slice(0, 2)} />}
          <div className="listen">
            <button className="soft" onClick={() => void playBlob(take.wav)}>Oírme</button>
            <button className="soft" onClick={async () => { if (await playLine('tu', de)) await playBlob(take.wav) }}>Comparar</button>
          </div>
          {take.verdict ? (
            <button className="main" onClick={() => onDone(take.verdict!.ok)}>{take.verdict.ok ? 'Seguir' : 'Seguir, la repaso mañana'}</button>
          ) : (
            <fieldset className="self">
              <legend>¿Cómo ha sonado?</legend>
              <button className="main" onClick={() => onDone(true)}>Parecida</button>
              <button className="soft" onClick={() => onDone(false)}>Tengo que repasarla</button>
            </fieldset>
          )}
        </div>
      )}
    </div>
  )
}

export function ModelProgress() {
  const { progress } = useAsr()
  const part = Math.round(progress * 100)
  return (
    <div className="download" role="status">
      <progress max={100} value={part} />
      <span>{part < 100 ? `Descargando el oído de la app: ${Math.round(progress * 71)} de 71 MB` : 'Preparando el oído de la app…'}</span>
    </div>
  )
}
