/** Saca del curso lo que hay que convertir en audio y en sonidos. */
import { writeFileSync } from 'node:fs'
import { audioId } from '../src/content/audio'
import { VOICES } from '../src/content/index'
import { sayable, spokenLines } from '../src/content/lines'
writeFileSync(process.argv[2], JSON.stringify({
  audio: spokenLines().map(({ who, de }) => ({ id: audioId(who, de), who, voice: VOICES[who], de })),
  phones: sayable(),
}))
