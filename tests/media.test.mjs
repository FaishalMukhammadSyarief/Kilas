import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { db } from '../src/data/database.ts'
import { begin, rate } from '../src/data/sessions.ts'
import { addCards, bookmarkCard, deleteCard, editCard } from '../src/data/records.ts'
import { fullBackup, parseBackup, rawSnapshot, restoreBackup } from '../src/data/backup.ts'
import { exportDecks, importDecks, parseExport } from '../src/data/transfer.ts'
import { icons } from '../src/data/model.ts'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

const session = async (mode = 'review', deck) => db.sessions.get(await begin(mode, deck))

const diagram = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const rich = {
  front: '**Find** $x$\n![diagram](image-1)',
  back: '```js\nconst x = 3\n```\n![result](image-2)',
  markdown: true,
  images: { 'image-1': diagram, 'image-2': diagram },
}

async function newRichCard() {
  const deck = await db.decks.get('world')
  await addCards(deck.id, [rich], deck.revision)
  return db.cards.filter(c => c.front === rich.front).first()
}

test('rich content keeps local images across editing, study, export and full restore', async () => {
  const card = await newRichCard()
  assert.equal(card.markdown, true)
  assert.deepEqual((await db.media.get(card.id)).images, rich.images)
  const backup = await fullBackup()
  const transfer = await exportDecks()
  const incoming = parseExport(JSON.stringify(transfer), icons)
  await importDecks(incoming)
  const duplicate = incoming.cards.find(c => c.front === rich.front)
  assert.notEqual(duplicate.id, card.id)
  assert.equal(duplicate.markdown, true)
  assert.deepEqual((await db.media.get(duplicate.id)).images, rich.images)
  await editCard(card, { ...rich, back: 'Answer', images: { 'image-1': diagram } })
  assert.deepEqual((await db.media.get(card.id)).images, { 'image-1': diagram })
  await deleteCard(await db.cards.get(card.id))
  assert.equal(await db.media.get(card.id), undefined)
  assert.ok(await db.media.get(duplicate.id))
  await restoreBackup(backup, await rawSnapshot())
  assert.equal((await db.cards.get(card.id)).back, rich.back)
  assert.equal(await db.media.count(), 1)
  assert.deepEqual((await db.media.get(card.id)).images, rich.images)
  const original = await db.cards.get(card.id)
  await bookmarkCard(original)
  const run = await session('marked', 'world')
  assert.deepEqual(run.queue, [card.id])
  await rate(run, 'Good')
  assert.deepEqual((await db.media.get(card.id)).images, rich.images)
})

test('invalid image data, orphan media and mixed writes fail without losing local data', async () => {
  const card = await newRichCard()
  const good = await fullBackup()
  for (const value of ['https://example.org/remote', 'data:image/svg+xml;base64,PHN2Zy8+', 'data:image/png;base64,PHN2Zy8+']) {
    const bad = globalThis.structuredClone(good)
    bad.tables.media[0].images['image-1'] = value
    await assert.rejects(restoreBackup(bad, good))
    const badPair = { ...rich, images: { ...rich.images, 'image-1': value } }
    await assert.rejects(editCard(card, badPair))
    await assert.rejects(addCards(card.deckId, [rich, badPair], (await db.decks.get(card.deckId)).revision))
    const transfer = await exportDecks()
    transfer.decks.flatMap(deck => deck.cards).find(c => c.markdown).images['image-1'] = value
    assert.throws(() => parseExport(JSON.stringify(transfer), icons))
  }
  const orphan = globalThis.structuredClone(good)
  orphan.tables.media[0].id = 'missing'
  await assert.rejects(restoreBackup(orphan, good))
  assert.deepEqual((await fullBackup()).tables, good.tables)
})

test('v2 backups and existing literal content stay plain and keep FSRS schedules', async () => {
  await rate(await session(), 'Good')
  const legacy = await fullBackup()
  legacy.schema = 3
  legacy.format = 'kilas-backup-v2'
  delete legacy.tables.media
  legacy.tables.cards[0].front = '**literal** <b>HTML</b> $5'
  const parsed = parseBackup(JSON.stringify(legacy))
  await newRichCard()
  await restoreBackup(parsed, await rawSnapshot())
  const card = await db.cards.get(legacy.tables.cards[0].id)
  assert.equal(card.markdown, undefined)
  assert.equal(card.front, legacy.tables.cards[0].front)
  assert.equal(await db.media.count(), 0)
  assert.deepEqual((await fullBackup()).tables.logs, legacy.tables.logs)
  assert.equal((await db.cards.filter(c => !!c.fsrs).count()), 1)
})
