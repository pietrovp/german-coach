import { ctcLogLik } from './ctc'
import { scorePhrase } from './score'
import { simplify, type PhoneWord } from './phones'
import calibration from './calibration.json'

export type SoundId = 'ue' | 'oe' | 'ich' | 'ach' | 'h' | 'z' | 'sch' | 'w' | 'er' | 'eu' | 's' | 'r'
export type SoundIssue = { sound: SoundId; word: string; score: number; /** Lo que sonó en su lugar. */ said: string }
export type AsrOutput = { logProbs: Float32Array; frames: number; vocab: string[]; heard: string[]; raw: string[] }

type Contrast = {
  /** Sonidos esperados, ya simplificados. */
  ref: string[]
  /** Formas correctas y errores típicos, en el alfabeto del modelo. */
  good: string[]
  bad: string[]
  start?: boolean
  end?: boolean
  before?: string[]
  notAfter?: string
  notBefore?: string[]
}

export const CONTRASTS: Partial<Record<SoundId, Contrast[]>> = {
  ue: [{ ref: ['y'], good: ['y', 'yː', 'ʏ'], bad: ['u', 'uː', 'ʊ', 'i', 'iː', 'ɪ', 'ju', 'o', 'ɔ', 'uj', 'ʊə'] }, { ref: ['ʏ'], notAfter: 'ɔ', good: ['y', 'ʏ', 'yː'], bad: ['u', 'uː', 'ʊ', 'i', 'iː', 'ɪ', 'ju', 'o', 'ɔ', 'uj', 'ʊə'] }],
  oe: [{ ref: ['ø'], good: ['ø', 'øː', 'œ'], bad: ['o', 'oː', 'ɔ', 'e', 'eː', 'ɛ', 'a', 'oʊ', 'eɛ'] }, { ref: ['œ'], good: ['œ', 'ø', 'øː'], bad: ['o', 'oː', 'ɔ', 'e', 'eː', 'ɛ', 'a', 'oʊ', 'eɛ'] }],
  ich: [{ ref: ['ç'], good: ['ç', 'ʝ', 'ɕ', 'x'], bad: ['ʃ', 'k', 'tʃ', 'h', 's', '', 'g', 'kk', 'kh'] }],
  ach: [{ ref: ['x'], good: ['x', 'χ', 'ç'], bad: ['k', 'ʃ', 'tʃ', 'kt', 'kk', 'g', ''] }],
  h: [{ ref: ['h'], good: ['h', 'ɦ'], bad: ['', 'x', 'χ', 'ʔ', 'f', 'j', 'əx'], start: true }],
  z: [{ ref: ['t', 's'], good: ['ts'], bad: ['s', 'z', 'θ', '', 'səs', 'd'], start: true }],
  sch: [{ ref: ['ʃ'], good: ['ʃ', 's'], bad: ['es', 'əs', 'ɛs', 'ɪs', 'eʃ', 'əʃ', 'ɛʃ'], before: ['t', 'p'], start: true }, { ref: ['ʃ'], good: ['ʃ', 'ʃː'], bad: ['s', 'tʃ', 'ts', 'k', 'sk', 'kə'], notBefore: ['t', 'p'] }],
  w: [{ ref: ['v'], good: ['v', 'ʋ', 'f'], bad: ['b', 'β', 'w', 'gw', 'p', 'bw', 'g', 'gu'] }],
  er: [{ ref: ['ɐ'], good: ['ɐ', 'ə', 'a', 'ɐʁ'], bad: ['eɾ', 'ɛɾ', 'er', 'ɛr', 'e', 'ɛ', 'erɾ', 'ɛɾɾ'], end: true }],
  eu: [{ ref: ['ɔ', 'ʏ'], good: ['ɔʏ', 'ɔɪ', 'ɔy', 'oʏ', 'ɔø'], bad: ['eu', 'eʊ', 'ɛu', 'ɛʊ', 'ew', 'ɛw', 'ewu', 'ewe', 'iw', 'e', 'ɛ', 'el'] }],
}

type Setting = { on: boolean; threshold: number }
const settings = calibration as Partial<Record<SoundId, Setting>>
export const scored = (s: SoundId) => settings[s]?.on ?? false

/** Diferencia a favor del error típico en cada aparición del sonido (positiva = suena a error). */
export function contrastScores(out: AsrOutput, target: PhoneWord[], only?: SoundId): SoundIssue[] {
  const { at } = scorePhrase(out.heard, target)
  const ref = target.flatMap((w, wi) => w.p.map((p, k) => ({ p, wi, k, last: k === w.p.length - 1 })))
  // Posiciones de lo oído (simplificado) dentro de la secuencia original.
  const rawAt = out.raw.flatMap((t, i) => (simplify([t]).length ? [i] : []))
  const id = new Map(out.vocab.map((v, i) => [v, i]))
  const encode = (s: string) => [...s].map((c) => id.get(c)!).filter((n) => n !== undefined)
  const like = (tokens: string[], from: number, to: number, form: string) =>
    ctcLogLik(out.logProbs, out.frames, out.vocab.length, [
      ...tokens.slice(0, from).flatMap(encode),
      ...encode(form),
      ...tokens.slice(to).flatMap(encode),
    ])
  const found: SoundIssue[] = []
  for (const [sound, contrasts] of Object.entries(CONTRASTS) as [SoundId, Contrast[]][]) {
    if (only && only !== sound) continue
    const seen = new Set<number>()
    for (const c of contrasts) {
      for (let i = 0; i + c.ref.length <= ref.length; i++) {
        const span = ref.slice(i, i + c.ref.length)
        if (seen.has(i) || !c.ref.every((p, k) => span[k].p === p && span[k].wi === span[0].wi)) continue
        if (c.start && span[0].k !== 0) continue
        if (c.notAfter && span[0].k > 0 && ref[i - 1].p === c.notAfter) continue
        if (c.end && !span[span.length - 1].last) continue
        const next = ref[i + c.ref.length]
        if (c.before && !(next && next.wi === span[0].wi && c.before.includes(next.p))) continue
        if (c.notBefore && next && next.wi === span[0].wi && c.notBefore.includes(next.p)) continue
        seen.add(i)
        // Hueco en lo oído entre el sonido anterior y el siguiente ya alineados.
        let a = i - 1
        while (a >= 0 && at[a] < 0) a--
        let b = i + c.ref.length
        while (b < ref.length && at[b] < 0) b++
        // Si faltan los vecinos no hay de dónde comparar.
        if (i - a > 2 || b - (i + c.ref.length) > 1) continue
        const from = a < 0 ? Math.max(0, at[i] < 0 ? (at[b] ?? 0) : at[i]) : at[a] + 1
        const to = b >= ref.length ? out.heard.length : at[b]
        if (to < from || to - from > c.ref.length + 2) continue
        // Solo cuenta si además es lo que el modelo transcribe, no una simple sospecha.
        const said = out.heard.slice(from, to).join('')
        const rawFrom = rawAt[from] ?? out.raw.length
        const rawTo = rawAt[to] ?? out.raw.length
        if (!c.bad.some((f) => simplify([...f]).join('') === said)) {
          found.push({ sound, word: target[span[0].wi].w, score: -99, said })
          continue
        }
        const best = (forms: string[]) => Math.max(...forms.map((f) => like(out.raw, rawFrom, rawTo, f)))
        const score = best(c.bad) - best(c.good)
        if (Number.isFinite(score)) found.push({ sound, word: target[span[0].wi].w, score, said })
      }
    }
  }
  return found
}

/** Sonidos que corregir, el más claro primero y sin repetir. */
export function findSoundIssues(out: AsrOutput, target: PhoneWord[]): SoundIssue[] {
  const issues = contrastScores(out, target)
    .filter((i) => scored(i.sound) && i.score > settings[i.sound]!.threshold)
    .sort((a, b) => b.score - a.score)
  return issues.filter((i, k) => issues.findIndex((o) => o.sound === i.sound) === k)
}
