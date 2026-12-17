import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Archive, ArchiveRestore, ArrowLeft, Bookmark, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { bookmarkCard, deleteCard } from '../../data/records'
import type { Flashcard } from '../../data/model'
import { ActionMenu } from '../../shared/ui/ActionMenu'
import { Button, Dropdown, IconButton, Input } from '../../shared/ui/Controls'
import { DeckIcon } from '../../shared/ui/Deck'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Dialog } from '../../shared/ui/Overlays'
import { useCollection } from './collection'
import { artwork, countLabel, mastery, type Deck } from './decks'
import { CardEditor } from './CardEditor'
import page from '../../shared/ui/Page.module.css'
import styles from './DeckPage.module.css'

function StudyBanner({ deck, marked }: { deck: Deck; marked: number }) {
  const { study, sessions } = useCollection()
  const running = sessions.filter(s => s.deckId === deck.id && s.queue.length)
  const review = running.some(s => s.mode === 'review')
  const practice = running.some(s => s.mode === 'practice')
  const saved = running.some(s => s.mode === 'marked')
  return (
    <section className={styles.banner}>
      <div className={styles.motif} aria-hidden><span /></div>
      <p>{countLabel(deck.cards, 'card')} · {mastery(deck)}% mastered</p>
      <h2>{deck.due ? <><span>{deck.due}</span> {deck.due === 1 ? 'card' : 'cards'} due</> : 'All caught up!'}</h2>
      <div className={styles.buttons}>
        {deck.due > 0 && <Button arrow onClick={() => study('review', deck.id)}>{review ? 'Resume review' : 'Start review'}</Button>}
        <Button variant={deck.due ? 'secondary' : 'primary'} onClick={() => study('practice', deck.id)}>
          {practice ? 'Resume practice' : 'Practice all'}
        </Button>
        {(marked > 0 || saved) && <Button variant="secondary" onClick={() => study('marked', deck.id)}>
          <Bookmark size={16} />{saved ? 'Resume bookmarks' : 'Practice saved (' + marked + ')'}
        </Button>}
      </div>
    </section>
  )
}

export function DeckPage() {
  const { deckId } = useParams()
  const { decks, cards, today, edit, archive, bookmark, save } = useCollection()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All cards')
  const [editor, setEditor] = useState<Flashcard | 'new'>()
  const [deleting, setDeleting] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)
  const [removing, setRemoving] = useState<Flashcard>()
  const deck = decks.find(d => d.id === deckId)
  if (!deck) return <EmptyState title="Deck not found" description="Choose another deck from your library." scene="decks">
    <Link to="/library">Open library</Link>
  </EmptyState>
  const all = cards.filter(c => c.deckId === deck.id)
  const marked = all.filter(c => c.bookmarked).length
  const search = query.trim().toLowerCase()
  const matches = all.filter(c => (filter === 'All cards' || (filter === 'Bookmarked' ? c.bookmarked : c.due <= today))
    && [c.front, c.back].some(text => text.toLowerCase().includes(search)))
  function reset() {
    setFilter('All cards')
    setQuery('')
  }

  return (
    <div className={page.page}>
      <div className={styles.top}>
        <Link to="/library" className={page.link}><ArrowLeft size={16} />Library</Link>
        <IconButton icon={Bookmark} aria-pressed={deck.bookmarked} label="Bookmark deck" onClick={() => bookmark(deck)} />
        <ActionMenu label="Deck options" actions={[
          { label: 'Edit deck', icon: Pencil, run: () => edit(deck) },
          { label: deck.archived ? 'Restore' : 'Archive', icon: deck.archived ? ArchiveRestore : Archive, run: () => archive(deck) },
        ]} />
      </div>
      <header className={styles.heading}>
        <DeckIcon {...artwork[deck.art]} />
        <h1>{deck.name}<span>.</span></h1>
        {deck.archived ? <Button onClick={() => archive(deck)}>Restore deck</Button>
          : <Button onClick={() => setEditor('new')}><Plus size={18} />Add cards</Button>}
      </header>
      {deck.archived ? <p>This deck is archived. Restore it to study or edit cards.</p>
        : deck.cards > 0 && <StudyBanner deck={deck} marked={marked} />}
      {all.length > 0 ? (
        <section className={styles.collection}>
          <div className={styles.tools}>
            <Input label="" icon={Search} type="search" aria-label="Search cards" placeholder="Search questions and answers…"
              value={query} onChange={e => setQuery(e.target.value)} />
            <Dropdown aria-label="Filter cards" value={filter} onChange={e => setFilter(e.target.value)}>
              <option>All cards</option><option>Due today</option><option>Bookmarked</option>
            </Dropdown>
          </div>
          {matches.length ? <ul className={styles.list}>
            {matches.map((card, index) => (
              <li key={card.id}>
                <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
                <div className={styles.copy}>
                  <strong>{card.front}</strong>
                  <p>{card.back}</p>
                </div>
                {!deck.archived && <>
                  <span className={styles.due} data-due={card.due <= today}>
                    {card.due <= today ? 'Due today' : new Date(card.due + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                  <div className={styles.actions}>
                    <IconButton label="Bookmark card" aria-label={'Bookmark card ' + (index + 1)} icon={Bookmark} aria-pressed={card.bookmarked}
                      onClick={() => save(bookmarkCard(card))} />
                    <ActionMenu label={'Card options ' + (index + 1)} actions={[
                      { label: 'Edit card', icon: Pencil, run: () => setEditor(card) },
                      { label: 'Delete card', icon: Trash2, danger: true, run: () => setRemoving(card) },
                    ]} />
                  </div>
                </>}
              </li>
            ))}
          </ul> : <EmptyState scene="search" title="No matching cards" description="Try another search or clear your filters.">
            <Button variant="secondary" onClick={reset}>Clear filters</Button>
          </EmptyState>}
        </section>
      ) : !deck.archived && (
        <section className={styles.empty}>
          <EmptyState scene="decks" title="Give this deck its first card" description="Write a question and answer, or paste two columns from a spreadsheet.">
            <Button arrow onClick={() => setEditor('new')}>Create first card</Button>
          </EmptyState>
        </section>
      )}
      {editor && <CardEditor key={deck.id} card={editor === 'new' ? undefined : editor} deckId={deck.id} deckRevision={deck.revision}
        onSaved={reset} onClose={() => setEditor(undefined)} />}
      {removing && <Dialog title="Delete this card?" canDismiss={() => !deleting} onClose={() => {
        setRemoving(undefined)
        setDeleting(false)
        setDeleteFailed(false)
      }}>
        {close => <>
          <p className={styles.preview}>{removing.front}</p>
          <p>This permanently removes the card and its review schedule.</p>
          {deleteFailed && <p role="alert">Could not delete. Check the latest card and try again.</p>}
          <div className={styles.buttons}>
            <Button variant="secondary" disabled={deleting} onClick={close}>Cancel</Button>
            <Button variant="danger" disabled={deleting || deleteFailed} onClick={async () => {
              setDeleting(true)
              if (await save(deleteCard(removing), { message: 'Card deleted.' })) close()
              else { setDeleting(false); setDeleteFailed(true) }
            }}>Delete card</Button>
          </div>
        </>}
      </Dialog>}
    </div>
  )
}
