import { useEffect } from 'react'
import { useRoute, useStart } from '../app/game'
import { unlockAudio } from '../app/player'
import { allMissions, zoneById, ZONES } from '../content/index'
import type { ZoneId } from '../content/types'
import { isOpen } from '../game/progress'
import { loadAsr } from '../speech/asr'
import { Bar } from './bits'
import { Home } from './Home'
import { Jokes } from './Jokes'
import { Mission } from './Mission'
import { Review } from './Review'
import { Settings } from './Settings'
import { Sounds } from './Sounds'
import { Talk } from './Talk'
import { Trial } from './Trial'
import { Welcome } from './Welcome'

export function App() {
  const { p } = useStart()
  const [route, go] = useRoute()
  const home = () => go('/')
  useEffect(() => {
    addEventListener('pointerdown', unlockAudio, { once: true })
    return () => removeEventListener('pointerdown', unlockAudio)
  }, [])
  useEffect(() => {
    scrollTo(0, 0)
  }, [route])
  if (!p) return <Welcome />

  const [, page, id = ''] = route.split('/')
  if (page === 'm') {
    const m = allMissions.find((x) => x.id === id)
    if (m && isOpen(p, m.id)) return <Mission key={id} mission={m} onExit={home} />
  }
  if (ZONES.some((z) => z.id === id)) {
    const zone = zoneById(id as ZoneId)
    if (page === 'f' && isOpen(p, zone.final.id)) return <Final key={id} zone={zone.id} onExit={home} />
    if (page === 'chistes' && isOpen(p, zone.missions[0].id)) return <Jokes key={id} zone={zone.id} onExit={home} />
  }
  if (page === 'encargos') return <Review onExit={home} />
  if (page === 'sonidos') return <Sounds onExit={home} />
  if (page === 'ajustes') return <Settings onExit={home} go={go} />
  if (page === 'prueba') return <Trial onExit={() => go('/ajustes')} />
  return <Home go={go} />
}

function Final({ zone, onExit }: { zone: ZoneId; onExit: () => void }) {
  const { p } = useStart()
  useEffect(() => {
    if (!p!.earMode) loadAsr().catch(() => {})
  }, [p])
  const talk = zoneById(zone).final
  return <main className="screen"><Bar title={talk.title} back={onExit} /><Talk talk={talk} onExit={onExit} /></main>
}
