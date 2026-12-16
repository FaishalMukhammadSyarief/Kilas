import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { CircleHelp, Menu, Monitor, Moon, PanelLeft, Sun } from 'lucide-react'
import { Dropdown, IconButton } from '../shared/ui/Controls'
import { Dialog } from '../shared/ui/Overlays'
import { Sidebar } from './Sidebar'
import type { FolderPreview } from './LibraryFolders'
import styles from './App.module.css'

const themes = { light: Sun, dark: Moon, system: Monitor }
type Theme = keyof typeof themes
type Mode = 'expanded' | 'dock' | 'hidden'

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
    if (saved === 'dock' || saved === 'hidden') return saved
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
  const visible = mode !== 'hidden'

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
      <header className={styles.header}>
        <div className={styles.mobile}>
          <IconButton label="Open navigation" icon={Menu} onClick={() => setDrawer(true)} />
        </div>
        <span className={styles.brand}>kilas<span>.</span></span>
        <div className={styles.desktop}>
          <IconButton
            label={visible ? 'Hide sidebar' : 'Show sidebar'}
            icon={PanelLeft}
            aria-expanded={visible}
            onClick={() => changeMode(visible ? 'hidden' : 'expanded')}
          />
        </div>
        <ThemePicker />
        <IconButton label="About Kilas" icon={CircleHelp} onClick={() => setHelp(true)} />
      </header>
      <div className={styles.layout}>
        {visible && (
          <aside className={styles.sidebar}>
            <Sidebar
              key={pathname}
              folderPreview={folderPreview}
              docked={docked}
              onToggle={() => changeMode(docked ? 'expanded' : 'dock')}
            />
          </aside>
        )}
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
