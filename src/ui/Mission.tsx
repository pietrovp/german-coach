import { useEffect, useMemo, useState } from 'react'
import { bestOf, judge } from '../app/evaluate'
import { useAsr, useGame } from '../app/game'
import { playLine, stopAudio } from '../app/player'
import { useMic } from '../app/useMic'
import { CHARACTERS, phrasesOf } from '../content/index'
import type { Build, CharacterId, Mission as M, Phrase, Scene } from '../content/types'
import { completeStep, currentStep, STEPS } from '../game/progress'
import { answer, today } from '../game/srs'
import { loadAsr } from '../speech/asr'
import { Bar, Bridge, De, Heading, Icon, Listen, MicButton, Rich, Words } from './bits'
import { ModelProgress, Speak, SoundTips } from './Speak'
import { Talk } from './Talk'

export function Mission({ mission, onExit }: { mission: M; onExit: () => void }) {
  const { p, update } = useGame()
  const [step, setStep] = useState(() => Math.min(currentStep(p, mission.id), STEPS.length - 1))
  // El modelo se va cargando mientras escuchas y lees.
  useEffect(() => {
    if (!p.earMode) loadAsr().catch(() => {})
    return stopAudio
  }, [p.earMode])
  const phrases = useMemo(() => phrasesOf(mission, p.dog), [mission, p.dog])
  const done = () => {
    update((x) => completeStep(x, mission.id, step))
    setStep(step + 1)
  }
  return (
    <main className="screen">
      <Bar title={STEPS[step]} back={onExit} steps={STEPS.length} at={step} />
      {step === 0 && <Escucha scene={mission.scene} onDone={done} />}
      {step === 1 && <Puente phrases={phrases} onDone={done} />}
      {step === 2 && <Dilo phrases={phrases} onDone={done} />}
      {step === 3 && <Construye builds={mission.builds} onDone={done} />}
      {step === 4 && <Talk talk={mission.talk} onExit={onExit} />}
      {step > 0 && (
        <nav className="stepnav" aria-label="Volver a un paso anterior">
          {STEPS.slice(0, step).map((s, i) => <button key={s} className="link" onClick={() => setStep(i)}>{s}</button>)}
        </nav>
      )}
    </main>
  )
}

function Escucha({ scene, onDone }: { scene: Scene; onDone: () => void }) {
  const [playing, setPlaying] = useState(-1)
  const [heard, setHeard] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const right = picked === scene.answer
  const play = async (slow: boolean) => {
    for (const [i, line] of scene.lines.entries()) {
      setPlaying(i)
      if (!(await playLine(line.who, line.de, slow))) return setPlaying(-1)
    }
    setPlaying(-1)
    setHeard(true)
  }
  return (
    <section>
      <Heading>{scene.intro}</Heading>
      <p>Escucha sin texto. Con pillar la idea basta.</p>
      <div className="listen">
        <button className="main" onClick={() => void play(false)}><Icon name="play" />Escuchar la escena</button>
        <button className="soft" onClick={() => void play(true)}><Icon name="slow" />Despacio</button>
      </div>
      <div className="wave" aria-hidden>{scene.lines.map((l, i) => <i key={i} className={`${l.who === 'tu' ? 'me' : ''} ${i === playing ? 'on' : ''}`} />)}</div>
      <fieldset className="choices">
        <legend>{scene.question}</legend>
        {scene.options.map((o, i) => (
          <button key={o} className={`choice ${picked === i ? (right ? 'yes' : 'no') : ''}`} aria-pressed={picked === i} onClick={() => setPicked(i)}>{o}</button>
        ))}
      </fieldset>
      {picked !== null && !right && <p className="note" role="status">No es eso. Escúchala otra vez, si quieres despacio.</p>}
      {(right || (heard && picked !== null)) && (
        <>
          {right && <p className="good" role="status">Eso es. Ahora, con texto:</p>}
          <ul className="script">
            {scene.lines.map((l) => (
              <li key={l.de} className={l.who === 'tu' ? 'me' : ''}>
                <button onClick={() => void playLine(l.who, l.de)}>
                  <span className="who">{l.who === 'tu' ? 'Tú' : CHARACTERS[l.who as CharacterId].name}</span>
                  <De className="said">{l.de}</De>
                  <span>{l.es}</span>
                </button>
              </li>
            ))}
          </ul>
          <button className="main" onClick={onDone}>Ver las frases</button>
        </>
      )}
    </section>
  )
}

function useCards<T>(items: T[], onDone: () => void): [T, number, () => void, () => void] {
  const [i, set] = useState(0)
  return [items[i], i, () => (i + 1 < items.length ? set(i + 1) : onDone()), () => set(Math.max(0, i - 1))]
}

function Puente({ phrases, onDone }: { phrases: Phrase[]; onDone: () => void }) {
  const [f, i, next, back] = useCards(phrases, onDone)
  useEffect(() => void playLine('tu', f.de), [f.de])
  return (
    <section>
      <p className="count">Frase {i + 1} de {phrases.length}</p>
      <article className="phrase">
        <De className="big">{f.de}</De>
        <p className="es">{f.es}</p>
        {f.bridge && <Bridge {...f.bridge} />}
        {f.tip && <p className="tip"><Rich>{f.tip}</Rich></p>}
        <Listen who="tu" de={f.de} />
      </article>
      <Odd key={f.id} de={f.de} />
      <div className="pair">
        <button className="soft" onClick={back} disabled={i === 0}>Anterior</button>
        <button className="main" onClick={next}>{i + 1 < phrases.length ? 'Siguiente' : 'Ahora, dilas tú'}</button>
      </div>
    </section>
  )
}

function Dilo({ phrases, onDone }: { phrases: Phrase[]; onDone: () => void }) {
  const { update } = useGame()
  const [f, i, next] = useCards(phrases, onDone)
  const note = (ok: boolean) => {
    update((x) => answer(x, f.id, ok, Date.now()))
    next()
  }
  return (
    <section>
      <p className="count">Frase {i + 1} de {phrases.length}</p>
      <article className="phrase"><De className="big">{f.de}</De><p className="es">{f.es}</p></article>
      <Speak key={f.id} de={f.de} onDone={note} />
      <button className="link center" onClick={() => note(false)}>Ahora no puedo hablar</button>
    </section>
  )
}

function Construye({ builds, onDone }: { builds: Build[]; onDone: () => void }) {
  const [b, i, next] = useCards(builds, onDone)
  return (
    <section key={b.id}>
      <p className="count">Reto {i + 1} de {builds.length}</p>
      <BuildCard build={b} onDone={next} last={i + 1 === builds.length} />
    </section>
  )
}

/** Para apuntar frases que alguien de aquí no diría así. */
function Odd({ de }: { de: string }) {
  const { p, update } = useGame()
  const noted = p.saved.some((s) => s.kind === 'raro' && s.text === de)
  return noted
    ? <p className="count">Apuntada en Ajustes, en «Frases guardadas».</p>
    : <button className="link" onClick={() => update((x) => ({ ...x, saved: [...x.saved, { day: today(Date.now()), kind: 'raro', text: de }] }))}>Esto suena raro</button>
}

const strip = (s: string) => s.replace(/[.,!?]/g, '')
function BuildCard({ build, onDone, last }: { build: Build; onDone: () => void; last: boolean }) {
  const { p } = useGame()
  const asr = useAsr()
  const [byPieces, setPieces] = useState(false)
  const pieces = byPieces || p.earMode
  const [picked, setPicked] = useState<number[]>([])
  const [miss, setMiss] = useState(0)
  const [solved, setSolved] = useState<{ de: string; verdict: ReturnType<typeof judge> | null } | null>(null)
  const words = useMemo(() => strip(build.accept[0]).split(' '), [build])
  const order = useMemo(() => words.map((_, i) => i).sort((a, b) => ((a * 7 + 3) % 11) - ((b * 7 + 3) % 11)), [words])
  const built = picked.map((k) => words[k]).join(' ')
  const right = build.accept.some((a) => strip(a).toLowerCase() === built.toLowerCase())
  const mic = useMic(({ out }) => {
    if (!out) return
    const de = bestOf(out, build.accept)
    if (de) setSolved({ de, verdict: judge(out, de) })
    else setMiss((m) => m + 1)
  }, true)

  if (solved)
    return (
      <article className="phrase">
        <p className="good" role="status">Bien construido.</p>
        {solved.verdict ? <Words words={solved.verdict.words} /> : <De className="big">{solved.de}</De>}
        {solved.verdict && <SoundTips issues={solved.verdict.issues.slice(0, 1)} />}
        <Listen who="tu" de={build.accept[0]} />
        <button className="main" onClick={onDone}>{last ? 'A conversar' : 'Siguiente'}</button>
      </article>
    )
  return (
    <>
      <Heading>{build.prompt}</Heading>
      {!pieces && <MicButton mic={mic} idle="Toca y dilo en alemán" />}
      {!pieces && asr.status === 'cargando' && <ModelProgress />}
      {miss > 0 && !pieces && <p className="note" role="status">{miss === 1 ? 'No es la frase que espero. Prueba otra vez o usa las piezas.' : <>Se puede decir así: <De>{build.accept[0]}</De></>}</p>}
      {pieces && (
        <div className="pieces">
          <div className="tray" aria-live="polite" lang="de">{picked.map((k, i) => <button key={k} className="piece" onClick={() => setPicked(picked.filter((_, x) => x !== i))}>{words[k]}</button>)}</div>
          <div className="pool" lang="de">{order.filter((k) => !picked.includes(k)).map((k) => <button key={k} className="piece" onClick={() => setPicked([...picked, k])}>{words[k]}</button>)}</div>
          {picked.length === words.length && !right && <p className="note" role="status">Falta colocar algo. Recuerda: el verbo conjugado suele ir en segunda posición, y el otro, al final.</p>}
          <button className="main" disabled={!right} onClick={() => { void playLine('tu', build.accept[0]); setSolved({ de: built, verdict: null }) }}>Comprobar</button>
        </div>
      )}
      {!p.earMode && <button className="link center" onClick={() => setPieces(!pieces)}>{pieces ? 'Prefiero decirla' : 'Construirla con piezas'}</button>}
    </>
  )
}
