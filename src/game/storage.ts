import { exportBackup, importBackup, type Progress } from './progress'

const KEY = 'barrio'
type Store = Pick<Storage, 'getItem' | 'setItem'>

export function load(store: Store = localStorage): Progress | null {
  let text: string | null = null
  try {
    text = store.getItem(KEY)
    return text ? importBackup(text) : null
  } catch {
    // Se aparta lo que no se pudo leer, por si se puede rescatar.
    try {
      if (text) store.setItem(`${KEY}-roto`, text)
    } catch { /* sin espacio */ }
    return null
  }
}

export function save(p: Progress, store: Store = localStorage) {
  try {
    store.setItem(KEY, exportBackup(p))
  } catch { /* sin espacio o navegación privada: se sigue jugando */ }
}
