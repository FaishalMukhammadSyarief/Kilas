import { validateImages, type CardMedia } from './media.ts'
import { db } from './database.ts'
import { availableName, check, identifier, nameKey, validDay, validText, validateDeck, validatePair } from './validate.ts'
import type { DeckRecord, Flashcard } from './model'

export function exportDecks() {
  return db.transaction('r', db.decks, db.cards, db.folders, db.media, async () => {
    const media = new Map((await db.media.toArray()).map(m => [m.id, m.images]))
    const folders = await db.folders.toArray()
    const cards = await db.cards.orderBy('created').toArray()
    const decks = await db.decks.orderBy('created').toArray()
    return {
      format: 'kilas-decks-v1',
      decks: decks.map(deck => ({
        name: deck.name, art: deck.art, archived: deck.archived, bookmarked: deck.bookmarked,
        folder: folders.find(folder => folder.id === deck.folder)?.name ?? '',
        cards: cards.filter(card => card.deckId === deck.id).map(({ id, front, back, interval, due, bookmarked, markdown }) =>
          ({ front, back, interval, due, bookmarked, markdown, images: media.get(id) })),
      })),
    }
  })
}

// Copy only known fields. All identities are local to the destination collection.
export function parseExport(text: string, icons: string[]) {
  const input = JSON.parse(text)
  if (input?.format !== 'kilas-decks-v1' || !Array.isArray(input.decks) || !input.decks.length) throw new Error()
  const decks: DeckRecord[] = []
  const cards: Flashcard[] = []
  const media: CardMedia[] = []
  const now = Date.now()
  for (const item of input.decks) {
    if (!validText(item.name, 60) || !Array.isArray(item.cards) || !icons.includes(item.art)
      || typeof item.folder !== 'string' || item.folder.length > 60) throw new Error()
    check(typeof item.archived === 'boolean' && typeof item.bookmarked === 'boolean')
    const id = crypto.randomUUID()
    decks.push({ id, revision: crypto.randomUUID(), name: item.name.trim(), folder: item.folder.trim(), art: item.art, archived: item.archived === true,
      bookmarked: item.bookmarked === true, created: now + decks.length, lastStudied: null })
    for (const card of item.cards) {
      if (!validText(card.front, 4000) || !validText(card.back, 4000) ||
        !Number.isInteger(card.interval) || card.interval < 0 || card.interval > 36500 ||
        typeof card.bookmarked !== 'boolean' || !validDay(card.due)) throw new Error()
      validatePair(card)
      const cardId = crypto.randomUUID()
      if (card.images !== undefined) {
        validateImages(card, card.images)
        media.push({ id: cardId, images: card.images })
      }
      cards.push({ revision: crypto.randomUUID(), id: cardId, deckId: id, markdown: card.markdown, front: card.front, back: card.back,
        interval: card.interval, due: card.due, bookmarked: card.bookmarked === true, created: now + cards.length })
    }
  }
  return { decks, cards, media }
}

export function importDecks({ decks, cards, media = [] }: ReturnType<typeof parseExport>) {
  return db.transaction('rw', db.folders, db.decks, db.cards, db.media, async () => {
    const ids = new Set(decks.map(d => d.id))
    check(ids.size === decks.length && decks.length > 0)
    for (const card of cards) {
      identifier(card.id)
      identifier(card.revision)
      check(Number.isSafeInteger(card.created) && card.created >= 0)
      validatePair(card)
      check(ids.has(card.deckId) && validDay(card.due) && Number.isInteger(card.interval) &&
        card.interval >= 0 && card.interval <= 36500 && typeof card.bookmarked === 'boolean')
    }
    const names = new Set((await db.decks.toArray()).map(d => nameKey(d.name)))
    const folders = new Map((await db.folders.toArray()).map(f => [nameKey(f.name), f.id]))
    for (const deck of decks) {
      identifier(deck.id)
      identifier(deck.revision)
      check(Number.isSafeInteger(deck.created) && deck.created >= 0 && deck.lastStudied === null)
      check(typeof deck.archived === 'boolean' && typeof deck.bookmarked === 'boolean')
      validateDeck(deck)
      check(deck.folder.length <= 60)
      const folder = nameKey(deck.folder)
      if (folder && !folders.has(folder)) {
        const id = await db.folders.add({ id: crypto.randomUUID(), name: deck.folder, color: 'Amber' })
        folders.set(folder, id)
      }
      const name = availableName(deck.name, names)
      await db.decks.add({ ...deck, name, folder: folders.get(folder) ?? '' })
    }
    await db.cards.bulkAdd(cards)
    const byId = new Map(cards.map(card => [card.id, card]))
    for (const item of media) {
      const card = byId.get(item.id)
      check(card)
      validateImages(card, item.images)
    }
    await db.media.bulkAdd(media)
  })
}
