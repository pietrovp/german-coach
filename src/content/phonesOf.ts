import { simplify, type PhoneWord } from '../speech/phones'
import data from './generated/phones.json'

const table = data as Record<string, string>
/** Sonidos esperados de una frase del curso, palabra por palabra. */
export function phonesOf(de: string): PhoneWord[] {
  const ipa = table[de]
  if (!ipa) throw new Error(`Faltan los sonidos de «${de}». Ejecuta npm run content`)
  const words = de.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w))
  return ipa.split(' ').map((p, i) => ({ w: words[i], p: simplify([...p]) }))
}
