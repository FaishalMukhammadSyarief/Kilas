import { nameKey } from '../data/validate'
import { useState } from 'react'
import { Folder, Plus } from 'lucide-react'
import { NavLink } from 'react-router'
import { Button, Dropdown, IconButton, Input } from '../shared/ui/Controls'
import { Dialog, Tooltip } from '../shared/ui/Overlays'
import type { Folder as FolderRecord } from '../data/model'
import styles from './App.module.css'

const colors = {
  Amber: 'var(--color-amber)',
  Blue: 'var(--color-blue)',
  Green: 'var(--color-success)',
  Vermilion: 'var(--color-accent)',
}

export type FolderPreview = {
  folders: FolderRecord[]
  onAdd: (folder: FolderRecord) => Promise<boolean>
}

export function LibraryFolders({ folders, onAdd, docked, onNavigate }: FolderPreview & {
  docked: boolean
  onNavigate?: () => void
}) {
  const [adding, setAdding] = useState(false)
  return (
    <div className={styles.folders}>
      <div className={styles.folderHeading}>
        <span className={styles.label}>Folders</span>
        <IconButton icon={Plus} label="Add folder" onClick={() => setAdding(true)} />
      </div>
      {folders.length > 0 && (
        <div className={styles.folderList}>
          {folders.map(({ id, name, color }) => (
            <Tooltip key={id} text={docked ? name : ''}>
              <NavLink className={styles.link} to={`/library/folders/${id}`} onClick={onNavigate} aria-label={name}>
                <Folder size={18} color={colors[color]} aria-hidden />
                <span className={styles.label}>{name}</span>
              </NavLink>
            </Tooltip>
          ))}
        </div>
      )}
      {adding && (
        <Dialog title="New folder" onClose={() => setAdding(false)}>
          {close => <FolderForm onAdd={onAdd} close={close} folders={folders} />}
        </Dialog>
      )}
    </div>
  )
}

function FolderForm({ onAdd, close, folders }: FolderPreview & { close: () => void }) {
  const [failed, setFailed] = useState(false)
  const [color, setColor] = useState<FolderRecord['color']>('Amber')
  const [name, setName] = useState('')
  const duplicate = folders.some(f => nameKey(f.name) === nameKey(name))
  const [busy, setBusy] = useState(false)
  return (
    <form className={styles.folderForm} onSubmit={async event => {
      event.preventDefault()
      if (!name.trim() || busy || duplicate) return
      setBusy(true)
      if (await onAdd({ id: crypto.randomUUID(), name: name.trim(), color })) close()
      else { setFailed(true); setBusy(false) }
    }}>
      <Input label="Folder name" error={duplicate ? 'Choose a different folder name.' : undefined} required maxLength={60} value={name}
        onChange={event => setName(event.target.value)} />
      <div className={styles.folderColor}>
        <label htmlFor="folder-color">Icon color</label>
        <Folder color={colors[color]} size={20} aria-hidden />
        <Dropdown id="folder-color" aria-label="Icon color" value={color}
          onChange={event => setColor(event.target.value as FolderRecord['color'])}>
          {Object.entries(colors).map(([name, tone]) => (
            <option key={name} value={name}><Folder size={16} color={tone} aria-hidden />{name}</option>
          ))}
        </Dropdown>
      </div>
      {failed && <p role="alert">Could not save folder. Please try again.</p>}
      <Button type="submit" disabled={busy || duplicate || !name.trim()}>Add folder</Button>
    </form>
  )
}
