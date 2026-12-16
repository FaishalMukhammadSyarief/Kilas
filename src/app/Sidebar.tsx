import { useState } from 'react'
import { NavLink, useMatch } from 'react-router'
import {
  Archive, ChevronDown, ChevronsLeft, FlaskConical, House, Layers, Star,
  Library, Settings, type LucideIcon,
} from 'lucide-react'
import { IconButton } from '../shared/ui/Controls'
import { Tooltip } from '../shared/ui/Overlays'
import { LibraryFolders, type FolderPreview } from './LibraryFolders'
import styles from './App.module.css'

type SidebarProps = {
  folderPreview?: FolderPreview
  docked?: boolean
  onToggle?: () => void
  onNavigate?: () => void
}

export function Sidebar({ docked = false, onToggle, onNavigate, folderPreview }: SidebarProps) {
  const inLibrary = !!useMatch('/library/*')
  const [open, setOpen] = useState(inLibrary)

  const showSections = open && !docked

  function link(to: string, label: string, Icon: LucideIcon) {
    return (
      <Tooltip text={docked ? label : ''}>
        <NavLink className={styles.link} to={to} onClick={onNavigate} aria-label={label}>
          <Icon size={20} strokeWidth={1.8} aria-hidden />
          <span className={styles.label}>{label}</span>
        </NavLink>
      </Tooltip>
    )
  }

  return (
    <nav className={styles.nav} aria-label="Workspace">
      {onToggle && (
        <div className={styles.navHeading}>
          <IconButton
            icon={ChevronsLeft}
            aria-expanded={!docked}
            label={docked ? 'Expand sidebar' : 'Dock sidebar'}
            onClick={onToggle}
          />
          <span className={styles.label} aria-hidden={docked}>Workspace</span>
        </div>
      )}
      {link('/today', 'Today', House)}
      <div className={styles.library}>
        {link('/library', 'Library', Library)}
        <button
          className={styles.label}
          inert={docked}
          aria-label="Library sections"
          aria-expanded={showSections}
          onClick={() => setOpen(!open)}
        >
          <ChevronDown size={16} aria-hidden />
        </button>
      </div>
      <div className={styles.submenu} inert={!showSections}>
        <div className={styles.submenuClip}>
          <div className={styles.children}>
            <NavLink to="/library" end onClick={onNavigate}>
              <Layers size={16} color="var(--color-accent)" aria-hidden /> All decks
            </NavLink>
            <NavLink to="/library/bookmarks" onClick={onNavigate}>
              <Star size={16} color="var(--color-muted)" aria-hidden /> Bookmarks
            </NavLink>
            {import.meta.env.DEV && folderPreview && <LibraryFolders {...folderPreview} onNavigate={onNavigate} />}
            <NavLink to="/library/archive" onClick={onNavigate} className={styles.archive}>
              <Archive size={16} color="var(--color-muted)" aria-hidden /> Archive
            </NavLink>
          </div>
        </div>
      </div>
      {import.meta.env.DEV && link('/design-lab', 'Design Lab', FlaskConical)}
      <div className={styles.bottom}>
        {link('/settings', 'Settings', Settings)}
      </div>
    </nav>
  )
}
