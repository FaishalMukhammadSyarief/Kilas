import { useState } from 'react'
import { Button, Dropdown, Input } from '../../shared/ui/Controls'
import { DeckIcon } from '../../shared/ui/Deck'
import { Cluster } from '../../shared/ui/Layout'
import { Dialog } from '../../shared/ui/Overlays'
import { useNavigate } from 'react-router'
import { db } from '../../data/database'
import { useCollection } from './collection'
import { artwork, type Deck } from './decks'
import styles from './DeckDialog.module.css'

export type DeckPanel =
  | { mode: 'create'; folder: string; bookmarked: boolean }
  | { mode: 'edit'; deck: Deck }

type Props = { panel: DeckPanel; onClose: () => void }

export function DeckDialog({ panel, onClose }: Props) {
  const { folders, decks, save } = useCollection()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const deck = panel.mode === 'create' ? undefined : panel.deck
  const [name, setName] = useState(deck?.name ?? '')
  const [art, setArt] = useState<Deck['art']>(deck?.art ?? 'Book')
  const [folder, setFolder] = useState(panel.mode === 'create' ? panel.folder : panel.deck.folder)
  const duplicate = decks.some(d => d.id !== deck?.id && d.name.toLowerCase() === name.trim().toLowerCase())

  return (
    <Dialog title={deck ? 'Edit deck' : 'New deck'} onClose={onClose}>
      {close => (
        <form className={styles.form} onSubmit={async event => {
          event.preventDefault()
          if (!name.trim() || duplicate || busy) return
          setBusy(true)
          const changes = { name: name.trim(), art, folder }
          const id = deck?.id ?? crypto.randomUUID()
          const ok = panel.mode === 'create'
            ? await save(db.decks.add({ ...changes, id, archived: false, bookmarked: panel.bookmarked,
              created: Date.now(), lastStudied: null }))
            : await save(db.decks.update(id, changes), { message: 'Deck updated.' })
          setBusy(false)
          setFailed(!ok)
          if (!ok) return
          close()
          if (!deck) navigate('/deck/' + id)
        }}>
          <Input label="Deck name" aria-label="Deck name" required maxLength={60} placeholder="e.g. Art history" value={name}
            error={duplicate ? 'Choose a different deck name.' : undefined}
            onChange={event => setName(event.target.value)} />
          <fieldset className={styles.picker}>
            <legend>Deck icon</legend>
            {Object.entries(artwork).map(([key, tile]) => (
              <label key={key}>
                <input type="radio" name="artwork" aria-label={key} checked={art === key}
                  onChange={() => setArt(key as Deck['art'])} />
                <DeckIcon {...tile} />
              </label>
            ))}
          </fieldset>
          <div className={styles.folder}>
            <label htmlFor="deck-folder">Folder</label>
            <Dropdown id="deck-folder" aria-label="Folder" value={folder} onChange={event => setFolder(event.target.value)}>
              <option value="">No folder</option>
              {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </Dropdown>
          </div>
          {failed && <p role="alert">Could not save your deck. Check browser storage and try again.</p>}
          <Cluster className={styles.actions}>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={!name.trim() || duplicate || busy}>{deck ? 'Apply changes' : 'Create deck'}</Button>
          </Cluster>
        </form>
      )}
    </Dialog>
  )
}
