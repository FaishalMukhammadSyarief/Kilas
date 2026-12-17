import type { DeckRecord, Flashcard, Session } from './model.ts'

type Decks = ReadonlyMap<string, DeckRecord>
type Cards = ReadonlyMap<string, Flashcard>

export function validScope(s: Session, decks: Decks) {
  return ['review', 'practice', 'marked'].includes(s.mode) &&
    (s.deckId === undefined ? s.mode === 'review' : !!s.deckId && decks.has(s.deckId))
}

export function eligible(s: Session, card: Flashcard | undefined, decks: Decks, today?: string) {
  if (!card) return false
  const deck = decks.get(card.deckId)
  return !!deck && !deck.archived && (s.deckId === undefined || s.deckId === deck.id) &&
    (s.mode !== 'marked' || card.bookmarked) &&
    (s.mode !== 'review' || today === undefined || card.due <= today)
}

export function validProgress(s: Session) {
  return typeof s.id === 'string' && !!s.id && typeof s.revision === 'string' && !!s.revision &&
    Array.isArray(s.queue) && Number.isSafeInteger(s.done) && s.done >= 0 &&
    Number.isSafeInteger(s.retries) && s.retries >= 0 &&
    Number.isSafeInteger(s.updated) && s.updated >= 0 && s.updated <= 8640000000000000
}

export function sessionState(s: Session, decks: Decks, cards: Cards, today?: string) {
  if (!validScope(s, decks) || !validProgress(s)) return 'unavailable'
  if (!s.queue.length) return s.done > 0 ? 'completed' : 'unavailable'
  if (new Set(s.queue).size !== s.queue.length ||
    s.queue.some(id => !eligible(s, cards.get(id), decks, today))) return 'unavailable'
  return 'active'
}
