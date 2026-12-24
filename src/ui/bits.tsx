import { useEffect, useRef, type ReactNode } from 'react'
import type { Lang, Speaker } from '../content/types'
import { useGame } from '../app/game'
import { playLine } from '../app/player'
import type { Mic } from '../app/useMic'
import type { Level } from '../speech/score'

/** `*así*` marca palabras de otro idioma dentro de una explicación. */
export function Rich({ children }: { children: string }) {
  return <>{children.split('*').map((t, i) => (i % 2 ? <em key={i} translate="no">{t}</em> : t))}</>
}

export const De = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <span lang="de" translate="no" className={className}>{children}</span>
)

const LANG: Record<Lang, string> = { es: 'español', it: 'italiano', en: 'inglés' }
export const Bridge = ({ lang, text }: { lang: Lang; text: string }) => (
  <p className={`bridge bridge-${lang}`}>
    <strong>Desde el {LANG[lang]}</strong>
    <span><Rich>{text}</Rich></span>
  </p>
)

export function Listen({ who, de, label = 'Escuchar' }: { who: Speaker; de: string; label?: string }) {
  return (
    <div className="listen">
      <button className="soft" onClick={() => void playLine(who, de)}><Icon name="play" />{label}</button>
      <button className="soft" onClick={() => void playLine(who, de, true)}><Icon name="slow" />Despacio</button>
    </div>
  )
}

const LEVEL: Record<Level, string> = { clara: 'clara', casi: 'casi', repite: 'repite' }
export function Words({ words }: { words: { w: string; level: Level }[] }) {
  const kinds = [...new Set(words.map((w) => w.level))]
  return (
    <div className="words" role="status">
      <p lang="de" translate="no">
        {words.map((w, i) => (
          <span key={i} className={`word ${w.level}`}>{w.w}<span className="sr"> ({LEVEL[w.level]})</span></span>
        ))}
      </p>
      <ul className="legend" aria-hidden>
        {(['clara', 'casi', 'repite'] as Level[]).filter((k) => kinds.includes(k)).map((k) => <li key={k} className={k}>{LEVEL[k]}</li>)}
      </ul>
    </div>
  )
}

export function MicButton({ mic, idle = 'Toca y habla' }: { mic: Mic; idle?: string }) {
  const text = { quieto: idle, abriendo: 'Abriendo el micrófono…', grabando: 'Te escucho. Toca al acabar', pensando: 'Pensando…' }[mic.phase]
  const size = Math.min(1, mic.level * 7)
  return (
    <div className="mic">
      <button className={`micbtn ${mic.phase}`} onClick={() => void mic.press()} disabled={mic.phase === 'abriendo' || mic.phase === 'pensando'} aria-label={text}>
        <span className="ring" style={{ transform: `scale(${1 + size * 0.45})` }} />
        <Icon name={mic.phase === 'grabando' ? 'stop' : 'mic'} />
      </button>
      <span className="mictext" aria-live="polite">{text}</span>
      <MicProblemNote mic={mic} />
    </div>
  )
}

function MicProblemNote({ mic }: { mic: Mic }) {
  const { update } = useGame()
  if (!mic.problem) return null
  const text = {
    denegado: 'El micrófono está bloqueado. En iPhone: Ajustes, Apps, Safari, Micrófono, Permitir. Después vuelve a abrir la app. Mientras tanto, toca «Ahora no puedo hablar».',
    falta: 'No encuentro ningún micrófono. Para seguir, toca «Ahora no puedo hablar».',
    otro: 'El micrófono no ha respondido. Tócalo otra vez.',
    silencio: 'No te he oído bien. Acércate un poco y repite. Esto no cuenta como error.',
    modelo: 'El oído de la app no ha funcionado. Tócalo otra vez. Si sigue igual, usa el modo de oído: te grabas y te comparas tú.',
  }[mic.problem]
  return (
    <div className="note" role="alert">
      <p>{text}</p>
      {mic.problem === 'modelo' && <button className="link" onClick={() => update((x) => ({ ...x, earMode: true }))}>Usar el modo de oído</button>}
    </div>
  )
}

export function Bar({ title, back, steps, at }: { title: string; back: () => void; steps?: number; at?: number }) {
  return (
    <header className="bar">
      <button className="iconbtn" onClick={back} aria-label="Volver al barrio"><Icon name="back" /></button>
      <h1>{title}</h1>
      {steps !== undefined && (
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={steps} aria-valuenow={at} aria-label="Pasos de la misión">
          {Array.from({ length: steps }, (_, i) => <i key={i} className={i < at! ? 'done' : i === at ? 'now' : ''} />)}
        </div>
      )}
    </header>
  )
}

/** Lleva el foco al título al cambiar de pantalla, para lectores y teclado. */
export function Heading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    scrollTo(0, 0)
  }, [])
  return <h2 ref={ref} tabIndex={-1}>{children}</h2>
}

const PATHS = {
  play: 'M8 5v14l11-7z',
  slow: 'M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6zm-1 4v5l4 2.4 1-1.6-3-1.8V8z',
  mic: 'M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15zm6-3.5a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.9V22h2v-2.6a8 8 0 0 0 7-7.9z',
  stop: 'M7 7h10v10H7z',
  back: 'M15.5 4.5 8 12l7.5 7.5 1.5-1.5-6-6 6-6z',
  gear: 'M19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4L10.600 6a7.400 7.400 0 0 0-1.700 1l-2.400-1-2 3.400L6.600 11a7.600 7.600 0 0 0 0 2l-2.100 1.600 2 3.400 2.400-1a7.400 7.400 0 0 0 1.700 1l.4 2.500h4l.4-2.500a7.400 7.400 0 0 0 1.700-1l2.400 1 2-3.400zM13 15a3 3 0 1 1 0-6 3 3 0 0 1 0 6z',
  check: 'M9.500 16.200 5.300 12l-1.500 1.500 5.700 5.700L21 7.700l-1.500-1.500z',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3h1.500v11h-13V10zm2 0h6V7a3 3 0 0 0-6 0z',
}
export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden><path d={PATHS[name]} fill="currentColor" /></svg>
)
