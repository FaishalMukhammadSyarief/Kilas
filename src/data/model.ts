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
  front: string
  back: string
  bookmarked: boolean
  created: number
  due: string
  interval: number
}

export type Mode = 'review' | 'practice' | 'marked'
export type Session = {
  id: string
  revision: string
  deckId?: string
  mode: Mode
  queue: string[]
  done: number
  retries: number
  updated: number
}

export type Preferences = {
  id: 'settings'
  revision: string
  goal: number
  direction: 'vertical' | 'horizontal'
  theme: 'light' | 'dark' | 'system'
}
