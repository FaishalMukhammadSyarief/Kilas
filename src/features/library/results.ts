import { byRecent, mastery, type Deck } from '../decks/decks'

export type Section = 'all' | 'bookmarks' | 'folder' | 'archive'

export const filters = {
  'All decks': () => true,
  'Due today': (deck: Deck) => deck.due > 0,
  Learning: (deck: Deck) => deck.lastStudied !== null && deck.mastered < deck.cards,
  Mastered: (deck: Deck) => deck.cards > 0 && deck.cards === deck.mastered,
  New: (deck: Deck) => deck.lastStudied === null,
}

export const orders = {
  'Newest first': undefined,
  'Last studied': byRecent,
  'Name A–Z': (a: Deck, b: Deck) => a.name.localeCompare(b.name),
  'Most cards': (a: Deck, b: Deck) => b.cards - a.cards,
  'Least mastered': (a: Deck, b: Deck) => mastery(a) - mastery(b),
}
