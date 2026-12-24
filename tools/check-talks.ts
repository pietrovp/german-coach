/** Dice cada respuesta modelo con su audio y comprueba que la conversación la entiende. Uso: tsx tools/check-talks.ts <modelo> <i/n> */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { heardSpeech, judge, understand } from '../src/app/evaluate'
import { audioId } from '../src/content/audio'
import { allTalks, repliesOf } from '../src/content/index'
import type { AsrOutput } from '../src/speech/sounds'
import { createSession, recognize } from '../src/speech/recognize'

const [model, shard] = process.argv.slice(2)
const [i, n] = shard.split('/').map(Number)
const session = await createSession(readFileSync(model))
const cache = new Map<string, { samples: Float32Array; out: AsrOutput }>()
let total = 0, wrong = 0, corrected = 0
for (const t of allTalks.filter((_, k) => k % n === i)) for (const dog of ['m', 'f'] as const) for (const [id, node] of Object.entries(t.nodes)) {
  const replies = repliesOf(node.replies, dog)
  for (const r of replies) {
    const de = r.accept[0]
    if (!cache.has(de)) {
      const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', `public/audio/${audioId('tu', de)}.mp3`, '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], { maxBuffer: 1 << 26 })
      const samples = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
      cache.set(de, { samples, out: await recognize(session, samples) })
    }
    const { samples, out } = cache.get(de)!
    const heard = understand(out, replies)
    total++
    if (!heardSpeech(samples, out) || heard.kind !== 'respuesta' || heard.reply !== r) {
      wrong++
      console.log(`${t.id}/${id}: «${de}» → ${heard.kind} (${out.heard.join('')})`)
    } else if (judge(out, heard.de).issues.length) corrected++
  }
}
console.log(`${total} respuestas, ${wrong} mal entendidas, ${corrected} con alguna corrección`)
process.exit(0)
