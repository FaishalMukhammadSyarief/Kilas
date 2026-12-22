import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { Archive, ArchiveRestore, ArrowLeft, Bookmark, Clock3, FolderInput, Layers, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { StudyPanel } from '../study/StudyPanel'
import { dueNow } from '../../engine/schedule'
import { bookmarkCard, deleteCard } from '../../data/records'
import type { Flashcard } from '../../data/model'
import { CardContent } from '../../shared/ui/CardContent'
import { ActionMenu } from '../../shared/ui/ActionMenu'
import { Button, Choice, IconButton, Input } from '../../shared/ui/Controls'
import { useEntryView } from '../../shared/ui/useEntryView'
import { useSegmentMotion } from '../../shared/ui/useSegmentMotion'
import { DeckIcon, Segments } from '../../shared/ui/Deck'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Dialog } from '../../shared/ui/Overlays'
import { useCollection } from './collection'
import { artwork, countLabel, formatCardNumber, type Deck } from './decks'
import page from '../../shared/ui/Page.module.css'
import styles from './DeckPage.module.css'

function StudyBanner({ deck }: { deck: Deck }) {
  const { sessions } = useCollection()
  const paused = sessions.find(s => s.deckId === deck.id && s.queue.length)
  return <StudyPanel deck={deck} session={paused} />
}

function CardExcerpt({ card }: { card: Flashcard }) {
  const [expanded, setExpanded] = useState(false)
  const long = [card.front, card.back].some(text => text.length > 260 || text.split('\n').length > 6)
  function side(text: string) {
    if (!long || expanded) return <CardContent text={text} markdown={card.markdown} cardId={card.id} />
    const preview = text.split('\n').slice(0, 5).join('\n').slice(0, 240)
    return <CardContent text={preview.length < text.length ? preview + '…' : preview} markdown={card.markdown} cardId={card.id} />
  }
  return <div className={styles.copy}>
    {side(card.front)}
    {side(card.back)}
    {long && <Button size="small" variant="secondary" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Collapse' : 'Expand'}
    </Button>}
  </div>
}

const batchSize = 60

const filters = [
  { label: 'All cards', icon: Layers },
  { label: 'Due now', icon: Clock3 },
  { label: 'Bookmarked', icon: Bookmark },
] as const
type View = { query: string; filter: typeof filters[number]['label']; extra: number }
const entries = new Map<string, View>()
const initial: View = { query: '', filter: 'All cards', extra: 0 }

export function DeckPage() {
  const { key } = useLocation()
  return <DeckDetail key={key} entry={key} />
}

function DeckDetail({ entry }: { entry: string }) {
  const { deckId } = useParams()
  const { decks, cards, cardNumbers, today, now, edit, archive, bookmark, save, folders, move } = useCollection()
  const { state, search: params } = useLocation()
  const target = new URLSearchParams(params).get('card')
  const [{ query, filter, extra }, update] = useEntryView(entries, entry, initial)
  const results = useSegmentMotion(filters.findIndex(item => item.label === filter), 'rows')
  const origin = state?.origin
  const folder = folders.find(f => origin === '/library/folders/' + f.id)
  const backLabel = folder?.name ?? (origin === '/today' ? 'Today' : origin === '/library/archive' ? 'Archive'
    : origin === '/library/bookmarks' ? 'Bookmarks' : 'Library')
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)
  const [removing, setRemoving] = useState<Flashcard>()
  const deck = decks.find(d => d.id === deckId)
  if (!deck) return <EmptyState title="Deck not found" description="Choose another deck from your library." scene="decks">
    <Link to="/library">Open library</Link>
  </EmptyState>
  const all = cards.filter(c => c.deckId === deck.id)
  const search = query.trim().toLowerCase()
  const matches = all.filter(c => (filter === 'All cards' || (filter === 'Bookmarked' ? c.bookmarked : dueNow(c, today, now)))
    && [c.front, c.back].some(text => text.toLowerCase().includes(search)))
  // Direct bookmark links should mount the target even far down a large deck.
  const anchor = target ? matches.findIndex(card => card.id === target) : -1
  const limit = Math.max(batchSize, anchor + 1) + extra
  function write(card?: Flashcard) {
    navigate('/write/' + deckId + (card ? '/' + card.id : ''), {
      state: { fromDeck: true, returnId: card ? 'card-' + card.id : 'add-cards' },
    })
  }

  return (
    <div className={page.page}>
      <div className={styles.top}>
        <Link to={origin ?? '/library'} className={page.link} onClick={event => {
          if (!origin || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
          event.preventDefault()
          navigate(-1)
        }}><ArrowLeft size={16} />{backLabel}</Link>
        <IconButton icon={Bookmark} aria-pressed={deck.bookmarked} label="Bookmark deck" onClick={() => bookmark(deck)} />
        <ActionMenu label="Deck options" actions={[
          { label: 'Edit deck', icon: Pencil, run: () => edit(deck) },
          { label: 'Move to…', icon: FolderInput, run: () => move(deck) },
          { label: deck.archived ? 'Restore' : 'Archive', icon: deck.archived ? ArchiveRestore : Archive, run: () => archive(deck) },
        ]} />
      </div>
      <header className={styles.heading}>
        <DeckIcon {...artwork[deck.art]} deckId={deck.id} />
        <h1 tabIndex={-1}>{deck.name}<span>.</span></h1>
        {deck.archived ? <Button onClick={() => archive(deck)}>Restore deck</Button>
          : deck.cards > 0 && <Button variant="secondary" size="large" id="add-cards" onClick={() => write()}><Plus size={18} />Add cards</Button>}
      </header>
      {deck.archived ? <p>This deck is archived. Restore it to study or edit cards.</p>
        : deck.cards > 0 && <StudyBanner deck={deck} />}
      {all.length > 0 ? (
        <section className={styles.collection}>
          <div className={styles.tools}>
            <Input label="" icon={Search} type="search" aria-label="Search cards" placeholder="Search cards…"
              value={query} onChange={e => update({ extra: 0, query: e.target.value })} />
            <Segments prominent label="Filter cards" className={styles.filters}>
              {filters.map(({ label, icon }) => (
                <Choice key={label} type="radio" name="cardFilter" label={label} icon={icon}
                  checked={filter === label} onChange={() => update({ filter: label, extra: 0 })} />
              ))}
            </Segments>
          </div>
          <div ref={results}>
            <span className={styles.count} role="status">{countLabel(matches.length, 'card')}</span>
            {matches.length ? <ul className={styles.list}>
              {matches.slice(0, limit).map(card => {
                const number = cardNumbers.get(card.id)!
                return (
                  <li key={card.id} id={'card-' + card.id} tabIndex={-1}>
                    <span className={styles.number}>{formatCardNumber(number)}</span>
                    <CardExcerpt card={card} />
                    {!deck.archived && <>
                      <span className={styles.due} data-due={dueNow(card, today, now)}>
                        {dueNow(card, today, now) ? 'Due now' : card.fsrs && new Date(card.fsrs.due).toDateString() === new Date(now).toDateString()
                          ? new Date(card.fsrs.due).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date(card.due + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                      <div className={styles.actions}>
                        <IconButton label="Bookmark card" aria-label={'Bookmark card ' + number} icon={Bookmark} aria-pressed={card.bookmarked}
                          onClick={() => save(bookmarkCard(card), undefined, card.bookmarked ? 'unmark' : 'bookmark')} />
                        <ActionMenu label={'Card options ' + number} actions={[
                          { label: 'Edit card', icon: Pencil, run: () => write(card) },
                          { label: 'Delete card', icon: Trash2, danger: true, run: () => setRemoving(card) },
                        ]} />
                      </div>
                    </>}
                  </li>
                )
              })}
            </ul> : <EmptyState scene="search" title="No matching cards" description="Try another search or clear your filters.">
              <Button variant="secondary" onClick={() => update(initial)}>Clear filters</Button>
            </EmptyState>}
          </div>
          {matches.length > limit && <Button variant="secondary" onClick={() => update({ extra: extra + batchSize })}>
            Show more · {limit} of {matches.length}
          </Button>}
        </section>
      ) : !deck.archived && (
        <section className={styles.empty}>
          <EmptyState scene="decks" title="Give this deck its first card" description="Write a question and answer, or paste two columns from a spreadsheet.">
            <Button arrow id="add-cards" onClick={() => write()}>Create first card</Button>
          </EmptyState>
        </section>
      )}
      {removing && <Dialog title="Delete this card?" canDismiss={() => !deleting} onClose={() => {
        setRemoving(undefined)
        setDeleting(false)
        setDeleteFailed(false)
      }}>
        {close => <>
          <div className={styles.preview}><CardContent text={removing.front} markdown={removing.markdown} cardId={removing.id}/></div>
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
