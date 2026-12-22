import { useState } from 'react'
import { Minus, Plus, Shuffle } from 'lucide-react'
import type { Flashcard, Selection } from '../../data/model'
import { shuffle as shuffleCards } from '../../engine/review'
import { Button, Choice, Dropdown } from '../../shared/ui/Controls'
import { Dialog } from '../../shared/ui/Overlays'
import { countLabel } from '../decks/decks'
import type { choices } from './modes'
import styles from './StudySetup.module.css'

export type Options = { size: 'all' | number; order?: string[]; filter: Selection }

type SettingsProps = {
  options: Options
  scheduled: boolean
  groups: (Omit<typeof choices[number], 'label'> & { label: string; cards: Flashcard[] })[]
  onApply: (options: Options) => void
  onClose: () => void
}

export function SessionSettings({ options, scheduled, groups, onApply, onClose }: SettingsProps) {
  const [filter, setFilter] = useState(options.filter)
  const [shuffle, setShuffle] = useState(!!options.order)
  const [size, setSize] = useState(String(options.size))
  const group = groups.find(g => g.id === (scheduled ? 'due' : filter))!
  const total = group.cards.length
  const limit = size === 'all' || total <= 1 ? total : Number(size)
  const valid = Number.isInteger(limit) && limit > 0 && limit <= total

  function adjust(delta: number) {
    const next = Math.max(1, Math.min(total, Math.floor(limit) + delta))
    setSize(next === total ? 'all' : String(next))
  }

  return (
    <Dialog title="Customize session" onClose={onClose}>
      {close => (
        <form className={styles.settings} onSubmit={event => {
          event.preventDefault()
          if (!valid) return
          const order = scheduled ? options.order : shuffle ? shuffleCards(group.cards.map(card => card.id)) : undefined
          onApply({ filter, order, size: limit === total ? 'all' : limit })
          close()
        }} noValidate>
          {scheduled ? <p>{countLabel(total, 'card')} due now. Reviews count toward your daily goal.</p> : <>
            <div className={styles.field}>
              Choose cards
              <Dropdown aria-label="Choose cards" value={filter} icon={group.icon}
                options={groups.map(({ id, label, cards, icon: Icon }) => ({
                  value: id, label: label + ' · ' + cards.length, icon: <Icon size={16} />,
                }))}
                onChange={value => { setFilter(value as Selection); setSize('all') }} />
            </div>
            {total > 1 && <Choice type="switch" label="Shuffle" icon={Shuffle} checked={shuffle}
              onChange={event => setShuffle(event.target.checked)} />}
          </>}
          {total > 1 && <div className={styles.field} role="group" aria-label="Session size">
            Session size
            <div className={styles.sizes}>
              {['all', ...[5, 10, 20].filter(n => n < total)].map(n => (
                <button type="button" key={n} aria-pressed={limit === (n === 'all' ? total : n)}
                  onClick={() => setSize(String(n))}>{n === 'all' ? 'All' : n}</button>
              ))}
              <div className={styles.stepper}>
                <button type="button" aria-label="Decrease size" disabled={limit <= 1} onClick={() => adjust(-1)}><Minus size={17}/></button>
                <input aria-label="Custom size" type="number" min={1} max={total} inputMode="numeric"
                  value={size === 'all' ? total : size} onFocus={event => event.target.select()}
                  aria-invalid={!valid} onChange={event => setSize(event.target.value)}/>
                <button type="button" aria-label="Increase size" disabled={limit >= total} onClick={() => adjust(1)}><Plus size={17}/></button>
              </div>
            </div>
            {!valid && <p className={styles.error} role="alert">Enter a whole number from 1 to {total}.</p>}
          </div>}
          {!scheduled && <p role="status">
            {total ? shuffle && valid && limit < total
              ? 'Apply to preview a random selection of ' + limit + ' cards.'
              : 'This session won’t change your review schedule or daily goal.'
              : filter === 'bookmarked' ? 'Bookmark cards to include them here.'
              : filter === 'difficult' ? 'No cards were last rated Again, Hard or Not yet.'
              : filter === 'due' ? 'No cards are due. Choose a different selection.'
              : 'Add cards to start studying.'}
          </p>}
          <div className={styles.actions}>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={!valid}>Apply</Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
