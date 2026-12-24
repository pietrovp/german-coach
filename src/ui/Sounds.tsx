import calibration from '../speech/calibration.json'
import { SOUND_GUIDE } from '../content/soundGuide'
import type { SoundId } from '../speech/sounds'
import { Bar, De, Heading, Listen, Rich } from './bits'

export function Sounds({ onExit }: { onExit: () => void }) {
  return (
    <main className="screen">
      <Bar title="Sonidos" back={onExit} />
      <section>
        <Heading>Cómo colocar la boca</Heading>
        <ul className="sounds">
          {(Object.keys(SOUND_GUIDE) as SoundId[]).map((id) => {
            const s = SOUND_GUIDE[id]
            const checked = (calibration as unknown as Record<string, { on?: boolean }>)[id]?.on
            return (
              <li key={id}>
                <h3>{s.name} <De>{s.example}</De></h3>
                <p>{s.how}</p>
                <p><Rich>{s.like}</Rich></p>
                <p className="count">{checked ? 'La app te avisa si no te sale.' : 'La app no lo corrige: guíate por el oído.'}</p>
                <Listen who="tu" de={s.example} />
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
