import { useEffect, useMemo, useState } from 'react'
import { judge, understand } from '../app/evaluate'
import { useAsr, useGame } from '../app/game'
import { playLine, stopAudio } from '../app/player'
import { useMic } from '../app/useMic'
import { CHARACTERS, repliesOf } from '../content/index'
import { MISHEARD } from '../content/rescue'
import type { CharacterId, Conversation, Reply } from '../content/types'
import { completeTalk, noteTurn } from '../game/progress'
import { answer, today } from '../game/srs'
import type { SoundIssue } from '../speech/sounds'
import { De, Heading, Icon, MicButton } from './bits'
import { ModelProgress, SoundTips } from './Speak'
import { Face } from './Face'

type Turn = { id: string; reply?: { de: string; tapped: boolean } }
const firstWords = (de: string) => de.split(' ').slice(0, Math.max(1, Math.ceil(de.split(' ').length / 3))).join(' ')

export function Talk({ talk, onExit }: { talk: Conversation; onExit: () => void }) {
  const { p, update } = useGame()
  const asr = useAsr()
  // Al repetir, empieza por otro sitio que la vez anterior.
  const [start] = useState(() => talk.starts[(p.talks.includes(talk.id) ? 1 + Math.floor(Math.random() * 2) : 0) % talk.starts.length])
  const [turns, setTurns] = useState<Turn[]>([{ id: start }])
  const [help, setHelp] = useState<Record<string, number>>({})
  const [show, setShow] = useState(false)
  const [repeating, setRepeating] = useState(false)
  const [misses, setMisses] = useState(0)
  const [quiet, setTap] = useState(false)
  const tap = quiet || p.earMode
  const [issues, setIssues] = useState<SoundIssue[]>([])
  const [saving, setSaving] = useState<string | null>(null)
  const node = talk.nodes[turns[turns.length - 1].id]
  const replies = useMemo(() => repliesOf(node.replies, p.dog), [node, p.dog])
  const who = node.who as CharacterId
  const ended = replies.length === 0

  useEffect(() => {
    void playLine(who, node.de)
    return stopAudio
  }, [who, node.de])
  useEffect(() => {
    if (ended) update((x) => completeTalk(x, talk.id, who))
  }, [ended, talk.id, update, who])

  const go = (reply: Reply, de: string, tapped: boolean) => {
    if (tapped) update((x) => noteTurn(x, reply.accept[0], reply.intent, Date.now()))
    if (reply.joke && !tapped) update((x) => (x.jokes.includes(reply.joke!) ? x : { ...x, jokes: [...x.jokes, reply.joke!] }))
    setTurns((t) => [...t.slice(0, -1), { ...t[t.length - 1], reply: { de, tapped } }, { id: reply.next }])
    setHelp({})
    setMisses(0)
    setShow(false)
    setSaving(null)
  }

  const mic = useMic(({ out }) => {
    if (!out) return
    const heard = understand(out, replies)
    if (heard.kind === 'respuesta') {
      const verdict = judge(out, heard.de)
      if (verdict.issues.length) setIssues((all) => [...all, ...verdict.issues])
      // La frase entera sin ayuda y bien dicha cuenta como aprendida.
      if ((help[heard.reply.intent] ?? 0) >= 2 || !verdict.ok) update((x) => answer({ ...x, turns: { ...x.turns, [heard.reply.accept[0]]: heard.reply.intent } }, `turno:${heard.reply.accept[0]}`, false, Date.now()))
      return go(heard.reply, heard.de, false)
    }
    if (heard.kind === 'rescate') {
      setRepeating(true)
      return void playLine(who, node.de, true).then(() => setRepeating(false))
    }
    setMisses((m) => m + 1)
    void playLine(who, MISHEARD.de)
  }, true)

  if (ended) return <Ending talk={talk} last={node.es} de={node.de} who={who} issues={issues} onExit={onExit} />

  const askHelp = (r: Reply) => {
    const level = Math.min(3, (help[r.intent] ?? 0) + 1)
    setHelp((h) => ({ ...h, [r.intent]: level }))
    if (level === 3) void playLine('tu', r.accept[0])
  }

  return (
    <section className="talk">
      <div className="stage">
        <Face who={who} />
        <div>
          <p className="who">{CHARACTERS[who].name}</p>
          <div className="listen">
            <button className="soft" onClick={() => void playLine(who, node.de)}><Icon name="play" />Otra vez</button>
            <button className="soft" onClick={() => void playLine(who, node.de, true)}><Icon name="slow" />Despacio</button>
          </div>
        </div>
      </div>
      <div className="bubble" aria-live="polite">
        {show ? <><De className="said">{node.de}</De><p>{node.es}</p></> : <button className="link" onClick={() => setShow(true)}>Leer lo que ha dicho</button>}
      </div>
      {repeating && <p className="good" role="status">Te lo repite más despacio.</p>}
      {misses > 0 && (
        <div className="note" role="status">
          <p><De>{MISHEARD.de}</De> {misses === 1 ? 'No he entendido esa frase. Prueba otra vez o pide ayuda.' : 'Aquí tienes una forma de decirlo. Solo entiendo las respuestas previstas.'}</p>
          {misses > 1 && (saving === null
            ? <button className="link" onClick={() => setSaving('')}>Quería decir otra cosa</button>
            : <SaveAttempt value={saving} onChange={setSaving} onSave={() => {
                const text = saving.trim()
                if (text) update((x) => ({ ...x, saved: [...x.saved, { day: today(Date.now()), kind: 'intento', text }] }))
                setSaving(null)
              }} />)}
        </div>
      )}
      <h3>{replies.length > 1 ? 'Elige qué decir' : 'Te toca'}</h3>
      <ul className="intents">
        {replies.map((r) => {
          const level = Math.max(help[r.intent] ?? 0, misses > 1 || tap ? 2 : 0)
          return (
            <li key={r.intent}>
              <p>{r.intent}</p>
              {level === 1 && <De className="hint">{firstWords(r.accept[0])}…</De>}
              {level >= 2 && <De className="hint">{r.accept[0]}</De>}
              {tap
                ? <button className="main" onClick={() => go(r, r.accept[0], true)}>Responder así</button>
                : <button className="link" onClick={() => askHelp(r)}>{['¿Cómo empieza?', 'Ver la frase', 'Escucharla', 'Escucharla otra vez'][Math.max(help[r.intent] ?? 0, misses > 1 ? 2 : 0)]}</button>}
            </li>
          )
        })}
      </ul>
      {!tap && <MicButton mic={mic} idle="Toca y dilo en alemán" />}
      {!tap && asr.status === 'cargando' && <ModelProgress />}
      {!p.earMode && <button className="link center" onClick={() => setTap(!tap)}>{tap ? 'Ya puedo hablar' : 'Ahora no puedo hablar'}</button>}
    </section>
  )
}

function SaveAttempt({ value, onChange, onSave }: { value: string; onChange: (s: string) => void; onSave: () => void }) {
  return (
    <form className="inline" onSubmit={(e) => (e.preventDefault(), onSave())}>
      <label>Escribe lo que querías decir <input value={value} onChange={(e) => onChange(e.target.value)} maxLength={200} autoFocus /></label>
      <button className="soft">Guardar frase</button>
    </form>
  )
}

function Ending({ talk, last, de, who, issues, onExit }: { talk: Conversation; last: string; de: string; who: CharacterId; issues: SoundIssue[]; onExit: () => void }) {
  const { p } = useGame()
  // Como mucho dos correcciones: las que más se han repetido.
  const count = (s: SoundIssue) => issues.filter((i) => i.sound === s.sound).length
  const top = issues.filter((i, k) => issues.findIndex((o) => o.sound === i.sound) === k).sort((a, b) => count(b) - count(a)).slice(0, 2)
  return (
    <section className="ending">
      <Face who={who} big />
      <Heading>{talk.id.startsWith('f-') ? 'Esta zona ya es tuya' : 'Conversación superada'}</Heading>
      <div className="bubble"><De className="said">{de}</De><p>{last}</p></div>
      <p>Confianza de {CHARACTERS[who].name}</p>
      <Trust value={p.trust[who]} />
      {top.length > 0 && <><h3>Para la próxima</h3><SoundTips issues={top} /></>}
      <button className="main" onClick={onExit}>Volver al barrio</button>
    </section>
  )
}

export const Trust = ({ value }: { value: number }) => (
  <span className="trust" role="img" aria-label={`${value} de 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= value ? 'on' : ''} />)}</span>
)
