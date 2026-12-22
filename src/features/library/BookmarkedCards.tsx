import { Link } from 'react-router'
import { ArrowUpRight, Bookmark, Search } from 'lucide-react'
import type { Flashcard } from '../../data/model'
import { bookmarkCard } from '../../data/records'
import { Button, IconButton, Input } from '../../shared/ui/Controls'
import { CardContent } from '../../shared/ui/CardContent'
import { EmptyState } from '../../shared/ui/EmptyState'
import { useCollection } from '../decks/collection'
import { DeckIcon } from '../../shared/ui/Deck'
import { artwork, formatCardNumber } from '../decks/decks'
import styles from './Library.module.css'
import page from '../../shared/ui/Page.module.css'

type Props = { cards: Flashcard[]; query: string; onChange: (value: string) => void }

export function BookmarkedCards({ cards, query, onChange }: Props) {
  const { decks, cardNumbers, save } = useCollection()
  const byId = new Map(decks.map(deck => [deck.id, deck]))
  const term = query.trim().toLowerCase()
  const results = cards.filter(c => [c.front, c.back, byId.get(c.deckId)?.name].some(s => s?.toLowerCase().includes(term)))
  if (!cards.length) return <div className={styles.empty}><EmptyState scene="cards" title="No bookmarked cards"
    description="Bookmark cards in a deck or while studying. Restore archived decks to see their cards here.">
    <Link to="/library" className={page.link}>Browse all decks</Link>
  </EmptyState></div>
  return <>
    <Input label="" type="search" icon={Search} aria-label="Search bookmarked cards"
      placeholder="Search cards and decks…" value={query} onChange={e => onChange(e.target.value)} />
    {results.length ? <ul className={styles.marks} data-page-group>
      {results.map(card => {
        const deck = byId.get(card.deckId)!
        const title = deck.name + ' · ' + formatCardNumber(cardNumbers.get(card.id)!)
        const id = 'mark-' + card.id
        return <li key={card.id}>
          <Link className={page.link} id={id} to={'/deck/' + card.deckId + '?card=' + encodeURIComponent(card.id)}
            state={{ origin: '/library/bookmarks', returnId: id }}>
            <DeckIcon {...artwork[deck.art]} /><span>{title}</span><ArrowUpRight size={16} aria-hidden />
          </Link>
          <IconButton label="Remove bookmark" aria-label={'Remove bookmark from ' + title} icon={Bookmark}
            aria-pressed onClick={() => save(bookmarkCard(card), { message: 'Card bookmark removed.' }, 'unmark')} />
          <CardContent text={card.front} markdown={card.markdown} cardId={card.id} />
        </li>
      })}
    </ul> : <EmptyState scene="search" title="No matching cards" description="Try another question, answer or deck name.">
      <Button variant="secondary" onClick={() => onChange('')}>Clear search</Button>
    </EmptyState>}
  </>
}
