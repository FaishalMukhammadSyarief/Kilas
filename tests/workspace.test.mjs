import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { test, beforeEach } from 'node:test'
import { db, readCollection } from '../src/data/database.ts'
import { begin, rate } from '../src/data/sessions.ts'
import { addFolder, ArchiveConfirmation, changeFolder, toggleDeck, saveDeck } from '../src/data/records.ts'
import { mastery } from '../src/features/decks/decks.ts'
import { filters, orders } from '../src/features/library/results.ts'
import { dayKey } from '../src/engine/review.ts'
import { sessionProgress, estimate } from '../src/features/study/progress.ts'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

test('previewing archive rolls back changes in both deck and mixed sessions', async () => {
  const deck = await db.decks.get('botany')
  const local = await begin('review', deck.id)
  const all = await begin('review')
  const before = await db.sessions.toArray()
  await assert.rejects(toggleDeck(deck, 'archived'), ArchiveConfirmation)
  assert.deepEqual(await db.sessions.toArray(), before)
  assert.deepEqual(await db.decks.get(deck.id), deck)
  const { affected, next } = await toggleDeck(deck, 'archived', 'confirm')
  assert.equal(affected, true)
  assert.equal(await db.sessions.get(local), undefined)
  assert.equal((await db.sessions.get(all)).queue.length, 14)
  await toggleDeck(next, 'archived')
  assert.equal(await db.sessions.get(local), undefined)
})

test('folder edits serialize duplicates, detect stale edits and preserve contents on removal', async () => {
  const starter = await db.folders.get('starter')
  await addFolder({ id: 'other', name: 'Science', color: 'Blue' })
  await assert.rejects(changeFolder(starter, { ...starter, name: ' science ' }))
  const next = { ...starter, name: 'Reading', color: 'Green' }
  await changeFolder(starter, next)
  await assert.rejects(changeFolder(starter))
  const archived = await toggleDeck(await db.decks.get('botany'), 'archived')
  const active = await db.decks.get('world')
  const queue = await begin('review')
  const before = await db.sessions.get(queue)
  await changeFolder(next)
  assert.equal(await db.folders.get(next.id), undefined)
  assert.equal((await db.decks.get('botany')).archived, true)
  assert.equal((await db.decks.get('botany')).folder, '')
  assert.equal((await db.decks.get(active.id)).folder, '')
  assert.equal(await db.cards.count(), 20)
  assert.deepEqual(await db.sessions.get(queue), before)
  await assert.rejects(saveDeck(active.id, { ...active, folder: '' }, active))
  await assert.rejects(toggleDeck(archived.next, 'archived'))
})

test('interval percentages, filter and ordering agree at rounding boundaries', () => {
  for (const [mastered, cards, expected] of [[0, 0, 0], [0, 8, 0], [199, 200, 99], [200, 200, 100]]) {
    const deck = { mastered, cards }
    assert.equal(mastery(deck), expected)
    assert.equal(filters['All ≥7 days'](deck), expected === 100)
  }
  assert.ok(orders['Lowest 7d+ %']({ mastered: 198, cards: 200 }, { mastered: 199, cards: 200 }) < 0)
})

test('remaining review time follows the selected queue and free progress uses unique seen cards', () => {
  const progress = sessionProgress({ mode: 'review', done: 1, queue: ['a', 'b', 'c', 'd'] })
  assert.deepEqual(progress, { done: 1, total: 5, remaining: 4 })
  assert.equal(estimate(progress.remaining), 'About 2 min')
  assert.deepEqual(sessionProgress({ mode: 'free', queue: ['a', 'b'], seen: ['a'] }), { done: 1, total: 2, remaining: 1 })
})

test('deadlines include scheduled cards only until they become due', async () => {
  const run = await db.sessions.get(await begin('review', 'botany'))
  const now = Date.now()
  await rate(run, 'Again')
  const card = await db.cards.get(run.queue[0])
  const due = card.fsrs.due
  const before = await readCollection(dayKey(0, new Date(now)), now)
  assert.equal(before.nextReview, due)
  assert.equal(before.decks.find(d => d.id === 'botany').due, 5)
  const after = await readCollection(dayKey(0, new Date(due)), due)
  assert.equal(after.nextReview, Infinity)
  assert.equal(after.decks.find(d => d.id === 'botany').due, 6)
})
