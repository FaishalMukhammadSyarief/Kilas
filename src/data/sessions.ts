import { advance, dayKey, intervalDays, ratings, type Rating } from '../engine/review.ts'
import { db } from './database.ts'
import { check } from './validate.ts'
import type { Mode, Session } from './model.ts'

type QueueChange = 'remove' | 'edit' | 'unmark' | 'reviewed' | 'repeat'

// Call within the mutation transaction. Rotate the version even when an edit
// leaves the order unchanged, so an answer to the previous text cannot commit.
export async function updateQueues(ids: Set<string>, change: QueueChange, except?: string) {
  let affected = false
  for (const session of await db.sessions.toArray()) {
    if (session.id === except || !session.queue.some(id => ids.has(id))) continue
    if (change === 'unmark' && session.mode !== 'marked') continue
    if ((change === 'reviewed' || change === 'repeat') && session.mode !== 'review') continue
    affected = true
    const queue = change === 'edit' || change === 'repeat' ? session.queue : session.queue.filter(id => !ids.has(id))
    if (queue.length) await db.sessions.put({ ...session, queue, revision: crypto.randomUUID() })
    else await db.sessions.delete(session.id)
  }
  return affected
}

export function begin(mode: Mode, deckId?: string) {
  return db.transaction('rw', db.decks, db.cards, db.sessions, async () => {
    check(['review', 'practice', 'marked'].includes(mode))
    check(deckId === undefined ? mode === 'review' : typeof deckId === 'string' && deckId.length > 0)
    const decks = await db.decks.toArray()
    const active = new Set(decks.filter(d => !d.archived && (!deckId || d.id === deckId)).map(d => d.id))
    if (deckId) check(active.has(deckId))
    const now = new Date()
    const today = dayKey(0, now)
    const cards = await db.cards.orderBy('created').toArray()
    const eligible = cards.filter(c => active.has(c.deckId) &&
      (mode === 'review' ? c.due <= today : mode === 'practice' || c.bookmarked))
    if (mode === 'review') eligible.sort((a, b) => a.due.localeCompare(b.due))
    const scope = await db.sessions.filter(s => s.mode === mode && s.deckId === deckId && !!s.queue.length).first()
    const ids = new Set(eligible.map(c => c.id))
    if (scope) {
      const queue = scope.queue.filter(id => ids.has(id))
      if (queue.length) {
        if (mode === 'review') {
          const pending = new Set(queue)
          for (const id of ids) if (!pending.has(id)) queue.push(id)
        }
        if (scope.queue.length !== queue.length || scope.queue.some((id, i) => queue[i] !== id)) {
          await db.sessions.put({ ...scope, queue, revision: crypto.randomUUID(), updated: now.getTime() })
        }
        return scope.id
      }
      await db.sessions.delete(scope.id)
    }
    if (!ids.size) return
    const id = crypto.randomUUID()
    await db.sessions.add({ id, revision: crypto.randomUUID(), mode, deckId, queue: [...ids],
      done: 0, retries: 0, updated: now.getTime() })
    return id
  })
}

export type RatingResult = { accepted: true; completed: boolean } |
  { accepted: false; reason: 'stale' | 'unavailable' | 'invalid' }

export function rate(session: Session, rating: Rating): Promise<RatingResult> {
  return db.transaction('rw', db.sessions, db.cards, db.history, db.decks, async (): Promise<RatingResult> => {
    const latest = await db.sessions.get(session.id)
    if (!latest || !latest.queue.length || latest.revision !== session.revision ||
      latest.mode !== session.mode || latest.deckId !== session.deckId || latest.queue[0] !== session.queue[0] ||
      latest.updated !== session.updated || latest.done !== session.done || latest.retries !== session.retries) {
      return { accepted: false, reason: 'stale' }
    }
    const review = latest.mode === 'review'
    if (!ratings.includes(rating) || (!review && rating !== 'Again' && rating !== 'Good')) {
      return { accepted: false, reason: 'invalid' }
    }
    const id = latest.queue[0]
    const card = await db.cards.get(id)
    const deck = card && await db.decks.get(card.deckId)
    const now = new Date()
    const day = dayKey(0, now)
    if (!card || !deck || deck.archived || (latest.deckId && latest.deckId !== deck.id) ||
      (review && card.due > day) || (latest.mode === 'marked' && !card.bookmarked)) {
      return { accepted: false, reason: 'unavailable' }
    }
    const again = rating === 'Again'
    if (review) {
      const interval = intervalDays(card.interval, rating)
      await db.cards.put({ ...card, revision: crypto.randomUUID(), interval, due: dayKey(interval, now) })
      if (!again) {
        const history = await db.history.get(day)
        await db.history.put({ day, count: (history?.count ?? 0) + 1 })
      }
      await updateQueues(new Set([id]), again ? 'repeat' : 'reviewed', latest.id)
    }
    await db.decks.put({ ...deck, lastStudied: now.getTime(), revision: crypto.randomUUID() })
    const queue = advance(latest.queue, rating)
    await db.sessions.put({
      ...latest, queue, revision: crypto.randomUUID(), updated: now.getTime(),
      done: latest.done + Number(!again), retries: latest.retries + Number(again),
    })
    return { accepted: true, completed: !queue.length }
  })
}
