import { expect, it } from 'vitest'
import { understand } from '../../src/app/evaluate'
import { allTalks } from '../../src/content/index'
import { phonesOf } from '../../src/content/phonesOf'
import { simplify } from '../../src/speech/phones'
import type { AsrOutput } from '../../src/speech/sounds'

const replies = allTalks.find((t) => t.id === 'f-oficina')!.nodes.a.replies
const heard = (h: string[]) => ({ heard: h }) as AsrOutput

it('no toma por petición de repetir una frase que solo se le parece un poco', () => {
  // Lo que el modelo oye de «Schönes Wetter heute».
  expect(understand(heard(simplify([...'ʃønɪsvəitɐhɔʏtə'])), replies).kind).toBe('nada')
})
it('entiende las frases de rescate en cualquier turno', () => {
  for (const de of ['Können Sie das bitte langsamer sagen?', 'Können Sie das wiederholen?', 'Wie bitte?'])
    expect(understand(heard(phonesOf(de).flatMap((w) => w.p)), replies).kind, de).toBe('rescate')
})
