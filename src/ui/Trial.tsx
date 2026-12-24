import { useEffect, useRef, useState } from 'react'
import { judge } from '../app/evaluate'
import { useAsr } from '../app/game'
import { useMic } from '../app/useMic'
import { allMissions } from '../content/index'
import { loadAsr } from '../speech/asr'
import { Bar, De, Heading, Listen, MicButton, Words } from './bits'
import { CopyButton } from './Settings'
import { ModelProgress } from './Speak'

const PHRASES = allMissions.slice(0, 10).map((m) => m.phrases[0].de)
type Row = { de: string; seconds: number; ms: number; levels: string; issues: string }

/** Comprueba en este móvil que el oído funciona y a qué velocidad. */
export function Trial({ onExit }: { onExit: () => void }) {
  const asr = useAsr()
  const [loadMs, setLoadMs] = useState<number | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [last, setLast] = useState<ReturnType<typeof judge> | null>(null)
  const began = useRef(0)
  useEffect(() => {
    began.current = performance.now()
    loadAsr().then(() => setLoadMs(Math.round(performance.now() - began.current)), () => {})
  }, [])
  const de = PHRASES[rows.length]
  const mic = useMic(({ samples, out, ms }) => {
    if (!out) return
    const v = judge(out, de)
    setLast(v)
    setRows((r) => [...r, { de, seconds: samples.length / 16000, ms, levels: v.words.map((w) => `${w.w}:${w.level}`).join(' '), issues: v.issues.map((i) => i.sound).join(',') }])
  }, true)
  const report = [
    `Carga: ${loadMs ?? '?'} ms`, navigator.userAgent,
    ...rows.map((r) => `${r.de} | ${r.seconds.toFixed(1)} s de audio, ${r.ms} ms | ${r.levels}${r.issues ? ` | sonidos: ${r.issues}` : ''}`),
  ].join('\n')
  return (
    <main className="screen">
      <Bar title="Prueba de voz" back={onExit} steps={PHRASES.length} at={rows.length} />
      {asr.status === 'cargando' && <ModelProgress />}
      {asr.status === 'error' && <p className="note" role="alert">El oído no ha cargado: {asr.error}</p>}
      {last && <Words words={last.words} />}
      {de ? (
        <section key={de}>
          <article className="phrase"><Heading><De>{de}</De></Heading><Listen who="tu" de={de} /></article>
          <MicButton mic={mic} idle="Toca y repite" />
        </section>
      ) : <Heading>Prueba terminada</Heading>}
      {rows.length > 0 && <><pre className="saved">{report}</pre><CopyButton text={report} /></>}
    </main>
  )
}
