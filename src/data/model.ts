export type Folder = { id: string; name: string; color: 'Amber' | 'Blue' | 'Green' | 'Vermilion' }
export type DeckRecord = {
  id: string
  name: string
  art: 'Electric' | 'Leaf' | 'Language' | 'Globe' | 'Science' | 'Music' | 'Mind' | 'Art' | 'Book' | 'Ocean'
  folder: string
  bookmarked: boolean
  archived: boolean
  created: number
  lastStudied: number | null
}

export type Flashcard = {
  id: string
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
  deckId?: string
  mode: Mode
  queue: string[]
  done: number
  retries: number
  updated: number
}

export type Preferences = {
  id: 'settings'
  goal: number
  direction: 'vertical' | 'horizontal'
  theme: 'light' | 'dark' | 'system'
}
