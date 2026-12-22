import { byRecent, intervalRatio, type Deck } from '../decks/decks.ts'

export type Section = 'all' | 'bookmarks' | 'folder' | 'archive'

export const filters = {
  'All decks': () => true,
  'Due now': (deck: Deck) => deck.due > 0,
  Learning: (deck: Deck) => deck.lastStudied !== null && deck.mastered < deck.cards,
  'All ≥7 days': (deck: Deck) => deck.cards > 0 && deck.cards === deck.mastered,
  New: (deck: Deck) => deck.lastStudied === null,
}

export const orders = {
  'Newest first': undefined,
  'Last studied': byRecent,
  'Name A–Z': (a: Deck, b: Deck) => a.name.localeCompare(b.name),
  'Most cards': (a: Deck, b: Deck) => b.cards - a.cards,
  'Lowest 7d+ %': (a: Deck, b: Deck) => intervalRatio(a) - intervalRatio(b),
}
