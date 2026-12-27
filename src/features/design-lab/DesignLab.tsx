import { clips, cues } from '../../shared/sound/clips'
import { playSound, useSoundSettings } from '../../shared/sound/sound'
import { useState } from 'react'
import {
  Bookmark, CheckCircle2, CircleAlert, CircleX, Heart, Info,
  Leaf, LoaderCircle, Plus, Search, Shuffle, Zap,
} from 'lucide-react'
import { Button, Choice, Dropdown, Feedback, IconButton, Input } from '../../shared/ui/Controls'
import { DeckCard, LayoutSwitch } from '../../shared/ui/Deck'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Card, Cluster, Grid, Stack } from '../../shared/ui/Layout'
import { Dialog } from '../../shared/ui/Overlays'
import { Toast, type Notice } from '../../shared/ui/Toast'
import { CollectionLab } from './CollectionLab'
import { EmptyLab, ToastLab } from './FeedbackLab'
import { DropzoneLab, TextareaLab } from './FieldLab'
import { ProgressLab, RatingLab, SurfaceLab } from './StudyLab'
import { MotionLab } from './MotionLab'
import { PrintLab } from './PrintLab'
import { Masthead } from './Masthead'
import { Palette, Typography } from './Specimens'
import styles from './DesignLab.module.css'

function Actions() {
  const [dialog, setDialog] = useState('')
  const [favorite, setFavorite] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  return (
    <Card>
      <h2>Buttons</h2>
      <Cluster className={styles.examples}>
        <Button arrow onClick={() => setDialog('Primary')}>Primary</Button>
        <Button variant="accent" onClick={() => setDialog('Accent')}>Accent</Button>
        <Button variant="secondary" onClick={() => setDialog('Secondary')}>Secondary</Button>
        <Button variant="ghost" onClick={() => setDialog('Ghost')}>Ghost</Button>
        <IconButton variant="primary" icon={Plus} label="Open dialog" onClick={() => setDialog('Icon button')} />
        <IconButton variant="secondary" icon={Heart} label="Favorite" aria-pressed={favorite}
          onClick={() => setFavorite(!favorite)} />
        <IconButton variant="secondary" icon={Bookmark} label="Bookmark" aria-pressed={bookmarked}
          onClick={() => setBookmarked(!bookmarked)} />
        <Button disabled>Disabled</Button>
        <Button variant="danger" onClick={() => setDialog('Danger')}>Danger</Button>
      </Cluster>
      {dialog && (
        <Dialog title={dialog + ' button'} onClose={() => setDialog('')}>
          {close => (
            <>
              <p>This is a dialog preview. Press Escape or use either button to close it.</p>
              <Cluster>
                <Button variant="secondary" onClick={close}>Cancel</Button>
                <Button variant={dialog === 'Danger' ? 'danger' : 'primary'} onClick={close}>Confirm</Button>
              </Cluster>
            </>
          )}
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
        <Dropdown aria-label="Input state" value={invalid ? 'Error' : 'Default'} onChange={value => setInvalid(value === 'Error')}
          options={['Default', 'Error']} />
      </div>
      <Stack>
        <Input label="Search" type="search" placeholder="Search decks…" icon={Search}
          error={invalid ? 'Enter at least two characters.' : undefined} />
        <div className={styles.choices}>
          <LayoutSwitch />
          <Choice type="checkbox" label="Starred" defaultChecked />
          <Choice type="switch" label="Shuffle" icon={Shuffle} defaultChecked />
        </div>
      </Stack>
    </Card>
  )
}

const decks = [
  { name: 'Deck card', count: 48, icon: Zap, color: 'var(--color-highlight)', sample: 'What is the SI unit of electric current?', answer: 'Ampere' },
  { name: 'Botany', count: 32, icon: Leaf, color: '#a1c7ac', sample: 'Which pigment gives leaves their green color?', answer: 'Chlorophyll' },
]

function DeckCards() {
  const [preview, setPreview] = useState<typeof decks[number]>()
  return (
    <Card>
      <h2>Deck cards</h2>
      <Stack className={styles.examples}>
        {decks.map(deck => {
          const { name, count, icon: Icon, color } = deck
          return (
            <DeckCard key={name} icon={Icon} color={color} onClick={() => setPreview(deck)}>
              {name}
              <small>{count} cards</small>
            </DeckCard>
          )
        })}
      </Stack>
      {preview && (
        <Dialog title={preview.name} onClose={() => setPreview(undefined)}>
          <p>{preview.sample}</p>
          <strong>{preview.answer}</strong>
        </Dialog>
      )}
    </Card>
  )
}

function States() {
  const [state, setState] = useState('Messages')
  return (
    <Card>
      <div className={styles.heading}>
        <h2>Feedback</h2>
        <Dropdown aria-label="Feedback state" value={state} onChange={setState}
          options={['Messages', 'Empty', 'Loading']} />
      </div>
      {state === 'Messages' && (
        <Stack>
          <Feedback tone="success"><CheckCircle2 size={18} />Changes saved.</Feedback>
          <Feedback tone="warning"><CircleAlert size={18} />Your changes are unsaved.</Feedback>
          <Feedback tone="error"><CircleX size={18} />Couldn’t save changes.</Feedback>
          <Feedback tone="info"><Info size={18} />You’re working offline.</Feedback>
        </Stack>
      )}
      {state === 'Empty' && (
        <EmptyState scene="cards" title="No bookmarks yet" description="Bookmark a card to find it here later." />
      )}
      {state === 'Loading' && <Feedback tone="info"><LoaderCircle className={styles.spinner} size={18} aria-hidden />Loading preview…</Feedback>}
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

function SoundLab() {
  const { enabled } = useSoundSettings()
  return (
    <Card>
      <h2>Sound effects</h2>
      <Stack className={styles.examples}>
        {!enabled && <p>Enable sound effects in Settings to listen.</p>}
        {Array.from(new Set(cues.map(cue => clips[cue].group))).map(group => (
          <Stack key={group}>
            <h3>{group}</h3>
            <Cluster>
              {cues.filter(cue => clips[cue].group === group).map(cue => (
                <Button key={cue} disabled={!enabled} size="small" variant="secondary"
                  onClick={() => playSound(cue, true)}>
                  {cue} · {clips[cue].ms} ms
                </Button>
              ))}
            </Cluster>
          </Stack>
        ))}
      </Stack>
    </Card>
  )
}

export default function DesignLab() {
  const [notice, setNotice] = useState<(Notice & { id: number })>()
  function notify(next: Notice) {
    setNotice(previous => ({ ...next, id: (previous?.id ?? 0) + 1 }))
  }

  return (
    <Stack className={styles.lab}>
      <Masthead />
      <MotionLab />
      <PrintLab />
      <Grid>
        <Palette />
        <Typography />
        <Actions />
        <Controls />
        <DeckCards />
        <States />
        <CollectionLab notify={notify} />
        <EmptyLab />
        <ToastLab notify={notify} />
        <TextareaLab />
        <DropzoneLab />
        <SurfaceLab />
        <RatingLab />
        <ProgressLab />
        <SoundLab />
        <TokenExamples />
      </Grid>
      {notice && <Toast {...notice} onDismiss={() => setNotice(undefined)} />}
    </Stack>
  )
}
