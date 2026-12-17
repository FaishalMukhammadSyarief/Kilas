import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { X } from 'lucide-react'
import { bookmarkCard } from '../../data/records'
import type { Flashcard, Session } from '../../data/model'
import { rate } from '../../data/sessions'
import { intervalDays, ratings, type Rating } from '../../engine/review'
import { Button } from '../../shared/ui/Controls'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Progress } from '../../shared/ui/Progress'
import { FlashcardSurface, RatingControls } from '../../shared/ui/Study'
import { useProgressValue } from '../../shared/ui/useProgressValue'
import { useCollection } from '../decks/collection'
import { artwork, countLabel, type Deck } from '../decks/decks'
import styles from './StudyPlayer.module.css'

function Round({ session, deck, card }: { session: Session; deck: Deck; card: Flashcard }) {
  const { preferences, save, notify } = useCollection()
  const [answer, setAnswer] = useState(false)
  const [selected, setSelected] = useState('')
  const practice = session.mode !== 'review'
  const hints = practice ? ['Repeat', 'Done'] : ratings.map(label => {
    const days = intervalDays(card.interval, label)
    return days ? days + (days === 1 ? ' day' : ' days') : 'Repeat'
  })

  async function grade(rating: Rating) {
    if (selected || !answer) return
    setSelected(practice ? (rating === 'Good' ? 'Remembered' : 'Not yet') : rating)
    try {
      const result = await rate(session, rating)
      if (result.accepted) return
      notify({ tone: 'error', message: 'This question has changed. Your rating was not applied.' })
    } catch {
      notify({ tone: 'error', message: 'Could not save your answer. Try again.' })
    }
    setSelected('')
  }

  useEffect(() => {
    if (!answer || selected) return
    function shortcut(event: KeyboardEvent) {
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
        front={card.front} back={card.back} bookmarked={card.bookmarked} onFlip={setAnswer}
        onBookmark={() => save(bookmarkCard(card))} />
      <div className={styles.response}>
        {answer ? <>
          <RatingControls mode={practice ? 'mastery' : 'recall'} value={selected}
            hints={hints}
            onRate={label => grade(practice ? label === 'Remembered' ? 'Good' : 'Again' : label as Rating)} />
          <p>{practice ? 'Practice leaves your schedule unchanged.' : 'Choose when to see this card again.'}
            <span> · {practice ? '1–2' : '1–4'} to rate</span>
          </p>
        </> : <p className={styles.hint}>Recall the answer, then flip the card.<span><kbd>Space</kbd> to flip</span></p>}
      </div>
    </section>
  )
}

export function StudyPlayer() {
  const { id } = useParams()
  const { cards, decks, sessions } = useCollection()
  const navigate = useNavigate()
  const session = sessions.find(s => s.id === id)
  const done = session?.done ?? 0
  const total = done + (session?.queue.length ?? 0)
  const displayed = useProgressValue(done)
  const card = cards.find(c => c.id === session?.queue[0])
  const deck = decks.find(d => d.id === card?.deckId)
  const returnTo = session?.deckId ? '/deck/' + session.deckId : '/today'
  const practice = session?.mode !== 'review'
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [id, card?.id])
  useEffect(() => {
    function exit(e: KeyboardEvent) {
      if (e.key === 'Escape') navigate(returnTo, { replace: true })
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [navigate, returnTo])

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
            <h1>{practice ? session.mode === 'marked' ? 'Saved cards' : 'Free practice' : session.deckId ? 'Deck review' : 'Daily review'}</h1>
            <span aria-live="polite">{done} / {total}</span>
          </div>
          <Progress value={done} displayed={displayed} max={total} variant="thin" label="Session progress" />
        </div>
        <Button variant="ghost" onClick={() => navigate(returnTo, { replace: true })}>
          <X size={18} aria-hidden />Exit
        </Button>
      </header>
      {card && deck ? <Round key={card.id + '-' + session.revision} {...{ session, card, deck }} /> : (
        <section className={styles.finish} aria-live="polite">
          <EmptyState scene="reviews" title={practice ? 'Practice complete!' : 'Review complete!'}
            description={countLabel(done, 'card') + ' completed · ' + session.retries + (session.retries === 1 ? ' retry' : ' retries')}>
            <Button autoFocus arrow onClick={() => navigate(returnTo, { replace: true })}>
              {session.deckId ? 'Back to deck' : 'Back to Today'}
            </Button>
          </EmptyState>
          {practice && <p>Your review schedule is unchanged.</p>}
        </section>
      )}
    </main>
  )
}
