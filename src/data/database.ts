import Dexie, { type Table } from 'dexie'
import { dueNow } from '../engine/schedule.ts'
import { dayKey } from '../engine/review.ts'
import type { DeckRecord, Flashcard, Folder, Preferences, ReviewLog, Session } from './model'
import type { CardMedia } from './media.ts'
import { starter } from './starter.ts'
import { eligible, sessionState, validScope } from './queues.ts'
import { availableName, checkCount, validateDeck, validateFolder, validatePair, validatePreferences } from './validate.ts'

const db = new Dexie('kilas') as Dexie & {
  decks: Table<DeckRecord, string>
  cards: Table<Flashcard, string>
  folders: Table<Folder, string>
  sessions: Table<Session, string>
  media: Table<CardMedia, string>
  logs: Table<ReviewLog, string>
  history: Table<{ day: string; count: number }, string>
  preferences: Table<Preferences, string>
}
db.version(1).stores({
  decks: 'id, created',
  cards: 'id, deckId, created',
  folders: 'id',
  sessions: 'id, updated',
  history: 'day',
  preferences: 'id',
})
// Existing IDs, schedules and in-progress queues survive the upgrade. Do not merge
// same-name folders because decks can reference either one independently.
db.version(2).stores({ sessions: 'id, updated, deckId' }).upgrade(async tx => {
  for (const table of ['decks', 'cards', 'preferences', 'sessions']) {
    await tx.table(table).toCollection().modify(record => { record.revision = crypto.randomUUID() })
  }
  for (const table of ['folders', 'decks']) {
    const names = new Set<string>()
    await tx.table(table).toCollection().modify(record => {
      if (typeof record.name === 'string') record.name = availableName(record.name, names)
    })
  }
  const decks = new Map<string, DeckRecord>((await tx.table('decks').toArray()).map(d => [d.id, d]))
  const cards = new Map<string, Flashcard>((await tx.table('cards').toArray()).map(c => [c.id, c]))
  for (const session of await tx.table<Session>('sessions').toArray()) {
    // Keep unusable legacy rows for recovery. Only resume a scope with a real parent.
    if (!Array.isArray(session.queue) || !session.queue.length || !validScope(session, decks)) continue
    const queue = [...new Set(session.queue)].filter(id => eligible(session, cards.get(id), decks))
    if (queue.length && queue.length !== session.queue.length) {
      await tx.table('sessions').update(session.id, { queue })
    }
  }
})

// No synthetic reviews. Existing cards keep their local due day until first graded.
db.version(3).stores({ logs: 'id, sessionId, cardId, at' })

// Existing cards have no Markdown flag and continue to display literal text.
db.version(4).stores({ media: 'id' })

db.on('populate', async () => {
  const { decks, cards } = starter()
  await db.decks.bulkAdd(decks)
  await db.cards.bulkAdd(cards)
  await db.folders.add({ id: 'starter', name: 'Starter decks', color: 'Amber' })
  await db.preferences.add({ id: 'settings', revision: crypto.randomUUID(), goal: 20, direction: 'vertical', theme: 'system' })
})
export { db }

export async function readCollection(today: string, now = Date.now()) {
  const date = new Date(today + 'T12:00:00')
  const days = Array.from({ length: 7 }, (_, i) => dayKey(i - 6, date))
  return db.transaction('r', db.tables, async () => {
    const [decks, cards, folders, sessions, history, preferences] = await Promise.all([
      db.decks.orderBy('created').reverse().toArray(), db.cards.orderBy('created').toArray(),
      db.folders.toArray(), db.sessions.orderBy('updated').reverse().toArray(),
      db.history.where('day').between(days[0], today, true, true).toArray(), db.preferences.get('settings'),
    ])
    if (!preferences) throw new Error('Missing settings')
    validatePreferences(preferences)
    history.forEach(row => checkCount(row.count))
    folders.forEach(validateFolder)
    decks.forEach(validateDeck)
    cards.forEach(validatePair)
    const byDeck = new Map(decks.map(d => [d.id, d]))
    const byCard = new Map(cards.map(c => [c.id, c]))
    const totals = new Map(decks.map(deck => [deck.id, { cards: 0, due: 0, mastered: 0 }]))
    // Count within each full deck in creation order, before filters or scheduling.
    let nextReview = Infinity
    const cardNumbers = new Map<string, number>()
    for (const card of cards) {
      const total = totals.get(card.deckId)
      if (!total) continue
      total.cards++
      cardNumbers.set(card.id, total.cards)
      if (dueNow(card, today, now)) total.due++
      else if (!byDeck.get(card.deckId)?.archived) {
        const due = card.fsrs?.due ?? new Date(card.due + 'T00:00:00').getTime()
        if (due > now) nextReview = Math.min(nextReview, due)
      }
      if (card.interval >= 7) total.mastered++
    }
    return {
      decks: decks.map(deck => ({ ...deck, ...totals.get(deck.id)! })),
      cards, cardNumbers, folders, today, now, nextReview,
      preferences: { ...preferences, transition: preferences.transition ?? 'imprint' },
      // Old backups may still contain Free Review runs. Never offer them for resume.
      sessions: sessions.filter(s => s.mode !== 'free' && sessionState(s, byDeck, byCard, today, now) !== 'unavailable'),
      week: days.map(day => history.find(h => h.day === day)?.count ?? 0),
    }
  })
}
