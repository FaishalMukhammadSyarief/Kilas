import { playSound, prepareSound, setSoundSettings, useSoundSettings } from '../../shared/sound/sound'
import { useEffect, useLayoutEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeftRight, Check, Shuffle, Undo2, Volume2, VolumeX, X } from 'lucide-react'
import { bookmarkCard } from '../../data/records'
import type { Flashcard, Session } from '../../data/model'
import { browse, rate, syncFreeReview, type Browse, type UndoRating } from '../../data/sessions'
import { ratings, type Rating } from '../../engine/review'
import { Button } from '../../shared/ui/Controls'
import { DeckIcon } from '../../shared/ui/Deck'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Progress } from '../../shared/ui/Progress'
import { FlashcardSurface, RatingControls } from '../../shared/ui/Study'
import { useProgressValue } from '../../shared/ui/useProgressValue'
import { useCollection } from '../decks/collection'
import { artwork, formatCardNumber, type Deck } from '../decks/decks'
import { modeName, modeIcons } from './modes'
import { QuietLandscape } from './QuietLandscape'
import { CardPrint, QuestionPrint } from './CardPrint'
import { SessionSummary } from './SessionSummary'
import styles from './StudyPlayer.module.css'

function useNavigation(session: Session | undefined, setReview: (next: Session) => void) {
  const [cursor, setCursor] = useState({ revision: '', index: 0, action: 'next' as Browse, pull: 0 })
  const single = session?.queue.length === 1
  const free = session?.mode === 'free'
  const index = free ? session.position ?? 0 : cursor.revision === session?.revision ? cursor.index : 0

  function move(action: Browse, pull = 0) {
    if (!session) return
    const direction = action === 'previous' ? -1 : 1
    const length = session.queue.length
    setCursor({ revision: session.revision, index: (index + direction + length) % length, action, pull })
    if (!free) return
    const cues = { next: 'page', previous: 'page', shuffle: 'shuffle', reverse: 'back', finish: 'complete' } as const
    setReview(browse(session, action))
    playSound(cues[action])
  }
  useEffect(() => {
    if (!session) return
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || document.querySelector('dialog[open], [role=menu]:popover-open')) return
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      if (free && e.key === 'r') void move('reverse')
      if (single) return
      if (free && e.key === 's') void move('shuffle')
      if (e.target instanceof HTMLElement && e.target.closest('pre, [tabindex="0"]:not(button)')) return
      if (e.key === 'ArrowLeft') void move('previous')
      if (e.key === 'ArrowRight') void move('next')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  return {
    index,
    action: cursor.action,
    pull: cursor.pull,
    swipe: single ? undefined : (step: number, pull: number) => move(step > 0 ? 'next' : 'previous', pull),
    tools: free && (
      <div className={styles.tools} role="group" aria-label="Review options">
        {!single && <Button variant="ghost" aria-keyshortcuts="S" onClick={() => move('shuffle')}>
          <Shuffle size={16} aria-hidden/>Shuffle
        </Button>}
        <Button variant="ghost" aria-keyshortcuts="R" aria-pressed={!!session.reversed} onClick={() => move('reverse')}>
          <ArrowLeftRight size={16} aria-hidden/>Reverse sides
        </Button>
      </div>
    ),
    finish: free && <Button variant="secondary" onClick={() => move('finish')}><Check size={16}/>Finish</Button>,
  }
}

type Hand = {
  number: number
  session: Session; deck: Deck; card: Flashcard; remember: (undo: UndoRating) => void
  controls: ReturnType<typeof useNavigation>
}

// Keep the actual outgoing face mounted, including its flip angle and scroll position.
// Only the active sheet can receive input. A fast second move retires the older one.
function CardStack({ hand }: { hand?: Hand }) {
  const [{ top, last, turn, cycle, pull }, setStack] = useState<{
    top?: Hand; last?: Hand; turn: number; cycle?: Browse; pull?: number
  }>({ top: hand, turn: 0 })
  if (hand?.session.revision !== top?.session.revision || hand?.card.id !== top?.card.id) {
    // Reverse changes the starting side of this same sheet. Keep its flip angle and focus.
    if (hand && top && hand.card.id === top.card.id && hand.session.reversed !== top.session.reversed) {
      setStack({ top: hand, turn })
    } else {
      const browsing = hand && (hand.session.mode === 'free' || top?.session.revision === hand.session.revision)
      setStack({
        top: hand, last: matchMedia('(prefers-reduced-motion: reduce)').matches ? undefined : top, turn: turn + 1,
        cycle: browsing ? hand.controls.action : 'next', pull: browsing ? hand.controls.pull : 0,
      })
    }
  }
  const deck = hand?.deck ?? last?.deck
  if (!deck) return null
  return (
    <div className={styles.desk} data-finishing={!hand}>
      <h2 className={styles.title}><DeckIcon {...artwork[deck.art]} deckId={deck.id}/><span title={deck.name}>{deck.name}</span></h2>
      <div className={styles.stack} data-cycle={last && cycle}
        style={{ '--pull': last ? pull : 0 } as CSSProperties}>
        {last && <Round key={turn - 1} {...last} leave={() => setStack({ top, turn })} />}
        {hand && <Round key={turn} {...hand} />}
      </div>
      {(hand ?? last)?.controls.tools}
    </div>
  )
}

function Round({ session, deck, card, number, remember, controls, leave }: Hand & { leave?: () => void }) {
  const { preferences, save, notify, cards, cardNumbers } = useCollection()
  const [answer, setAnswer] = useState(false)
  const [selected, setSelected] = useState('')
  const practice = session.mode !== 'review'
  const free = session.mode === 'free'

  function adjacent(step: number) {
    const queue = session.queue
    const id = queue[(controls.index + step + queue.length) % queue.length]
    const other = cards.find(c => c.id === id)
    if (!other) return
    return {
      cardId: id, number: formatCardNumber(cardNumbers.get(id)!), bookmarked: other.bookmarked,
      markdown: other.markdown, text: session.reversed ? other.back : other.front,
    }
  }

  async function grade(rating: Rating) {
    if (selected || !answer || free) return
    const sound = prepareSound()
    setSelected(practice ? (rating === 'Good' ? 'Remembered' : 'Not yet') : rating)
    try {
      const result = await rate(session, rating, remember, card.id)
      if (result.accepted) {
        sound?.(result.completed ? 'complete' : rating)
        return
      }
      notify({ tone: 'error', message: 'This question has changed. Your rating was not applied.' })
    } catch {
      notify({ tone: 'error', message: 'Could not save your answer. Try again.' })
    }
    setSelected('')
  }

  useEffect(() => {
    if (free || !answer || selected || leave) return
    function shortcut(event: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if (event.repeat || event.metaKey || event.altKey || event.ctrlKey) return
      const choices: readonly Rating[] = practice ? ['Again', 'Good'] : ratings
      const label = choices[Number(event.key) - 1]
      if (label) void grade(label)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })

  return (
    <section className={styles.round} data-saving={!!selected} aria-label="Flashcard" inert={!!leave} aria-hidden={!!leave}
      onAnimationEnd={event => { if (event.target === event.currentTarget) leave?.() }}>
      <FlashcardSurface direction={preferences.direction} deck={deck.name} icon={artwork[deck.art].icon}
        onSwipe={controls.swipe} adjacent={adjacent} leaving={!!leave} number={formatCardNumber(number)}
        depth={Math.min(3, session.queue.length)} art={{ question: <QuestionPrint mode={session.mode}/>, answer: <CardPrint mode={session.mode}/> }}
        front={card.front} back={card.back} cardId={card.id} markdown={card.markdown} reversed={session.reversed} bookmarked={card.bookmarked} onFlip={setAnswer}
        onBookmark={() => save(bookmarkCard(card), undefined, card.bookmarked ? 'unmark' : 'bookmark')} />
      {!free && <div className={styles.response}>
        {answer && (!leave || selected) && <RatingControls mode={practice ? 'mastery' : 'recall'} value={selected} session
            onRate={label => grade(practice ? label === 'Remembered' ? 'Good' : 'Again' : label as Rating)} />
        }
      </div>}
    </section>
  )
}

export function StudyPlayer({ initialReview }: { initialReview?: Session }) {
  const { id } = useParams()
  const { cards, cardNumbers, decks, sessions, notify } = useCollection()
  const navigate = useNavigate()
  const { enabled } = useSoundSettings()
  const soundLabel = enabled ? 'Mute sounds' : 'Enable sounds'
  const [review, setReview] = useState(initialReview)
  const active = useMemo(() => review && syncFreeReview(review, cards, decks), [review, cards, decks])
  if (active !== review) setReview(active)
  const session = active ?? sessions.find(s => s.id === id)
  const [undo, setUndo] = useState<UndoRating>()
  const canUndo = undo && undo.revision === session?.revision
  const free = session?.mode === 'free' && session.queue.length > 0
  const controls = useNavigation(session?.queue.length ? session : undefined, setReview)
  const done = free ? session.seen?.length ?? 0 : session?.done ?? 0
  const total = (session?.queue.length ?? 0) + (free ? 0 : done)
  const displayed = useProgressValue(done)
  const card = cards.find(c => c.id === session?.queue[controls.index])
  const deck = decks.find(d => d.id === card?.deckId)
  const returnTo = session?.deckId ? '/deck/' + session.deckId : '/today'
  async function revert() {
    if (!canUndo) return
    const sound = prepareSound()
    setUndo(undefined)
    try {
      await undo.run()
      sound?.('undo')
      notify({ message: 'Rating undone.' })
    } catch {
      notify({ tone: 'error', message: 'Unable to undo. Check the latest card and session.' })
    }
  }
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [id, card?.id])
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.defaultPrevented || document.querySelector('dialog[open], [role=menu]:popover-open')) return
      if (e.key === 'Escape') navigate(returnTo, { replace: true })
      if (canUndo && !e.repeat && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.altKey) {
        e.preventDefault()
        void revert()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })

  const completed = session?.queue.length === 0 && done > 0
  if (!session || (!completed && (!card || !deck || deck.archived))) return (
    <main className="startup">
      <EmptyState scene="decks" title="Session unavailable" description="Return to Today to open a current session.">
        <Link to="/today">Go to Today</Link>
      </EmptyState>
    </main>
  )
  const mode = session.mode === 'marked' ? 'practice' : session.mode
  const ModeIcon = modeIcons[mode]
  return (
    <main className={styles.player} data-mode={mode} data-complete={completed}>
      <QuietLandscape mode={mode}/>
      <header className={styles.bar}>
        <div className={styles.brand} data-wordmark>kilas<span>.</span></div>
        <div className={styles.tracker}>
          <div>
            <h1><ModeIcon size={16} aria-hidden/>{modeName(mode)}</h1>
            {!completed && <span aria-live="polite">{done} / {total}{free && ' seen'}</span>}
          </div>
          {!completed && <Progress value={done} displayed={displayed} max={total} variant="thin" label="Session progress" />}
        </div>
        <div className={styles.actions}>
          <Button variant="ghost" aria-label={soundLabel} title={soundLabel} onClick={() => setSoundSettings({ enabled: !enabled })}>
            {enabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </Button>
          {canUndo && <Button variant="ghost" aria-label="Undo rating" aria-keyshortcuts="Z" onClick={revert}>
            <Undo2 size={17}/><span>Undo</span>
          </Button>}
          {controls.finish}
          <Button variant="ghost" aria-label="Exit" onClick={() => navigate(returnTo, { replace: true })}>
            <X size={18} aria-hidden /><span>Exit</span>
          </Button>
        </div>
      </header>
      <CardStack key={session.id} hand={card && deck ? {
        session, card, deck, number: cardNumbers.get(card.id)!, remember: setUndo, controls,
      } : undefined}/>
      {completed && <SessionSummary session={session} returnTo={returnTo}/>}
    </main>
  )
}
