import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, History, Upload } from 'lucide-react'
import {
  parseBackup, rawSnapshot, recoveryCopy, recoveryFile, restoreBackup,
  type Backup, type RecoverySnapshot,
} from '../../data/backup'
import { Button, Feedback } from '../../shared/ui/Controls'
import { Dialog } from '../../shared/ui/Overlays'
import type { Notice } from '../../shared/ui/Toast'
import { downloadJson } from './download'
import styles from './Settings.module.css'

export function BackupSettings({ notify }: { notify: (notice: Notice) => void }) {
  const safety = useLiveQuery(async () => {
    const copy = await recoveryCopy().catch(() => undefined)
    return copy && recoveryFile(copy)
  })
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<{ next: Backup; before: RecoverySnapshot; invalid: boolean }>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function previewFile(file: File) {
    setBusy(true)
    setFailed(false)
    try {
      const next = parseBackup(await file.text())
      const before = await rawSnapshot()
      setPreview({ next, before, invalid: recoveryFile(before).format !== 'kilas-backup-v3' })
    } catch {
      notify({ message: 'Cannot restore. Check the full Kilas backup file and local storage.', tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.row}>
      <span className={styles.icon}><History size={22} /></span>
      <div>
        <h2>Full backup</h2>
        <p>Save the entire collection, including images, schedules, review logs, sessions and settings. Restore replaces all local data.</p>
        {safety && <button className={styles.recovery} onClick={() => downloadJson(safety, 'kilas-recovery')}>
          {safety.format === 'kilas-backup-v3' ? 'Download pre-restore copy' : 'Download raw pre-restore data'}
        </button>}
      </div>
      <div className={styles.transfer}>
        <Button variant="secondary" disabled={busy} onClick={async () => {
          try {
            const file = recoveryFile(await rawSnapshot())
            if (file.format === 'kilas-backup-v3') downloadJson(file, 'kilas-backup')
            else {
              downloadJson(file, 'kilas-raw-recovery')
              notify({ tone: 'error', message: 'Invalid records found. Raw data exported for manual recovery only.' })
            }
          } catch { notify({ message: 'Could not create a full backup.', tone: 'error' }) }
        }}><Download size={16} />Back up</Button>
        <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}><Upload size={16} />Restore</Button>
        <input hidden ref={input} type="file" accept=".json,application/json" aria-label="Full backup file"
          onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void previewFile(file)
          }} />
      </div>
      {preview && <Dialog title="Restore full backup?" canDismiss={() => !busy} onClose={() => setPreview(undefined)}>
        {close => <>
          <p>Backup from {new Date(preview.next.created).toLocaleString()}. This will replace your current collection and settings.</p>
          {preview.invalid && <Feedback tone="warning">
            Some local records are invalid. The safety copy will preserve the raw data for manual recovery.
            It cannot be used as a full backup.
          </Feedback>}
          <table className={styles.summary}>
            <thead><tr><th>Data</th><th>Current</th><th>Backup</th></tr></thead>
            <tbody>{(['decks', 'cards', 'folders', 'sessions', 'history', 'preferences', 'logs', 'media'] as const).map(key => (
              <tr key={key}>
                <th>{key === 'history' ? 'Activity days' : key === 'logs' ? 'Review logs' : key === 'media' ? 'Cards with images' : key}</th>
                <td>{preview.before.tables[key].length}</td><td>{preview.next.tables[key].length}</td>
              </tr>
            ))}</tbody>
          </table>
          <p>We’ll keep a local copy of your current data until the next restore. Download it from Settings.</p>
          {failed && <Feedback tone="error">Restore stopped. Your data was not replaced. Check storage and reopen the file.</Feedback>}
          <div className={styles.transfer}>
            <Button disabled={busy} variant="secondary" onClick={close}>Cancel</Button>
            <Button disabled={busy || failed} variant="danger" onClick={async () => {
              if (busy) return
              setBusy(true)
              try {
                await restoreBackup(preview.next, preview.before)
                notify({ message: 'Full backup restored.' })
                close()
              } catch {
                setFailed(true)
              } finally {
                setBusy(false)
              }
            }}>{busy ? 'Restoring…' : 'Replace data'}</Button>
          </div>
        </>}
      </Dialog>}
    </div>
  )
}
