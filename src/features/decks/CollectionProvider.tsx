import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { addFolder, toggleDeck } from '../../data/records'
import type { DeckRecord } from '../../data/model'
import { readCollection } from '../../data/database'
import { BackupSettings } from '../settings/Backup'
import { begin } from '../../data/sessions'
import { dayKey } from '../../engine/review'
import { Toast, type Notice } from '../../shared/ui/Toast'
import { CollectionContext, type Collection } from './collection'
import { DeckDialog, type DeckPanel } from './DeckDialog'

export function CollectionProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(() => dayKey())
  const data = useLiveQuery(() => readCollection(today).catch(() => null), [today])
  const [panel, setPanel] = useState<DeckPanel>()
  const [notice, setNotice] = useState<Notice & { id: number }>()
  const serial = useRef(0)
  const navigate = useNavigate()
  const theme = data?.preferences.theme

  useLayoutEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const refresh = () => setToday(dayKey())
    const timer = window.setInterval(refresh, 30000)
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

  function notify(next: Notice) {
    setNotice({ ...next, id: ++serial.current })
  }

  async function save(write: Promise<unknown>, success?: Notice) {
    try {
      const result = await write
      if (result === 0 || result === false) throw new Error('No record changed')
      if (success) notify(success)
      return true
    } catch {
      notify({ tone: 'error', message: 'Could not save. Check your browser storage and try again.' })
      return false
    }
  }

  async function change(deck: DeckRecord, field: 'archived' | 'bookmarked') {
    try {
      const { next, affected } = await toggleDeck(deck, field)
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
    addFolder: folder => save(addFolder(folder), { message: 'Folder created.' }),
    create: (folder = '', bookmarked = false) => setPanel({ mode: 'create', folder, bookmarked }),
    inspect: deck => navigate('/deck/' + deck.id),
    edit: deck => setPanel({ mode: 'edit', deck }),
    bookmark: deck => change(deck, 'bookmarked'),
    archive: deck => change(deck, 'archived'),
    study: async (mode, deckId) => {
      try {
        const id = await begin(mode, deckId)
        if (!id) return notify({ message: 'No cards available for this session.', tone: 'archive' })
        setNotice(undefined)
        navigate('/study/' + id)
      } catch {
        notify({ message: 'Could not start this session. Try again.', tone: 'error' })
      }
    },
  }

  return (
    <CollectionContext.Provider value={collection}>
      {children}
      {panel && <DeckDialog panel={panel} onClose={() => setPanel(undefined)} />}
      {notice && <Toast {...notice} onDismiss={() => setNotice(undefined)} />}
    </CollectionContext.Provider>
  )
}
