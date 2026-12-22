import { dayKey } from '../engine/review.ts'
import { db } from './database.ts'
import type { DeckRecord, Flashcard, Folder, Preferences } from './model.ts'
import { validateImages, type Images } from './media.ts'
import { updateQueues } from './sessions.ts'
import { check, current, identifier, nameKey, validateDeck, validateFolder, validatePair, validatePreferences } from './validate.ts'

export function addFolder(folder: Folder) {
  return db.transaction('rw', db.folders, async () => {
    identifier(folder.id)
    validateFolder(folder)
    check(!await db.folders.filter(f => nameKey(f.name) === nameKey(folder.name)).first())
    await db.folders.add({ id: folder.id, name: folder.name.trim(), color: folder.color })
  })
}

export function changeFolder(original: Folder, next?: Folder) {
  return db.transaction('rw', db.folders, db.decks, async () => {
    const stored = await db.folders.get(original.id)
    check(stored && stored.name === original.name && stored.color === original.color)
    if (next) {
      check(next.id === original.id)
      validateFolder(next)
      check(!await db.folders.filter(f => f.id !== original.id && nameKey(f.name) === nameKey(next.name)).first())
      await db.folders.put({ id: original.id, name: next.name.trim(), color: next.color })
      return
    }
    // Include archived decks. Only membership and revision change.
    await db.decks.filter(d => d.folder === original.id).modify(deck => {
      deck.folder = ''
      deck.revision = crypto.randomUUID()
    })
    await db.folders.delete(original.id)
  })
}

type Details = Pick<DeckRecord, 'name' | 'art' | 'folder'>
export function saveDeck(id: string, details: Details, original?: DeckRecord, bookmarked = false) {
  return db.transaction('rw', db.decks, db.folders, async () => {
    identifier(id)
    validateDeck(details)
    check(!details.folder || await db.folders.get(details.folder))
    check(!await db.decks.filter(d => d.id !== id && nameKey(d.name) === nameKey(details.name)).first())
    const fields = { name: details.name.trim(), art: details.art, folder: details.folder, revision: crypto.randomUUID() }
    if (original) {
      check(original.id === id)
      const record = current(await db.decks.get(id), original)
      await db.decks.put({ ...record, ...fields })
    } else {
      check(typeof bookmarked === 'boolean')
      await db.decks.add({ ...fields, id, archived: false, bookmarked, created: Date.now(), lastStudied: null })
    }
  })
}

export class ArchiveConfirmation extends Error {}

export function toggleDeck(original: DeckRecord, field: 'archived' | 'bookmarked', action: 'check' | 'confirm' | 'undo' = 'check') {
  return db.transaction('rw', db.decks, db.cards, db.sessions, async () => {
    check(field === 'archived' || field === 'bookmarked')
    const record = current(await db.decks.get(original.id), original)
    const next = { ...record, [field]: !record[field], revision: crypto.randomUUID() }
    let affected = false
    if (field === 'archived' && next.archived) {
      const ids = await db.cards.where('deckId').equals(next.id).primaryKeys()
      affected = await updateQueues(new Set(ids), 'remove')
      // Undo must never remove work started after the original action.
      check(!(affected && action === 'undo'))
      // Throw inside the transaction so a preview never commits queue edits.
      if (affected && action === 'check') throw new ArchiveConfirmation()
    }
    await db.decks.put(next)
    return { next, affected }
  })
}

async function writableCard(original: Flashcard) {
  const card = current(await db.cards.get(original.id), original)
  const deck = await db.decks.get(card.deckId)
  check(deck && !deck.archived && card.deckId === original.deckId)
  return card
}

export type Pair = Pick<Flashcard, 'front' | 'back' | 'markdown'> & { images?: Images }

function content(pair: Pair) {
  validatePair(pair)
  return { front: pair.front.trim(), back: pair.back.trim(), markdown: pair.markdown }
}

async function writeImages(id: string, pair: Pair) {
  const images = pair.images ?? {}
  validateImages(pair, images)
  if (Object.keys(images).length) await db.media.put({ id, images })
  else await db.media.delete(id)
}
export function editCard(original: Flashcard, pair: Pair) {
  return db.transaction('rw', db.cards, db.decks, db.sessions, db.media, async () => {
    const card = await writableCard(original)
    const next = { ...card, ...content(pair), revision: crypto.randomUUID() }
    await db.cards.put(next)
    await writeImages(card.id, pair)
    await updateQueues(new Set([card.id]), 'edit')
  })
}

export function bookmarkCard(original: Flashcard) {
  return db.transaction('rw', db.cards, db.decks, db.sessions, async () => {
    const card = await writableCard(original)
    await db.cards.put({ ...card, bookmarked: !card.bookmarked, revision: crypto.randomUUID() })
    if (card.bookmarked) await updateQueues(new Set([card.id]), 'unmark')
  })
}

export function deleteCard(original: Flashcard) {
  return db.transaction('rw', db.cards, db.decks, db.sessions, db.media, async () => {
    const card = await writableCard(original)
    await db.cards.delete(card.id)
    await db.media.delete(card.id)
    await updateQueues(new Set([card.id]), 'remove')
  })
}

export function addCards(deckId: string, pairs: Pair[], revision: string) {
  return db.transaction('rw', db.cards, db.decks, db.media, async () => {
    const deck = await db.decks.get(deckId)
    check(deck && revision && deck.revision === revision && !deck.archived && pairs.length)
    const now = new Date()
    const due = dayKey(0, now)
    const cards = pairs.map((pair, index) => ({
      ...content(pair), deckId, id: crypto.randomUUID(),
      revision: crypto.randomUUID(), created: now.getTime() + index, bookmarked: false, due, interval: 0,
    }))
    await db.cards.bulkAdd(cards)
    for (const [i, pair] of pairs.entries()) {
      if (pair.images !== undefined) await writeImages(cards[i].id, pair)
    }
  })
}

export function changePreferences(original: Preferences, changes: Partial<Pick<Preferences, 'direction' | 'theme' | 'goal' | 'transition'>>) {
  return db.transaction('rw', db.preferences, async () => {
    const record = current(await db.preferences.get('settings'), original)
    check(Object.keys(changes).every(k => ['direction', 'theme', 'goal', 'transition'].includes(k)))
    const next = { ...record, ...changes, revision: crypto.randomUUID() }
    validatePreferences(next)
    await db.preferences.put(next)
  })
}
