import type { Cue } from '../../shared/sound/tones'
import { createContext, useContext } from 'react'
import type { readCollection } from '../../data/database'
import type { Folder } from '../../data/model'
import type { Notice } from '../../shared/ui/Toast'
import type { Deck } from './decks'

export type Collection = Awaited<ReturnType<typeof readCollection>> & {
  addFolder: (folder: Folder) => Promise<boolean>
  create: (folder?: string, bookmarked?: boolean) => void
  inspect: (deck: Deck) => void
  edit: (deck: Deck) => void
  bookmark: (deck: Deck) => void
  archive: (deck: Deck) => void
  notify: (notice: Notice) => void
  save: (write: Promise<unknown>, notice?: Notice, cue?: Cue) => Promise<boolean>
}

export const CollectionContext = createContext<Collection | null>(null)

export function useCollection() {
  const collection = useContext(CollectionContext)
  if (!collection) throw new Error('Missing collection provider')
  return collection
}
