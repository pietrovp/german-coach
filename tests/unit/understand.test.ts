import { describe, expect, it } from 'vitest'
import { ctcLogLik, greedy } from '../../src/speech/ctc'
import { fromEspeak, simplify } from '../../src/speech/phones'
import { hasSpeech, matchTurn, scorePhrase } from '../../src/speech/score'

const heard = (s: string) => simplify([...s])
const target = (words: string, ipa: string) => fromEspeak(words, ipa)

// Lo que el modelo oyó de verdad en las pruebas con voces sintéticas.
const ruede = target('Ist das ein Rüde oder eine Hündin?', 'ɪst das aɪn rˈyːdə ˌoːdɜ ˌaɪnə hˈʏndɪn?')
const nichts = target('Der tut nichts!', 'dɛɾ tˈuːt nˈɪçts!')
const heisst = target('Wie heißt Ihr Hund?', 'viː hˈaɪst iːɾ hˈʊnt?')
const langsam = target('Können Sie das bitte langsamer sagen?', 'kˌœnən ziː das bˈɪtə lˈaŋzɑːmɜ zˈɑːɡən?')

describe('ctc', () => {
  const vocab = ['<blk>', 'a', 'b']
  const lp = Float32Array.from([0.1, 0.8, 0.1, 0.1, 0.8, 0.1, 0.8, 0.1, 0.1, 0.1, 0.1, 0.8].map(Math.log))
  it('decodifica quitando repeticiones y blancos', () => {
    expect(greedy(lp, 4, vocab)).toEqual(['a', 'b'])
  })
  it('da más verosimilitud a la secuencia correcta', () => {
    expect(ctcLogLik(lp, 4, 3, [1, 2])).toBeGreaterThan(ctcLogLik(lp, 4, 3, [2, 1]))
    expect(ctcLogLik(lp, 4, 3, [1, 2, 1, 2, 1])).toBe(-Infinity)
  })
  it('coincide con la suma de todos los caminos posibles', () => {
    let sum = 0
    for (let n = 0; n < 81; n++) {
      const path = [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9) % 3, Math.floor(n / 27)]
      const out = path.filter((p, i) => p && p !== path[i - 1])
      if (out.join() === '1,2') sum += Math.exp(path.reduce((s, p, t) => s + lp[t * 3 + p], 0))
    }
    expect(ctcLogLik(lp, 4, 3, [1, 2])).toBeCloseTo(Math.log(sum), 4)
  })
})

describe('fonemas esperados', () => {
  it('une cada palabra con sus sonidos', () => {
    expect(ruede.map((w) => w.w)).toEqual(['Ist', 'das', 'ein', 'Rüde', 'oder', 'eine', 'Hündin?'])
    expect(ruede[3].p).toEqual(['ʁ', 'y', 'd', 'ə'])
  })
  it('reconoce la ç aunque eSpeak la mande en dos piezas', () => {
    expect(target('ich', 'ɪç'.normalize('NFD'))[0].p).toEqual(['ɪ', 'ç'])
  })
  it('avisa si las palabras no cuadran', () => {
    expect(() => target('in dem', 'ɪndeːm')).toThrow()
  })
})

describe('corregir una frase', () => {
  it('una frase bien dicha sale clara entera', () => {
    expect(scorePhrase(heard('kœnənziːdasbɪtəlaŋzaːmɐzaːgən'), langsam).words.every((w) => w.level === 'clara')).toBe(true)
    expect(scorePhrase(heard('deːɐtuːtnɪçts'), nichts).words.every((w) => w.level === 'clara')).toBe(true)
  })
  it('la r puede ser vibrante o gutural, y la duración no cuenta', () => {
    for (const r of ['r', 'ɾ', 'ʀ', 'ʁ'])
      expect(scorePhrase(heard(`ɪstdasaɪn${r}yːdəoːdɐaɪnəhʏndɪn`), ruede).words[3].level).toBe('clara')
    expect(scorePhrase(heard('ɪstdasaɪnʁydəodɐaɪnəhʏndɪn'), ruede).words[3].level).toBe('clara')
  })
  it('marca solo la palabra que falta', () => {
    const { words } = scorePhrase(heard('viːhaɪsthʊnt'), heisst)
    expect(words.map((w) => w.level)).toEqual(['clara', 'clara', 'repite', 'clara'])
  })
})

describe('saber qué se ha dicho', () => {
  const options = [nichts, heisst, langsam].map((t) => t)
  it('reconoce la opción correcta', () => {
    expect(matchTurn(heard('viːhaestdiːɐhʊnt'), options)?.index).toBe(1)
    expect(matchTurn(heard('deːɐtuːtnɪxts'), options)?.index).toBe(0)
  })
  it('acepta acento fuerte si se entiende', () => {
    expect(matchTurn(heard('biajstirunt'), options)?.index).toBe(1)
  })
  it('no acepta otra frase', () => {
    expect(matchTurn(heard('ʃøːnəsvɛtɐhɔʏtə'), options)).toBeNull()
    expect(matchTurn([], options)).toBeNull()
  })
})

it('distingue silencio y toques cortos del habla', () => {
  const voice = Float32Array.from({ length: 16000 }, (_, i) => 0.2 * Math.sin(i / 10))
  expect(hasSpeech(voice, heard('deːɐ'))).toBe(true)
  expect(hasSpeech(voice, [])).toBe(false)
  expect(hasSpeech(new Float32Array(16000), heard('deː'))).toBe(false)
  expect(hasSpeech(voice.slice(0, 2000), heard('deːɐ'))).toBe(false)
})
