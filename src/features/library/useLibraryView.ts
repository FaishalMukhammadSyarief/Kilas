import { useEntryView } from '../../shared/ui/useEntryView'
import type { LayoutMode } from '../../shared/ui/Deck'
import type { filters, orders } from './results'

type View = {
  layout: LayoutMode
  sort: keyof typeof orders
  filter: keyof typeof filters
  query: string
  cards: boolean
  cardQuery: string
}

// Keep search terms local to this tab. Typing must not create routes or reset scroll.
const entries = new Map<string, View>()
let preferredLayout: LayoutMode = 'grid'

export function useLibraryView(key: string, showCards: boolean) {
  const [view, patch] = useEntryView<View>(entries, key, {
    layout: preferredLayout, sort: 'Newest first', filter: 'All decks', query: '', cardQuery: '', cards: showCards,
  })
  function update(change: Partial<View>) {
    if (change.layout) preferredLayout = change.layout
    patch(change)
  }
  return [view, update] as const
}
