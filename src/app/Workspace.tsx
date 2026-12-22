import { playSound } from '../shared/sound/sound'
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { Menu } from 'lucide-react'
import { IconButton } from '../shared/ui/Controls'
import { Dialog } from '../shared/ui/Overlays'
import { Sidebar } from './Sidebar'
import type { FolderPreview } from './LibraryFolders'
import styles from './App.module.css'

type Mode = 'expanded' | 'dock'

function Wordmark() {
  return (
    <span className={styles.brand} data-wordmark role="img" aria-label="Kilas">
      k<span className={styles.letters}><span>ilas</span></span><span className={styles.period}>.</span>
    </span>
  )
}

const sidebarKey = 'kilas.sidebarMode'

const tabletQuery = '(min-width: 768px) and (max-width: 1023px)'

function readSidebarMode(): Mode | undefined {
  try {
    const saved = localStorage.getItem(sidebarKey)
    if (saved === 'dock' || saved === 'expanded') return saved
  } catch {
    // Storage may be disabled by the browser.
  }
  return undefined
}

function PageContent() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  useLayoutEffect(() => {
    if (previousPath.current !== '/' && previousPath.current !== pathname) {
      main.current?.focus({ preventScroll: true })
    }
    previousPath.current = pathname
  }, [pathname])

  return (
    <main id="main" ref={main} tabIndex={-1} className={styles.main}>
      <Outlet />
    </main>
  )
}

export function Workspace({ folderPreview }: { folderPreview?: FolderPreview }) {
  const [preferred, setMode] = useState(readSidebarMode)
  const [tablet, setTablet] = useState(() => window.matchMedia(tabletQuery).matches)
  const mode = preferred ?? (tablet ? 'dock' : 'expanded')
  const [drawer, setDrawer] = useState(false)

  function changeMode(next: Mode) {
    playSound('detent')
    setMode(next)
    try {
      localStorage.setItem(sidebarKey, next)
    } catch {
      // Keep the preference in memory when storage is unavailable.
    }
  }

  const docked = mode === 'dock'

  useEffect(() => {
    const tablet = window.matchMedia(tabletQuery)
    const resize = () => setTablet(tablet.matches)
    tablet.addEventListener('change', resize)
    const mobile = window.matchMedia('(max-width: 767px)')
    const closeDrawer = () => setDrawer(false)
    mobile.addEventListener('change', closeDrawer)
    window.addEventListener('popstate', closeDrawer)
    return () => {
      tablet.removeEventListener('change', resize)
      mobile.removeEventListener('change', closeDrawer)
      window.removeEventListener('popstate', closeDrawer)
    }
  }, [])

  return (
    <div className={styles.workspace} data-mode={mode}>
      <a className={styles.skip} href="#main">Skip to content</a>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <div className={styles.identity}><Wordmark /></div>
          <Sidebar
            folderPreview={folderPreview}
            docked={docked}
            onToggle={() => changeMode(docked ? 'expanded' : 'dock')}
          />
        </aside>
        <div className={styles.mobile}>
          <IconButton label="Open navigation" icon={Menu} aria-haspopup="dialog" aria-expanded={drawer}
            onClick={() => setDrawer(true)} />
        </div>
        <Suspense fallback={<p role="status">Loading…</p>}>
          <PageContent />
        </Suspense>
      </div>
      {drawer && (
        <Dialog drawer title={<Wordmark />} onClose={() => setDrawer(false)}>
          {close => <Sidebar folderPreview={folderPreview} onNavigate={close} />}
        </Dialog>
      )}
    </div>
  )
}
