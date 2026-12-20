import { playSound, prepareSound } from '../../shared/sound/sound'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ChevronDown, Clock3, Layers, Library, Play, Shuffle, SlidersHorizontal, Stamp, Sunrise, X } from 'lucide-react'
import type { Flashcard, Session } from '../../data/model'
import { scopeKey, selectCards, selectionOf } from '../../data/queues'
import { begin } from '../../data/sessions'
import { Menu } from '../../shared/ui/ActionMenu'
import { DeckIcon } from '../../shared/ui/Deck'
import { Progress } from '../../shared/ui/Progress'
import { Button, Choice } from '../../shared/ui/Controls'
import { useCollection } from '../decks/collection'
import { artwork, countLabel } from '../decks/decks'
import { choices, modeIcons, modeName, modes } from './modes'
import { SessionCards, type Preview } from './SessionCards'
import { SessionSettings, type Options } from './SessionSettings'
import styles from './StudySetup.module.css'

const defaults: Options = { filter: 'all', size: 'all' }

const launches = [
  { id: 'horizon', label: 'Horizon', icon: Sunrise },
  { id: 'imprint', label: 'Imprint', icon: Stamp },
] as const
type Launch = typeof launches[number]['id']

function readLaunch(): Launch {
  try {
    return sessionStorage.getItem('kilas.launch') === 'imprint' ? 'imprint' : 'horizon'
  } catch {
    return 'horizon'
  }
}

function previewCards(cards: Flashcard[], order: string[] | undefined, limit: number) {
  if (!order) return cards.slice(0, limit)
  // Keep the draw stable across collection refreshes, dropping cards that no longer match.
  const remaining = new Map(cards.map(card => [card.id, card]))
  const result: Flashcard[] = []
  for (const id of order) {
    const card = remaining.get(id)
    if (card) result.push(card)
    remaining.delete(id)
    if (result.length === limit) return result
  }
  return result.concat([...remaining.values()]).slice(0, limit)
}

function ResumeSessions({ sessions }: { sessions: Session[] }) {
  const navigate = useNavigate()
  const items = sessions.map(session => {
    const label = choices.find(choice => choice.id === selectionOf(session))!.label
    const progress = session.mode === 'free' ? session.seen?.length + ' seen' : session.queue.length + ' left'
    return {
      value: session.id,
      label: modeName(session.mode) + ' · ' + label + ' · ' + progress,
      run: () => navigate('/study/' + session.id, { replace: true }),
    }
  })
  if (!items.length) return null
  if (items.length === 1) return (
    <Link className={styles.resume} to={'/study/' + items[0].value} replace aria-label={'Resume ' + items[0].label}>
      <Play size={15} aria-hidden/>Resume <span>{items[0].label}</span>
    </Link>
  )
  return (
    <Menu label="Resume session" className={styles.resume} items={items}>
      <Play size={15} aria-hidden/>Resume ({items.length})<ChevronDown size={15} aria-hidden/>
    </Menu>
  )
}

export function StudySetup() {
  const { cards, decks, sessions, now, notify, week, preferences } = useCollection()
  const reviewed = week[week.length - 1]
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const deckId = params.get('deck') ?? undefined
  const deck = decks.find(d => d.id === deckId && !d.archived)
  const back = deck ? '/deck/' + deck.id : '/today'
  const groups = choices.map(choice => ({
    ...choice, cards: selectCards(cards, decks, deckId, choice.id, new Date(now)),
  }))
  const [mode, setMode] = useState<typeof modes[number]['id']>(groups.find(g => g.id === 'due')!.cards.length ? 'review' : 'free')
  const [previousPreview, setPreviousPreview] = useState<Preview>()
  const [options, setOptions] = useState(defaults)
  const [editing, setEditing] = useState(false)
  const [launch, setLaunch] = useState(readLaunch)
  const [confirm, setConfirm] = useState<Session>()
  const [busy, setBusy] = useState(false)
  const [starting, setStarting] = useState<string>()
  const scheduled = mode === 'review'
  const selection = scheduled ? 'due' : options.filter
  const { cards: candidates, label } = groups.find(g => g.id === selection)!
  const total = candidates.length
  const order = scheduled ? undefined : options.order
  const limit = options.size === 'all' ? total : Math.min(options.size, total)
  const preview = previewCards(candidates, order, limit)
  const currentPreview = { mode, cards: preview, queueKey: selection + limit + preview[0]?.id }
  const paused = sessions.filter(s => s.id !== starting && s.deckId === deckId && s.queue.length)
  const existing = paused.find(s => scopeKey(s) === scopeKey({ mode, deckId, selection }))
  const locked = busy || !!starting
  if (confirm && !locked && (confirm.id !== existing?.id || confirm.revision !== existing.revision)) {
    setConfirm(undefined)
  }

  // Only launch once the live collection includes the first question.
  useEffect(() => {
    if (starting && sessions.some(s => s.id === starting)) {
      navigate('/study/' + starting, { replace: true, state: { startSession: launch } })
    }
  }, [starting, sessions, navigate, launch])

  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented || e.repeat || locked ||
        document.querySelector('dialog[open], [role=menu]:popover-open')) return
      if (confirm) setConfirm(undefined)
      else navigate(back, { replace: true })
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [back, navigate, confirm, locked])

  async function start() {
    if (!limit || locked) return
    const sound = prepareSound()
    setBusy(true)
    try {
      const id = await begin(mode, deckId, {
        size: limit, selection, order: order ? preview.map(card => card.id) : undefined, replace: confirm,
      })
      if (id) {
        sound?.('page')
        setStarting(id)
      } else {
        setConfirm(undefined)
        notify({ tone: 'archive', message: 'No matching cards are available now.' })
      }
    } catch {
      setConfirm(undefined)
      notify({ tone: 'error', message: 'Could not start. Check the latest session and try again.' })
    } finally {
      setBusy(false)
    }
  }

  if (deckId && !deck) return <main className="startup">Deck unavailable<Link to="/today">Go to Today</Link></main>
  return (
    <main className={styles.setup}>
      <header inert={locked}>
        <Link to={back} className={styles.brand} data-wordmark>kilas<span>.</span></Link>
        <div className={styles.launch} role="radiogroup" aria-label="Session transition">
          {launches.map(({ id, label, icon }) => (
            <Choice key={id} type="radio" name="transition" label={label} icon={icon} checked={launch === id}
              onChange={() => {
                playSound('detent')
                setLaunch(id)
                try {
                  sessionStorage.setItem('kilas.launch', id)
                } catch {
                  // The selection still applies to this launch without storage.
                }
              }} />
          ))}
        </div>
        <ResumeSessions sessions={paused} />
        <Button variant="ghost" onClick={() => navigate(back, { replace: true })}><X size={17}/>Close</Button>
      </header>
      <div className={styles.content}>
        <h1>
          <DeckIcon deckId={deck?.id} {...(deck ? artwork[deck.art] : { icon: Library, color: 'var(--color-mustard)' })} />
          <span title={deck?.name}>{deck?.name ?? 'All decks'}<span>.</span></span>
        </h1>
        <div className={styles.modes} role="radiogroup" aria-label="Learning mode" aria-describedby="mode-description" inert={locked}>
          {modes.map(({ id, title }) => (
            <Choice key={id} type="radio" name="mode" label={title.replace(' ', '\n')} icon={modeIcons[id]} checked={mode === id}
              onChange={() => {
                playSound('detent')
                setConfirm(undefined)
                setPreviousPreview(currentPreview)
                setMode(id)
                setOptions({ ...options, size: 'all' })
              }} />
          ))}
        </div>
        <p id="mode-description" className={styles.description} aria-live="polite">{modes.find(m => m.id === mode)!.copy}</p>
        <SessionCards current={currentPreview} previous={previousPreview} onSettled={() => setPreviousPreview(undefined)} />
        <div className={styles.footer}>
          <div className={styles.summary} role="status" aria-hidden={!!confirm}>
            {limit > 0 && <>
              <strong><Layers size={17} aria-hidden/>{countLabel(limit, 'card')}{selection !== 'all' && ' · ' + label}</strong>
              <span><Clock3 size={16} aria-hidden/>About {Math.ceil(limit / 2)} min</span>
              {order && <span><Shuffle size={16} aria-hidden/>{limit < total ? 'Random ' + limit + ' of ' + total : 'Shuffled'}</span>}
            </>}
            {scheduled && total <= 1 && <div className={styles.goal}>
              {reviewed} / {preferences.goal} reviewed
              <Progress label="Daily goal" value={Math.min(reviewed, preferences.goal)} max={preferences.goal} />
            </div>}
          </div>
          {(existing || confirm) && <div id="restart-note" className={styles.restart} role="status" aria-hidden={!confirm}>
            <strong>Replace unfinished session?</strong>
            <span>Past ratings and review dates stay saved.</span>
          </div>}
          {(confirm || !scheduled || total > 1) && (
            <Button variant="secondary" size="large" disabled={locked} aria-haspopup={confirm ? undefined : 'dialog'}
              onClick={() => confirm ? setConfirm(undefined) : setEditing(true)}>
              {confirm ? 'Cancel' : <><SlidersHorizontal size={17} aria-hidden/>Customize</>}
            </Button>
          )}
          <Button arrow size="large" disabled={!limit || locked} aria-describedby={confirm ? 'restart-note' : undefined}
            onKeyDown={e => { if (e.repeat && e.key === 'Enter') e.preventDefault() }}
            onClick={e => {
              if (existing && !confirm) setConfirm(existing)
              else if (!confirm || e.detail < 2) void start()
            }}>
            {confirm ? 'Restart now' : existing ? 'Restart session' : 'Start session'}
          </Button>
        </div>
      </div>
      {editing && <SessionSettings options={options} scheduled={scheduled} groups={groups}
        onApply={setOptions} onClose={() => setEditing(false)} />}
    </main>
  )
}
