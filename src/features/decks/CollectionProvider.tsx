import { prepareSound } from '../../shared/sound/sound'
import type { Cue } from '../../shared/sound/tones'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { addFolder, ArchiveConfirmation, toggleDeck } from '../../data/records'
import type { DeckRecord } from '../../data/model'
import { readCollection } from '../../data/database'
import { BackupSettings } from '../settings/Backup'
import { dayKey } from '../../engine/review'
import { Toast, type Notice } from '../../shared/ui/Toast'
import { CollectionContext, type Collection } from './collection'
import { Dialog } from '../../shared/ui/Overlays'
import { Button } from '../../shared/ui/Controls'
import { Cluster } from '../../shared/ui/Layout'
import { DeckDialog, type DeckPanel } from './DeckDialog'

export function CollectionProvider({ children }: { children: ReactNode }) {
  const [refreshKey, refresh] = useState(0)
  const data = useLiveQuery(() => {
    const now = Date.now()
    return readCollection(dayKey(0, new Date(now)), now).catch(() => null)
  }, [refreshKey])
  const nextReview = data?.nextReview
  const today = data?.today
  const [panel, setPanel] = useState<DeckPanel>()
  const { key, pathname } = useLocation()
  const [notice, setNotice] = useState<Notice & { id: number; page: string }>()
  // Keep confirmations from the previous page clear of study and writing controls.
  if (notice && notice.page !== key && (pathname.startsWith('/study') || pathname.startsWith('/write/'))) setNotice(undefined)
  const serial = useRef(0)
  const notify = useCallback((next: Notice) => {
    setNotice({ ...next, id: ++serial.current, page: key })
  }, [key])
  const [pending, setPending] = useState<DeckRecord>()
  const [archiving, setArchiving] = useState(false)
  const theme = data?.preferences.theme

  useLayoutEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    // Dexie observes writes. Time alone changes eligibility at a deadline or midnight.
    const wake = () => refresh(key => key + 1)
    const midnight = today && new Date(today + 'T00:00:00')
    const deadline = midnight ? Math.min(midnight.setDate(midnight.getDate() + 1), nextReview ?? Infinity) : Infinity
    const timer = Number.isFinite(deadline) ? window.setTimeout(wake, Math.max(0, deadline - Date.now()) + 5) : undefined
    window.addEventListener('focus', wake)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', wake)
    }
  }, [today, nextReview, refreshKey])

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

  async function change(deck: DeckRecord, field: 'archived' | 'bookmarked', confirmed = false) {
    const sound = prepareSound()
    try {
      const { next, affected } = await toggleDeck(deck, field, confirmed ? 'confirm' : 'check')
      if (field === 'bookmarked') sound?.(next.bookmarked ? 'bookmark' : 'unmark')
      else sound?.('detent')
      const message = field === 'bookmarked'
        ? (next.bookmarked ? 'Deck bookmarked.' : 'Bookmark removed.')
        : (next.archived ? 'Deck archived.' : 'Deck restored.')
      notify({
        message: affected ? 'Deck archived and removed from pending sessions.' : message,
        tone: next.archived ? 'archive' : 'success',
        undo: affected ? undefined : async () => { await toggleDeck(next, field, 'undo') },
      })
    } catch (error) {
      if (error instanceof ArchiveConfirmation) {
        setPending(deck)
        return
      }
      notify({ tone: 'error', message: 'Could not update this deck. Refresh and try again.' })
    }
  }

  const collection: Collection = {
    ...data, save, notify,
    addFolder: folder => save(addFolder(folder), { message: 'Folder created.' }, 'save'),
    create: (folder = '', bookmarked = false) => setPanel({ mode: 'create', folder, bookmarked }),
    move: deck => setPanel({ mode: 'move', deck }),
    edit: deck => setPanel({ mode: 'edit', deck }),
    bookmark: deck => change(deck, 'bookmarked'),
    archive: deck => change(deck, 'archived'),

  }

  return (
    <CollectionContext.Provider value={collection}>
      {children}
      {panel && <DeckDialog panel={panel} onClose={() => setPanel(undefined)} />}
      {pending && <Dialog title="Archive deck?" canDismiss={() => !archiving} onClose={() => setPending(undefined)}>
        {close => <>
          <p>Archiving <strong>{pending.name}</strong> removes its cards from unfinished sessions.
            Restoring the deck won’t restore those sessions.</p>
          <Cluster>
            <Button variant="secondary" disabled={archiving} onClick={close}>Cancel</Button>
            <Button variant="danger" disabled={archiving} onClick={async () => {
              setArchiving(true)
              await change(pending, 'archived', true)
              setArchiving(false)
              close()
            }}>Archive deck</Button>
          </Cluster>
        </>}
      </Dialog>}
      {notice && <Toast {...notice} onDismiss={() => setNotice(undefined)} />}
    </CollectionContext.Provider>
  )
}
