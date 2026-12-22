import type { Flashcard, ReviewLog } from '../../data/model.ts'
import { dayKey } from '../../engine/review.ts'

export type Period = 7 | 30 | 365
export type Daily = { day: string; count: number }
export type Records = { logs: ReviewLog[]; history: Daily[] }

export function offset(day: string, by: number) {
  return dayKey(by, new Date(day + 'T12:00:00'))
}

function sample() {
  return { Again: 0, Hard: 0, Good: 0, Easy: 0, total: 0 }
}
export function performanceStats() {
  return { current: sample(), previous: sample(), reviews: 0 }
}
export type Stats = ReturnType<typeof performanceStats>

export function recall({ current, previous }: Stats) {
  const rate = (s: typeof current) => s.total ? Math.round(100 * (s.total - s.Again) / s.total) : null
  const percent = rate(current)
  const before = rate(previous)
  return { percent, change: percent !== null && before !== null ? percent - before : null }
}

// The at index supplies chronological order. Count all scheduled reviews for
// activity, but only the first attempt per card per local day for recall.
export function analyze({ logs, history }: Records, today: string, period: Period, deckId: string) {
  const start = offset(today, 1 - period)
  const previous = offset(start, -period)
  const recent = offset(today, -29)
  const overall = performanceStats()
  const decks = new Map<string, Stats>()
  const counts = new Map<string, number>()
  const lastSeen = new Map<string, string>()
  const misses = new Map<string, { days: number; day: string }>()
  const revisit = new Set<string>()
  for (const log of logs) {
    if (log.mode !== 'review' || (deckId && log.deckId !== deckId)) continue
    const day = dayKey(0, new Date(log.at))
    if (day > today) continue
    counts.set(day, (counts.get(day) ?? 0) + 1)
    if (day >= recent) {
      if (log.rating === 'Again') {
        const last = misses.get(log.cardId)
        const days = (last?.days ?? 0) + Number(last?.day !== day)
        misses.set(log.cardId, { days, day })
        if (days >= 2) revisit.add(log.cardId)
      } else revisit.delete(log.cardId)
    }
    if (day < previous) continue
    const stats = decks.get(log.deckId) ?? performanceStats()
    decks.set(log.deckId, stats)
    const key = day >= start ? 'current' : 'previous'
    if (key === 'current') {
      stats.reviews++
      overall.reviews++
    }
    if (lastSeen.get(log.cardId) === day) continue
    lastSeen.set(log.cardId, day)
    for (const item of [overall, stats]) {
      item[key][log.rating]++
      item[key].total++
    }
  }
  // Older backups contain daily totals without individual rating logs.
  if (!deckId) for (const { day, count } of history) counts.set(day, count)
  const activity = Array.from({ length: period }, (_, i) => {
    const day = offset(start, i)
    return { day, count: counts.get(day) ?? 0 }
  })
  let streak = 0
  let day = counts.get(today) ? today : offset(today, -1)
  while (counts.get(day)) {
    streak++
    day = offset(day, -1)
  }
  return { activity, overall, decks, revisit, streak }
}

export function schedule(cards: Flashcard[], today: string) {
  const counts = new Map<string, number>()
  const intervals = [0, 0, 0, 0]
  for (const card of cards) {
    const due = card.fsrs ? dayKey(0, new Date(card.fsrs.due)) : card.due
    const day = due < today ? today : due
    counts.set(day, (counts.get(day) ?? 0) + 1)
    intervals[card.interval < 1 ? 0 : card.interval < 7 ? 1 : card.interval < 30 ? 2 : 3]++
  }
  const upcoming = Array.from({ length: 30 }, (_, i) => {
    const day = offset(today, i)
    return { day, count: counts.get(day) ?? 0 }
  })
  return { upcoming, intervals }
}
