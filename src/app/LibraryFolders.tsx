import { FolderForm } from '../features/library/FolderForm'
import { folderColors } from '../features/library/folderColors'
import { useState, type CSSProperties } from 'react'
import { Folder, Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { IconButton } from '../shared/ui/Controls'
import { Dialog, Tooltip } from '../shared/ui/Overlays'
import type { Folder as FolderRecord } from '../data/model'
import styles from './App.module.css'

export type FolderPreview = {
  folders: FolderRecord[]
  onAdd: (folder: FolderRecord) => Promise<boolean>
}

export function LibraryFolders({ folders, onAdd, docked, onNavigate }: FolderPreview & {
  docked: boolean
  onNavigate?: () => void
}) {
  const { pathname, state } = useLocation()
  const active = pathname.startsWith('/deck/') ? state?.origin : pathname
  const index = folders.findIndex(folder => active === '/library/folders/' + folder.id)
  const [adding, setAdding] = useState(false)
  return (
    <div className={styles.folders}>
      <div className={styles.folderHeading}>
        <span className={styles.label}>Folders</span>
        <IconButton icon={Plus} label="Add folder" onClick={() => setAdding(true)} />
      </div>
      {folders.length > 0 && (
        <div className={styles.folderList} style={{ '--row': Math.max(index, 0) } as CSSProperties}>
          {folders.map(({ id, name, color }, row) => (
            <Tooltip key={id} text={docked ? name : ''}>
              <Link aria-current={row === index ? 'page' : undefined} className={styles.link} to={`/library/folders/${id}`} state={{ sidebar: true }} onClick={onNavigate} aria-label={name}>
                <Folder size={18} color={folderColors[color]} aria-hidden />
                <span className={styles.label}>{name}</span>
              </Link>
            </Tooltip>
          ))}
        </div>
      )}
      {adding && (
        <Dialog title="New folder" onClose={() => setAdding(false)}>
          {close => <FolderForm onSave={onAdd} close={close} folders={folders} />}
        </Dialog>
      )}
    </div>
  )
}
