import { useLocation } from 'react-router'
import { Archive, Bookmark, FolderInput, Pencil } from 'lucide-react'
import { ActionMenu } from '../../shared/ui/ActionMenu'
import { Button, IconButton } from '../../shared/ui/Controls'
import { DeckLink, type LayoutMode } from '../../shared/ui/Deck'
import { Progress } from '../../shared/ui/Progress'
import { useCollection } from './collection'
import { artwork, countLabel, mastery, type Deck } from './decks'
import styles from './DeckGallery.module.css'

type Props = { decks: Deck[]; layout?: LayoutMode; stagger?: boolean }

export function DeckGallery({ decks, layout = 'grid', stagger }: Props) {
  const { pathname } = useLocation()
  const { edit, archive, bookmark, move } = useCollection()
  return (
    <ul className={styles.gallery} data-layout={layout} data-page-group={stagger || undefined}>
      {decks.map(deck => (
        <li key={deck.id} className={styles.item}>
          <DeckLink {...artwork[deck.art]} deckId={deck.id} className={styles.card}
            id={'deck-' + deck.id} to={'/deck/' + deck.id} state={{ origin: pathname, returnId: 'deck-' + deck.id }}>
            <span className={styles.details}>
              <strong>{deck.name}</strong>
              <span className={styles.count}>
                {countLabel(deck.cards, 'card')}
                {!deck.archived && deck.due > 0 && <span>{deck.due} due</span>}
                {!deck.cards ? <span>Empty</span> : deck.lastStudied === null && !deck.mastered && <span className={styles.fresh}>New</span>}
              </span>
            </span>
            {deck.cards > 0 && (deck.lastStudied !== null || deck.mastered > 0) && <div className={styles.meter}>
              <div aria-hidden><Progress variant="thin" label="Interval progress" value={mastery(deck)} /></div>
              <span>{mastery(deck)}% · 7d+ interval</span>
            </div>}
          </DeckLink>
          <div className={styles.actions}>
            {deck.archived ? <Button size="small" variant="secondary" onClick={() => archive(deck)}>Restore</Button> :
              <IconButton icon={Bookmark} label="Bookmark" aria-label={'Bookmark ' + deck.name} aria-pressed={deck.bookmarked}
              onClick={() => bookmark(deck)} />}
            <ActionMenu label={'Actions for ' + deck.name} actions={[
              { label: 'Edit deck', icon: Pencil, run: () => edit(deck) },
              { label: 'Move to…', icon: FolderInput, run: () => move(deck) },
              ...(deck.archived ? [] : [{ label: 'Archive', icon: Archive, run: () => archive(deck) }]),
            ]} />
          </div>
        </li>
      ))}
    </ul>
  )
}
