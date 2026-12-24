import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Progress } from '../game/progress'
import { load, save } from '../game/storage'
import { asrState, onAsrState } from '../speech/asr'

type Game = { p: Progress | null; update(f: (p: Progress) => Progress): void; replace(p: Progress): void }
const Ctx = createContext<Game>(null!)

export function GameProvider({ children }: { children: ReactNode }) {
  const [p, set] = useState<Progress | null>(() => load())
  useEffect(() => {
    if (p) save(p)
  }, [p])
  const update = useCallback((f: (p: Progress) => Progress) => set((x) => (x ? f(x) : x)), [])
  const value = useMemo(() => ({ p, update, replace: set }), [p, update])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useStart = () => useContext(Ctx)
export function useGame() {
  const g = useContext(Ctx)
  return { ...g, p: g.p! }
}
export const useAsr = () => useSyncExternalStore(onAsrState, asrState)

export function useRoute(): [string, (to: string) => void] {
  const hash = useSyncExternalStore(
    (f) => (addEventListener('hashchange', f), () => removeEventListener('hashchange', f)),
    () => location.hash.slice(1) || '/',
  )
  return [hash, (to) => (location.hash = to)]
}
