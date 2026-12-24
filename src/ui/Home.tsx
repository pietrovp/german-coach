import { useEffect, useState } from 'react'
import { installed, isIPhone } from '../app/device'
import { useGame } from '../app/game'
import { saveAudio } from '../app/offline'
import { CHARACTERS, ZONES } from '../content/index'
import type { Zone } from '../content/types'
import { challengeOf, cleared, currentStep, finalDone, isOpen, STEPS } from '../game/progress'
import { due, today } from '../game/srs'
import { itemOf } from './Review'
import { De, Icon, Rich } from './bits'
import { Face } from './Face'
import { Scenery } from './Scenery'
import { Trust } from './Talk'

/** Lo siguiente que toca: la primera misión abierta sin terminar. */
function nextUp(p: ReturnType<typeof useGame>['p']) {
  for (const z of ZONES) {
    for (const m of z.missions) if (!p.talks.includes(m.talk.id)) return { to: `/m/${m.id}`, title: m.title, detail: currentStep(p, m.id) ? `Sigues en «${STEPS[Math.min(currentStep(p, m.id), 4)]}»` : m.goal }
    if (!finalDone(p, z.id)) return { to: `/f/${z.id}`, title: z.final.title, detail: `Conversación final de ${z.name.toLowerCase()}` }
  }
  return null
}

export function Home({ go }: { go: (to: string) => void }) {
  const { p } = useGame()
  const next = nextUp(p)
  useEffect(() => void saveAudio(), [])
  const errands = due(p, Date.now()).filter((id) => itemOf(id, p.turns)).length
  return (
    <main className="home">
      <header className="top">
        <h1 className="plate">Barrio</h1>
        <button className="iconbtn" onClick={() => go('/ajustes')} aria-label="Ajustes"><Icon name="gear" /></button>
      </header>
      <div className="today">
        {next ? (
          <button className="next" onClick={() => go(next.to)}>
            <strong>{next.title}</strong><span>{next.detail}</span>
          </button>
        ) : <p className="next">El barrio entero es tuyo. Repite cualquier conversación: no siempre empieza igual.</p>}
        {errands > 0 && <button className="errand" onClick={() => go('/encargos')}><b>{errands}</b> {errands === 1 ? 'encargo para hoy' : 'encargos para hoy'}</button>}
      </div>
      {ZONES.map((z, i) => <ZoneBlock key={z.id} zone={z} before={ZONES[i - 1]} go={go} />)}
      <Challenge />
      <section className="challenge">
        <h2>Los sonidos difíciles</h2>
        <button className="soft" onClick={() => go('/sonidos')}>Ver cómo se pronuncian</button>
        {!installed() && p.talks.length > 0 && <p className="count">Tu avance está solo en este navegador. {isIPhone() ? 'Safari puede borrarlo si pasas semanas sin entrar. ' : ''}<button className="link" onClick={() => go('/ajustes')}>Guardar una copia</button></p>}
      </section>
    </main>
  )
}

function ZoneBlock({ zone, before, go }: { zone: Zone; before?: Zone; go: (to: string) => void }) {
  const { p } = useGame()
  const open = isOpen(p, zone.missions[0].id)
  const part = cleared(p, zone.id)
  return (
    <section className={`zone ${open ? '' : 'shut'}`} aria-labelledby={`z-${zone.id}`}>
      <Scenery zone={zone.id} fog={open ? 0.78 * (1 - part) : 1} />
      <h2 className="plate" id={`z-${zone.id}`}>{zone.name}</h2>
      {!open ? <p className="shutnote"><Icon name="lock" />Se abre al terminar {before!.name.toLowerCase()}. También puedes abrir todo en Ajustes.</p> : (
        <>
          <p className="intro">{zone.intro}</p>
          <ol className="doors">
            {zone.missions.map((m, i) => <Door key={m.id} n={i + 1} title={m.title} done={p.talks.includes(m.talk.id)} open={isOpen(p, m.id)} started={currentStep(p, m.id)} onClick={() => go(`/m/${m.id}`)} />)}
            <Door n={5} title={zone.final.title} done={finalDone(p, zone.id)} open={isOpen(p, zone.final.id)} started={0} onClick={() => go(`/f/${zone.id}`)} final />
          </ol>
          <ul className="people">
            {zone.people.map((w) => (
              <li key={w}><Face who={w} /><div><strong>{CHARACTERS[w].name}</strong><span>{CHARACTERS[w].about}</span><Trust value={p.trust[w]} /></div></li>
            ))}
          </ul>
          <button className="soft" onClick={() => go(`/chistes/${zone.id}`)}>Aprender un chiste</button>
        </>
      )}
    </section>
  )
}

function Door({ n, title, done, open, started, onClick, final = false }: { n: number; title: string; done: boolean; open: boolean; started: number; onClick: () => void; final?: boolean }) {
  return (
    <li>
      <button className={`door ${done ? 'done' : ''}`} disabled={!open} onClick={onClick}>
        <span className="number" aria-hidden>{n}</span>
        <span className="doortext">
          <strong>{title}</strong>
          <span>{done ? 'Superada. Puedes repetirla' : !open ? (final ? 'Después de las cuatro anteriores' : 'Después de la anterior') : started ? `Paso ${Math.min(started, 4) + 1} de 5` : final ? 'Conversación final' : 'Sin empezar'}</span>
        </span>
        {done && <Icon name="check" />}
      </button>
    </li>
  )
}

function Challenge() {
  const { p, update } = useGame()
  const now = Date.now()
  const c = challengeOf(p, now)
  const [form, setForm] = useState(false)
  const [how, setHow] = useState<'bien' | 'costó'>('bien')
  const [answer, setAnswer] = useState('')
  return (
    <section className="challenge">
      <h2>Reto en la calle</h2>
      <p className="big"><Rich>{c.text}</Rich></p>
      {c.done ? <p className="good">Hecho. Mañana hay otro.</p> : form ? (
        <form onSubmit={(e) => {
          e.preventDefault()
          update((x) => ({ ...x, challenge: { day: today(now), index: c.index, done: true }, diary: [...x.diary, { day: today(now), text: c.text, how, answer: answer.trim() }] }))
          setForm(false)
        }}>
          <fieldset className="two">
            <legend>¿Cómo fue?</legend>
            {(['bien', 'costó'] as const).map((h) => <label key={h}><input type="radio" name="how" checked={how === h} onChange={() => setHow(h)} />{h === 'bien' ? 'Me entendieron' : 'Costó'}</label>)}
          </fieldset>
          <label className="field">¿Qué te contestaron? Escríbelo como te sonó, si te acuerdas<input value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={300} /></label>
          <button className="main">Guardar</button>
        </form>
      ) : (
        <div className="pair">
          <button className="soft" onClick={() => update((x) => ({ ...x, challenge: { day: today(now), index: c.index + 1, done: false } }))}>Otro reto</button>
          <button className="main" onClick={() => setForm(true)}>Lo he hecho</button>
        </div>
      )}
      <p className="count">Si no te entienden, di: <De>Können Sie das bitte wiederholen?</De></p>
    </section>
  )
}
