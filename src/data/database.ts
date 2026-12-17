import Dexie, { type Table } from 'dexie'
import { dayKey } from '../engine/review'
import type { DeckRecord, Flashcard, Folder, Preferences, Session } from './model'
import { starter } from './starter'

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
db.on('populate', async () => {
  const { decks, cards } = starter()
  await db.decks.bulkAdd(decks)
  await db.cards.bulkAdd(cards)
  await db.folders.add({ id: 'starter', name: 'Starter decks', color: 'Amber' })
  await db.preferences.add({ id: 'settings', goal: 20, direction: 'vertical', theme: 'system' })
})
export { db }

export async function readCollection(today: string) {
  return db.transaction('r', db.tables, async () => {
    const [decks, cards, folders, sessions, history, preferences] = await Promise.all([
      db.decks.orderBy('created').reverse().toArray(), db.cards.orderBy('created').toArray(),
      db.folders.toArray(), db.sessions.orderBy('updated').reverse().toArray(),
      db.history.where('day').between(dayKey(-6), today, true, true).toArray(), db.preferences.get('settings'),
    ])
    if (!preferences) throw new Error('Missing settings')
    const totals = new Map(decks.map(deck => [deck.id, { cards: 0, due: 0, mastered: 0 }]))
    for (const card of cards) {
      const total = totals.get(card.deckId)!
      total.cards++
      if (card.due <= today) total.due++
      if (card.interval >= 7) total.mastered++
    }
    return {
      decks: decks.map(deck => ({ ...deck, ...totals.get(deck.id)! })),
      cards, folders, sessions, preferences, today,
      week: Array.from({ length: 7 }, (_, i) => history.find(h => h.day === dayKey(i - 6))?.count ?? 0),
    }
  })
}

export async function removeFromQueues(ids: Set<string>, except?: string) {
  for (const session of await db.sessions.toArray()) {
    if (session.id === except || (except && session.mode !== 'review')) continue
    const queue = session.queue.filter(id => !ids.has(id))
    if (queue.length === session.queue.length) continue
    if (queue.length) await db.sessions.update(session.id, { queue })
    else await db.sessions.delete(session.id)
  }
}

export function archiveDeck(id: string, archived: boolean) {
  return db.transaction('rw', db.decks, db.cards, db.sessions, async () => {
    await db.decks.update(id, { archived })
    if (archived) await removeFromQueues(new Set(await db.cards.where('deckId').equals(id).primaryKeys()))
  })
}

export function deleteCard(id: string) {
  return db.transaction('rw', db.cards, db.sessions, async () => {
    await db.cards.delete(id)
    await removeFromQueues(new Set([id]))
  })
}

export function addCards(deckId: string, pairs: Pick<Flashcard, 'front' | 'back'>[]) {
  return db.transaction('rw', db.cards, db.decks, async () => {
    const deck = await db.decks.get(deckId)
    if (!deck || deck.archived) throw new Error('Deck unavailable')
    const now = Date.now()
    await db.cards.bulkAdd(pairs.map((pair, index) => ({
      ...pair, deckId, id: crypto.randomUUID(), created: now + index,
      bookmarked: false, due: dayKey(), interval: 0,
    })))
  })
}
