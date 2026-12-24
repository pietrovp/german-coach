import { useEffect, useState, useSyncExternalStore } from 'react'
import { shareFile } from '../app/device'
import { useAsr, useGame } from '../app/game'
import { audioSaved, onAudioSaved, saveAudio } from '../app/offline'
import { exportBackup, importBackup } from '../game/progress'
import type { Dog } from '../content/types'
import { loadAsr } from '../speech/asr'
import { Bar, Heading, Rich } from './bits'
import { ModelProgress } from './Speak'

const date = (day: number) => new Date(day * 86400000).toLocaleDateString('es', { day: 'numeric', month: 'long', timeZone: 'UTC' })

export function Settings({ onExit, go }: { onExit: () => void; go: (to: string) => void }) {
  const { p, update, replace } = useGame()
  const asr = useAsr()
  const audio = useSyncExternalStore(onAudioSaved, audioSaved)
  useEffect(() => void saveAudio(), [])
  const [note, setNote] = useState('')
  const open = async (file?: File) => {
    if (!file) return
    try {
      const next = importBackup(await file.text())
      if (!confirm('¿Cambiar tu avance actual por el de la copia?')) return
      replace(next)
      setNote('Copia recuperada.')
    } catch (e) {
      setNote(`${(e as Error).message}. Tu avance sigue como estaba.`)
    }
  }
  const saved = p.saved.map((s) => `${date(s.day)}. ${s.kind === 'raro' ? 'Suena raro' : 'Quería decir'}: ${s.text}`).join('\n')
  return (
    <main className="screen settings">
      <Bar title="Ajustes" back={onExit} />
      <section>
        <Heading>Tu barrio</Heading>
        <fieldset className="two">
          <legend>Tu perro</legend>
          {(['m', 'f'] as Dog[]).map((d) => <label key={d}><input type="radio" name="dog" checked={p.dog === d} onChange={() => update((x) => ({ ...x, dog: d }))} />{d === 'm' ? 'Macho' : 'Hembra'}</label>)}
        </fieldset>
        <label className="check"><input type="checkbox" checked={p.unlockAll} onChange={(e) => update((x) => ({ ...x, unlockAll: e.target.checked }))} /><span>Abrir todas las zonas</span></label>
        <label className="check"><input type="checkbox" checked={p.earMode} onChange={(e) => update((x) => ({ ...x, earMode: e.target.checked }))} /><span>Modo de oído: me grabo y me comparo, sin corrección automática</span></label>
      </section>
      <section>
        <h2>Oído de la app</h2>
        {asr.status === 'cargando' ? <ModelProgress /> : <p>{{ parado: 'En reposo. Se activa al hablar.', listo: 'Listo.', error: 'Ha fallado al cargar.' }[asr.status]}</p>}
        {asr.status !== 'listo' && asr.status !== 'cargando' && <button className="soft" onClick={() => void loadAsr().catch(() => {})}>Preparar ahora</button>}
        <p>{audio.done < audio.all ? `Voces guardadas para usar sin conexión: ${audio.done} de ${audio.all}.` : 'Todas las voces están guardadas: puedes practicar sin conexión.'}</p>
        <button className="link" onClick={() => go('/prueba')}>Hacer la prueba de voz</button>
      </section>
      <section>
        <h2>Copia de seguridad</h2>
        <p>Tu avance vive solo en este móvil. Guarda una copia de vez en cuando.</p>
        <button className="soft" onClick={() => void shareFile('barrio-copia.json', exportBackup(p))}>Guardar copia</button>
        <label className="filebtn soft">Recuperar copia<input type="file" accept=".json,application/json" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = '' }} /></label>
        {note && <p className="note" role="status">{note}</p>}
      </section>
      {p.diary.length > 0 && (
        <section>
          <h2>Retos hechos</h2>
          <ul className="log">{p.diary.toReversed().map((d, i) => <li key={i}><strong>{date(d.day)}</strong> <Rich>{d.text}</Rich>. {d.how === 'bien' ? 'Me entendieron.' : 'Costó.'}{d.answer && <> Me contestaron: «{d.answer}»</>}</li>)}</ul>
        </section>
      )}
      <section>
        <h2>Frases guardadas</h2>
        {saved ? <><pre className="saved">{saved}</pre><CopyButton text={saved} /></> : <p>Aquí verás lo que quisiste decir y la app no entendió, y las frases que te suenen raras.</p>}
      </section>
      <section className="credits">
        <h2>Créditos</h2>
        <p>Reconocimiento de sonidos: ZIPA, de anyspeech (CC BY 4.0). Voces: Piper, con los corpus Thorsten-Voice, Kerstin y M-AILABS. Pronunciación: eSpeak NG. Letras: Barlow y Atkinson Hyperlegible Next (OFL).</p>
        <p>Las voces son sintéticas y nadie nativo ha revisado aún los textos. Si algo te suena raro, apúntalo.</p>
      </section>
    </main>
  )
}

export function CopyButton({ text }: { text: string }) {
  const [state, set] = useState<'' | 'bien' | 'mal'>('')
  return (
    <button className="soft" onClick={() => navigator.clipboard.writeText(text).then(() => set('bien'), () => set('mal'))}>
      {state === 'bien' ? 'Copiado' : state === 'mal' ? 'No se ha podido copiar. Selecciona el texto' : 'Copiar'}
    </button>
  )
}
