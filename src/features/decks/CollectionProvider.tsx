import { prepareSound } from '../../shared/sound/sound'
import type { Cue } from '../../shared/sound/tones'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { addFolder, toggleDeck } from '../../data/records'
import type { DeckRecord } from '../../data/model'
import { readCollection } from '../../data/database'
import { BackupSettings } from '../settings/Backup'
import { dayKey } from '../../engine/review'
import { Toast, type Notice } from '../../shared/ui/Toast'
import { CollectionContext, type Collection } from './collection'
import { DeckDialog, type DeckPanel } from './DeckDialog'

export function CollectionProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(Date.now)
  const data = useLiveQuery(() => readCollection(dayKey(0, new Date(now)), now).catch(() => null), [now])
  const [panel, setPanel] = useState<DeckPanel>()
  const { key, pathname } = useLocation()
  const [notice, setNotice] = useState<Notice & { id: number; page: string }>()
  // An editor confirmation must not cover the next screen's study controls.
  if (notice && notice.page !== key && pathname.startsWith('/study')) setNotice(undefined)
  const serial = useRef(0)
  const notify = useCallback((next: Notice) => {
    setNotice({ ...next, id: ++serial.current, page: key })
  }, [key])
  const navigate = useNavigate()
  const theme = data?.preferences.theme

  useLayoutEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const refresh = () => setNow(Date.now())
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  if (data === undefined) return <main className="startup" role="status">Opening Kilas…</main>
  if (!data) return (
    <main className="startup">
      <h1>Collection unavailable</h1>
      <p role="alert">Check browser storage or restore a valid full backup. Back up first to keep a separate copy.</p>
      <BackupSettings notify={notify} />
      {notice && <p role="status">{notice.message}</p>}
      <button onClick={() => location.reload()}>Try again</button>
    </main>
  )

  async function save(write: Promise<unknown>, success?: Notice, cue?: Cue) {
    const sound = cue && prepareSound()
    try {
      const result = await write
      if (result === 0 || result === false) throw new Error('No record changed')
      if (cue) sound?.(cue)
      if (success) notify(success)
      return true
    } catch {
      notify({ tone: 'error', message: 'Could not save. Check your browser storage and try again.' })
      return false
    }
  }

  async function change(deck: DeckRecord, field: 'archived' | 'bookmarked') {
    const sound = prepareSound()
    try {
      const { next, affected } = await toggleDeck(deck, field)
      if (field === 'bookmarked') sound?.(next.bookmarked ? 'bookmark' : 'unmark')
      else sound?.('detent')
      const message = field === 'bookmarked'
        ? (next.bookmarked ? 'Deck bookmarked.' : 'Bookmark removed.')
        : (next.archived ? 'Deck archived.' : 'Deck restored.')
      notify({
        message: affected ? 'Deck archived and removed from pending sessions.' : message,
        tone: next.archived ? 'archive' : 'success',
        undo: affected ? undefined : async () => { await toggleDeck(next, field, true) },
      })
    } catch {
      notify({ tone: 'error', message: 'Could not update this deck. Refresh and try again.' })
    }
  }

  const collection: Collection = {
    ...data, save, notify,
    addFolder: folder => save(addFolder(folder), { message: 'Folder created.' }, 'save'),
    create: (folder = '', bookmarked = false) => setPanel({ mode: 'create', folder, bookmarked }),
    inspect: deck => navigate('/deck/' + deck.id),
    edit: deck => setPanel({ mode: 'edit', deck }),
    bookmark: deck => change(deck, 'bookmarked'),
    archive: deck => change(deck, 'archived'),

  }

  return (
    <CollectionContext.Provider value={collection}>
      {children}
      {panel && <DeckDialog panel={panel} onClose={() => setPanel(undefined)} />}
      {notice && <Toast {...notice} onDismiss={() => setNotice(undefined)} />}
    </CollectionContext.Provider>
  )
}
