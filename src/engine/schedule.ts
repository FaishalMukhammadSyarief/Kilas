import { createEmptyCard, fsrs, Rating as Grade, type Card } from 'ts-fsrs'
import { dayKey, type Rating } from './review.ts'

const scheduler = fsrs()
export type Schedule = Omit<Card, 'due' | 'last_review'> & { due: number; last_review: number }

export function dueNow(card: { due: string; fsrs?: Schedule }, today: string, now: number) {
  return card.fsrs ? card.fsrs.due <= now : card.due <= today
}

// A legacy interval cannot reconstruct the learner's history. Start FSRS on the first real grade.
export function schedule(previous: Schedule | undefined, rating: Rating, now: Date) {
  const input = previous ?? createEmptyCard<Card>(now)
  const { card } = scheduler.next(input, now, Grade[rating])
  const fsrs: Schedule = { ...card, due: card.due.getTime(), last_review: now.getTime() }
  return { fsrs, due: dayKey(0, card.due), interval: card.scheduled_days }
}

export function delayLabel(milliseconds: number) {
  const minutes = Math.round(milliseconds / 60000)
  if (minutes < 60) return minutes + ' min'
  if (minutes < 1440) return Math.round(minutes / 60) + ' hr'
  const days = Math.round(minutes / 1440)
  return days + (days === 1 ? ' day' : ' days')
}

export function hint(previous: Schedule | undefined, rating: Rating, now: Date) {
  return delayLabel(schedule(previous, rating, now).fsrs.due - now.getTime())
}
