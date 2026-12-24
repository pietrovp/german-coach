import { useState } from 'react'
import { installed, isIPhone, keepData } from '../app/device'
import { useAsr, useStart } from '../app/game'
import { newProgress } from '../game/progress'
import type { Dog } from '../content/types'
import { loadAsr } from '../speech/asr'
import { record } from '../speech/recorder'
import { Heading } from './bits'
import { ModelProgress } from './Speak'
import { Scenery } from './Scenery'

export function Welcome() {
  const { replace } = useStart()
  const asr = useAsr()
  // En iPhone la app instalada guarda sus datos aparte: hay que instalar antes de empezar.
  const [step, setStep] = useState(isIPhone() && !installed() ? 0 : 1)
  const [dog, setDog] = useState<Dog>('m')
  const [mic, setMic] = useState<'' | 'bien' | 'mal'>('')

  const askMic = async () => {
    try {
      (await record(() => {})).cancel()
      setMic('bien')
    } catch {
      setMic('mal')
    }
  }
  const finish = (earMode: boolean) => {
    void keepData()
    replace({ ...newProgress(dog), earMode })
  }

  return (
    <main className="home welcome">
      <h1 className="plate">Barrio</h1>
      <Scenery zone="parque" fog={step === 3 ? 0 : 0.6} />
      {step === 0 && (
        <section>
          <Heading>Ponla en tu pantalla de inicio</Heading>
          <p>Así funciona sin conexión y el iPhone no borra tu avance.</p>
          <ol className="how">
            <li>Abre esta página en Safari.</li>
            <li>Toca Compartir y después «Añadir a pantalla de inicio».</li>
            <li>Abre Barrio desde el icono nuevo.</li>
          </ol>
          <button className="soft" onClick={() => setStep(1)}>Seguir en el navegador</button>
          <p className="count">Lo que hagas en el navegador no pasa solo a la app instalada.</p>
        </section>
      )}
      {step === 1 && (
        <section>
          <Heading>Aprende el alemán que oyes al salir de casa</Heading>
          <p>El parque, la escalera y la oficina. Hablas en voz alta y la app te dice qué se ha entendido.</p>
          <fieldset className="choices">
            <legend>Tu perro es…</legend>
            <button className={`choice ${dog === 'm' ? 'yes' : ''}`} aria-pressed={dog === 'm'} onClick={() => setDog('m')}>Macho, <span lang="de">ein Rüde</span></button>
            <button className={`choice ${dog === 'f' ? 'yes' : ''}`} aria-pressed={dog === 'f'} onClick={() => setDog('f')}>Hembra, <span lang="de">eine Hündin</span></button>
          </fieldset>
          <button className="main" onClick={() => setStep(2)}>Seguir</button>
        </section>
      )}
      {step === 2 && (
        <section>
          <Heading>Dale oído a la app</Heading>
          <p>Son 71 MB y se descargan una vez, mejor con wifi. Tu voz se analiza dentro del móvil y no sale de él.</p>
          {asr.status === 'parado' && <button className="main" onClick={() => void loadAsr().catch(() => {})}>Descargar el oído</button>}
          {asr.status === 'cargando' && <ModelProgress />}
          {asr.status === 'listo' && <p className="good" role="status">Oído listo.</p>}
          {asr.status === 'error' && <div className="note" role="alert"><p>No se ha podido descargar. Revisa la conexión.</p><button className="link" onClick={() => void loadAsr().catch(() => {})}>Probar otra vez</button></div>}
          {asr.status !== 'parado' && <button className="main" onClick={() => setStep(3)}>{asr.status === 'listo' ? 'Seguir' : 'Seguir mientras tanto'}</button>}
          <button className="link center" onClick={() => finish(true)}>Empezar sin descargar: me comparo yo de oído</button>
        </section>
      )}
      {step === 3 && (
        <section>
          <Heading>Prueba el micrófono</Heading>
          <p>El iPhone te pedirá permiso. Solo se graba mientras el botón está encendido.</p>
          {mic === '' && <button className="main" onClick={() => void askMic()}>Permitir el micrófono</button>}
          {mic === 'bien' && <p className="good" role="status">El micrófono funciona.</p>}
          {mic === 'mal' && <p className="note" role="alert">Sin micrófono también puedes escuchar y responder tocando. Para activarlo después: Ajustes, Apps, Safari, Micrófono.</p>}
          <button className={mic ? 'main' : 'link center'} onClick={() => finish(false)}>Entrar al barrio</button>
        </section>
      )}
    </main>
  )
}
