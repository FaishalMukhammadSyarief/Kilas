import type { ReactNode } from 'react'
import { Bookmark, Check } from 'lucide-react'
import { Choice, IconButton } from './Controls'
import { ActionMenu, type Action } from './ActionMenu'
import styles from './Collection.module.css'

export type Status = 'New' | 'Learning' | 'Mastered' | 'Due today'

export function Badge({ status }: { status: Status }) {
  return <span className={styles.badge} data-status={status}>{status}</span>
}

export function CountBadge({ count }: { count: number }) {
  return <span className={styles.count}>{count}</span>
}

export function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={styles.chip} aria-pressed={active} onClick={onClick}>
      <span aria-hidden><Check size={15} strokeWidth={3} /></span>
      <span>{children}</span>
    </button>
  )
}

type RowProps = {
  visible?: boolean
  title: string
  subtitle: string
  status: Status
  artwork?: ReactNode
  selected: boolean
  bookmarked: boolean
  onSelect: () => void
  onBookmark: () => void
  actions: Action[]
}

export function CollectionRow({ visible = true, title, subtitle, status, artwork, selected, bookmarked, onSelect, onBookmark, actions }: RowProps) {
  return (
    <li className={styles.slot} hidden={!visible} inert={!visible}>
      <div className={styles.clip}>
        <div className={styles.row} data-selected={selected}>
          <Choice type="checkbox" label="" aria-label={'Select ' + title} checked={selected} onChange={onSelect} />
          {artwork}
          <button type="button" className={styles.item} aria-pressed={selected} onClick={onSelect}>
            <strong>{title}</strong>
            <span>{subtitle}</span>
          </button>
          <Badge status={status} />
          <IconButton icon={Bookmark} label="Bookmark" aria-label={'Bookmark ' + title} aria-pressed={bookmarked} onClick={onBookmark} />
          <ActionMenu label={'Actions for ' + title} actions={actions} />
        </div>
      </div>
    </li>
  )
}
