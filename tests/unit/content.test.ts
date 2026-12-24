import { readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { expand } from '../../src/content/dsl'
import { validateContent } from '../../src/content/validate'

it('escribe todas las variantes, la modelo primero', () => {
  expect(expand('(ja, )das [ist|war] gut')).toEqual(['Ja, das ist gut', 'Ja, das war gut', 'Das ist gut', 'Das war gut'])
  expect(expand('Geht auch morgen (früh)?')).toEqual(['Geht auch morgen früh?', 'Geht auch morgen?'])
  expect(expand('(zu |sehr )laut')).toEqual(['Zu laut', 'Sehr laut', 'Laut'])
})
it('el contenido no tiene ningún problema', () => {
  expect(validateContent(new Set(readdirSync('public/audio')))).toEqual([])
})
