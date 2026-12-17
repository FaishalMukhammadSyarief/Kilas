import { advance, dayKey, intervalDays, ratings, type Rating } from '../engine/review.ts'
import { db } from './database.ts'
import { sessionState, validProgress } from './queues.ts'
import { check, checkCount } from './validate.ts'
import type { Mode, Session } from './model.ts'

type QueueChange = 'remove' | 'edit' | 'unmark' | 'reviewed' | 'repeat'

// Call within the mutation transaction. Rotate the version even when an edit
// leaves the order unchanged, so an answer to the previous text cannot commit.
export async function updateQueues(ids: Set<string>, change: QueueChange, except?: string) {
  let affected = false
  for (const session of await db.sessions.toArray()) {
    if (session.id === except || !Array.isArray(session.queue) || !session.queue.some(id => ids.has(id))) continue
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
    const ids = new Set(eligible.map(c => c.id))
    const scope = await db.sessions.filter(s => s.mode === mode && s.deckId === deckId &&
      validProgress(s) && s.queue.some(id => ids.has(id))).first()
    if (scope) {
      const queue = [...new Set(scope.queue.filter(id => ids.has(id)))]
      if (mode === 'review') {
        const pending = new Set(queue)
        for (const id of ids) if (!pending.has(id)) queue.push(id)
      }
      if (scope.queue.length !== queue.length || scope.queue.some((id, i) => queue[i] !== id)) {
        await db.sessions.put({ ...scope, queue, revision: crypto.randomUUID(), updated: now.getTime() })
      }
      return scope.id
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
    if (!latest || !Array.isArray(latest.queue) || !latest.queue.length || !Array.isArray(session.queue) ||
      !latest.revision || latest.revision !== session.revision ||
      latest.mode !== session.mode || latest.deckId !== session.deckId ||
      latest.queue.length !== session.queue.length || latest.queue.some((id, i) => id !== session.queue[i]) ||
      latest.updated !== session.updated || latest.done !== session.done || latest.retries !== session.retries) {
      return { accepted: false, reason: 'stale' }
    }
    const review = latest.mode === 'review'
    if (!ratings.includes(rating) || (!review && rating !== 'Again' && rating !== 'Good')) {
      return { accepted: false, reason: 'invalid' }
    }
    const now = new Date()
    const day = dayKey(0, now)
    if (latest.queue.some(id => typeof id !== 'string' || !id)) return { accepted: false, reason: 'unavailable' }
    const cards = await db.cards.bulkGet(latest.queue)
    const decks = await db.decks.bulkGet([...new Set(cards.flatMap(c => typeof c?.deckId === 'string' ? [c.deckId] : []))])
    const byDeck = new Map(decks.flatMap(d => d ? [[d.id, d] as const] : []))
    const byCard = new Map(cards.flatMap(c => c ? [[c.id, c] as const] : []))
    const card = cards[0]
    const deck = card && byDeck.get(card.deckId)
    if (!card || !deck || sessionState(latest, byDeck, byCard, day) !== 'active') {
      return { accepted: false, reason: 'unavailable' }
    }
    const id = card.id
    const again = rating === 'Again'
    if (review) {
      const interval = intervalDays(card.interval, rating)
      await db.cards.put({ ...card, revision: crypto.randomUUID(), interval, due: dayKey(interval, now) })
      if (!again) {
        const history = await db.history.get(day)
        if (history) checkCount(history.count)
        const count = (history?.count ?? 0) + 1
        checkCount(count)
        await db.history.put({ day, count })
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
