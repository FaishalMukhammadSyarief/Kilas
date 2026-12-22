import { useSegmentMotion } from '../../shared/ui/useSegmentMotion'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import { ArrowDownWideNarrow, Folder, Layers, Library as LibraryIcon, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { Button, Choice, Dropdown, Input } from '../../shared/ui/Controls'
import { LayoutSwitch, Segments } from '../../shared/ui/Deck'
import { EmptyState } from '../../shared/ui/EmptyState'
import { DeckGallery } from '../decks/DeckGallery'
import { useCollection } from '../decks/collection'
import { countLabel } from '../decks/decks'
import { filters, orders, type Section } from './results'
import { useLibraryView } from './useLibraryView'
import { BookmarkedCards } from './BookmarkedCards'
import { FolderActions, MoveExisting } from './FolderActions'
import { folderColors } from './folderColors'
import page from '../../shared/ui/Page.module.css'
import styles from './Library.module.css'

export function Library({ section = 'all' }: { section?: Section }) {
  const { key } = useLocation()
  return <div className={page.page}><CollectionView key={key} entry={key} section={section} /></div>
}

function CollectionView({ entry, section }: { entry: string; section: Section }) {
  const { id } = useParams()
  const { decks, folders, cards, create } = useCollection()
  const folder = folders.find(f => f.id === id)
  const bookmarks = section === 'bookmarks'
  const title = folder?.name ?? (section === 'archive' ? 'Archive' : section === 'bookmarks' ? 'Bookmarks' : 'Library')
  const scope = decks.filter(deck => {
    if (section === 'archive') return deck.archived
    if (deck.archived) return false
    if (section === 'bookmarks') return deck.bookmarked
    return !folder || deck.folder === folder.id
  })
  const active = new Set(decks.filter(d => !d.archived).map(d => d.id))
  const marked = bookmarks ? cards.filter(card => card.bookmarked && active.has(card.deckId)) : []
  const [view, update] = useLibraryView(entry, bookmarks && !scope.length && !!marked.length)
  const { query, sort, layout, filter, cards: showCards, cardQuery } = view
  const resultsRef = useSegmentMotion(Number(showCards), layout, filter)
  if (section === 'folder' && !folder) return <Navigate to="/library" replace />
  const term = query.trim().toLowerCase()
  const results = scope.filter(deck => deck.name.toLowerCase().includes(term) && filters[filter](deck))
  if (orders[sort]) results.sort(orders[sort])
  const total = results.reduce((sum, deck) => sum + deck.cards, 0)
  const archive = section === 'archive'
  function reset() {
    update({ query: '', filter: 'All decks' })
  }
  function add() {
    create(id)
  }

  return (
    <>
      <header className={page.heading}>
        <div className={styles.identity}>
          <h1 tabIndex={-1}>{folder && <Folder color={folderColors[folder.color]} aria-hidden />}{title}<span>.</span></h1>
          {!bookmarks && <p aria-live="polite">{countLabel(results.length, 'deck')} · {countLabel(total, 'card')}
            {folder && results.length > 0 && <> · {results.reduce((sum, deck) => sum + deck.due, 0)} due</>}</p>}
        </div>
        <div className={styles.commands}>
          {!archive && !bookmarks && scope.length > 0 && <Button onClick={add}><Plus size={18} aria-hidden />New deck</Button>}
          {folder && <FolderActions folder={folder} />}
        </div>
      </header>
      {bookmarks && <Segments label="Bookmark type" prominent className={styles.bookmarkSwitch}>
        <Choice type="radio" name="bookmarkType" label={'Decks (' + scope.length + ')'} icon={LibraryIcon}
          checked={!showCards} onChange={() => update({ cards: false })} />
        <Choice type="radio" name="bookmarkType" label={'Cards (' + marked.length + ')'} icon={Layers}
          checked={showCards} onChange={() => update({ cards: true })} />
      </Segments>}
      <div ref={resultsRef} data-page-group className={styles.results}>
        {showCards ? <BookmarkedCards cards={marked} query={cardQuery} onChange={value => update({ cardQuery: value })} /> : <>
          {scope.length > 0 && (
            <div className={styles.tools}>
              <Input label="" aria-label="Search decks" type="search" icon={Search} placeholder="Search decks…"
                value={query} onChange={event => update({ query: event.target.value })} />
              <Dropdown aria-label="Filter decks" icon={SlidersHorizontal} value={filter}
                onChange={value => update({ filter: value as keyof typeof filters })}
                options={Object.keys(filters).filter(key => !(archive && key === 'Due now'))} />
              <Dropdown aria-label="Sort decks" icon={ArrowDownWideNarrow} value={sort}
                onChange={value => update({ sort: value as keyof typeof orders })}
                options={Object.keys(orders)} />
              <LayoutSwitch compact value={layout} onChange={layout => update({ layout })} />
            </div>
          )}
          {results.length > 0 ? <DeckGallery decks={results} layout={layout} stagger /> : (
            <div className={styles.empty}>
              {scope.length > 0 ? (
                <EmptyState scene="search" title="No matching decks" description="Try another name or clear your search and filters.">
                  <Button variant="secondary" onClick={reset}>Clear filters</Button>
                </EmptyState>
              ) : archive || section === 'bookmarks' ? (
                <EmptyState scene="decks" title={archive ? 'Archive is empty' : 'No bookmarked decks'}
                  description={archive ? 'Archived decks will appear here.' : 'Save a deck from Library. Individual bookmarks appear under Cards.'}>
                  <Link className={page.link} to="/library">Browse all decks</Link>
                </EmptyState>
              ) : (
                <EmptyState scene="decks" title={id ? 'This folder is empty' : 'Create your first deck'}
                  description={id ? 'Create a deck here or bring one from your library.' : 'Group cards by topic in your library.'}>
                  <div className={styles.create}>
                    <Button arrow onClick={add}>Create deck</Button>
                    {folder && <MoveExisting folder={folder} />}
                  </div>
                </EmptyState>
              )}
            </div>
          )}
        </>}
      </div>
    </>
  )
}
