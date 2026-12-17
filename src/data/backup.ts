import Dexie, { type Table } from 'dexie'
import { db } from './database.ts'
import { check, identifier, nameKey, validDay, validateDeck, validateFolder, validatePair, validatePreferences } from './validate.ts'

async function snapshot() {
  check(db.tables.length === names.length && names.every(name => db.tables.some(table => table.name === name)))
  const [decks, cards, folders, sessions, history, preferences] = await Promise.all([
    db.decks.toArray(), db.cards.toArray(), db.folders.toArray(),
    db.sessions.toArray(), db.history.toArray(), db.preferences.toArray(),
  ])
  return { decks, cards, folders, sessions, history, preferences }
}

type Tables = Awaited<ReturnType<typeof snapshot>>
export type Backup = { format: 'kilas-backup-v1'; schema: 2; created: number; tables: Tables }
const names = ['decks', 'cards', 'folders', 'sessions', 'history', 'preferences'] as const

function keys(value: object, allowed: readonly string[]) {
  check(value && typeof value === 'object' && !Array.isArray(value))
  check(Object.keys(value).every(key => allowed.includes(key)))
}

function count(value: number) {
  check(Number.isSafeInteger(value) && value >= 0)
}

function timestamp(value: number) {
  count(value)
  check(value <= 8640000000000000)
}

function uniqueNames(rows: { name: string }[]) {
  check(new Set(rows.map(row => nameKey(row.name))).size === rows.length)
}

export function parseBackup(text: string): Backup {
  const file: Backup = JSON.parse(text)
  keys(file, ['format', 'schema', 'created', 'tables'])
  check(file.format === 'kilas-backup-v1' && file.schema === 2)
  timestamp(file.created)
  keys(file.tables, names)
  const { decks, cards, folders, sessions, history, preferences } = file.tables
  for (const name of names) {
    const rows = file.tables[name]
    check(Array.isArray(rows))
    const ids = new Set<string>()
    for (const row of rows) {
      check(row && typeof row === 'object')
      const id = 'day' in row ? row.day : row.id
      identifier(id)
      check(!ids.has(id))
      ids.add(id)
      if (name !== 'folders' && name !== 'history') {
        check('revision' in row)
        identifier(row.revision)
      }
    }
  }
  check(preferences.length === 1)
  keys(preferences[0], ['id', 'revision', 'theme', 'direction', 'goal'])
  validatePreferences(preferences[0])
  for (const folder of folders) {
    keys(folder, ['id', 'name', 'color'])
    validateFolder(folder)
  }
  uniqueNames(folders)
  const folderIds = new Set(folders.map(f => f.id))
  for (const deck of decks) {
    keys(deck, ['id', 'revision', 'name', 'art', 'folder', 'archived', 'bookmarked', 'created', 'lastStudied'])
    validateDeck(deck)
    check(!deck.folder || folderIds.has(deck.folder))
    check(typeof deck.archived === 'boolean' && typeof deck.bookmarked === 'boolean')
    timestamp(deck.created)
    if (deck.lastStudied !== null) timestamp(deck.lastStudied)
  }
  uniqueNames(decks)
  const byDeck = new Map(decks.map(d => [d.id, d]))
  for (const card of cards) {
    keys(card, ['id', 'revision', 'deckId', 'front', 'back', 'bookmarked', 'created', 'due', 'interval'])
    check(byDeck.has(card.deckId) && typeof card.bookmarked === 'boolean')
    validatePair(card)
    timestamp(card.created)
    count(card.interval)
    check(card.interval <= 365 && validDay(card.due))
  }
  for (const row of history) {
    keys(row, ['day', 'count'])
    check(validDay(row.day))
    count(row.count)
  }
  const byCard = new Map(cards.map(c => [c.id, c]))
  const active = new Set<string>()
  for (const session of sessions) {
    keys(session, ['id', 'revision', 'deckId', 'mode', 'queue', 'done', 'retries', 'updated'])
    check(['review', 'practice', 'marked'].includes(session.mode))
    if (session.deckId === undefined) check(session.mode === 'review')
    else check(byDeck.has(session.deckId))
    timestamp(session.updated)
    count(session.done)
    count(session.retries)
    check(Array.isArray(session.queue) && new Set(session.queue).size === session.queue.length)
    if (!session.queue.length) {
      check(session.done > 0)
      continue
    }
    const scope = session.mode + '/' + (session.deckId ?? '')
    check(!active.has(scope))
    active.add(scope)
    for (const id of session.queue) {
      const card = byCard.get(id)
      check(card && !byDeck.get(card.deckId)?.archived)
      check(!session.deckId || card.deckId === session.deckId)
      check(session.mode !== 'marked' || card.bookmarked)
    }
  }
  return file
}

export async function fullBackup(): Promise<Backup> {
  const tables = await db.transaction('r', db.tables, snapshot)
  return parseBackup(JSON.stringify({ format: 'kilas-backup-v1', schema: 2, created: Date.now(), tables }))
}

// A separate local database keeps recovery files outside the replacement transaction.
// Only a committed safety copy permits replacement, even if the user cancels a download.
const recovery = new Dexie('kilas-recovery') as Dexie & { copies: Table<Backup, number> }
recovery.version(1).stores({ copies: '++' })

export function recoveryCopy() {
  return recovery.copies.orderBy(':id').last()
}

export async function restoreBackup(file: Backup, before: Backup) {
  // Detached, validated copies prevent a caller from modifying data during an await.
  const next = parseBackup(JSON.stringify(file))
  const original = parseBackup(JSON.stringify(before))
  const safetyId = await recovery.copies.add(original)
  try {
    await db.transaction('rw', db.tables, async () => {
      check(JSON.stringify(await snapshot()) === JSON.stringify(original.tables), 'Collection changed since preview.')
      for (const name of names) {
        const table = db.table(name)
        await table.clear()
        await table.bulkAdd(next.tables[name])
      }
    })
  } catch (error) {
    await recovery.copies.delete(safetyId).catch(() => undefined)
    throw error
  }
  // Cleanup is separate. A cleanup failure cannot turn a committed restore into a reported failure.
  await recovery.copies.where(':id').below(safetyId).delete().catch(() => undefined)
}
