import { useState } from 'react'
import { useGame } from '../app/game'
import { playLine } from '../app/player'
import { CHARACTERS, zoneById } from '../content/index'
import type { Joke, ZoneId } from '../content/types'
import { Bar, De, Heading, Rich } from './bits'
import { Speak } from './Speak'

export function Jokes({ zone, onExit }: { zone: ZoneId; onExit: () => void }) {
  const { p, update } = useGame()
  const [open, setOpen] = useState<Joke | null>(null)
  const [part, setPart] = useState(0)
  const z = zoneById(zone)
  if (!open)
    return (
      <main className="screen">
        <Bar title="Chistes" back={onExit} />
        <Heading>Chistes de {z.people.map((w) => CHARACTERS[w].name).join(' y ')}</Heading>
        <p>Son malos a propósito: se llaman <De>Flachwitze</De>, «chistes planos», y en Alemania son un arte.</p>
        <ul className="jokes">
          {z.jokes.map((j) => (
            <li key={j.id}><button className="choice" onClick={() => (setOpen(j), setPart(0))}><De>{j.setup}</De>{p.jokes.includes(j.id) && <span className="good">Ya lo sabes contar</span>}</button></li>
          ))}
        </ul>
      </main>
    )
  return (
    <main className="screen">
      <Bar title="Chistes" back={() => setOpen(null)} steps={3} at={part} />
      {part === 0 && (
        <section>
          <Heading>Escúchalo y entiéndelo</Heading>
          <article className="phrase">
            <De className="big">{open.setup}</De><De className="big">{open.punch}</De>
            <p className="es">{open.es}</p>
            <p className="tip"><Rich>{open.why}</Rich></p>
            <button className="soft" onClick={async () => { if (await playLine(open.who, open.setup)) { await new Promise((r) => setTimeout(r, 900)); await playLine(open.who, open.punch) } }}>Que lo cuente {CHARACTERS[open.who].name}</button>
          </article>
          <button className="main" onClick={() => setPart(1)}>Aprender a contarlo</button>
        </section>
      )}
      {part > 0 && (
        <section key={part}>
          <Heading>{part === 1 ? 'La pregunta, muy en serio' : 'Pausa… y remate'}</Heading>
          <article className="phrase"><De className="big">{part === 1 ? open.setup : open.punch}</De></article>
          <Speak de={part === 1 ? open.setup : open.punch} onDone={(ok) => {
            if (part === 1) return setPart(2)
            if (ok) update((x) => (x.jokes.includes(open.id) ? x : { ...x, jokes: [...x.jokes, open.id] }))
            setOpen(null)
          }} />
        </section>
      )}
    </main>
  )
}
