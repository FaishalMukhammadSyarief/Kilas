import { useState } from 'react'
import { FolderInput, Pencil, Trash2 } from 'lucide-react'
import type { Folder } from '../../data/model'
import { changeFolder, saveDeck } from '../../data/records'
import { ActionMenu } from '../../shared/ui/ActionMenu'
import { Button, Dropdown } from '../../shared/ui/Controls'
import { Cluster } from '../../shared/ui/Layout'
import { Dialog } from '../../shared/ui/Overlays'
import { useCollection } from '../decks/collection'
import { FolderForm } from './FolderForm'
import styles from './Library.module.css'

export function FolderActions({ folder }: { folder: Folder }) {
  const { folders, save } = useCollection()
  const [editing, setEditing] = useState<Folder>()
  const [removing, setRemoving] = useState<Folder>()
  const [busy, setBusy] = useState(false)

  return <>
    <ActionMenu label="Folder options" actions={[
      { label: 'Rename or change color', icon: Pencil, run: () => setEditing(folder) },
      { label: 'Remove folder', icon: Trash2, danger: true, run: () => setRemoving(folder) },
    ]} />
    {editing && <Dialog title="Edit folder" onClose={() => setEditing(undefined)}>
      {close => <FolderForm folders={folders} original={editing} close={close}
        onSave={next => save(changeFolder(editing, next), { message: 'Folder updated.' }, 'save')} />}
    </Dialog>}
    {removing && <Dialog title="Remove folder?" canDismiss={() => !busy} onClose={() => setRemoving(undefined)}>
      {close => <>
        <p>All decks in <strong>{removing.name}</strong> will move to No folder. Archived decks stay archived.
          Your cards and study sessions will be kept.</p>
        <Cluster className={styles.dialogActions}>
          <Button variant="secondary" onClick={close} disabled={busy}>Cancel</Button>
          <Button variant="danger" disabled={busy} onClick={async () => {
            setBusy(true)
            if (await save(changeFolder(removing), { message: 'Folder removed.' }, 'save')) close()
            setBusy(false)
          }}>Remove folder</Button>
        </Cluster>
      </>}
    </Dialog>}
  </>
}

export function MoveExisting({ folder }: { folder: Folder }) {
  const { decks, save } = useCollection()
  const choices = decks.filter(deck => !deck.archived && deck.folder !== folder.id)
  const [selected, select] = useState<string>()
  const [busy, setBusy] = useState(false)
  const deck = choices.find(d => d.id === selected)
  if (!choices.length && selected === undefined) return null
  return <>
    <Button variant="secondary" onClick={() => select(choices[0].id)}><FolderInput size={17} />Move existing deck</Button>
    {selected !== undefined && <Dialog title="Move existing deck" canDismiss={() => !busy} onClose={() => select(undefined)}>
      {close => <div className={styles.folderForm}>
        <label htmlFor="choose-deck">Deck to move to {folder.name}</label>
        <Dropdown id="choose-deck" aria-label="Choose deck" value={selected} onChange={select}
          options={choices.map(d => ({ label: d.name, value: d.id }))} />
        <Cluster className={styles.dialogActions}>
          <Button variant="secondary" disabled={busy} onClick={close}>Cancel</Button>
          <Button disabled={busy || !deck} onClick={async () => {
            if (!deck) return
            setBusy(true)
            if (await save(saveDeck(deck.id, { ...deck, folder: folder.id }, deck), { message: 'Deck moved.' }, 'save')) close()
            setBusy(false)
          }}>Move deck</Button>
        </Cluster>
      </div>}
    </Dialog>}
  </>
}
