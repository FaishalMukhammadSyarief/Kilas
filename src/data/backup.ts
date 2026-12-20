import Dexie, { type Table } from 'dexie'
import { validateImages } from './media.ts'
import { db } from './database.ts'
import { ratings } from '../engine/review.ts'
import { scopeKey, sessionState } from './queues.ts'
import { check, checkCount, identifier, nameKey, validDay, validateDeck, validateFolder, validatePair, validatePreferences } from './validate.ts'

async function snapshot() {
  check(db.tables.length === names.length && names.every(name => db.tables.some(table => table.name === name)))
  const [decks, cards, folders, sessions, history, preferences, logs, media] = await Promise.all([
    db.decks.toArray(), db.cards.toArray(), db.folders.toArray(),
    db.sessions.toArray(), db.history.toArray(), db.preferences.toArray(), db.logs.toArray(), db.media.toArray(),
  ])
  return { decks, cards, folders, sessions, history, preferences, logs, media }
}

type Tables = Awaited<ReturnType<typeof snapshot>>
export type Backup = { format: 'kilas-backup-v3'; schema: 4; created: number; tables: Tables }
// The recovery store may contain invalid legacy rows. Its contents are never trusted as restore input.
export type RecoverySnapshot = { format: 'kilas-recovery-v1'; schema: 4; created: number; tables: Tables }
const names = ['decks', 'cards', 'folders', 'sessions', 'history', 'preferences', 'logs', 'media'] as const

function keys(value: object, allowed: readonly string[]) {
  check(value && typeof value === 'object' && !Array.isArray(value))
  check(Object.keys(value).every(key => allowed.includes(key)))
}

function timestamp(value: number) {
  checkCount(value)
  check(value <= 8640000000000000)
}

function uniqueNames(rows: { name: string }[]) {
  check(new Set(rows.map(row => nameKey(row.name))).size === rows.length)
}

export function parseBackup(text: string): Backup {
  const input = JSON.parse(text)
  keys(input, ['format', 'schema', 'created', 'tables'])
  const legacy = input.format === 'kilas-backup-v1' && input.schema === 2
  if (legacy) {
    check(input.tables && !('logs' in input.tables))
    input.tables.logs = []
    input.schema = 3
    input.format = 'kilas-backup-v2'
  }
  const beforeMedia = input.format === 'kilas-backup-v2' && input.schema === 3
  if (beforeMedia) {
    check(input.tables && !('media' in input.tables))
    input.tables.media = []
    input.schema = 4
    input.format = 'kilas-backup-v3'
  }
  const file: Backup = input
  check(file.format === 'kilas-backup-v3' && file.schema === 4)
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
      if (name !== 'folders' && name !== 'history' && name !== 'logs' && name !== 'media') {
        check('revision' in row)
        identifier(row.revision)
      }
    }
  }
  check(preferences.length === 1)
  keys(preferences[0], ['id', 'revision', 'theme', 'direction', 'goal', 'transition'])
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
  const byCard = new Map(cards.map(c => [c.id, c]))
  for (const card of cards) {
    keys(card, ['id', 'revision', 'deckId', 'front', 'back', 'bookmarked', 'created', 'due', 'interval', ...(legacy ? [] : ['fsrs', 'difficult']),
      ...(beforeMedia ? [] : ['markdown'])])
    check(byDeck.has(card.deckId) && typeof card.bookmarked === 'boolean')
    validatePair(card)
    timestamp(card.created)
    checkCount(card.interval)
    check(card.interval <= 36500 && validDay(card.due))
    if (card.difficult !== undefined) check(typeof card.difficult === 'boolean')
    if (card.fsrs !== undefined) {
      const f = card.fsrs
      keys(f, ['due', 'last_review', 'state', 'stability', 'difficulty', 'elapsed_days', 'scheduled_days',
        'learning_steps', 'reps', 'lapses'])
      timestamp(f.due)
      timestamp(f.last_review)
      check(f.due > f.last_review && [1, 2, 3].includes(f.state))
      check(Number.isFinite(f.stability) && f.stability > 0 && Number.isFinite(f.difficulty) && f.difficulty >= 1 && f.difficulty <= 10)
      for (const n of [f.elapsed_days, f.scheduled_days, f.learning_steps, f.reps, f.lapses]) checkCount(n)
      check(f.reps > 0 && f.lapses <= f.reps && f.scheduled_days === card.interval)
    }
  }
  for (const media of file.tables.media) {
    keys(media, ['id', 'images'])
    const card = byCard.get(media.id)
    check(card)
    validateImages(card, media.images)
  }
  for (const row of history) {
    keys(row, ['day', 'count'])
    check(validDay(row.day))
    checkCount(row.count)
  }
  const bySession = new Map(sessions.map(s => [s.id, s]))
  // Historical IDs remain meaningful even after a card or interrupted run is removed.
  for (const log of file.tables.logs) {
    keys(log, ['id', 'sessionId', 'deckId', 'cardId', 'mode', 'rating', 'at', 'nextDue'])
    identifier(log.sessionId)
    identifier(log.deckId)
    identifier(log.cardId)
    const run = bySession.get(log.sessionId)
    check(!run || (run.mode === log.mode && (!run.deckId || run.deckId === log.deckId)))
    check(byDeck.has(log.deckId) && (!byCard.has(log.cardId) || byCard.get(log.cardId)?.deckId === log.deckId))
    timestamp(log.at)
    check(ratings.includes(log.rating))
    if (log.mode === 'review') {
      check(log.nextDue !== undefined && log.nextDue > log.at)
      timestamp(log.nextDue)
    } else {
      check(['practice', 'marked'].includes(log.mode) && log.nextDue === undefined &&
        (log.rating === 'Good' || log.rating === 'Again'))
    }
  }
  const active = new Set<string>()
  for (const session of sessions) {
    keys(session, ['id', 'revision', 'deckId', 'mode', 'queue', 'done', 'retries', 'updated',
      ...(legacy ? [] : ['selection', 'position', 'seen', 'reversed', 'cardNumbers'])])
    if (session.seen) session.seen.forEach(identifier)
    const state = sessionState(session, byDeck, byCard)
    check(state !== 'unavailable')
    if (state === 'completed') continue
    const scope = scopeKey(session)
    check(!active.has(scope))
    active.add(scope)
  }
  return file
}

export async function rawSnapshot(): Promise<RecoverySnapshot> {
  const tables = await db.transaction('r', db.tables, snapshot)
  return { format: 'kilas-recovery-v1', schema: 4, created: Date.now(), tables }
}

function validatedCopy(raw: RecoverySnapshot | Backup): Backup {
  const format = { 2: 'kilas-backup-v1', 3: 'kilas-backup-v2', 4: 'kilas-backup-v3' }[raw.schema]
  return parseBackup(JSON.stringify({ ...raw, format }))
}

export async function fullBackup(): Promise<Backup> {
  return validatedCopy(await rawSnapshot())
}

export function recoveryFile(raw: RecoverySnapshot | Backup): Backup | RecoverySnapshot {
  try {
    return validatedCopy(raw)
  } catch {
    return { ...raw, format: 'kilas-recovery-v1' }
  }
}

// Old installations can already have validated v1 backups here.
const recovery = new Dexie('kilas-recovery') as Dexie & { copies: Table<RecoverySnapshot | Backup, number> }
recovery.version(1).stores({ copies: '++' })

export function recoveryCopy() {
  return recovery.copies.orderBy(':id').last()
}

export async function restoreBackup(file: Backup, before: RecoverySnapshot | Backup) {
  // Validate incoming files only. Keep a structured clone of the exact local rows.
  const next = parseBackup(JSON.stringify(file))
  const expected = JSON.stringify(before.tables)
  const original = await rawSnapshot()
  check(JSON.stringify(original.tables) === expected, 'Collection changed since preview.')
  const safetyId = await recovery.copies.add(original)
  try {
    await db.transaction('rw', db.tables, async () => {
      check(JSON.stringify(await snapshot()) === expected, 'Collection changed since preview.')
      for (const name of names) {
        const table = db.table(name)
        await table.clear()
        // An old tab may hold exactly the revisions saved in this file. Preserve IDs,
        // but issue new concurrency tokens in the same atomic replacement.
        const rows = next.tables[name].map(row =>
          'revision' in row ? { ...row, revision: crypto.randomUUID() } : row)
        await table.bulkAdd(rows)
      }
    })
  } catch (error) {
    await recovery.copies.delete(safetyId).catch(() => undefined)
    throw error
  }
  // Cleanup is separate. A cleanup failure cannot turn a committed restore into a reported failure.
  await recovery.copies.where(':id').below(safetyId).delete().catch(() => undefined)
}
