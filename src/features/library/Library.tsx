import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { ArrowDownWideNarrow, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { Button, Dropdown, Input } from '../../shared/ui/Controls'
import { LayoutSwitch, type LayoutMode } from '../../shared/ui/Deck'
import { EmptyState } from '../../shared/ui/EmptyState'
import { DeckGallery } from '../decks/DeckGallery'
import { useCollection } from '../decks/collection'
import { countLabel, type Deck } from '../decks/decks'
import { filters, orders, type Section } from './results'
import page from '../../shared/ui/Page.module.css'
import styles from './Library.module.css'

export function Library({ section = 'all' }: { section?: Section }) {
  const [layout, setLayout] = useState<LayoutMode>('grid')
  const [sort, setSort] = useState<keyof typeof orders>('Newest first')
  const { id } = useParams()
  const { decks, folders } = useCollection()
  const folder = folders.find(f => f.id === id)
  if (section === 'folder' && !folder) return <Navigate to="/library" replace />
  const title = folder?.name ?? (section === 'archive' ? 'Archive' : section === 'bookmarks' ? 'Bookmarks' : 'Library')
  const scope = decks.filter(deck => {
    if (section === 'archive') return deck.archived
    if (deck.archived) return false
    if (section === 'bookmarks') return deck.bookmarked
    return !folder || deck.folder === folder.id
  })
  return (
    <div className={page.page}>
      <CollectionView key={id ?? section} {...{ scope, section, title, layout, setLayout, sort, setSort }} />
    </div>
  )
}

type ViewProps = {
  scope: Deck[]
  title: string
  section: Section
  layout: LayoutMode
  setLayout: (layout: LayoutMode) => void
  sort: keyof typeof orders
  setSort: (sort: keyof typeof orders) => void
}

function CollectionView({ scope, title, section, layout, setLayout, sort, setSort }: ViewProps) {
  const { id } = useParams()
  const { create } = useCollection()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<keyof typeof filters>('All decks')
  const term = query.trim().toLowerCase()
  const results = scope.filter(deck => deck.name.toLowerCase().includes(term) && filters[filter](deck))
  if (orders[sort]) results.sort(orders[sort])
  const total = results.reduce((sum, deck) => sum + deck.cards, 0)
  const archive = section === 'archive'
  function reset() {
    setQuery('')
    setFilter('All decks')
  }
  function add() {
    create(id, section === 'bookmarks')
  }

  return (
    <>
      <header className={page.heading}>
        <div>
          <h1>{title}<span>.</span></h1>
          <p aria-live="polite">{countLabel(results.length, 'deck')} · {countLabel(total, 'card')}</p>
        </div>
        {!archive && <Button onClick={add}><Plus size={18} aria-hidden />New deck</Button>}
      </header>
      {scope.length > 0 && (
        <div className={styles.tools}>
          <Input label="" aria-label="Search decks" type="search" icon={Search} placeholder="Search decks…"
            value={query} onChange={event => setQuery(event.target.value)} />
          <Dropdown aria-label="Filter decks" icon={SlidersHorizontal} value={filter}
            onChange={event => setFilter(event.target.value as keyof typeof filters)}>
            {Object.keys(filters).filter(key => !(archive && key === 'Due today')).map(key => <option key={key}>{key}</option>)}
          </Dropdown>
          <Dropdown aria-label="Sort decks" icon={ArrowDownWideNarrow} value={sort}
            onChange={event => setSort(event.target.value as keyof typeof orders)}>
            {Object.keys(orders).map(key => <option key={key}>{key}</option>)}
          </Dropdown>
          <LayoutSwitch compact value={layout} onChange={setLayout} />
        </div>
      )}
      {results.length > 0 ? <DeckGallery decks={results} layout={layout} /> : (
        <div className={styles.empty}>
          {scope.length > 0 ? (
            <EmptyState scene="search" title="No matching decks" description="Try another name or clear your search and filters.">
              <Button variant="secondary" onClick={reset}>Clear filters</Button>
            </EmptyState>
          ) : archive || section === 'bookmarks' ? (
            <EmptyState scene="decks" title={archive ? 'Archive is empty' : 'No bookmarks yet'}
              description={archive ? 'Archived decks will appear here.' : 'Bookmark a deck to keep it close at hand.'}>
              <Link className={page.link} to="/library">Browse all decks</Link>
            </EmptyState>
          ) : (
            <EmptyState scene="decks" title={id ? 'This folder is empty' : 'Create your first deck'}
              description={id ? 'Add a deck here or move one using Edit deck.' : 'Group cards by topic in your library.'}>
              <Button arrow onClick={add}>Create deck</Button>
            </EmptyState>
          )}
        </div>
      )}
    </>
  )
}
