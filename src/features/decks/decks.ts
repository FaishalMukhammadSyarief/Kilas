import type { DeckRecord } from '../../data/model'
import { Atom, BookOpen, Brain, Globe2, Languages, Leaf, Music, Palette, Waves, Zap } from 'lucide-react'

export const artwork = {
  Electric: { icon: Zap, color: 'var(--color-highlight)' },
  Leaf: { icon: Leaf, color: '#a1c7ac' },
  Language: { icon: Languages, color: '#f3a489' },
  Globe: { icon: Globe2, color: '#a5c9dd' },
  Science: { icon: Atom, color: '#bcb5de' },
  Music: { icon: Music, color: '#efbf91' },
  Mind: { icon: Brain, color: '#edb7b4' },
  Art: { icon: Palette, color: '#a5cfc4' },
  Book: { icon: BookOpen, color: '#e9ce8b' },
  Ocean: { icon: Waves, color: '#a5c9dd' },
}

export type Deck = DeckRecord & { cards: number; due: number; mastered: number }

export function formatCardNumber(n: number) {
  return String(n).padStart(2, '0')
}

export function countLabel(n: number, unit: string) {
  return n + ' ' + unit + (n === 1 ? '' : 's')
}

export function byRecent(a: Deck, b: Deck) {
  return (b.lastStudied ?? 0) - (a.lastStudied ?? 0)
}

export function intervalRatio(deck: Pick<Deck, 'cards' | 'mastered'>) {
  return deck.cards ? deck.mastered / deck.cards : 0
}

export function mastery(deck: Pick<Deck, 'cards' | 'mastered'>) {
  const ratio = intervalRatio(deck)
  return ratio === 1 ? 100 : Math.min(99, Math.round(100 * ratio))
}
