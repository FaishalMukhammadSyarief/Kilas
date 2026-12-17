import { advance, dayKey, intervalDays, type Rating } from '../engine/review'
import { db, removeFromQueues } from './database'
import type { Mode, Session } from './model'

export function begin(mode: Mode, deckId?: string) {
  return db.transaction('rw', db.decks, db.cards, db.sessions, async () => {
    const id = deckId ? mode + '-' + deckId : 'daily'
    const current = await db.sessions.get(id)
    if (current?.queue.length && mode !== 'review') return id
    const decks = await db.decks.toArray()
    const active = new Set(decks.filter(d => !d.archived && (!deckId || d.id === deckId)).map(d => d.id))
    const today = dayKey()
    const cards = await db.cards.orderBy('created').toArray()
    const eligible = cards.filter(c => active.has(c.deckId) &&
      (mode === 'review' ? c.due <= today : mode === 'practice' || c.bookmarked))
    if (mode === 'review') eligible.sort((a, b) => a.due.localeCompare(b.due))
    if (!eligible.length) return
    const queue = eligible.map(c => c.id)
    if (current?.queue.length) {
      // Keep the next question stable when cards arrive while a review is paused.
      const pending = new Set(current.queue)
      const added = queue.filter(cardId => !pending.has(cardId))
      await db.sessions.update(id, { queue: [...current.queue, ...added], updated: Date.now() })
    } else {
      await db.sessions.put({ id, mode, deckId, queue, done: 0, retries: 0, updated: Date.now() })
    }
    return id
  })
}

export function rate(session: Session, rating: Rating) {
  return db.transaction('rw', db.sessions, db.cards, db.history, db.decks, async () => {
    const latest = await db.sessions.get(session.id)
    const id = session.queue[0]
    // A double click or a second tab must never grade the next question.
    if (!latest || latest.updated !== session.updated || latest.queue[0] !== id) return
    const card = await db.cards.get(id)
    if (!card) return
    const again = rating === 'Again'
    if (session.mode === 'review') {
      const interval = intervalDays(card.interval, rating)
      await db.cards.update(id, { interval, due: dayKey(interval) })
      if (!again) {
        const day = dayKey()
        const history = await db.history.get(day)
        await db.history.put({ day, count: (history?.count ?? 0) + 1 })
        await removeFromQueues(new Set([id]), session.id)
      }
    }
    const now = Date.now()
    await db.decks.update(card.deckId, { lastStudied: now })
    await db.sessions.put({
      ...latest, queue: advance(latest.queue, rating), updated: Math.max(now, latest.updated + 1),
      done: latest.done + Number(!again), retries: latest.retries + Number(again),
    })
  })
}
