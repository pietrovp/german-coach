import { matchTurn } from '../speech/score'
import { audioId } from './audio'
import { allTalks, CHARACTERS, phrasesOf, repliesOf, ZONES } from './index'
import { sayable, spokenLines } from './lines'
import { phonesOf } from './phonesOf'
import type { Conversation, Dog } from './types'

/** Lista de problemas del contenido. Vacía si todo está en orden. */
export function validateContent(audioFiles: Set<string>): string[] {
  const bad: string[] = []
  if (ZONES.length !== 3) bad.push('Tiene que haber 3 zonas')
  const ids = new Set<string>()
  const unique = (id: string) => (ids.has(id) ? bad.push(`Identificador repetido: ${id}`) : ids.add(id))
  for (const z of ZONES) {
    if (z.missions.length !== 4) bad.push(`${z.id}: no tiene 4 misiones`)
    for (const who of z.people) if (z.jokes.filter((j) => j.who === who).length !== 2) bad.push(`${CHARACTERS[who].name} no tiene 2 chistes`)
    z.jokes.forEach((j) => unique(j.id))
    for (const m of z.missions) {
      unique(m.id)
      m.phrases.forEach((p) => unique(p.id))
      m.builds.forEach((b) => unique(b.id))
      for (const d of ['m', 'f'] as Dog[]) if (phrasesOf(m, d).length !== 10) bad.push(`${m.id}: ${phrasesOf(m, d).length} frases (${d})`)
      if (m.builds.length < 3) bad.push(`${m.id}: faltan ejercicios de construir`)
      if (!m.scene.options[m.scene.answer]) bad.push(`${m.id}: la respuesta de la escena no existe`)
    }
  }
  for (const t of allTalks) {
    unique(t.id)
    for (const d of ['m', 'f'] as Dog[]) bad.push(...talkProblems(t, d))
  }
  const files = new Map<string, string>()
  for (const { who, de } of spokenLines()) {
    const id = audioId(who, de)
    if (files.has(id)) bad.push(`Dos líneas comparten audio: ${files.get(id)} / ${de}`)
    files.set(id, de)
    for (const f of [`${id}.mp3`, `${id}-s.mp3`]) if (!audioFiles.has(f)) bad.push(`Falta el audio ${f}: ${who}, ${de}`)
  }
  for (const de of sayable()) {
    try {
      if (phonesOf(de).some((w) => !w.w || !w.p.length)) bad.push(`Sonidos incompletos: ${de}`)
    } catch (e) {
      bad.push((e as Error).message)
    }
  }
  return bad
}

function talkProblems(t: Conversation, dog: Dog): string[] {
  const bad: string[] = []
  const next = (id: string) => repliesOf(t.nodes[id].replies, dog).map((r) => r.next)
  const seen = new Set<string>()
  const queue = [...t.starts]
  if (t.starts.length < 2) bad.push(`${t.id}: siempre empieza igual`)
  while (queue.length) {
    const id = queue.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    const node = t.nodes[id]
    if (!node) {
      bad.push(`${t.id}: no existe el turno ${id}`)
      continue
    }
    const replies = repliesOf(node.replies, dog)
    if (node.replies.length && !replies.length) bad.push(`${t.id}/${id}: sin respuesta (${dog})`)
    for (const r of replies) {
      if (r.accept.length < 3 || r.accept.length > 8) bad.push(`${t.id}/${id}: «${r.intent}» admite ${r.accept.length} formas`)
      if (!t.nodes[r.next]) bad.push(`${t.id}/${id}: lleva a ${r.next}, que no existe`)
    }
    // Decir una respuesta tal cual tiene que llevar a esa y no a otra.
    replies.forEach((r, i) => {
      for (const de of r.accept) {
        try {
          const options = replies.flatMap((o, k) => o.accept.map((a) => ({ k, target: phonesOf(a) })))
          const hit = matchTurn(phonesOf(de).flatMap((w) => w.p), options.map((o) => o.target))
          if (!hit || options[hit.index].k !== i) bad.push(`${t.id}/${id}: «${de}» se confunde con otra respuesta`)
        } catch { /* ya se avisa de los sonidos que faltan */ }
      }
    })
    queue.push(...next(id).filter((n) => t.nodes[n]))
  }
  for (const id of Object.keys(t.nodes)) if (!seen.has(id)) bad.push(`${t.id}: no se llega al turno ${id}`)
  // Desde cualquier turno se puede terminar.
  const ends = new Set(Object.keys(t.nodes).filter((id) => !t.nodes[id].replies.length))
  for (let grew = true; grew; ) {
    grew = false
    for (const id of seen) if (t.nodes[id] && !ends.has(id) && next(id).some((x) => ends.has(x))) grew = !!ends.add(id)
  }
  for (const id of seen) if (!ends.has(id)) bad.push(`${t.id}: desde ${id} no se puede terminar`)
  return bad
}
