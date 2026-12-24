/** Mide cada contraste de sonidos con clips etiquetados. Uso: tsx tools/calibration/medir.ts <modelo> <manifiesto.json> <salida.json> */
import { readFileSync, writeFileSync } from 'node:fs'
import { createSession, recognize } from '../../src/speech/recognize'
import { fromEspeak } from '../../src/speech/phones'
import { scorePhrase } from '../../src/speech/score'
import { contrastScores, type SoundId } from '../../src/speech/sounds'

type Clip = { f: string; t: string; ipa: string; s?: SoundId; ok: boolean; err?: string }
const [model, manifest, output] = process.argv.slice(2)
const clips: Clip[] = JSON.parse(readFileSync(manifest, 'utf8'))
const session = await createSession(readFileSync(model))
const rows = []
let audio = 0
let ms = 0
for (const c of clips) {
  const wav = readFileSync(c.f)
  const pcm = new Int16Array(wav.buffer.slice(wav.byteOffset + 44, wav.byteOffset + wav.length))
  const x = Float32Array.from(pcm, (v) => v / 32768)
  const t0 = performance.now()
  const out = await recognize(session, x)
  ms += performance.now() - t0
  audio += x.length / 16000
  let target
  try {
    target = fromEspeak(c.t, c.ipa)
  } catch {
    continue
  }
  const p = scorePhrase(out.heard, target)
  rows.push({ ...c, heard: out.heard.join(''), cost: p.cost, levels: p.words, scores: contrastScores(out, target, c.s) })
}
writeFileSync(output, JSON.stringify(rows))
console.log(manifest, rows.length, 'clips;', (ms / audio).toFixed(0), 'ms por segundo de audio')
process.exit(0)
