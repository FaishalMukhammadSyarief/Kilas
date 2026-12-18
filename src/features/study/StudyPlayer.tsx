import { prepareSound, setSoundSettings, useSoundSettings } from '../../shared/sound/sound'
import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, Shuffle, Undo2, Volume2, VolumeX, X } from 'lucide-react'
import { bookmarkCard } from '../../data/records'
import type { Flashcard, Session } from '../../data/model'
import { browse, rate, type Browse, type UndoRating } from '../../data/sessions'
import { ratings, type Rating } from '../../engine/review'
import { hint } from '../../engine/schedule'
import { Button, IconButton } from '../../shared/ui/Controls'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Progress } from '../../shared/ui/Progress'
import { FlashcardSurface, RatingControls } from '../../shared/ui/Study'
import { useProgressValue } from '../../shared/ui/useProgressValue'
import { useCollection } from '../decks/collection'
import { artwork, type Deck } from '../decks/decks'
import { modeName } from './modes'
import { SessionSummary } from './SessionSummary'
import styles from './StudyPlayer.module.css'

function FreeControls({ session }: { session: Session }) {
  const { save } = useCollection()
  const [busy, setBusy] = useState(false)
  const single = session.queue.length === 1

  async function move(action: Browse) {
    if (busy) return
    setBusy(true)
    const cues = { next: 'page', previous: 'page', shuffle: 'shuffle', reverse: 'back', finish: 'complete' } as const
    await save(browse(session, action), undefined, cues[action])
    setBusy(false)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'r') void move('reverse')
      if (single) return
      if (e.key === 's') void move('shuffle')
      if (e.key === 'ArrowLeft') void move('previous')
      if (e.key === 'ArrowRight') void move('next')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  return (
    <>
      <div className={styles.browse}>
        <IconButton icon={ArrowLeft} label="Previous card" variant="secondary" disabled={busy || single} onClick={() => move('previous')}/>
        <IconButton icon={Shuffle} label="Shuffle cards" variant="secondary" disabled={busy || single} onClick={() => move('shuffle')}/>
        <IconButton icon={ArrowLeftRight} label="Reverse sides" variant="secondary" aria-pressed={session.reversed}
          disabled={busy} onClick={() => move('reverse')}/>
        <IconButton icon={ArrowRight} label="Next card" variant="secondary" disabled={busy || single} onClick={() => move('next')}/>
        <Button disabled={busy} onClick={() => move('finish')}><Check size={16}/>Finish</Button>
      </div>
      <p>{session.seen?.length} of {session.queue.length} seen<span> · ← → browse · Space flip · S shuffle · R reverse</span></p>
    </>
  )
}

function Round({ session, deck, card, remember }: {
  session: Session; deck: Deck; card: Flashcard; remember: (undo: UndoRating) => void
}) {
  const { preferences, save, notify, now } = useCollection()
  const [answer, setAnswer] = useState(false)
  const [selected, setSelected] = useState('')
  const practice = session.mode !== 'review'
  const free = session.mode === 'free'
  const hints = !answer ? undefined : practice ? ['Repeat', 'Done'] : ratings.map(label => hint(card.fsrs, label, new Date(now)))

  async function grade(rating: Rating) {
    if (selected || !answer || free) return
    const sound = prepareSound()
    setSelected(practice ? (rating === 'Good' ? 'Remembered' : 'Not yet') : rating)
    try {
      const result = await rate(session, rating, remember)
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
    if (free || !answer || selected) return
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
    <section className={styles.round} data-saving={!!selected} aria-label="Flashcard">
      <FlashcardSurface direction={preferences.direction} deck={deck.name} icon={artwork[deck.art].icon}
        front={card.front} back={card.back} cardId={card.id} markdown={card.markdown} reversed={session.reversed} bookmarked={card.bookmarked} onFlip={setAnswer}
        onBookmark={() => save(bookmarkCard(card), undefined, card.bookmarked ? 'unmark' : 'bookmark')} />
      <div className={styles.response}>
        {free ? <FreeControls session={session}/> : answer ? <>
          <RatingControls mode={practice ? 'mastery' : 'recall'} value={selected} hints={hints}
            onRate={label => grade(practice ? label === 'Remembered' ? 'Good' : 'Again' : label as Rating)} />
          <p>{practice ? 'Missed cards return at the end of this round.' : 'Estimated time until your next review.'}
            <span> · {practice ? '1–2' : '1–4'} to rate</span>
          </p>
        </> : <p className={styles.hint}>Recall the answer, then flip the card.<span><kbd>Space</kbd> to flip</span></p>}
      </div>
    </section>
  )
}

export function StudyPlayer() {
  const { id } = useParams()
  const { cards, decks, sessions, notify } = useCollection()
  const navigate = useNavigate()
  const { enabled } = useSoundSettings()
  const soundLabel = enabled ? 'Mute sounds' : 'Enable sounds'
  const session = sessions.find(s => s.id === id)
  const [undo, setUndo] = useState<UndoRating>()
  const canUndo = undo && undo.revision === session?.revision
  const free = session?.mode === 'free' && session.queue.length > 0
  const index = session?.position ?? 0
  const done = free ? index + 1 : session?.done ?? 0
  const total = (session?.queue.length ?? 0) + (free ? 0 : done)
  const displayed = useProgressValue(done)
  const card = cards.find(c => c.id === session?.queue[index])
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
      if (document.querySelector('dialog[open]')) return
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
  return (
    <main className={styles.player}>
      <header className={styles.bar}>
        <div className={styles.brand}>kilas<span>.</span></div>
        <div className={styles.tracker}>
          <div>
            <h1>{modeName(session.mode)}</h1>
            <span aria-live="polite">{done} / {total}</span>
          </div>
          <Progress value={done} displayed={displayed} max={total} variant="thin" label="Session progress" />
        </div>
        <div className={styles.actions}>
          <Button variant="ghost" aria-label={soundLabel} title={soundLabel} onClick={() => setSoundSettings({ enabled: !enabled })}>
            {enabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </Button>
          {canUndo && <Button variant="ghost" aria-label="Undo rating" title="Undo rating (Z)" onClick={revert}>
            <Undo2 size={17}/><span>Undo <kbd>Z</kbd></span>
          </Button>}
          <Button variant="ghost" aria-label="Exit" onClick={() => navigate(returnTo, { replace: true })}>
            <X size={18} aria-hidden /><span>Exit</span>
          </Button>
        </div>
      </header>
      {card && deck ? <Round key={session.revision} session={session} card={card} deck={deck} remember={setUndo} />
        : <SessionSummary session={session} returnTo={returnTo}/>}
    </main>
  )
}
