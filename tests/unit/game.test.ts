import { describe, expect, it } from 'vitest'
import { answer, due, INTERVALS, today } from '../../src/game/srs'
import { completeStep, completeTalk, currentStep, exportBackup, importBackup, isOpen, newProgress, noteTurn, type Progress } from '../../src/game/progress'
import { load, save } from '../../src/game/storage'

const DAY = 86400000
const t0 = new Date(2026, 11, 24, 22, 30).getTime()

describe('repaso', () => {
  it('vuelve a los 1, 2, 4, 8, 16 y 30 días, y un fallo lo devuelve al principio', () => {
    expect(INTERVALS).toEqual([1, 2, 4, 8, 16, 30])
    let p = newProgress('m')
    let now = t0
    p = answer(p, 'x', true, now)
    for (const days of [1, 2, 4, 8, 16, 30, 30]) {
      expect(p.cards.x.due - today(now)).toBe(days)
      now += days * DAY
      expect(due(p, now)).toEqual(['x'])
      p = answer(p, 'x', true, now)
    }
    p = answer(p, 'x', false, now)
    expect(p.cards.x.due - today(now)).toBe(1)
  })
  it('cuenta por días del calendario, no por horas', () => {
    const p = answer(newProgress('m'), 'x', true, t0)
    expect(due(p, t0 + 3600000)).toEqual([])
    expect(due(p, new Date(2026, 11, 25, 7).getTime())).toEqual(['x'])
  })
  it('como mucho 10 al día aunque haya 40 pendientes', () => {
    let p = newProgress('m')
    for (let i = 0; i < 40; i++) p = answer(p, `x${i}`, true, t0)
    const later = t0 + 7 * DAY
    expect(due(p, later)).toHaveLength(10)
    for (const id of due(p, later).slice(0, 4)) p = answer(p, id, true, later)
    expect(due(p, later)).toHaveLength(6)
    expect(due(p, later + DAY)).toHaveLength(10)
  })
  it('la primera vez que se aprende una frase no gasta repasos del día', () => {
    let p = newProgress('m')
    for (let i = 0; i < 12; i++) p = answer(p, `x${i}`, true, t0 - DAY)
    p = answer(p, 'nueva', true, t0)
    expect(due(p, t0)).toHaveLength(10)
  })
})

describe('avance', () => {
  it('guarda cada paso y sigue donde estabas', () => {
    let p = newProgress('f')
    p = completeStep(p, 'parque-1', 0)
    p = completeStep(p, 'parque-1', 1)
    expect(currentStep(importBackup(exportBackup(p)), 'parque-1')).toBe(2)
    expect(currentStep(completeStep(p, 'parque-1', 0), 'parque-1')).toBe(2)
  })
  it('las zonas y las misiones se abren en orden, o todas desde ajustes', () => {
    let p = newProgress('m')
    expect(isOpen(p, 'parque-1')).toBe(true)
    expect(isOpen(p, 'parque-2')).toBe(false)
    expect(isOpen(p, 'escalera-1')).toBe(false)
    p = completeTalk(p, 't-parque-1', 'huber')
    expect(isOpen(p, 'parque-2')).toBe(true)
    expect(isOpen(p, 'f-parque')).toBe(false)
    for (const n of [2, 3, 4]) p = completeTalk(p, `t-parque-${n}`, 'huber')
    expect(isOpen(p, 'f-parque')).toBe(true)
    expect(isOpen(p, 'escalera-1')).toBe(false)
    p = completeTalk(p, 'f-parque', 'huber')
    expect(isOpen(p, 'escalera-1')).toBe(true)
    expect(isOpen({ ...newProgress('m'), unlockAll: true }, 'oficina-4')).toBe(true)
  })
  it('la confianza sube con conversaciones nuevas, no por repetir la misma', () => {
    let p = completeTalk(newProgress('m'), 't-parque-1', 'huber')
    p = completeTalk(p, 't-parque-1', 'huber')
    expect(p.trust.huber).toBe(1)
  })
  it('un turno contestado tocando vuelve como encargo hablado', () => {
    const p = noteTurn(newProgress('m'), 'Mein Hund hat Angst.', 'Di que tu perro tiene miedo', t0)
    expect(due(p, t0 + DAY)).toEqual(['turno:Mein Hund hat Angst.'])
  })
})

describe('copia de seguridad', () => {
  it('rechaza archivos rotos o ajenos', () => {
    for (const bad of ['', '{', '[]', 'null', '{"app":"otra"}', '{"app":"barrio","version":1}', '{"app":"barrio","version":99,"progress":{}}',
      JSON.stringify({ app: 'barrio', version: 1, progress: { ...newProgress('m'), cards: { x: { due: 'mañana' } } } })])
      expect(() => importBackup(bad), bad).toThrow()
  })
  it('un guardado estropeado no impide abrir la app', () => {
    const m = new Map<string, string>()
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
    expect(load(store)).toBeNull()
    const p: Progress = completeStep(newProgress('m'), 'parque-1', 0)
    save(p, store)
    expect(load(store)).toEqual(p)
    m.set('barrio', '{"roto')
    expect(load(store)).toBeNull()
    expect(m.get('barrio-roto')).toBe('{"roto')
    expect(() => save(p, { ...store, setItem: () => { throw new Error('lleno') } })).not.toThrow()
  })
})
