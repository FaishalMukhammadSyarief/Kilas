import { useState } from 'react'
import { Button, Dropdown, Input } from '../../shared/ui/Controls'
import { DeckIcon } from '../../shared/ui/Deck'
import { Cluster } from '../../shared/ui/Layout'
import { Dialog } from '../../shared/ui/Overlays'
import { useLocation, useNavigate } from 'react-router'
import { saveDeck } from '../../data/records'
import { nameKey } from '../../data/validate'
import { useCollection } from './collection'
import { artwork, type Deck } from './decks'
import styles from './DeckDialog.module.css'

export type DeckPanel =
  | { mode: 'create'; folder: string; bookmarked: boolean }
  | { mode: 'edit' | 'move'; deck: Deck }

type Props = { panel: DeckPanel; onClose: () => void }

export function DeckDialog({ panel, onClose }: Props) {
  const { folders, decks, save } = useCollection()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const deck = panel.mode === 'create' ? undefined : panel.deck
  const [name, setName] = useState(deck?.name ?? '')
  const [art, setArt] = useState<Deck['art']>(deck?.art ?? 'Book')
  const [folder, setFolder] = useState(panel.mode === 'create' ? panel.folder : panel.deck.folder)
  const moving = panel.mode === 'move'
  const duplicate = decks.some(d => d.id !== deck?.id && nameKey(d.name) === nameKey(name))

  return (
    <Dialog title={moving ? 'Move deck' : deck ? 'Edit deck' : 'New deck'} onClose={onClose} canDismiss={() => !busy}>
      {close => (
        <form className={styles.form} onSubmit={async event => {
          event.preventDefault()
          if (!name.trim() || duplicate || busy) return
          setBusy(true)
          const changes = { name: name.trim(), art, folder }
          const id = deck?.id ?? crypto.randomUUID()
          const ok = await save(saveDeck(id, changes, deck, panel.mode === 'create' && panel.bookmarked),
            deck ? { message: moving ? 'Deck moved.' : 'Deck updated.' } : undefined, 'save')
          if (!ok) {
            setBusy(false)
            setFailed(true)
            return
          }
          close()
          if (!deck) navigate('/deck/' + id, { state: { origin: pathname, returnId: 'deck-' + id } })
        }}>
          {moving ? <strong>{name}</strong> : <>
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
          </>}
          <div className={styles.folder}>
            <label htmlFor="deck-folder">Folder</label>
            <Dropdown id="deck-folder" aria-label="Folder" value={folder} onChange={setFolder}
              options={[{ value: '', label: 'No folder' }, ...folders.map(f => ({ value: f.id, label: f.name }))]} />
          </div>
          {failed && <p role="alert">Could not save. Check the folder, name and latest deck details.</p>}
          <Cluster className={styles.actions}>
            <Button variant="secondary" disabled={busy} onClick={close}>Cancel</Button>
            <Button type="submit" disabled={!name.trim() || duplicate || busy || (moving && folder === deck?.folder)}>{moving ? 'Move deck' : deck ? 'Apply changes' : 'Create deck'}</Button>
          </Cluster>
        </form>
      )}
    </Dialog>
  )
}
