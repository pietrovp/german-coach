import { useState } from 'react'
import { useGame } from '../app/game'
import { allPhrases } from '../content/index'
import { answer, due } from '../game/srs'
import { Bar, De, Heading } from './bits'
import { Speak } from './Speak'

type Item = { id: string; de: string; es: string }
export function itemOf(id: string, turns: Record<string, string>): Item | null {
  if (id.startsWith('turno:')) {
    const de = id.slice(6)
    return turns[de] ? { id, de, es: turns[de] } : null
  }
  const f = allPhrases.find((x) => x.id === id)
  return f ? { id, de: f.de, es: f.es } : null
}

export function Review({ onExit }: { onExit: () => void }) {
  const { p, update } = useGame()
  const [items] = useState(() => due(p, Date.now()).map((id) => itemOf(id, p.turns)).filter((x): x is Item => !!x))
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const item = items[i]
  return (
    <main className="screen">
      <Bar title="Encargos" back={onExit} steps={items.length || undefined} at={i} />
      {!item ? (
        <section className="ending">
          <Heading>{items.length ? 'Encargos hechos' : 'Hoy no hay encargos'}</Heading>
          <p>{items.length ? 'Cada frase vuelve justo antes de que se te olvide.' : 'Las frases que digas hoy volverán mañana.'}</p>
          <button className="main" onClick={onExit}>Volver al barrio</button>
        </section>
      ) : (
        <section key={item.id}>
          <p className="count">Encargo {i + 1} de {items.length}</p>
          <article className="phrase">
            <Heading>{item.es}</Heading>
            {open ? <De className="big">{item.de}</De> : <button className="link" onClick={() => setOpen(true)}>Ver cómo se dice</button>}
          </article>
          <Speak de={item.de} hideModel={!open} onDone={(ok) => {
            // Mirar la frase no es recordarla: vuelve mañana.
            update((x) => answer(x, item.id, ok && !open, Date.now()))
            setOpen(false)
            setI(i + 1)
          }} />
        </section>
      )}
    </main>
  )
}
