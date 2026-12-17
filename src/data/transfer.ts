import { db } from './database'
import type { DeckRecord, Flashcard } from './model'

export function exportDecks() {
  return db.transaction('r', db.decks, db.cards, db.folders, async () => {
    const folders = await db.folders.toArray()
    const cards = await db.cards.orderBy('created').toArray()
    const decks = await db.decks.orderBy('created').toArray()
    return {
      format: 'kilas-decks-v1',
      decks: decks.map(deck => ({
        name: deck.name, art: deck.art, archived: deck.archived, bookmarked: deck.bookmarked,
        folder: folders.find(folder => folder.id === deck.folder)?.name ?? '',
        cards: cards.filter(card => card.deckId === deck.id).map(({ front, back, interval, due, bookmarked }) =>
          ({ front, back, interval, due, bookmarked })),
      })),
    }
  })
}

function validText(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}

// Copy only known fields. All identities are local to the destination collection.
export function parseExport(text: string, icons: string[]) {
  const input = JSON.parse(text)
  if (input?.format !== 'kilas-decks-v1' || !Array.isArray(input.decks) || !input.decks.length) throw new Error()
  const decks: DeckRecord[] = []
  const cards: Flashcard[] = []
  const now = Date.now()
  for (const item of input.decks) {
    if (!validText(item.name, 60) || !Array.isArray(item.cards) || !icons.includes(item.art)
      || typeof item.folder !== 'string' || item.folder.length > 60) throw new Error()
    const id = crypto.randomUUID()
    decks.push({ id, name: item.name.trim(), folder: item.folder.trim(), art: item.art, archived: item.archived === true,
      bookmarked: item.bookmarked === true, created: now + decks.length, lastStudied: null })
    for (const card of item.cards) {
      if (!validText(card.front, 4000) || !validText(card.back, 4000) ||
        !Number.isInteger(card.interval) || card.interval < 0 || card.interval > 365 ||
        typeof card.due !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(card.due)
        || new Date(card.due).toISOString().slice(0, 10) !== card.due) throw new Error()
      cards.push({ id: crypto.randomUUID(), deckId: id, front: card.front, back: card.back,
        interval: card.interval, due: card.due, bookmarked: card.bookmarked === true, created: now + cards.length })
    }
  }
  return { decks, cards }
}

export function importDecks({ decks, cards }: ReturnType<typeof parseExport>) {
  return db.transaction('rw', db.folders, db.decks, db.cards, async () => {
    const names = new Set((await db.decks.toArray()).map(d => d.name.toLowerCase()))
    const folders = new Map((await db.folders.toArray()).map(f => [f.name, f.id]))
    for (const deck of decks) {
      const folder = deck.folder
      if (folder && !folders.has(folder)) {
        const id = await db.folders.add({ id: crypto.randomUUID(), name: folder, color: 'Amber' })
        folders.set(folder, id)
      }
      let name = deck.name
      let n = 2
      while (names.has(name.toLowerCase())) {
        const suffix = ' (' + n++ + ')'
        name = deck.name.slice(0, 60 - suffix.length) + suffix
      }
      names.add(name.toLowerCase())
      await db.decks.add({ ...deck, name, folder: folders.get(folder) ?? '' })
    }
    await db.cards.bulkAdd(cards)
  })
}
