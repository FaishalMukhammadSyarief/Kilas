import { dayKey } from '../engine/review.ts'
import type { DeckRecord, Flashcard } from './model'

const lessons: Array<Pick<DeckRecord, 'id' | 'name' | 'art'> & { pairs: [string, string][] }> = [
  {
    id: 'japanese', name: 'Japanese essentials', art: 'Language',
    pairs: [
      ['ありがとう', 'Thank you · arigatō'],
      ['おはよう', 'Good morning · ohayō'],
      ['こんにちは', 'Hello · konnichiwa'],
      ['すみません', 'Excuse me / Sorry · sumimasen'],
      ['水', 'Water · mizu'],
      ['本', 'Book · hon'],
      ['駅', 'Station · eki'],
      ['また明日', 'See you tomorrow · mata ashita'],
    ],
  },
  {
    id: 'botany', name: 'Botany', art: 'Leaf',
    pairs: [
      ['What pigment gives most leaves their green color?', 'Chlorophyll'],
      ['Which tissue transports water from roots to leaves?', 'Xylem'],
      ['What are the tiny pores on a leaf called?', 'Stomata'],
      ['Which gas do plants absorb for photosynthesis?', 'Carbon dioxide (CO₂)'],
      ['Which tissue carries sugars from leaves to other parts of a plant?', 'Phloem'],
      ['What is the loss of water vapor from a plant called?', 'Transpiration'],
    ],
  },
  {
    id: 'world', name: 'World capitals', art: 'Globe',
    pairs: [
      ['What is the capital of Australia?', 'Canberra'],
      ['What is the capital of Japan?', 'Tokyo'],
      ['What is the capital of Canada?', 'Ottawa'],
      ['What is the capital of Brazil?', 'Brasília'],
      ['What is the capital of Morocco?', 'Rabat'],
      ['What is the capital of New Zealand?', 'Wellington'],
    ],
  },
]

export function starter() {
  const decks: DeckRecord[] = []
  const cards: Flashcard[] = []
  const now = Date.now()
  const due = dayKey(0, new Date(now))
  for (const { pairs, ...deck } of lessons) {
    decks.push({ ...deck, revision: crypto.randomUUID(), created: now - decks.length, folder: 'starter', lastStudied: null,
      archived: false, bookmarked: false })
    pairs.forEach(([front, back], index) => cards.push({
      id: deck.id + index, revision: crypto.randomUUID(), deckId: deck.id, front, back, bookmarked: false,
      created: now - pairs.length + index, due, interval: 0,
    }))
  }
  return { decks, cards }
}
