/** Escucha los audios con el modelo y apunta los que se entienden mal. Uso: tsx tools/check-audio.ts <modelo> <lineas.json> <salida.json> <i/n> */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createSession, recognize } from '../src/speech/recognize'
import { simplify } from '../src/speech/phones'
import { scorePhrase } from '../src/speech/score'

const [model, lines, output, shard] = process.argv.slice(2)
const [i, n] = shard.split('/').map(Number)
const { audio, ipa } = JSON.parse(readFileSync(lines, 'utf8')) as { audio: { id: string; who: string; de: string }[]; ipa: Record<string, string> }
const session = await createSession(readFileSync(model))
const bad: { id: string; cost: number; de: string; heard: string }[] = []
for (const l of audio.filter((_, k) => k % n === i)) {
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', `public/audio/${l.id}.mp3`, '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], { maxBuffer: 1 << 26 })
  const out = await recognize(session, new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)))
  const p = simplify([...ipa[l.de].normalize('NFC').replaceAll('ɔø', 'ɔʏ')])
  const { cost } = scorePhrase(out.heard, [{ w: l.de, p }])
  if (cost > 0.25) bad.push({ id: l.id, cost, de: l.de, heard: out.heard.join('') })
}
writeFileSync(output, JSON.stringify(bad))
process.exit(0)
