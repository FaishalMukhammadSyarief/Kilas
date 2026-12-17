import { useState } from 'react'
import { Archive, Bookmark, Copy, Layers, Pencil, RotateCcw, Search, Trash2, X } from 'lucide-react'
import { CollectionRow, CountBadge, FilterChip, type Status } from '../../shared/ui/Collection'
import { Button, Choice, Dropdown, IconButton, Input } from '../../shared/ui/Controls'
import { Card, Cluster } from '../../shared/ui/Layout'
import { Dialog } from '../../shared/ui/Overlays'
import type { Notice } from '../../shared/ui/Toast'
import styles from './Previews.module.css'

type Item = { id: number; title: string; detail: string; status: Status; saved: boolean; removed?: boolean; deck?: boolean }

const samples: Item[] = [
  { id: 1, title: 'What does a capacitor store?', detail: 'Energy in an electric field.', status: 'Mastered', saved: false },
  { id: 2, title: 'What is the unit of resistance?', detail: 'The ohm (Ω).', status: 'Learning', saved: true },
  { id: 3, title: 'How do you calculate power?', detail: 'Voltage × current, or P = VI.', status: 'New', saved: false },
  { id: 4, title: 'What is Ohm’s law?', detail: 'Voltage equals current times resistance, V = IR.', status: 'Due today', saved: false },
  { id: 5, title: 'Electric circuits', detail: '48 cards · Physics', status: 'Learning', saved: true, deck: true },
  { id: 6, title: 'Botany', detail: '32 cards · Biology', status: 'Due today', saved: false, deck: true },
  { id: 7, title: 'Ocean currents', detail: '24 cards · Geography', status: 'New', saved: false, deck: true },
]

type Props = { notify: (notice: Notice) => void }

export function CollectionLab({ notify }: Props) {
  const [items, setItems] = useState(samples)
  const [view, setView] = useState('Cards')
  const [query, setQuery] = useState('current')
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState<number[]>([2])
  const [edit, setEdit] = useState<Item>()
  const list = items.filter(item => {
    if (item.removed) return false
    if (view === 'Search') return (item.title + ' ' + item.detail).toLowerCase().includes(query.trim().toLowerCase())
    return !!item.deck === (view === 'Decks')
  })
  const visible = list.filter(item => filter === 'All' || (filter === 'Bookmarked' ? item.saved : item.status === filter))
  const visibleIds = new Set(visible.map(item => item.id))
  const allSelected = visible.length > 0 && selected.length === visible.length

  function bookmark(ids: number[], saved: boolean) {
    setItems(items.map(item => ids.includes(item.id) ? { ...item, saved } : item))
    if (!saved && filter === 'Bookmarked') setSelected(selected.filter(id => !ids.includes(id)))
  }

  function remove(ids: number[], archive = false) {
    function setRemoved(removed: boolean) {
      setItems(current => current.map(item => ids.includes(item.id) ? { ...item, removed } : item))
    }
    setRemoved(true)
    setSelected(selected.filter(id => !ids.includes(id)))
    notify({
      tone: archive ? 'archive' : 'success',
      message: (ids.length === 1 ? 'Item' : ids.length + ' items') + (archive ? ' archived.' : ' deleted.'),
      undo: () => setRemoved(false),
    })
  }

  function reset() {
    setItems(samples)
    setSelected([])
    setQuery('current')
    setFilter('All')
    notify({ message: 'Sample collection restored.' })
  }

  return (
    <Card className={styles.wide}>
      <div className={styles.heading}>
        <h2>Collection rows</h2>
        <Cluster>
          <IconButton label="Reset samples" icon={RotateCcw} onClick={reset} />
          <Dropdown aria-label="Collection type" value={view} onChange={event => {
            setView(event.target.value)
            setFilter('All')
            setSelected([])
          }}>
            <option>Cards</option><option>Decks</option><option>Search</option>
          </Dropdown>
        </Cluster>
      </div>
      {view === 'Search' && <Input type="search" label="Search collection" icon={Search} value={query}
        onChange={event => { setQuery(event.target.value); setSelected([]) }} />}
      <div className={styles.filters} role="group" aria-label="Filter chips">
        {['All', 'Bookmarked', 'Learning', 'Due today'].map(name => (
          <FilterChip key={name} active={filter === name} onClick={() => { setSelected([]); setFilter(name) }}>{name}</FilterChip>
        ))}
      </div>
      <div className={styles.bulk} data-active={!!selected.length}>
        <Choice type="checkbox" aria-label="Select all visible" label={selected.length ? selected.length + ' selected' : 'Select all'}
          checked={allSelected} disabled={!visible.length}
          ref={node => { if (node) node.indeterminate = !!selected.length && !allSelected }}
          onChange={() => setSelected(allSelected ? [] : visible.map(item => item.id))} />
        {selected.length ? (
          <div className={styles.tools}>
            <IconButton label="Bookmark selected" icon={Bookmark} onClick={() => {
              bookmark(selected, true)
              notify({ message: 'Selection bookmarked.' })
              setSelected([])
            }} />
            <IconButton label="Archive selected" icon={Archive} onClick={() => remove(selected, true)} />
            <IconButton label="Delete selected" icon={Trash2} onClick={() => remove(selected)} />
            <IconButton label="Clear selection" icon={X} onClick={() => setSelected([])} />
          </div>
        ) : <span role="status">Showing <CountBadge count={visible.length} /></span>}
      </div>
      <ul className={styles.list}>
        {items.map(item => (
          <CollectionRow key={item.id} visible={visibleIds.has(item.id)} title={item.title} subtitle={item.detail} status={item.status}
            artwork={item.deck && <Layers size={20} aria-hidden />}
            selected={selected.includes(item.id)} bookmarked={item.saved}
            onSelect={() => setSelected(selected.includes(item.id) ? selected.filter(id => id !== item.id) : [...selected, item.id])}
            onBookmark={() => bookmark([item.id], !item.saved)}
            actions={[
              { label: 'Rename', icon: Pencil, run: () => setEdit(item) },
              { label: 'Duplicate', icon: Copy, run: () => {
                setItems([...items, { ...item, id: Date.now(), title: item.title + ' (copy)' }])
                notify({ message: 'Copy added.' })
              } },
              { label: 'Archive', icon: Archive, run: () => remove([item.id], true) },
              { label: 'Delete', icon: Trash2, danger: true, run: () => remove([item.id]) },
            ]} />
        ))}
      </ul>
      {!visible.length && <p className={styles.muted}>No matching items. Change the filter or reset the samples.</p>}
      {edit && <Dialog title="Rename item" onClose={() => setEdit(undefined)}>
        {close => (
          <form className={styles.form} onSubmit={event => {
            event.preventDefault()
            if (!edit.title.trim()) return
            setItems(items.map(item => item.id === edit.id ? { ...edit, title: edit.title.trim() } : item))
            close()
          }}>
            <Input required label="Title" maxLength={120} value={edit.title} onChange={event => setEdit({ ...edit, title: event.target.value })} />
            <Button type="submit" disabled={!edit.title.trim()}>Save changes</Button>
          </form>
        )}
      </Dialog>}
    </Card>
  )
}
