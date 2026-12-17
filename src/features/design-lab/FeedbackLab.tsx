import { useState } from 'react'
import { Archive, ArrowUpRight, CheckCircle2, CircleAlert, RotateCcw, Zap } from 'lucide-react'
import { Button, Dropdown } from '../../shared/ui/Controls'
import { EmptyState, type Scene } from '../../shared/ui/EmptyState'
import { Card } from '../../shared/ui/Layout'
import type { Notice } from '../../shared/ui/Toast'
import styles from './Previews.module.css'
import toast from './ToastLab.module.css'

const scenes = {
  decks: ['No decks', 'Your first deck', 'Give related cards a home. Start with a topic you want to remember.', 'Add sample deck'],
  cards: ['No cards', 'A blank canvas', 'Start with one question and a short answer on the other side.', 'Add sample card'],
  search: ['No results', 'No results found', 'Nothing matched “volcanic rocks”. Try a shorter search or clear your filters.', 'Clear search'],
  reviews: ['No reviews', 'All caught up!', 'No reviews due. Take a break or revisit a favorite deck.', 'View sample deck'],
}

export function EmptyLab() {
  const [scene, setScene] = useState<Scene>('decks')
  const [filled, setFilled] = useState(false)
  const [, title, description, action] = scenes[scene]
  return (
    <Card>
      <div className={styles.heading}>
        <h2>Empty states</h2>
        <Dropdown aria-label="Empty state" value={scene} onChange={event => {
          setScene(event.target.value as Scene)
          setFilled(false)
        }}>
          {Object.entries(scenes).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}
        </Dropdown>
      </div>
      {filled ? (
        <div className={toast.result}>
          <Zap aria-hidden />
          <strong>{scene === 'cards' ? 'What is the unit of power?' : 'Electric circuits'}</strong>
          <p>{scene === 'cards' ? 'The watt (W).' : '48 cards'}</p>
          <Button variant="secondary" onClick={() => setFilled(false)}><RotateCcw size={16} />Reset preview</Button>
        </div>
      ) : (
        <EmptyState scene={scene} title={title} description={description}>
          <Button arrow onClick={() => setFilled(true)}>{action}</Button>
        </EmptyState>
      )}
    </Card>
  )
}

export function ToastLab({ notify }: { notify: (notice: Notice) => void }) {
  const [archived, setArchived] = useState(false)
  return (
    <Card>
      <div className={styles.heading}><h2>Toast notifications</h2></div>
      <div className={toast.list}>
        <button type="button" onClick={() => notify({ message: 'Card saved.' })}>
          <CheckCircle2 /><span>Save a card<small>Success</small></span><ArrowUpRight />
        </button>
        <button type="button" onClick={() => {
          setArchived(!archived)
          notify({ message: archived ? 'Deck restored.' : 'Deck moved to archive.', tone: 'archive', undo: () => setArchived(archived) })
        }}>
          <Archive /><span>{archived ? 'Restore' : 'Archive'} “Botany”<small>With undo</small></span><ArrowUpRight />
        </button>
        <button type="button" onClick={() => notify({ message: 'Could not import file.', tone: 'error' })}>
          <CircleAlert /><span>Simulate failed import<small>Error</small></span><ArrowUpRight />
        </button>
      </div>
    </Card>
  )
}
