import { useRef, useState } from 'react'
import { Database, Download, Upload } from 'lucide-react'
import { exportDecks, importDecks, parseExport } from '../../data/transfer'
import { dayKey } from '../../engine/review'
import { Button } from '../../shared/ui/Controls'
import { Dialog } from '../../shared/ui/Overlays'
import { useCollection } from '../decks/collection'
import { artwork, countLabel } from '../decks/decks'
import styles from './Settings.module.css'

export function Transfer() {
  const { notify, save, decks } = useCollection()
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<ReturnType<typeof parseExport>>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function download() {
    try {
      const data = await exportDecks()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
      link.download = 'kilas-' + dayKey() + '.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    } catch {
      notify({ message: 'Could not export your decks.', tone: 'error' })
    }
  }

  return (
    <div className={styles.row}>
      <span className={styles.icon}><Database size={22} /></span>
      <div>
        <h2>Local storage</h2>
        <p>Clearing site data deletes your collection. Export your decks, cards, bookmarks and schedules to a file. Sessions and daily activity stay in this browser.</p>
      </div>
      <div className={styles.transfer}>
        <Button variant="secondary" onClick={download} disabled={!decks.length}><Download size={16} />Export</Button>
        <Button variant="secondary" onClick={() => input.current?.click()}><Upload size={16} />Import</Button>
        <input type="file" ref={input} hidden accept=".json,application/json" onChange={async e => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          try {
            setPending(parseExport(await file.text(), Object.keys(artwork)))
            setFailed(false)
          } catch {
            notify({ tone: 'error', message: 'Choose a valid Kilas deck export (.json).' })
          }
        }} />
      </div>
      {pending && <Dialog title="Import decks?" onClose={() => setPending(undefined)}>
        {close => <>
          <p>Add {countLabel(pending.decks.length, 'deck')} and {countLabel(pending.cards.length, 'card')} to your library.
            Decks with matching names will be added as separate copies.</p>
          {failed && <p role="alert">Import failed. Check browser storage and try again.</p>}
          <div className={styles.transfer}>
            <Button variant="secondary" onClick={close} disabled={busy}>Cancel</Button>
            <Button disabled={busy} onClick={async () => {
              setBusy(true)
              const ok = await save(importDecks(pending), { message: 'Decks imported.' })
              setBusy(false)
              if (ok) close()
              else setFailed(true)
            }}>Import decks</Button>
          </div>
        </>}
      </Dialog>}
    </div>
  )
}
