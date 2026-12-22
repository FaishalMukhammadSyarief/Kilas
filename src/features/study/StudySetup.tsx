import { estimate } from './progress'
import { prepareSound } from '../../shared/sound/sound'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { ChevronDown, Clock3, Layers, Library, Play, RotateCcw, Shuffle, SlidersHorizontal, X } from 'lucide-react'
import type { Flashcard, Session } from '../../data/model'
import { scopeKey, selectCards, selectionOf } from '../../data/queues'
import { begin } from '../../data/sessions'
import { Menu } from '../../shared/ui/ActionMenu'
import { DeckIcon, Segments } from '../../shared/ui/Deck'
import { Progress } from '../../shared/ui/Progress'
import { Button, Choice } from '../../shared/ui/Controls'
import { useCollection } from '../decks/collection'
import { artwork, countLabel } from '../decks/decks'
import { choices, modeIcons, modes } from './modes'
import { SessionCards, type Preview } from './SessionCards'
import { SessionSettings, type Options } from './SessionSettings'
import controls from '../../shared/ui/Controls.module.css'
import styles from './StudySetup.module.css'

const defaults: Options = { filter: 'all', size: 'all' }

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

export function StudySetup({ onFreeReview }: { onFreeReview: (session: Session) => void }) {
  const { cards, decks, sessions, now, notify, week, preferences } = useCollection()
  const reviewed = week[week.length - 1]
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { state } = useLocation()
  const fromDeck = state?.fromDeck === true
  const fromProgress = state?.fromProgress === true
  const returnToOrigin = fromDeck || fromProgress
  const revisit = fromProgress && Array.isArray(state.revisit) ? new Set<string>(state.revisit) : undefined
  const deckId = params.get('deck') ?? undefined
  const deck = decks.find(d => d.id === deckId && !d.archived)
  const back = fromProgress ? '/progress' : deck ? '/deck/' + deck.id : '/today'
  const groups = choices.map(choice => {
    const selected = selectCards(cards, decks, deckId, choice.id, new Date(now))
    return choice.id === 'all' && revisit
      ? { ...choice, label: 'Repeated misses', cards: selected.filter(card => revisit.has(card.id)) }
      : { ...choice, cards: selected }
  })
  const paused = sessions.find(s => s.id === state?.sessionId && s.deckId === deckId && s.queue.length)
  const practice = paused?.mode === 'practice' || paused?.mode === 'marked'
  const [mode, setMode] = useState<typeof modes[number]['id']>(
    practice || revisit ? 'practice' : groups.find(g => g.id === 'due')!.cards.length ? 'review' : 'free'
  )
  const [previousPreview, setPreviousPreview] = useState<Preview>()
  const [options, setOptions] = useState<Options>(() => practice ? { ...defaults, filter: selectionOf(paused) } : defaults)
  const [editing, setEditing] = useState(false)
  const launch = preferences.transition
  const [busy, setBusy] = useState(false)
  const [starting, setStarting] = useState<string>()
  const scheduled = mode === 'review'
  const selection = scheduled ? 'due' : options.filter
  const { cards: candidates, label } = groups.find(g => g.id === selection)!
  const targeted = selection === 'all' && !!revisit
  const total = candidates.length
  const order = scheduled ? undefined : options.order
  const limit = options.size === 'all' ? total : Math.min(options.size, total)
  const preview = previewCards(candidates, order, limit)
  const currentPreview = { mode, cards: preview, queueKey: selection + limit + preview[0]?.id }
  const existing = mode === 'free' ? undefined : sessions.find(s =>
    s.id !== starting && s.queue.length && scopeKey(s) === scopeKey({ mode, deckId, selection }))
  const locked = busy || !!starting

  // Only launch once the live collection includes the first question.
  useEffect(() => {
    if (starting && sessions.some(s => s.id === starting)) {
      navigate('/study/' + starting, { replace: true, state: { fromDeck, fromProgress, startSession: launch } })
    }
  }, [starting, sessions, navigate, launch, fromDeck, fromProgress])

  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented || e.repeat || locked ||
        document.querySelector('dialog[open], [role=menu]:popover-open')) return
      if (returnToOrigin) navigate(-1)
      else navigate(back, { replace: true })
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [back, navigate, locked, returnToOrigin])

  async function start(replace?: Session) {
    if (!limit || locked) return
    const sound = prepareSound()
    setBusy(true)
    try {
      const result = await begin(mode, deckId, {
        size: limit, selection, order: order || targeted ? preview.map(card => card.id) : undefined, replace,
      })
      if (result) {
        sound?.('page')
        if (typeof result === 'string') setStarting(result)
        else {
          onFreeReview(result)
          navigate('/study/' + result.id, { replace: true, state: { fromDeck, fromProgress, startSession: launch, freeSetup: params.toString() } })
        }
      } else {
        notify({ tone: 'archive', message: 'No matching cards are available now.' })
      }
    } catch {
      notify({ tone: 'error', message: 'Could not start. Check the latest session and try again.' })
    } finally {
      setBusy(false)
    }
  }

  if (deckId && !deck) return <main className="startup">Deck unavailable<Link to="/today">Go to Today</Link></main>
  return (
    <main className={styles.setup}>
      <header inert={locked}>
        <Link to={back} onClick={event => {
          if (!returnToOrigin || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          navigate(-1)
        }} className={styles.brand} data-wordmark>kilas<span>.</span></Link>
        <Button variant="ghost" onClick={() => returnToOrigin ? navigate(-1) : navigate(back, { replace: true })}><X size={17}/>Close</Button>
      </header>
      <div className={styles.content}>
        <h1>
          <DeckIcon deckId={deck?.id} {...(deck ? artwork[deck.art] : { icon: Library, color: 'var(--color-mustard)' })} />
          <span title={deck?.name}>{deck?.name ?? 'All decks'}<span>.</span></span>
        </h1>
        <Segments prominent className={styles.modes} label="Learning mode" aria-describedby="mode-description" inert={locked}>
          {modes.map(({ id, title }) => (
            <Choice key={id} type="radio" name="mode" label={title.replace(' ', '\n')} icon={modeIcons[id]} checked={mode === id}
              onChange={() => {
                setPreviousPreview(currentPreview)
                setMode(id)
                setOptions({ ...options, size: 'all' })
              }} />
          ))}
        </Segments>
        <p id="mode-description" className={styles.description} aria-live="polite">{modes.find(m => m.id === mode)!.copy}</p>
        <SessionCards current={currentPreview} previous={previousPreview} onSettled={() => setPreviousPreview(undefined)} />
        <div className={styles.footer}>
          <div className={styles.summary} role="status">
            {limit > 0 && <>
              <strong><Layers size={17} aria-hidden/>{countLabel(limit, 'card')}{(targeted || selection !== 'all') && ' · ' + label}</strong>
              <span><Clock3 size={16} aria-hidden/>{estimate(limit)}</span>
              {order && <span><Shuffle size={16} aria-hidden/>{limit < total ? 'Random ' + limit + ' of ' + total : 'Shuffled'}</span>}
            </>}
            {scheduled && total <= 1 && <div className={styles.goal}>
              {reviewed} / {preferences.goal} reviewed
              <Progress label="Daily goal" value={Math.min(reviewed, preferences.goal)} max={preferences.goal} />
            </div>}
          </div>
          {(!scheduled || total > 1) && (
            <Button variant="secondary" size="large" disabled={locked} aria-haspopup="dialog" onClick={() => setEditing(true)}>
              <SlidersHorizontal size={17} aria-hidden/>Customize
            </Button>
          )}
          {existing ? (
            <Menu key={existing.revision} label="Study now" disabled={locked}
              className={`${controls.button} ${controls.primary}`} items={[
                { label: targeted ? 'Resume previous session' : 'Resume', icon: <Play size={17} aria-hidden/>, description: countLabel(existing.queue.length, 'card') + ' left',
                  run: () => navigate('/study/' + existing.id, { replace: true, state: { fromDeck, fromProgress, startSession: launch } }) },
                { label: 'Restart', icon: <RotateCcw size={17} aria-hidden/>, description: scheduled ? 'Ratings kept' : targeted ? 'Practice selected cards' : 'New queue',
                  run: () => void start(existing) },
              ]}>
              Study now <ChevronDown size={17} aria-hidden/>
            </Menu>
          ) : (
            <Button arrow size="large" disabled={!limit || locked} onClick={() => void start()}>Start session</Button>
          )}
        </div>
      </div>
      {editing && <SessionSettings options={options} scheduled={scheduled} groups={groups}
        onApply={setOptions} onClose={() => setEditing(false)} />}
    </main>
  )
}
