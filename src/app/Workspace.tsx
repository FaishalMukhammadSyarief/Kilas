import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { CircleHelp, Menu, Monitor, Moon, Sun } from 'lucide-react'
import { Dropdown, IconButton } from '../shared/ui/Controls'
import { Dialog } from '../shared/ui/Overlays'
import { Sidebar } from './Sidebar'
import type { FolderPreview } from './LibraryFolders'
import styles from './App.module.css'

const themes = { light: Sun, dark: Moon, system: Monitor }
type Theme = keyof typeof themes
type Mode = 'expanded' | 'dock'

function ThemePicker() {
  const [theme, setTheme] = useState<Theme>('system')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <div className={styles.themes}>
      <Dropdown compact icon={themes[theme]} aria-label="Theme" title={`Theme: ${theme}`}
        value={theme} onChange={event => setTheme(event.target.value as Theme)}>
        {Object.entries(themes).map(([name, Icon]) => (
          <option key={name} value={name}>
            <Icon size={17} aria-hidden />{name[0].toUpperCase() + name.slice(1)}
          </option>
        ))}
      </Dropdown>
    </div>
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

export function Workspace({ folderPreview }: { folderPreview?: FolderPreview }) {
  const { pathname } = useLocation()
  const [mode, setMode] = useState<Mode>(readSidebarMode)
  const [drawer, setDrawer] = useState(false)
  const [help, setHelp] = useState(false)
  const header = useRef<HTMLElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  function changeMode(next: Mode) {
    setMode(next)
    try {
      localStorage.setItem(sidebarKey, next)
    } catch {
      // Keep the preference in memory when storage is unavailable.
    }
  }

  const docked = mode === 'dock'

  useLayoutEffect(() => {
    // Older browsers need the same inset as the CSS scroll timeline.
    if (CSS.supports('animation-timeline: scroll(root block)') && CSS.supports('animation-range: 0px 1px')) return

    const panel = rail.current!
    const bar = header.current!
    let lastOffset = -1

    function syncHeight() {
      const offset = Math.max(0, Math.min(bar.offsetHeight, bar.getBoundingClientRect().bottom))
      if (offset === lastOffset) return
      lastOffset = offset
      panel.style.setProperty('--visible-header', `${offset}px`)
    }

    syncHeight()
    window.addEventListener('scroll', syncHeight, { passive: true })
    window.addEventListener('resize', syncHeight)
    return () => {
      window.removeEventListener('scroll', syncHeight)
      window.removeEventListener('resize', syncHeight)
    }
  }, [])

  useEffect(() => {
    if (previousPath.current !== '/' && previousPath.current !== pathname) {
      main.current?.focus({ preventScroll: true })
    }
    previousPath.current = pathname
    window.scrollTo(0, 0)
  }, [pathname])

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
      <header ref={header} className={styles.header}>
        <div className={styles.mobile}>
          <IconButton label="Open navigation" icon={Menu} onClick={() => setDrawer(true)} />
        </div>
        <span className={styles.brand}>kilas<span>.</span></span>
        <ThemePicker />
        <IconButton label="About Kilas" icon={CircleHelp} onClick={() => setHelp(true)} />
      </header>
      <div className={styles.layout}>
        <div ref={rail} className={styles.rail}>
          <aside className={styles.sidebar}>
            <Sidebar
              key={pathname}
              folderPreview={folderPreview}
              docked={docked}
              onToggle={() => changeMode(docked ? 'expanded' : 'dock')}
            />
          </aside>
        </div>
        <main id="main" ref={main} tabIndex={-1} className={styles.main}>
          <Outlet />
        </main>
      </div>
      {drawer && (
        <Dialog drawer title="Workspace" onClose={() => setDrawer(false)}>
          <Sidebar folderPreview={folderPreview} onNavigate={() => setDrawer(false)} />
        </Dialog>
      )}
      {help && (
        <Dialog title="About Kilas" onClose={() => setHelp(false)}>
          <p>Knowledge through Interactive Learning and Active Study.</p>
          <p>Use the sidebar to move between workspaces. Choose a light, dark, or system theme in the header.</p>
        </Dialog>
      )}
    </div>
  )
}
