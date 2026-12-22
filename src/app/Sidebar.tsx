import { Link, NavLink, useLocation } from 'react-router'
import { Archive, Bookmark, ChevronsLeft, FlaskConical, House, Library, Settings, TrendingUp } from 'lucide-react'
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

const workspaceLinks = [
  { to: '/today', label: 'Today', icon: House },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  ...(import.meta.env.DEV ? [{ to: '/design-lab', label: 'Design Lab', icon: FlaskConical }] : []),
]

const collectionLinks = [
  { to: '/library/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { to: '/library/archive', label: 'Archive', icon: Archive },
]

function NavGroup({ items, docked, onNavigate }: Pick<SidebarProps, 'docked' | 'onNavigate'> & {
  items: typeof workspaceLinks
}) {
  const { pathname, state } = useLocation()
  const location = pathname.startsWith('/deck/') ? state?.origin ?? '/library' : pathname.toLowerCase().replace(/\/$/, '')
  const index = items.findIndex(item => item.to === location)

  return (
    <div className={styles.destinations}>
      {items.map(({ to, label, icon: Icon }) => (
        <Tooltip key={to} text={docked ? label : ''}>
          <Link className={styles.link} to={to} state={{ sidebar: true }} onClick={onNavigate} aria-label={label}
              aria-current={to === location ? 'page' : undefined}>
            <Icon size={20} strokeWidth={1.8} aria-hidden />
            <span className={styles.label}>{label}</span>
          </Link>
        </Tooltip>
      ))}
      {/* A clipped copy keeps the icon and label legible throughout the slide. */}
      <div className={styles.selection} aria-hidden hidden={index < 0}
        style={{ '--row': Math.max(0, index) } as React.CSSProperties}>
        {items.map(({ to, label, icon: Icon }) => (
          <span className={styles.link} key={to}>
            <Icon size={20} strokeWidth={1.8} />
            <span className={styles.label}>{label}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function Sidebar({ docked = false, onToggle, onNavigate, folderPreview }: SidebarProps) {
  return (
    <nav className={styles.nav} aria-label="Workspace" data-tooltip-side={docked ? 'right' : undefined}>
      <div className={styles.upper}>
        <div className={styles.island}>
          <div className={styles.navHeading}>
              {onToggle && <IconButton
                icon={ChevronsLeft}
                aria-expanded={!docked}
                label={docked ? 'Expand sidebar' : 'Dock sidebar'}
                onClick={onToggle}
              />}
              <span className={styles.label} aria-hidden={docked}>Workspace</span>
          </div>
          <NavGroup items={workspaceLinks} docked={docked} onNavigate={onNavigate} />
        </div>
        <div className={styles.collection}>
          {!docked && <div className={styles.navHeading}>Collection</div>}
          <NavGroup items={collectionLinks} docked={docked} onNavigate={onNavigate} />
        </div>
        {folderPreview && <LibraryFolders {...folderPreview} docked={docked} onNavigate={onNavigate} />}
      </div>
      <div className={styles.bottom}>
        <Tooltip text={docked ? 'Settings' : ''}>
          <NavLink className={styles.link} to="/settings" state={{ sidebar: true }} onClick={onNavigate} aria-label="Settings">
            <Settings size={20} strokeWidth={1.8} aria-hidden />
            <span className={styles.label}>Settings</span>
          </NavLink>
        </Tooltip>
      </div>
    </nav>
  )
}
