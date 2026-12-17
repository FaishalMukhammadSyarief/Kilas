import Dexie, { type Table } from 'dexie'
import { dayKey } from '../engine/review.ts'
import type { DeckRecord, Flashcard, Folder, Preferences, Session } from './model'
import { starter } from './starter.ts'
import { availableName } from './validate.ts'

const db = new Dexie('kilas') as Dexie & {
  decks: Table<DeckRecord, string>
  cards: Table<Flashcard, string>
  folders: Table<Folder, string>
  sessions: Table<Session, string>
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
      record.name = availableName(record.name, names)
    })
  }
  const archived = new Set((await tx.table('decks').toArray()).filter(d => d.archived).map(d => d.id))
  const cards = new Map<string, Flashcard>((await tx.table('cards').toArray()).map(c => [c.id, c]))
  for (const session of await tx.table<Session>('sessions').toArray()) {
    if (!session.queue.length) continue
    const queue = [...new Set(session.queue)].filter(id => {
      const card = cards.get(id)
      return card && !archived.has(card.deckId) && (!session.deckId || card.deckId === session.deckId)
        && (session.mode !== 'marked' || card.bookmarked)
    })
    if (queue.length) await tx.table('sessions').update(session.id, { queue })
    else await tx.table('sessions').delete(session.id)
  }
})

db.on('populate', async () => {
  const { decks, cards } = starter()
  await db.decks.bulkAdd(decks)
  await db.cards.bulkAdd(cards)
  await db.folders.add({ id: 'starter', name: 'Starter decks', color: 'Amber' })
  await db.preferences.add({ id: 'settings', revision: crypto.randomUUID(), goal: 20, direction: 'vertical', theme: 'system' })
})
export { db }

export async function readCollection(today: string) {
  const date = new Date(today + 'T12:00:00')
  const days = Array.from({ length: 7 }, (_, i) => dayKey(i - 6, date))
  return db.transaction('r', db.tables, async () => {
    const [decks, cards, folders, sessions, history, preferences] = await Promise.all([
      db.decks.orderBy('created').reverse().toArray(), db.cards.orderBy('created').toArray(),
      db.folders.toArray(), db.sessions.orderBy('updated').reverse().toArray(),
      db.history.where('day').between(days[0], today, true, true).toArray(), db.preferences.get('settings'),
    ])
    if (!preferences) throw new Error('Missing settings')
    const totals = new Map(decks.map(deck => [deck.id, { cards: 0, due: 0, mastered: 0 }]))
    for (const card of cards) {
      const total = totals.get(card.deckId)
      if (!total) continue
      total.cards++
      if (card.due <= today) total.due++
      if (card.interval >= 7) total.mastered++
    }
    return {
      decks: decks.map(deck => ({ ...deck, ...totals.get(deck.id)! })),
      cards, folders, sessions, preferences, today,
      week: days.map(day => history.find(h => h.day === day)?.count ?? 0),
    }
  })
}
