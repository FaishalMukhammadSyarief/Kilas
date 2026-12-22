import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { db, readCollection } from '../src/data/database.ts'
import { begin, browse, rate, syncFreeReview } from '../src/data/sessions.ts'
import { addCards, addFolder, bookmarkCard, changePreferences, deleteCard, editCard, saveDeck, toggleDeck } from '../src/data/records.ts'
import { fullBackup, parseBackup, rawSnapshot, recoveryCopy, recoveryFile, restoreBackup } from '../src/data/backup.ts'
import { exportDecks, importDecks, parseExport } from '../src/data/transfer.ts'
import { icons } from '../src/data/model.ts'
import { dayKey } from '../src/engine/review.ts'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

async function legacyDatabase() {
  await db.delete()
  const old = new Dexie('kilas')
  old.version(1).stores({
    decks: 'id, created', cards: 'id, deckId, created', folders: 'id',
    sessions: 'id, updated', history: 'day', preferences: 'id',
  })
  return old
}

const session = async (mode = 'review', deck) => db.sessions.get(await begin(mode, deck))
const first = async () => db.cards.orderBy('created').first()
async function deckNumbers(queue) {
  const { cardNumbers } = await readCollection(dayKey())
  return queue.map(id => cardNumbers.get(id))
}

test('filtered sessions use each full deck’s current order and close gaps after deletion', async () => {
  const cards = (await readCollection(dayKey())).cards
  const japanese = cards.filter(c => c.deckId === 'japanese')
  const world = cards.find(c => c.deckId === 'world')
  for (const i of [1, 4, 7]) await bookmarkCard(japanese[i])
  const run = await session('marked', 'japanese')
  assert.deepEqual(await deckNumbers(run.queue), [2, 5, 8])
  await deleteCard(japanese[3])
  assert.deepEqual(await deckNumbers([...run.queue, world.id]), [2, 4, 7, 1])
})

test('missing references, invalid pairs and stale writes are rejected without partial changes', async () => {
  const before = await fullBackup()
  await assert.rejects(saveDeck('new', { folder: 'gone', name: 'My deck', art: 'Book' }))
  await assert.rejects(addCards('japanese', [{ front: 'Q', back: 'A' }, { front: 'blank', back: ' ' }], (await db.decks.get('japanese')).revision))
  await assert.rejects(addCards('gone', [{ front: 'Q', back: 'A' }], 'missing'))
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

test('rating after a swipe only grades the displayed card and undo returns to it', async () => {
  const run = await session('review', 'japanese')
  const [firstId, shown, ...rest] = run.queue
  const original = await db.cards.get(firstId)
  assert.equal((await rate(run, 'Good', undefined, 'missing')).reason, 'invalid')
  let undo
  await rate(run, 'Easy', token => { undo = token }, shown)
  assert.deepEqual(await db.cards.get(firstId), original)
  assert.equal((await db.logs.toArray())[0].cardId, shown)
  assert.deepEqual((await db.sessions.get(run.id)).queue, [...rest, firstId])
  assert.deepEqual(await deckNumbers((await db.sessions.get(run.id)).queue), [3, 4, 5, 6, 7, 8, 1])
  await undo.run()
  assert.deepEqual((await db.sessions.get(run.id)).queue, [shown, ...rest, firstId])
  assert.deepEqual(await deckNumbers((await db.sessions.get(run.id)).queue), [2, 3, 4, 5, 6, 7, 8, 1])
  assert.equal(await db.logs.count(), 0)
  const mastery = await session('practice', 'japanese')
  await rate(mastery, 'Again', undefined, mastery.queue[1])
  const after = await db.sessions.get(mastery.id)
  assert.deepEqual(after.queue, [...mastery.queue.slice(2), mastery.queue[0], mastery.queue[1]])
  assert.deepEqual(await deckNumbers(after.queue), [3, 4, 5, 6, 7, 8, 1, 2])
  assert.equal(after.done, 0)
  assert.equal(after.retries, 1)
})

test('reload and resume keep the run, order and counters, appending only new due cards', async () => {
  const initial = await session()
  await rate(initial, 'Again')
  const pending = await db.sessions.get(initial.id)
  db.close()
  await db.open()
  assert.deepEqual(await session(), pending)
  await addCards('world', [{ front: 'New question', back: 'New answer' }], (await db.decks.get('world')).revision)
  const resumed = await session()
  assert.equal(resumed.id, initial.id)
  assert.equal(resumed.retries, 1)
  assert.deepEqual(resumed.queue.slice(0, -1), pending.queue)
  assert.equal(resumed.queue.length, 20)
  assert.equal(resumed.queue.includes(initial.queue[0]), false) // Again is scheduled in one minute.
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
  const { affected } = await toggleDeck(await db.decks.get('japanese'), 'archived', 'confirm')
  assert.equal(affected, true)
  assert.equal((await db.sessions.get(daily.id)).queue.length, 12)
  assert.equal(await db.sessions.get(practice.id), undefined)
  await assert.rejects(addCards('japanese', [{ front: 'Q', back: 'A' }], (await db.decks.get('japanese')).revision))
  await assert.rejects(begin('review', 'japanese'))
  assert.equal(await db.history.count(), 0)
})

test('Undo cannot overwrite subsequent changes or remove a newly started session', async () => {
  const { next } = await toggleDeck(await db.decks.get('world'), 'archived')
  const restored = await toggleDeck(next, 'archived')
  const run = await session('review', 'world')
  await assert.rejects(toggleDeck(restored.next, 'archived', 'undo'))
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
  const before = await rawSnapshot()
  await restoreBackup(original, before)
  const restored = await fullBackup()
  const data = file => JSON.stringify(file.tables, (key, v) => key === 'revision' ? undefined : v)
  assert.equal(data(restored), data(original))
  for (const name of ['decks', 'cards', 'preferences', 'sessions']) {
    restored.tables[name].forEach((row, i) => assert.notEqual(row.revision, original.tables[name][i].revision))
  }
  assert.deepEqual((await recoveryCopy()).tables, before.tables)
  assert.equal(recoveryFile(await recoveryCopy()).format, 'kilas-backup-v3')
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
  const old = await legacyDatabase()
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
  assert.equal(db.verno, 4)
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

test('a failed version upgrade leaves the v1 database and rows untouched', async t => {
  const old = await legacyDatabase()
  const card = { id: 'q', front: 'Original', back: 'Answer', deckId: 'd', interval: 0, created: 1, due: dayKey() }
  await old.table('cards').add(card)
  // Inject an upgrade failure without relying on malformed folder names.
  await old.table('folders').add({ id: 'invalid', name: null })
  old.close()
  const failure = t.mock.method(globalThis.crypto, 'randomUUID', () => { throw new Error('Upgrade interrupted') })
  await assert.rejects(db.open(), /Upgrade interrupted/)
  failure.mock.restore()
  await old.open()
  assert.equal(old.verno, 1)
  assert.deepEqual(await old.table('cards').get('q'), card)
  assert.equal((await old.table('folders').get('invalid')).name, null)
  old.close()
  await db.open()
  assert.equal(await db.logs.count(), 0)
})

test('invalid local data has a raw recovery path but is never a validated restore file', async () => {
  const good = await fullBackup()
  await db.cards.update((await first()).id, { deckId: 'missing' })
  await db.preferences.delete('settings')
  const broken = await rawSnapshot()
  await assert.rejects(readCollection(dayKey()))
  await assert.rejects(fullBackup())
  assert.equal(recoveryFile(broken).format, 'kilas-recovery-v1')
  assert.throws(() => parseBackup(JSON.stringify(broken)))
  await assert.rejects(restoreBackup(broken, broken))
  await db.folders.add({ id: 'extra', name: 'New', color: 'Blue' })
  await assert.rejects(restoreBackup(good, broken), /changed since preview/)
  const preview = await rawSnapshot()
  assert.equal(preview.tables.folders.length, 2)
  await restoreBackup(good, preview)
  assert.deepEqual((await recoveryCopy()).tables, preview.tables)
  assert.equal(recoveryFile(await recoveryCopy()).format, 'kilas-recovery-v1')
  assert.equal((await fullBackup()).tables.cards.length, good.tables.cards.length)
  assert.equal(recoveryFile(await rawSnapshot()).format, 'kilas-backup-v3')
})

test('restoring identical data rejects pre-restore edits, new cards, Undo and ratings', async () => {
  const run = await session()
  const card = await first()
  const deck = await db.decks.get(card.deckId)
  const settings = await db.preferences.get('settings')
  const file = await fullBackup()
  await restoreBackup(file, await rawSnapshot())
  const fresh = await fullBackup()
  await assert.rejects(editCard(card, { front: 'Old', back: 'Edit' }))
  await assert.rejects(bookmarkCard(card))
  await assert.rejects(deleteCard(card))
  await assert.rejects(addCards(deck.id, [{ front: 'New', back: 'Card' }], deck.revision))
  await assert.rejects(saveDeck(deck.id, { ...deck, name: 'Old name' }, deck))
  await assert.rejects(toggleDeck(deck, 'bookmarked', 'undo'))
  await assert.rejects(changePreferences(settings, { goal: 5 }))
  assert.deepEqual(await rate(run, 'Good'), { accepted: false, reason: 'stale' })
  assert.deepEqual((await fullBackup()).tables, fresh.tables)
  assert.equal((await rate(await db.sessions.get(run.id), 'Good')).accepted, true)
})

test('empty unstarted sessions are unavailable while completed sessions remain readable', async () => {
  const run = await session()
  await db.sessions.update(run.id, { queue: [] })
  assert.equal((await readCollection(dayKey())).sessions.length, 0)
  await assert.rejects(fullBackup())
  await db.sessions.update(run.id, { done: 1 })
  assert.equal((await readCollection(dayKey())).sessions[0].id, run.id)
  assert.equal((await fullBackup()).tables.sessions[0].done, 1)
  assert.notEqual((await session()).id, run.id)
})

test('invalid queue tails block the whole rating without credit and resume keeps valid order', async () => {
  const run = await session('review', 'japanese')
  const other = await db.cards.where('deckId').equals('world').first()
  for (const tail of ['missing', null, other.id, run.queue[0]]) {
    const invalid = { ...run, queue: [...run.queue, tail] }
    await db.sessions.put(invalid)
    assert.equal((await readCollection(dayKey())).sessions.length, 0)
    await assert.rejects(fullBackup())
    assert.deepEqual(await rate(invalid, 'Good'), { accepted: false, reason: 'unavailable' })
    assert.deepEqual(await rate(run, 'Good'), { accepted: false, reason: 'stale' })
    assert.equal(await db.history.count(), 0)
    assert.deepEqual(await db.sessions.get(run.id), invalid)
  }
  const resumed = await session('review', 'japanese')
  assert.equal(resumed.id, run.id)
  assert.deepEqual(resumed.queue, run.queue)
  assert.notEqual(resumed.revision, run.revision)
})

test('v1 migration checks parent decks, preserves orphan records and resumes only usable work', async () => {
  const old = await legacyDatabase()
  await old.table('decks').add({ id: 'd', name: 'Deck', art: 'Book', folder: '',
    archived: false, bookmarked: false, created: 1, lastStudied: null })
  const card = { front: 'Q', back: 'A', due: dayKey(), created: 1, interval: 0, bookmarked: false }
  await old.table('cards').bulkAdd([{ ...card, id: 'good', deckId: 'd' }, { ...card, id: 'orphan', deckId: 'missing' }])
  const run = { mode: 'review', updated: 4, done: 3, retries: 1 }
  await old.table('sessions').bulkAdd([
    { ...run, id: 'daily', queue: ['orphan', 'gone', 'good', 'good'] },
    { ...run, id: 'bad', deckId: 'missing', queue: ['orphan'] },
    { ...run, id: 'lost', deckId: 'd', queue: ['gone'] },
  ])
  await old.table('preferences').add({ id: 'settings', theme: 'dark', goal: 10, direction: 'vertical' })
  old.close()
  await db.open()
  const { sessions } = await readCollection(dayKey())
  assert.equal(sessions.length, 1)
  assert.equal(sessions[0].id, 'daily')
  assert.deepEqual(sessions[0].queue, ['good'])
  assert.equal(sessions[0].done, 3)
  assert.equal((await db.cards.get('orphan')).deckId, 'missing')
  assert.equal((await rawSnapshot()).tables.sessions.length, 3)
  assert.deepEqual(await rate(await db.sessions.get('bad'), 'Good'), { accepted: false, reason: 'unavailable' })
  assert.notEqual(await begin('review', 'd'), 'lost')
  assert.equal((await session()).id, 'daily')
})

test('resume skips sessions with invalid metadata without overwriting them', async () => {
  const run = await session()
  await db.sessions.update(run.id, { updated: -1 })
  const next = await session()
  assert.notEqual(next.id, run.id)
  assert.equal((await db.sessions.get(run.id)).updated, -1)
  assert.deepEqual((await readCollection(dayKey())).sessions, [next])
})

test('a malformed legacy folder survives migration for manual recovery', async () => {
  const good = await fullBackup()
  const old = await legacyDatabase()
  const folder = { id: 'legacy', name: null, color: 'Amber' }
  await old.table('folders').add(folder)
  old.close()
  await db.open()
  const broken = await rawSnapshot()
  assert.deepEqual(broken.tables.folders, [folder])
  await restoreBackup(good, broken)
  assert.deepEqual((await recoveryCopy()).tables.folders, [folder])
})

test('malformed activity cannot crash Today or be overwritten by a rating', async () => {
  const run = await session()
  const good = await fullBackup()
  await db.history.put({ day: dayKey(), count: { bad: 'value' } })
  const broken = await rawSnapshot()
  await assert.rejects(readCollection(dayKey()))
  await assert.rejects(rate(run, 'Good'))
  assert.deepEqual((await rawSnapshot()).tables, broken.tables)
  await restoreBackup(good, broken)
  assert.deepEqual((await recoveryCopy()).tables.history, broken.tables.history)
  assert.equal((await readCollection(dayKey())).week.at(-1), 0)
})

test('legacy backup keeps dates, identity and daily totals without synthetic reviews', async () => {
  const original = await fullBackup()
  const legacy = globalThis.structuredClone(original)
  legacy.format = 'kilas-backup-v1'
  legacy.schema = 2
  delete legacy.tables.media
  delete legacy.tables.logs
  legacy.tables.cards[0].interval = 15
  legacy.tables.cards[0].due = dayKey(15)
  legacy.tables.history.push({ day: dayKey(-2), count: 7 })
  await rate(await session(), 'Good')
  const next = parseBackup(JSON.stringify(legacy))
  await restoreBackup(next, await rawSnapshot())
  const card = await db.cards.get(legacy.tables.cards[0].id)
  assert.equal(card.interval, 15)
  assert.equal(card.due, legacy.tables.cards[0].due)
  assert.equal(card.fsrs, undefined)
  assert.equal(await db.logs.count(), 0)
  assert.equal((await db.history.get(dayKey(-2))).count, 7)
  assert.ok(!(await session()).queue.includes(card.id))
})

test('a previewed draw keeps its order and cannot replace a session with invalid cards', async () => {
  const [a, b, c] = await db.cards.where('deckId').equals('japanese').primaryKeys()
  const other = await db.cards.where('deckId').equals('world').first()
  const setup = { selection: 'all', size: 2, order: [c, a] }
  const id = await begin('practice', 'japanese', setup)
  const replace = await db.sessions.get(id)
  assert.deepEqual(replace.queue, [c, a])
  for (const order of [[b, b], [a], [b, other.id]]) {
    await assert.rejects(begin('practice', 'japanese', { ...setup, order, replace }))
    assert.deepEqual(await db.sessions.get(id), replace)
  }
  const marked = { ...setup, selection: 'bookmarked' }
  assert.equal(await begin('practice', 'japanese', marked), undefined)
  await bookmarkCard(await db.cards.get(a))
  await assert.rejects(begin('practice', 'japanese', marked))
  await assert.rejects(begin('review', 'japanese', { ...setup, selection: 'due' }))
  const updated = await begin('practice', 'japanese', { ...setup, order: [b, c], replace })
  assert.deepEqual((await db.sessions.get(updated)).queue, [b, c])
})

test('sessions default to Imprint and respect a saved Horizon choice', async () => {
  const { preferences } = await readCollection(dayKey())
  assert.equal(preferences.transition, 'imprint')
  await changePreferences(preferences, { transition: 'horizon' })
  assert.equal((await readCollection(dayKey())).preferences.transition, 'horizon')
})

test('session transition survives backup and accepts older preferences', async () => {
  const original = await db.preferences.get('settings')
  await assert.rejects(changePreferences(original, { transition: 'invalid' }))
  await changePreferences(original, { transition: 'imprint' })
  const backup = await fullBackup()
  assert.equal(parseBackup(JSON.stringify(backup)).tables.preferences[0].transition, 'imprint')
  delete backup.tables.preferences[0].transition
  assert.equal(parseBackup(JSON.stringify(backup)).tables.preferences[0].transition, undefined)
})

test('free browsing, reversing, shuffling and finishing leave no stored progress', async () => {
  const before = await fullBackup()
  const setup = { selection: 'all', size: 3 }
  const start = await begin('free', undefined, setup)
  const initialNumbers = (await readCollection(dayKey())).cardNumbers
  assert.equal(start.queue.length, 3)
  assert.deepEqual(start.seen, [start.queue[0]])
  const reversed = browse(browse(start, 'previous'), 'reverse')
  assert.equal(reversed.position, 2)
  assert.equal(reversed.reversed, true)
  const shuffled = browse(reversed, 'shuffle')
  assert.deepEqual(new Set(shuffled.queue), new Set(start.queue))
  assert.deepEqual(await deckNumbers(shuffled.queue), shuffled.queue.map(id => initialNumbers.get(id)))
  assert.equal((await rate(shuffled, 'Good')).accepted, false)
  const finished = browse(shuffled, 'finish')
  assert.equal(finished.done, finished.seen.length)
  assert.equal(finished.queue.length, 0)
  assert.deepEqual((await fullBackup()).tables, before.tables)
  const fresh = await begin('free', undefined, setup)
  assert.notEqual(fresh.id, start.id)
  assert.equal(fresh.position, 0)
  assert.equal(fresh.reversed, false)
  assert.deepEqual(fresh.queue, start.queue)
})

test('legacy Free Review rows stay recoverable without being offered for resume', async () => {
  const legacy = await begin('free', undefined, { selection: 'all', size: 3 })
  await db.sessions.add(legacy)
  assert.deepEqual((await readCollection(dayKey())).sessions, [])
  const fresh = await begin('free', undefined, { selection: 'all', size: 2 })
  assert.notEqual(fresh.id, legacy.id)
  assert.equal(fresh.queue.length, 2)
  const backup = await fullBackup()
  backup.tables.sessions[0].cardNumbers = [3, 2, 1]
  assert.deepEqual(parseBackup(JSON.stringify(backup)).tables.sessions[0].cardNumbers, [3, 2, 1])
  for (const invalid of [[1], [1, 2, 2], [0, 1, 2], [1, 1.5, 3]]) {
    backup.tables.sessions[0].cardNumbers = invalid
    assert.throws(() => parseBackup(JSON.stringify(backup)))
  }

})

test('mastery repeats a miss and filters difficult cards without changing FSRS state', async () => {
  const deck = 'japanese'
  const review = await session('review', deck)
  await rate(review, 'Hard')
  const card = await db.cards.get(review.queue[0])
  const id = await begin('practice', deck, { selection: 'difficult', size: 5 })
  const run = await db.sessions.get(id)
  assert.deepEqual(run.queue, [card.id])
  assert.deepEqual(await rate(run, 'Again'), { accepted: true, completed: false })
  assert.deepEqual(await rate(await db.sessions.get(id), 'Good'), { accepted: true, completed: true })
  const after = await db.cards.get(card.id)
  assert.deepEqual(after.fsrs, card.fsrs)
  assert.equal(after.due, card.due)
  assert.equal(after.difficult, false)
  assert.equal((await db.history.get(dayKey())).count, 1)
  assert.equal(await db.logs.where('sessionId').equals(id).count(), 2)
  assert.equal((await fullBackup()).tables.logs.length, 3)
})

test('fixed sessions, bookmark selection and overlapping due queues stay independent', async () => {
  const card = await first()
  await bookmarkCard(card)
  const free = await begin('free', undefined, { selection: 'bookmarked', size: 2 })
  const practice = await begin('practice', undefined, { selection: 'due', size: 2 })
  const options = { selection: 'due', size: 2 }
  const review = await begin('review', undefined, options)
  await assert.rejects(begin('review', undefined, { ...options, selection: 'all' }))
  await rate(await db.sessions.get(review), 'Again')
  assert.equal(await begin('review', undefined, options), review)
  assert.equal((await db.sessions.get(review)).queue.length, 1)
  assert.equal((await db.sessions.get(practice)).queue.length, 2)
  assert.deepEqual(free.queue, [card.id])
  await bookmarkCard(await db.cards.get(card.id))
  const { cards, decks } = await readCollection(dayKey())
  assert.equal(syncFreeReview(free, cards, decks).queue.length, 0)
  assert.equal(await db.sessions.get(free.id), undefined)
})

test('Undo restores overlapping queues, log, card and daily count and rejects replay', async () => {
  const daily = await session()
  const other = await begin('review', 'japanese', { selection: 'due', size: 1 })
  const card = await db.cards.get(daily.queue[0])
  let undo
  await rate(daily, 'Good', token => { undo = token })
  assert.equal(await db.sessions.get(other), undefined)
  assert.equal(await db.logs.count(), 1)
  await undo.run()
  assert.equal(await db.logs.count(), 0)
  assert.equal(await db.history.count(), 0)
  assert.deepEqual((await db.sessions.get(other)).queue, [card.id])
  assert.deepEqual((await db.sessions.get(daily.id)).queue, daily.queue)
  assert.deepEqual(await db.cards.get(card.id), { ...card, revision: (await db.cards.get(card.id)).revision })
  await assert.rejects(undo.run())
  await rate(await db.sessions.get(daily.id), 'Hard', token => { undo = token })
  const restored = await fullBackup()
  await restoreBackup(restored, await rawSnapshot())
  await assert.rejects(undo.run())
  assert.equal(await db.logs.count(), 1)
})

test('invalid FSRS state, review logs and browse metadata cannot be restored', async () => {
  await rate(await session(), 'Easy')
  await db.sessions.add(await begin('free', 'world', { selection: 'all', size: 3 }))
  const backup = await fullBackup()
  for (const mutate of [
    t => { t.cards.find(c => c.fsrs).fsrs.stability = -1 },
    t => { t.cards.find(c => c.fsrs).fsrs.difficulty = 99 },
    t => { t.logs[0].nextDue = 0 },
    t => { t.logs[0].rating = 'Other' },
    t => { t.sessions.find(s => s.mode === 'free').position = 10 },
    t => { t.sessions.find(s => s.mode === 'free').seen = ['gone'] },
  ]) {
    const copy = globalThis.structuredClone(backup)
    mutate(copy.tables)
    await assert.rejects(restoreBackup(copy, backup))
  }
  assert.deepEqual((await fullBackup()).tables, backup.tables)
})

test('mastery Undo and a rejected log write never partially commit a grade', async () => {
  const id = await begin('practice', 'world', { selection: 'all', size: 1 })
  const run = await db.sessions.get(id)
  let undo
  await rate(run, 'Again', token => { undo = token })
  await undo.run()
  assert.equal((await db.sessions.get(id)).retries, 0)
  assert.equal(await db.logs.count(), 0)
  const daily = await session()
  const before = await fullBackup()
  function reject() { throw new Error('No space for log') }
  db.logs.hook('creating', reject)
  try {
    await assert.rejects(rate(daily, 'Good'), /No space for log/)
  } finally {
    db.logs.hook('creating').unsubscribe(reject)
  }
  assert.deepEqual((await fullBackup()).tables, before.tables)
})

test('a focused Mastery session keeps only the selected cards and leaves the review schedule intact', async () => {
  const cards = await db.cards.orderBy('created').toArray()
  const order = [cards[3].id, cards[1].id]
  const setup = { selection: 'all', size: order.length, order }
  const id = await begin('practice', undefined, setup)
  const practice = await db.sessions.get(id)
  assert.deepEqual(practice.queue, order)
  assert.equal((await rate(practice, 'Good')).accepted, true)
  const schedule = ({ id, due, interval, fsrs }) => ({ id, due, interval, fsrs })
  const after = await db.cards.orderBy('created').toArray()
  assert.deepEqual(after.map(schedule), cards.map(schedule))
  assert.deepEqual((await db.sessions.get(id)).queue, order.slice(1))
  assert.equal(await db.history.count(), 0)
})
