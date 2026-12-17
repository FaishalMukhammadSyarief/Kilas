import { useState } from 'react'
import { Folder, Plus } from 'lucide-react'
import { NavLink } from 'react-router'
import { Button, Dropdown, IconButton, Input } from '../shared/ui/Controls'
import { Dialog } from '../shared/ui/Overlays'
import styles from './App.module.css'

const colors = {
  Amber: 'var(--color-amber)',
  Blue: 'var(--color-blue)',
  Green: 'var(--color-success)',
  Vermilion: 'var(--color-accent)',
}

export type SampleFolder = { id: string; name: string; color: keyof typeof colors }

export type FolderPreview = {
  folders: SampleFolder[]
  onAdd: (folder: SampleFolder) => void
}

export function LibraryFolders({ folders, onAdd, onNavigate }: FolderPreview & { onNavigate?: () => void }) {
  const [adding, setAdding] = useState(false)
  return (
    <>
      <div className={styles.folderHeading}>
        Folders
        <IconButton icon={Plus} label="Add sample folder" onClick={() => setAdding(true)} />
      </div>
      {folders.map(({ id, name, color }) => (
        <NavLink key={id} to={`/library/folders/${id}`} onClick={onNavigate}>
          <Folder size={16} color={colors[color]} aria-hidden /> {name}
        </NavLink>
      ))}
      {adding && (
        <Dialog title="Add sample folder" onClose={() => setAdding(false)}>
          {close => <FolderForm onAdd={folder => {
            onAdd(folder)
            close()
          }} />}
        </Dialog>
      )}
    </>
  )
}

function FolderForm({ onAdd }: Pick<FolderPreview, 'onAdd'>) {
  const [color, setColor] = useState<SampleFolder['color']>('Amber')
  const [name, setName] = useState('')
  return (
    <form className={styles.folderForm} onSubmit={event => {
      event.preventDefault()
      if (name.trim()) onAdd({ id: crypto.randomUUID(), name: name.trim(), color })
    }}>
      <Input label="Folder name" required maxLength={60} value={name}
        onChange={event => setName(event.target.value)} />
      <div className={styles.folderColor}>
        <label htmlFor="folder-color">Icon color</label>
        <Folder color={colors[color]} size={20} aria-hidden />
        <Dropdown id="folder-color" aria-label="Icon color" value={color}
          onChange={event => setColor(event.target.value as SampleFolder['color'])}>
          {Object.entries(colors).map(([name, tone]) => (
            <option key={name} value={name}><Folder size={16} color={tone} aria-hidden />{name}</option>
          ))}
        </Dropdown>
      </div>
      <p>Sample folders reset on reload.</p>
      <Button type="submit" disabled={!name.trim()}>Add folder</Button>
    </form>
  )
}
