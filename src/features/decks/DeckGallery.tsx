import { Archive, ArchiveRestore, Bookmark, Pencil } from 'lucide-react'
import { ActionMenu } from '../../shared/ui/ActionMenu'
import { IconButton } from '../../shared/ui/Controls'
import { DeckCard, type LayoutMode } from '../../shared/ui/Deck'
import { Progress } from '../../shared/ui/Progress'
import { useCollection } from './collection'
import { artwork, countLabel, mastery, type Deck } from './decks'
import styles from './DeckGallery.module.css'

type Props = { decks: Deck[]; layout?: LayoutMode; stagger?: boolean }

export function DeckGallery({ decks, layout = 'grid', stagger }: Props) {
  const { inspect, edit, archive, bookmark } = useCollection()
  return (
    <ul className={styles.gallery} data-layout={layout} data-page-group={stagger || undefined}>
      {decks.map(deck => (
        <li key={deck.id} className={styles.item}>
          <DeckCard {...artwork[deck.art]} deckId={deck.id} aria-haspopup={undefined} className={styles.card} onClick={() => inspect(deck)}>
            <span className={styles.details}>
              <strong>{deck.name}</strong>
              <span className={styles.count}>
                {countLabel(deck.cards, 'card')}
                {!deck.archived && deck.due > 0 && <span>{deck.due} due</span>}
                {!deck.cards && <span>Empty</span>}
              </span>
            </span>
            <div className={styles.meter}>
              <Progress variant="thin" label={deck.name + ' mastery'} value={mastery(deck)} />
              <span>{mastery(deck)}% mastered</span>
            </div>
          </DeckCard>
          <div className={styles.actions}>
            <IconButton icon={Bookmark} label="Bookmark" aria-label={'Bookmark ' + deck.name} aria-pressed={deck.bookmarked}
              onClick={() => bookmark(deck)} />
            <ActionMenu label={'Actions for ' + deck.name} actions={[
              { label: 'Edit deck', icon: Pencil, run: () => edit(deck) },
              { label: deck.archived ? 'Restore' : 'Archive', icon: deck.archived ? ArchiveRestore : Archive,
                run: () => archive(deck) },
            ]} />
          </div>
        </li>
      ))}
    </ul>
  )
}
