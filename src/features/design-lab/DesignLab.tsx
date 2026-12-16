import { useState } from 'react'
import {
  ArrowUpRight, Bookmark, CheckCircle2, CircleAlert, CircleX, Heart, Info,
  LayoutGrid, Leaf, List, LoaderCircle, Plus, Search, Shuffle, Zap,
} from 'lucide-react'
import { Button, Choice, Dropdown, Feedback, IconButton, Input } from '../../shared/ui/Controls'
import { Card, Cluster, Grid, Stack } from '../../shared/ui/Layout'
import { Dialog } from '../../shared/ui/Overlays'
import { Masthead } from './Masthead'
import { Palette, Typography } from './Specimens'
import styles from './DesignLab.module.css'

function Actions() {
  const [dialog, setDialog] = useState('')
  const [saved, setSaved] = useState(false)
  return (
    <Card>
      <h2>Buttons</h2>
      <Cluster className={styles.examples}>
        <Button onClick={() => setDialog('Primary')}>
          Primary <span className={styles.arrow}><ArrowUpRight size={12} strokeWidth={2.5} aria-hidden /></span>
        </Button>
        <Button variant="accent" onClick={() => setDialog('Accent')}>Accent</Button>
        <Button variant="secondary" onClick={() => setDialog('Secondary')}>Secondary</Button>
        <Button variant="ghost" onClick={() => setDialog('Ghost')}>Ghost</Button>
        <IconButton variant="primary" icon={Plus} label="Open dialog" onClick={() => setDialog('Icon button')} />
        <IconButton variant="secondary" icon={Heart} label="Favorite" aria-pressed={saved}
          className={saved ? styles.saved : ''} onClick={() => setSaved(!saved)} />
        <Button disabled>Disabled</Button>
        <Button variant="danger" onClick={() => setDialog('Danger')}>Danger</Button>
      </Cluster>
      {dialog && (
        <Dialog title={dialog + ' button'} onClose={() => setDialog('')}>
          <p>This is a dialog preview. Press Escape or use either button to close it.</p>
          <Cluster>
            <Button variant="secondary" onClick={() => setDialog('')}>Cancel</Button>
            <Button variant={dialog === 'Danger' ? 'danger' : 'primary'} onClick={() => setDialog('')}>Confirm</Button>
          </Cluster>
        </Dialog>
      )}
    </Card>
  )
}

function Controls() {
  const [invalid, setInvalid] = useState(false)
  return (
    <Card>
      <div className={styles.heading}>
        <h2>Form controls</h2>
        <Dropdown aria-label="Input state" onChange={event => setInvalid(event.target.value === 'Error')}>
          <option>Default</option>
          <option>Error</option>
        </Dropdown>
      </div>
      <Stack>
        <Input label="Search" type="search" placeholder="Search decks…" icon={Search}
          error={invalid ? 'Enter at least two characters.' : undefined} />
        <div className={styles.choices}>
          <div className={styles.segments} role="radiogroup" aria-label="Deck layout">
            <Choice type="radio" name="layout" value="grid" label="Grid" icon={LayoutGrid} defaultChecked />
            <Choice type="radio" name="layout" value="list" label="List" icon={List} />
          </div>
          <Choice type="checkbox" label="Starred" defaultChecked />
          <Choice type="switch" label="Shuffle" icon={Shuffle} defaultChecked />
        </div>
      </Stack>
    </Card>
  )
}

function DeckCards() {
  return (
    <Card>
      <h2>Deck cards</h2>
      <Stack className={styles.examples}>
        {[
          { name: 'Deck card', count: 48, icon: Zap, color: 'var(--color-highlight)' },
          { name: 'Botany', count: 32, icon: Leaf, color: '#a1c7ac' },
        ].map(({ name, count, icon: Icon, color }) => (
          <div key={name} className={styles.deck}>
            <span style={{ background: color }}><Icon size={22} strokeWidth={1.8} aria-hidden /></span>
            <p>{name}</p>
            <small>{count} cards</small>
          </div>
        ))}
      </Stack>
    </Card>
  )
}

function States() {
  const [state, setState] = useState('Messages')
  return (
    <Card>
      <div className={styles.heading}>
        <h2>Feedback</h2>
        <Dropdown aria-label="Feedback state" onChange={event => setState(event.target.value)}>
          <option>Messages</option>
          <option>Empty</option>
          <option>Loading</option>
        </Dropdown>
      </div>
      {state === 'Messages' && (
        <Stack>
          <Feedback tone="success"><CheckCircle2 size={18} />Changes saved.</Feedback>
          <Feedback tone="warning"><CircleAlert size={18} />Your changes are unsaved.</Feedback>
          <Feedback tone="error"><CircleX size={18} />Couldn’t save changes.</Feedback>
          <Feedback tone="info"><Info size={18} />You’re working offline.</Feedback>
        </Stack>
      )}
      {state === 'Empty' && <Feedback tone="info"><Bookmark size={18} />No bookmarks yet.</Feedback>}
      {state === 'Loading' && <Feedback tone="info"><LoaderCircle size={18} />Loading preview…</Feedback>}
    </Card>
  )
}

function TokenExamples() {
  return (
    <>
      <Card>
        <h2>Spacing & shape</h2>
        <Stack className={styles.examples}>
          {['unit', '2', '3', '4', '5', '6', '8'].map(step => (
            <div key={step} className={styles.measure}>
              <span>{step === 'unit' ? 4 : Number(step) * 4} px</span>
              <i style={{ width: `var(--space-${step})` }} />
            </div>
          ))}
          <p>Controls use an 8 px radius. Cards use 12 px.</p>
        </Stack>
      </Card>
      <Card>
        <h2>Theme colors</h2>
        <Stack className={styles.examples}>
          {['background', 'surface', 'text', 'muted', 'border', 'primary', 'accent'].map(role => (
            <div key={role} className={styles.role}>
              <i style={{ background: `var(--color-${role})` }} />
              <code>--color-{role}</code>
            </div>
          ))}
        </Stack>
      </Card>
    </>
  )
}

export default function DesignLab() {
  return (
    <Stack className={styles.lab}>
      <Masthead />
      <Grid>
        <Palette />
        <Typography />
        <Actions />
        <Controls />
        <DeckCards />
        <States />
        <TokenExamples />
      </Grid>
    </Stack>
  )
}
