import { advance, dayKey, ratings, shuffle, type Rating } from '../engine/review.ts'
import { schedule } from '../engine/schedule.ts'
import { db } from './database.ts'
import { eligible, scopeKey, selectCards, selectionOf, sessionState, validProgress, validScope } from './queues.ts'
import { check, checkCount, current } from './validate.ts'
import type { DeckRecord, Flashcard, Mode, Selection, Session } from './model.ts'

type QueueChange = 'remove' | 'edit' | 'unmark' | 'reviewed'
type Change = { before: Session; revision?: string }

function replaceQueue(s: Session, queue: string[]) {
  const next = { ...s, queue }
  delete next.cardNumbers
  return next
}

function withQueue(s: Session, queue: string[]) {
  const next = { ...replaceQueue(s, queue), revision: crypto.randomUUID() }
  if (s.mode === 'free' && queue.length) {
    next.position = Math.max(0, queue.indexOf(s.queue[s.position ?? 0]))
    next.seen = [...new Set([...(s.seen ?? []).filter(id => queue.includes(id)), queue[next.position]])]
  }
  return next
}

export async function updateQueues(ids: Set<string>, change: QueueChange, except?: string, changes?: Change[]) {
  let affected = false
  for (const s of await db.sessions.toArray()) {
    if (s.id === except || !Array.isArray(s.queue) || !s.queue.some(id => ids.has(id))) continue
    if (change === 'unmark' && selectionOf(s) !== 'bookmarked') continue
    if (change === 'reviewed' && s.mode !== 'review') continue
    affected = true
    const queue = change === 'edit' ? s.queue : s.queue.filter(id => !ids.has(id))
    const next = queue.length ? withQueue(s, queue) : undefined
    changes?.push({ before: s, revision: next?.revision })
    if (next) await db.sessions.put(next)
    else await db.sessions.delete(s.id)
  }
  return affected
}

type Setup = { selection: Selection; size: number; order?: string[]; replace?: Session }

// Free Review uses the same validated draw but returns it directly to the player.
export function begin(mode: Mode, deckId?: string, setup?: Setup) {
  return db.transaction(mode === 'free' ? 'r' : 'rw', db.decks, db.cards, db.sessions, async () => {
    const decks = await db.decks.toArray()
    const byDeck = new Map(decks.map(d => [d.id, d]))
    const scope = { mode, deckId, selection: setup?.selection }
    check(validScope(scope, byDeck))
    if (deckId) check(!byDeck.get(deckId)?.archived)
    if (setup) check(Number.isSafeInteger(setup.size) && setup.size > 0)
    const now = new Date()
    const cards = await db.cards.orderBy('created').toArray()
    const candidates = selectCards(cards, decks, deckId, selectionOf(scope), now)
    const ids = new Set(candidates.map(c => c.id))
    const byCard = new Map(cards.map(c => [c.id, c]))
    const prior = mode === 'free' ? undefined : await db.sessions.filter(s => scopeKey(s) === scopeKey(scope) &&
      validProgress(s) && s.queue.length > 0 && (setup
        ? sessionState(s, byDeck, byCard, dayKey(0, now), now.getTime()) === 'active'
        : s.queue.some(id => ids.has(id)))).first()
    if (setup?.replace) {
      check(prior && prior.id === setup.replace.id && prior.revision === setup.replace.revision)
    } else if (prior) {
      if (setup || prior.selection) return prior.id
      // Legacy unlimited runs append newly due work on explicit resume.
      const queue = [...new Set(prior.queue.filter(id => ids.has(id)))]
      if (mode === 'review') {
        const pending = new Set(queue)
        for (const id of ids) if (!pending.has(id)) queue.push(id)
      }
      if (prior.queue.length !== queue.length || prior.queue.some((id, i) => queue[i] !== id)) {
        await db.sessions.put({ ...withQueue(prior, queue), updated: now.getTime() })
      }
      return prior.id
    }
    if (!ids.size) return
    // Recheck a previewed draw inside the write transaction before replacing a session.
    if (setup?.order) {
      check(mode !== 'review' && setup.order.length === setup.size &&
        new Set(setup.order).size === setup.size && setup.order.every(id => ids.has(id)))
    }
    const queue = setup?.order ?? [...ids].slice(0, setup?.size ?? ids.size)
    if (prior) await db.sessions.delete(prior.id)
    const id = crypto.randomUUID()
    const session: Session = { id, revision: crypto.randomUUID(), ...scope, queue, done: 0, retries: 0, updated: now.getTime() }
    if (mode === 'free') return { ...session, seen: [queue[0]], position: 0, reversed: false }
    await db.sessions.add(session)
    return id
  })
}

export type Browse = 'previous' | 'next' | 'shuffle' | 'reverse' | 'finish'

export function browse(s: Session, action: Browse): Session {
  check(s.mode === 'free' && s.queue.length && s.seen && s.position !== undefined)
  const queue = action === 'shuffle' ? shuffle(s.queue) : s.queue
  let position = s.position
  if (action === 'shuffle') {
    if (queue[0] === s.queue[position] && queue.length > 1) queue.push(queue.shift()!)
    position = 0
  } else if (action === 'next' || action === 'previous') {
    position = (position + (action === 'next' ? 1 : -1) + queue.length) % queue.length
  }
  const seen = [...new Set([...s.seen, queue[position]])]
  const finish = action === 'finish'
  return { ...replaceQueue(s, finish ? [] : queue), seen, position, done: finish ? seen.length : 0,
    reversed: action === 'reverse' ? !s.reversed : s.reversed, updated: Date.now(), revision: crypto.randomUUID() }
}

// Mirror removals from the live collection without adding newly matching cards.
export function syncFreeReview(s: Session, cards: Flashcard[], decks: DeckRecord[]) {
  if (!s.queue.length) return s
  const byDeck = new Map(decks.map(deck => [deck.id, deck]))
  const byCard = new Map(cards.map(card => [card.id, card]))
  const queue = s.queue.filter(id => eligible(s, byCard.get(id), byDeck))
  if (queue.length === s.queue.length) return s
  return queue.length ? withQueue(s, queue) : browse(s, 'finish')
}

export type RatingResult = { accepted: true; completed: boolean } |
  { accepted: false; reason: 'stale' | 'unavailable' | 'invalid' }
export type UndoRating = { revision: string; run: () => Promise<void> }

export async function rate(session: Session, rating: Rating, remember?: (undo: UndoRating) => void,
  shownId = session.queue[0]): Promise<RatingResult> {
  let undo: UndoRating | undefined
  const tables = [db.sessions, db.cards, db.history, db.decks, db.logs]
  const result = await db.transaction('rw', tables, async (): Promise<RatingResult> => {
    const latest = await db.sessions.get(session.id)
    if (!latest || !Array.isArray(latest.queue) || !latest.queue.length || !Array.isArray(session.queue) ||
      !latest.revision || latest.revision !== session.revision || latest.selection !== session.selection ||
      latest.mode !== session.mode || latest.deckId !== session.deckId ||
      latest.queue.length !== session.queue.length || latest.queue.some((id, i) => id !== session.queue[i]) ||
      latest.updated !== session.updated || latest.done !== session.done || latest.retries !== session.retries) {
      return { accepted: false, reason: 'stale' }
    }
    const review = latest.mode === 'review'
    if (latest.mode === 'free' || !ratings.includes(rating) || (!review && rating !== 'Again' && rating !== 'Good')) {
      return { accepted: false, reason: 'invalid' }
    }
    const now = new Date()
    const at = now.getTime()
    const day = dayKey(0, now)
    if (latest.queue.some(id => typeof id !== 'string' || !id)) return { accepted: false, reason: 'unavailable' }
    const cards = await db.cards.bulkGet(latest.queue)
    const decks = await db.decks.bulkGet([...new Set(cards.flatMap(c => typeof c?.deckId === 'string' ? [c.deckId] : []))])
    const byDeck = new Map(decks.flatMap(d => d ? [[d.id, d] as const] : []))
    const byCard = new Map(cards.flatMap(c => c ? [[c.id, c] as const] : []))
    // Swiping only moves the local cursor. Commit its position with the rating,
    // after checking the original queue against any concurrent edits.
    const index = latest.queue.indexOf(shownId)
    if (index < 0) return { accepted: false, reason: 'invalid' }
    const ordered = index ? latest.queue.slice(index).concat(latest.queue.slice(0, index)) : latest.queue
    const card = cards[index]
    const deck = card && byDeck.get(card.deckId)
    if (!card || !deck || sessionState(latest, byDeck, byCard, day, at) !== 'active') {
      return { accepted: false, reason: 'unavailable' }
    }
    const again = rating === 'Again'
    const scheduled = review ? schedule(card.fsrs, rating, now) : undefined
    const changes: Change[] = []
    const updatedCard = { ...card, ...scheduled, difficult: again || rating === 'Hard', revision: crypto.randomUUID() }
    await db.cards.put(updatedCard)
    if (review) {
      const history = await db.history.get(day)
      if (history) checkCount(history.count)
      const count = (history?.count ?? 0) + 1
      checkCount(count)
      await db.history.put({ day, count })
      await updateQueues(new Set([card.id]), 'reviewed', latest.id, changes)
    }
    const updatedDeck = { ...deck, lastStudied: at, revision: crypto.randomUUID() }
    await db.decks.put(updatedDeck)
    const queue = review ? ordered.slice(1) : advance(ordered, rating)
    const revision = crypto.randomUUID()
    await db.sessions.put({ ...replaceQueue(latest, queue), revision, updated: at,
      done: latest.done + Number(review || !again), retries: latest.retries + Number(again) })
    const logId = await db.logs.add({ id: crypto.randomUUID(), sessionId: latest.id, deckId: deck.id,
      cardId: card.id, mode: latest.mode, rating, at, nextDue: scheduled?.fsrs.due })
    changes.push({ before: replaceQueue(latest, ordered), revision })

    // Keep one undo in the open player. Verify every affected version before restoring anything.
    undo = { revision, run: () => db.transaction('rw', tables, async () => {
      current(await db.cards.get(card.id), updatedCard)
      current(await db.decks.get(deck.id), updatedDeck)
      for (const change of changes) {
        const active = await db.sessions.get(change.before.id)
        check(active?.revision === change.revision)
        if (!active) check(!await db.sessions.filter(s => s.queue.length > 0 && scopeKey(s) === scopeKey(change.before)).first())
        await db.sessions.put({ ...change.before, revision: crypto.randomUUID() })
      }
      await db.cards.put({ ...card, revision: crypto.randomUUID() })
      await db.decks.put({ ...deck, revision: crypto.randomUUID() })
      await db.logs.delete(logId)
      if (review) {
        const history = await db.history.get(day)
        check(history && history.count > 0)
        if (history.count === 1) await db.history.delete(day)
        else await db.history.put({ day, count: history.count - 1 })
      }
    }) }
    return { accepted: true, completed: !queue.length }
  })
  if (undo) remember?.(undo)
  return result
}
