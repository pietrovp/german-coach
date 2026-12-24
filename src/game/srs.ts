import type { Progress } from './progress'

export const INTERVALS = [1, 2, 4, 8, 16, 30]
export const PER_DAY = 10
/** `box`: cuántas veces seguidas ha salido bien. `due`: día en que toca. */
export type Card = { box: number; due: number; last: number }

/** Número de día según el calendario del móvil. */
export function today(now: number): number {
  const d = new Date(now)
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}

export function answer(p: Progress, id: string, ok: boolean, now: number): Progress {
  const day = today(now)
  const card = p.cards[id]
  const box = !ok ? 0 : card ? Math.min(card.box + 1, INTERVALS.length - 1) : 0
  const review = !!card && card.due <= day
  const count = p.reviewed.day === day ? p.reviewed.count : 0
  return {
    ...p,
    cards: { ...p.cards, [id]: { box, due: day + INTERVALS[box], last: day } },
    reviewed: { day, count: count + (review ? 1 : 0) },
  }
}

export function due(p: Progress, now: number): string[] {
  const day = today(now)
  const left = PER_DAY - (p.reviewed.day === day ? p.reviewed.count : 0)
  return Object.entries(p.cards)
    .filter(([, c]) => c.due <= day)
    .sort(([, a], [, b]) => a.box - b.box || a.due - b.due)
    .slice(0, Math.max(left, 0))
    .map(([id]) => id)
}
