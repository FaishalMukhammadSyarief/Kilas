import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { db, readCollection } from '../src/data/database.ts'
import { begin, rate } from '../src/data/sessions.ts'
import { addCards, addFolder, bookmarkCard, changePreferences, deleteCard, editCard, saveDeck, toggleDeck } from '../src/data/records.ts'
import { fullBackup, parseBackup, recoveryCopy, restoreBackup } from '../src/data/backup.ts'
import { exportDecks, importDecks, parseExport } from '../src/data/transfer.ts'
import { icons } from '../src/data/model.ts'
import { dayKey } from '../src/engine/review.ts'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

const session = async (mode = 'review', deck) => db.sessions.get(await begin(mode, deck))
const first = async () => db.cards.orderBy('created').first()

test('missing references, invalid pairs and stale writes are rejected without partial changes', async () => {
  const before = await fullBackup()
  await assert.rejects(saveDeck('new', { folder: 'gone', name: 'My deck', art: 'Book' }))
  await assert.rejects(addCards('japanese', [{ front: 'Q', back: 'A' }, { front: 'blank', back: ' ' }]))
  await assert.rejects(addCards('gone', [{ front: 'Q', back: 'A' }]))
  await assert.rejects(deleteCard({ ...await first(), id: 'gone' }))
  const p = await db.preferences.get('settings')
  await assert.rejects(changePreferences(p, { goal: 0 }))
  assert.deepEqual((await fullBackup()).tables, before.tables)
  await changePreferences(p, { goal: 30 })
  await assert.rejects(changePreferences(p, { goal: 50 }))
  const deck = await db.decks.get('world')
  await saveDeck('world', { ...deck, name: 'Capital cities' }, deck)
  await assert.rejects(saveDeck('world', deck, deck))
  await assert.rejects(toggleDeck(deck, 'archived'))
})

test('folder collisions are serialized and collection import reuses the canonical folder', async () => {
  const results = await Promise.allSettled(['Notes', ' notes '].map((name, n) =>
    addFolder({ id: 'id-' + n, color: 'Blue', name })))
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  const file = await exportDecks()
  assert.equal(file.format, 'kilas-decks-v1')
  file.decks[0].folder = '  STARTER DECKS '
  const parsed = parseExport(JSON.stringify(file), icons)
  await importDecks(parsed)
  assert.equal(await db.decks.count(), 6)
  assert.equal(await db.folders.count(), 2)
  assert.equal((await db.decks.get(parsed.decks[0].id)).folder, 'starter')
  const before = await fullBackup()
  const bad = parseExport(JSON.stringify(file), icons)
  bad.cards[0].id = (await first()).id
  await assert.rejects(importDecks(bad))
  assert.deepEqual((await fullBackup()).tables, before.tables)
})

test('concurrent submissions accept exactly one rating, even for the last card', async () => {
  const s = await session()
  const responses = await Promise.all([rate(s, 'Good'), rate(s, 'Easy')])
  assert.equal(responses.filter(r => r.accepted).length, 1)
  assert.equal(responses.find(r => !r.accepted).reason, 'stale')
  assert.equal((await db.history.get(dayKey())).count, 1)
  assert.equal((await db.sessions.get(s.id)).done, 1)
  await bookmarkCard(await first())
  const one = await session('marked', 'japanese')
  const again = await Promise.all([rate(one, 'Again'), rate(one, 'Again')])
  assert.equal(again.filter(r => r.accepted).length, 1)
  const last = await db.sessions.get(one.id)
  assert.deepEqual(await rate(last, 'Good'), { accepted: true, completed: true })
  assert.equal((await rate(last, 'Good')).accepted, false)
  assert.notEqual((await session('marked', 'japanese')).id, one.id)
  assert.equal((await db.history.get(dayKey())).count, 1)
})

test('reload and resume keep the run, order and counters, appending only new due cards', async () => {
  const initial = await session()
  await rate(initial, 'Again')
  const pending = await db.sessions.get(initial.id)
  db.close()
  await db.open()
  assert.deepEqual(await session(), pending)
  await addCards('world', [{ front: 'New question', back: 'New answer' }])
  const resumed = await session()
  assert.equal(resumed.id, initial.id)
  assert.equal(resumed.retries, 1)
  assert.deepEqual(resumed.queue.slice(0, -1), pending.queue)
  assert.equal(resumed.queue.length, 21)
  assert.equal((await rate(pending, 'Good')).accepted, false)
})

test('editing invalidates prior answers, and concurrent daily and deck review credit once', async () => {
  const daily = await session()
  const scoped = await session('review', 'japanese')
  const card = await first()
  await editCard(card, { front: 'Edited', back: 'Updated' })
  await assert.rejects(editCard(card, card))
  assert.equal((await rate(daily, 'Easy')).reason, 'stale')
  assert.equal((await rate(scoped, 'Easy')).reason, 'stale')
  const runs = await Promise.all([session(), session('review', 'japanese')])
  const results = await Promise.all(runs.map(s => rate(s, 'Easy')))
  assert.equal(results.filter(r => r.accepted).length, 1)
  for (const run of runs) assert.ok(!(await db.sessions.get(run.id)).queue.includes(card.id))
  assert.equal((await db.history.get(dayKey())).count, 1)
})

test('deletion, unmarking and archive invalidate affected sessions without false completion', async () => {
  await bookmarkCard(await first())
  const marked = await session('marked', 'japanese')
  await bookmarkCard(await first())
  assert.equal(await db.sessions.get(marked.id), undefined)
  const daily = await session()
  const practice = await session('practice', 'japanese')
  await deleteCard(await first())
  assert.equal((await rate(practice, 'Good')).accepted, false)
  assert.equal((await db.sessions.get(daily.id)).queue.length, 19)
  const { affected } = await toggleDeck(await db.decks.get('japanese'), 'archived')
  assert.equal(affected, true)
  assert.equal((await db.sessions.get(daily.id)).queue.length, 12)
  assert.equal(await db.sessions.get(practice.id), undefined)
  await assert.rejects(addCards('japanese', [{ front: 'Q', back: 'A' }]))
  await assert.rejects(begin('review', 'japanese'))
  assert.equal(await db.history.count(), 0)
})

test('Undo cannot overwrite subsequent changes or remove a newly started session', async () => {
  const { next } = await toggleDeck(await db.decks.get('world'), 'archived')
  const restored = await toggleDeck(next, 'archived')
  const run = await session('review', 'world')
  await assert.rejects(toggleDeck(restored.next, 'archived', true))
  assert.deepEqual(await db.sessions.get(run.id), run)
  assert.equal((await db.decks.get('world')).archived, false)
})

test('weekly history uses the supplied calendar day throughout', async () => {
  await db.history.bulkAdd([{ day: '2024-02-29', count: 3 }, { day: '2024-03-01', count: 2 }])
  assert.deepEqual((await readCollection('2024-03-01')).week, [0, 0, 0, 0, 0, 3, 2])
})

test('backup round trip preserves every table and identity, retaining the pre-restore state', async () => {
  await rate(await session(), 'Good')
  await changePreferences(await db.preferences.get('settings'), { direction: 'horizontal' })
  const original = parseBackup(JSON.stringify(await fullBackup()))
  assert.deepEqual(Object.keys(original.tables).sort(), db.tables.map(t => t.name).sort())
  await deleteCard(await first())
  const before = await fullBackup()
  await restoreBackup(original, before)
  assert.deepEqual((await fullBackup()).tables, original.tables)
  assert.deepEqual(await recoveryCopy(), before)
  assert.equal((await session()).id, original.tables.sessions[0].id)
})

test('invalid backup data and concurrent changes cannot replace local state', async () => {
  await session()
  const before = await fullBackup()
  for (const mutate of [
    b => { b.schema = 99 },
    b => { delete b.tables.history },
    b => { b.tables.cards[0].due = '2025-02-30' },
    b => { b.tables.cards[0].deckId = 'missing' },
    b => { b.tables.folders.push({ ...b.tables.folders[0], id: 'copy' }) },
    b => { b.tables.sessions[0].queue.push('gone') },
    b => { b.tables.sessions[0].queue.push(b.tables.sessions[0].queue[0]) },
    b => { b.tables.sessions[0].mode = 'invalid' },
    b => { b.tables.decks[0].folder = 'missing' },
    b => { b.tables.preferences[0].goal = -5 },
    b => { b.tables.history.push({ day: '2026-01-01', count: -1 }) },
  ]) {
    const copy = JSON.parse(JSON.stringify(before))
    mutate(copy)
    await assert.rejects(restoreBackup(copy, before))
  }
  assert.deepEqual((await fullBackup()).tables, before.tables)
  await bookmarkCard(await first())
  const changed = await fullBackup()
  await assert.rejects(restoreBackup(before, before))
  assert.deepEqual((await fullBackup()).tables, changed.tables)
})

test('a late write failure rolls back a restore, including cleared tables', async () => {
  const incoming = await fullBackup()
  await rate(await session(), 'Good')
  const original = await fullBackup()
  function reject() { throw new Error('Simulated storage failure') }
  db.preferences.hook('creating', reject)
  try {
    await assert.rejects(restoreBackup(incoming, original), /Simulated storage failure/)
  } finally {
    db.preferences.hook('creating').unsubscribe(reject)
  }
  assert.deepEqual((await fullBackup()).tables, original.tables)
})

test('v1 migration retains identities, progress, history and separate duplicate folders', async () => {
  await db.delete()
  const old = new Dexie('kilas')
  old.version(1).stores({
    decks: 'id, created', cards: 'id, deckId, created', folders: 'id',
    sessions: 'id, updated', history: 'day', preferences: 'id',
  })
  await old.table('folders').bulkAdd([{ id: 'a', name: 'School', color: 'Blue' }, { id: 'b', name: 'school', color: 'Amber' }])
  await old.table('decks').add({ id: 'my-deck', name: 'My deck', art: 'Book', folder: 'b',
    archived: false, bookmarked: true, created: 12, lastStudied: 34 })
  await old.table('cards').add({ id: 'mine', front: 'A', back: 'B', due: dayKey(),
    created: 12, deckId: 'my-deck', interval: 3, bookmarked: false })
  await old.table('sessions').add({ id: 'daily', mode: 'review', updated: 34, queue: ['mine'], done: 2, retries: 1 })
  await old.table('preferences').add({ id: 'settings', theme: 'dark', goal: 10, direction: 'vertical' })
  await old.table('history').add({ day: dayKey(), count: 2 })
  old.close()
  await db.open()
  const { tables } = await fullBackup()
  assert.equal(db.verno, 2)
  assert.equal(tables.decks.length, 1)
  assert.equal(tables.decks[0].folder, 'b')
  assert.equal(tables.folders[1].name, 'school (2)')
  assert.equal(tables.cards[0].interval, 3)
  assert.equal(tables.history[0].count, 2)
  assert.equal(tables.preferences[0].theme, 'dark')
  const resumed = await session()
  assert.equal(resumed.id, 'daily')
  assert.equal(resumed.done, 2)
  assert.equal(resumed.retries, 1)
  assert.deepEqual(await rate(resumed, 'Good'), { accepted: true, completed: true })
})

test('a failed rating rolls back the card, history and all queue changes', async () => {
  const run = await session()
  await session('review', 'japanese')
  const before = await fullBackup()
  function reject() { throw new Error('Deck write rejected') }
  db.decks.hook('updating', reject)
  try {
    await assert.rejects(rate(run, 'Good'), /Deck write rejected/)
  } finally {
    db.decks.hook('updating').unsubscribe(reject)
  }
  assert.deepEqual((await fullBackup()).tables, before.tables)
  assert.equal((await rate(run, 'Good')).accepted, true)
})

test('a failed version upgrade leaves the v1 database and rows untouched', async () => {
  await db.delete()
  const old = new Dexie('kilas')
  old.version(1).stores({
    decks: 'id, created', cards: 'id, deckId, created', folders: 'id',
    sessions: 'id, updated', history: 'day', preferences: 'id',
  })
  const card = { id: 'q', front: 'Original', back: 'Answer', deckId: 'd', interval: 0, created: 1, due: dayKey() }
  await old.table('cards').add(card)
  // An unreadable legacy name fails after revision tokens have been assigned.
  await old.table('folders').add({ id: 'invalid', name: null })
  old.close()
  await assert.rejects(db.open())
  await old.open()
  assert.equal(old.verno, 1)
  assert.deepEqual(await old.table('cards').get('q'), card)
  assert.equal((await old.table('folders').get('invalid')).name, null)
  old.close()
})
