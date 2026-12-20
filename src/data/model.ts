import type { Schedule } from '../engine/schedule.ts'
import type { Rating } from '../engine/review.ts'

export const colors = ['Amber', 'Blue', 'Green', 'Vermilion'] as const
export const icons = ['Electric', 'Leaf', 'Language', 'Globe', 'Science', 'Music', 'Mind', 'Art', 'Book', 'Ocean'] as const
export const goals = [5, 10, 15, 20, 30, 50, 100] as const
export type Folder = { id: string; name: string; color: typeof colors[number] }
export type DeckRecord = {
  id: string
  revision: string
  name: string
  art: typeof icons[number]
  folder: string
  bookmarked: boolean
  archived: boolean
  created: number
  lastStudied: number | null
}

export type Flashcard = {
  id: string
  revision: string
  deckId: string
  markdown?: boolean
  front: string
  back: string
  bookmarked: boolean
  created: number
  due: string
  interval: number
  fsrs?: Schedule
  difficult?: boolean
}

// 'marked' is the pre-v3 saved-card practice mode.
export type Mode = 'review' | 'practice' | 'marked' | 'free'
export type Selection = 'all' | 'due' | 'bookmarked' | 'difficult'
export type ReviewLog = {
  id: string
  sessionId: string
  deckId: string
  cardId: string
  mode: Exclude<Mode, 'free'>
  rating: Rating
  at: number
  nextDue?: number
}
export type Session = {
  id: string
  revision: string
  deckId?: string
  mode: Mode
  selection?: Selection
  position?: number
  reversed?: boolean
  seen?: string[]
  queue: string[]
  // Legacy queue positions, accepted in existing sessions and backups.
  cardNumbers?: number[]
  done: number
  retries: number
  updated: number
}

export type Preferences = {
  id: 'settings'
  revision: string
  goal: number
  direction: 'vertical' | 'horizontal'
  transition?: 'horizon' | 'imprint'
  theme: 'light' | 'dark' | 'system'
}
