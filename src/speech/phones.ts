/** Un alfabeto común para lo que oye el modelo y lo que esperamos oír. */
export type PhoneWord = { w: string; p: string[] }

const IGNORED = new Set([...'▁ːʰʔˈˌ̯̩̥̪̃̍̚ .,!?;:…—–-"„“”()\'’'])
const SAME: Record<string, string> = {
  r: 'ʁ', ɾ: 'ʁ', ʀ: 'ʁ', ɹ: 'ʁ', ɻ: 'ʁ', χ: 'x', ɡ: 'g', ɑ: 'a', ɜ: 'ɐ', ʌ: 'ɐ', ʋ: 'v', ɦ: 'h', ɕ: 'ʃ', æ: 'ɛ', ɒ: 'ɔ', ɫ: 'l',
}

export function simplify(tokens: string[]): string[] {
  return tokens.filter((t) => !IGNORED.has(t) && !t.startsWith('<')).map((t) => SAME[t] ?? t)
}

/** Convierte la transcripción de eSpeak en palabras con sus sonidos. */
export function fromEspeak(text: string, ipa: string): PhoneWord[] {
  const words = text.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w))
  const parts = ipa.normalize('NFC').split(/\s+/).filter((w) => simplify([...w]).length)
  if (words.length !== parts.length)
    throw new Error(`Palabras y sonidos no cuadran: "${text}" / "${ipa}"`)
  return words.map((w, i) => ({ w, p: simplify([...parts[i].replaceAll('ɔø', 'ɔʏ')]) }))
}

const VOWELS = new Set([...'aeiouyøœɐəɛɪʊʏɔɘɵʉɨɯɤɞɶ'])
export const isVowel = (p: string) => VOWELS.has(p)

const near = new Map<string, number>()
const pair = (cost: number, ...pairs: string[]) => {
  for (const [a, b] of pairs) near.set(a + b, cost).set(b + a, cost)
}
// Variantes que cualquier alemán da por buenas o que el modelo confunde.
pair(0.1, 'eɛ', 'ɪi', 'ʊu', 'ɔo', 'øœ', 'ʏy', 'aɐ', 'əɛ', 'əe', 'əɐ', 'sz', 'ɐʁ', 'ɪj', 'ij', 'ɪe', 'ʊo')
pair(0.3, 'çx', 'çʃ', 'bp', 'dt', 'gk', 'vf', 'nŋ', 'mn', 'əa', 'ɛa', 'ʏɪ', 'yɪ', 'yi', 'ʏi', 'øə', 'œə', 'çʝ', 'ʃʒ', 'zʒ', 'xʁ', 'xh', 'ʏø', 'ʏu')
pair(0.5, 'yu', 'ʏʊ', 'yʊ', 'øo', 'œɔ', 'øe', 'œɛ', 'øɔ', 'œo', 'ʃs', 'çk', 'xk', 'vb', 'vw', 'çh', 'sθ', 'dð', 'bβ', 'vβ')

export function subCost(a: string, b: string): number {
  if (a === b) return 0
  const known = near.get(a + b)
  if (known !== undefined) return known
  return isVowel(a) === isVowel(b) ? 0.9 : 1.3
}

/** Lo que cuesta no decir un sonido esperado: algunos casi no se oyen. */
export const dropCost = (p: string) => (p === 'ə' ? 0.3 : p === 'ʁ' || p === 'ɐ' ? 0.35 : p === 'h' ? 0.5 : 0.9)
export const extraCost = (p: string) => (p === 'ə' || p === 'j' || p === 'ɐ' ? 0.3 : 0.7)
