import { folderColors } from './folderColors'
import { useState } from 'react'
import { Folder } from 'lucide-react'
import { nameKey } from '../../data/validate'
import type { Folder as FolderRecord } from '../../data/model'
import { Button, Dropdown, Input } from '../../shared/ui/Controls'
import { Cluster } from '../../shared/ui/Layout'
import styles from './Library.module.css'

type Props = {
  original?: FolderRecord
  folders: FolderRecord[]
  onSave: (folder: FolderRecord) => Promise<boolean>
  close: () => void
}

export function FolderForm({ original, onSave, close, folders }: Props) {
  const [failed, setFailed] = useState(false)
  const [color, setColor] = useState<FolderRecord['color']>(original?.color ?? 'Amber')
  const [name, setName] = useState(original?.name ?? '')
  const duplicate = folders.some(f => f.id !== original?.id && nameKey(f.name) === nameKey(name))
  const [busy, setBusy] = useState(false)
  return (
    <form className={styles.folderForm} onSubmit={async event => {
      event.preventDefault()
      if (!name.trim() || busy || duplicate) return
      setBusy(true)
      if (await onSave({ id: original?.id ?? crypto.randomUUID(), name: name.trim(), color })) close()
      else { setFailed(true); setBusy(false) }
    }}>
      <Input label="Folder name" error={duplicate ? 'Choose a different folder name.' : undefined} required maxLength={60} value={name}
        onChange={event => setName(event.target.value)} />
      <div className={styles.folderColor}>
        <label htmlFor="folder-color">Icon color</label>
        <Folder color={folderColors[color]} size={20} aria-hidden />
        <Dropdown id="folder-color" aria-label="Icon color" value={color}
          onChange={value => setColor(value as FolderRecord['color'])}
          options={Object.entries(folderColors).map(([name, tone]) => ({
            value: name, label: name, icon: <Folder size={16} color={tone} aria-hidden />,
          }))} />
      </div>
      {failed && <p role="alert">Could not save folder. Please try again.</p>}
      <Cluster className={styles.dialogActions}>
        <Button variant="secondary" disabled={busy} onClick={close}>Cancel</Button>
        <Button type="submit" disabled={busy || duplicate || !name.trim()}>{original ? 'Save changes' : 'Add folder'}</Button>
      </Cluster>
    </form>
  )
}
