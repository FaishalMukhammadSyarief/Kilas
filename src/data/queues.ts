import { dayKey } from '../engine/review.ts'
import { dueNow } from '../engine/schedule.ts'
import type { DeckRecord, Flashcard, Selection, Session } from './model.ts'

type Decks = ReadonlyMap<string, DeckRecord>
type Cards = ReadonlyMap<string, Flashcard>

export function selectionOf(s: Pick<Session, 'mode' | 'selection'>): Selection {
  return s.selection ?? (s.mode === 'review' ? 'due' : s.mode === 'marked' ? 'bookmarked' : 'all')
}

export function scopeKey(s: Pick<Session, 'mode' | 'selection' | 'deckId'>) {
  return [s.mode === 'marked' ? 'practice' : s.mode, selectionOf(s), s.deckId].join('/')
}

export function validScope(s: Pick<Session, 'deckId' | 'mode' | 'selection'>, decks: Decks) {
  if (!['review', 'practice', 'marked', 'free'].includes(s.mode)) return false
  if (s.mode === 'marked' && s.selection !== undefined) return false
  if (s.selection !== undefined && typeof s.selection !== 'string') return false
  if (!['all', 'due', 'bookmarked', 'difficult'].includes(selectionOf(s))) return false
  if (s.mode === 'review' && selectionOf(s) !== 'due') return false
  return s.deckId === undefined ? s.mode === 'review' || (s.mode !== 'marked' && !!s.selection)
    : !!s.deckId && decks.has(s.deckId)
}

// Selection is a snapshot. Later ratings don't change an independent practice queue.
export function selectCards(cards: Flashcard[], decks: DeckRecord[], deckId: string | undefined,
  selection: Selection, now: Date) {
  const active = new Set(decks.filter(d => !d.archived && (!deckId || d.id === deckId)).map(d => d.id))
  const today = dayKey(0, now)
  const result = cards.filter(c => active.has(c.deckId) && (selection === 'all' ||
    (selection === 'due' && dueNow(c, today, now.getTime())) ||
    (selection === 'bookmarked' && c.bookmarked) || (selection === 'difficult' && c.difficult)))
  if (selection === 'due') result.sort((a, b) => a.due.localeCompare(b.due) || (a.fsrs?.due ?? 0) - (b.fsrs?.due ?? 0))
  return result
}

export function eligible(s: Session, card: Flashcard | undefined, decks: Decks, today?: string, now = Date.now()) {
  if (!card) return false
  const deck = decks.get(card.deckId)
  return !!deck && !deck.archived && (s.deckId === undefined || s.deckId === deck.id) &&
    (selectionOf(s) !== 'bookmarked' || card.bookmarked) &&
    (s.mode !== 'review' || today === undefined || dueNow(card, today, now))
}

export function validProgress(s: Session) {
  if (s.cardNumbers !== undefined && (!Array.isArray(s.cardNumbers) || s.cardNumbers.length !== s.queue?.length ||
    s.cardNumbers.some(n => !Number.isSafeInteger(n) || n < 1) || new Set(s.cardNumbers).size !== s.cardNumbers.length)) return false
  return typeof s.id === 'string' && !!s.id && typeof s.revision === 'string' && !!s.revision &&
    Array.isArray(s.queue) && Number.isSafeInteger(s.done) && s.done >= 0 &&
    Number.isSafeInteger(s.retries) && s.retries >= 0 &&
    Number.isSafeInteger(s.updated) && s.updated >= 0 && s.updated <= 8640000000000000
}

export function sessionState(s: Session, decks: Decks, cards: Cards, today?: string, now = Date.now()) {
  if (!validScope(s, decks) || !validProgress(s)) return 'unavailable'
  if (s.mode === 'free') {
    const { position, seen } = s
    if (typeof s.reversed !== 'boolean' || !Array.isArray(seen) || !seen.length ||
      position === undefined || !Number.isSafeInteger(position) || position < 0 ||
      s.retries || new Set(seen).size !== seen.length) return 'unavailable'
    if (s.queue.length) {
      const pending = new Set(s.queue)
      if (s.done || !seen.includes(s.queue[position]) || seen.some(id => !pending.has(id))) return 'unavailable'
    } else if (seen.length !== s.done) return 'unavailable'
  } else if (s.seen !== undefined || s.position !== undefined || s.reversed !== undefined) return 'unavailable'
  if (!s.queue.length) return s.done > 0 ? 'completed' : 'unavailable'
  if (new Set(s.queue).size !== s.queue.length ||
    s.queue.some(id => !eligible(s, cards.get(id), decks, today, now))) return 'unavailable'
  return 'active'
}
