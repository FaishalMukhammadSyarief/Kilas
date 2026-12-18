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
    <span className={styles.brand} role="img" aria-label="Kilas">
      k<span className={styles.letters}><span>ilas</span></span><span className={styles.period}>.</span>
    </span>
  )
}

const sidebarKey = 'kilas.sidebarMode'

function readSidebarMode(): Mode {
  try {
    const saved = localStorage.getItem(sidebarKey)
    if (saved === 'dock') return saved
  } catch {
    // Storage may be disabled by the browser.
  }
  return 'expanded'
}

function PageContent() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    const entrances: Animation[] = []
    if (previousPath.current !== '/' && previousPath.current !== pathname) {
      const content = main.current!
      content.focus({ preventScroll: true })
      const factor = Number(getComputedStyle(content).getPropertyValue('--motion-factor'))
      if (factor) {
        // Reveal sections in reading order, keeping collections together regardless of size.
        const sections = content.querySelectorAll(
          ':scope > * > :not([data-page-group]), [data-page-group] > :not([data-page-group])',
        )
        sections.forEach((section, index) => {
          const frames = section.matches('ul, :has(ul)')
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }]
          entrances.push(section.animate(frames, {
            duration: 400 * factor,
            delay: Math.min(index, 4) * 70 * factor,
            easing: 'cubic-bezier(.22,.7,.25,1)',
            fill: 'backwards',
          }))
        })
      }
    }
    previousPath.current = pathname
    return () => entrances.forEach(animation => animation.cancel())
  }, [pathname])

  return (
    <main id="main" ref={main} tabIndex={-1} className={styles.main}>
      <Outlet />
    </main>
  )
}

export function Workspace({ folderPreview }: { folderPreview?: FolderPreview }) {
  const [mode, setMode] = useState<Mode>(readSidebarMode)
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
    const mobile = window.matchMedia('(max-width: 767px)')
    const closeDrawer = () => setDrawer(false)
    mobile.addEventListener('change', closeDrawer)
    window.addEventListener('popstate', closeDrawer)
    return () => {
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
