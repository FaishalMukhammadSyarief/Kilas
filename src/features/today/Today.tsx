import { Link } from 'react-router'
import { ArrowRight, CalendarDays, Clock3, Layers, Play } from 'lucide-react'
import { Button } from '../../shared/ui/Controls'
import { DeckIcon } from '../../shared/ui/Deck'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Card } from '../../shared/ui/Layout'
import type { Session } from '../../data/model'
import { Progress } from '../../shared/ui/Progress'
import { useProgressValue } from '../../shared/ui/useProgressValue'
import { DeckGallery } from '../decks/DeckGallery'
import { useCollection } from '../decks/collection'
import { artwork, byRecent, countLabel, type Deck } from '../decks/decks'
import { ReviewArt } from './ReviewArt'
import page from '../../shared/ui/Page.module.css'
import styles from './Today.module.css'

function LearningProgress({ week, today }: { week: number[]; today: Date }) {
  const { preferences: { goal: dailyGoal } } = useCollection()
  const done = week[week.length - 1]
  const goal = Math.min(done, dailyGoal)
  const displayed = useProgressValue(goal, 0, 840)
  const peak = Math.max(...week, dailyGoal)
  return (
    <Card className={styles.progress}>
      <h2>Daily goal</h2>
      <div className={styles.goal}>
        <Progress variant="circular" label="Daily goal" max={dailyGoal} value={goal} displayed={displayed} />
        <div>
          <strong>{done} <span>/ {dailyGoal}</span></strong>
          <p>Cards reviewed</p>
        </div>
      </div>
      <div className={styles.week}>
        <div>Last 7 days <strong>{countLabel(week.reduce((a, b) => a + b, 0), 'card')}</strong></div>
        <ol>
          {week.map((count, index) => {
            const date = new Date(today)
            date.setDate(date.getDate() - week.length + index + 1)
            const label = date.toLocaleDateString('en-US', { weekday: 'long' }) + ', ' + countLabel(count, 'card')
            return (
              <li key={index} aria-label={label} title={label}>
                <div><span style={{ height: 100 * count / peak + '%', '--day': index } as React.CSSProperties} /></div>
                {date.toLocaleDateString('en-US', { weekday: 'short' })}
              </li>
            )
          })}
        </ol>
      </div>
    </Card>
  )
}

function Queue({ decks, session }: { decks: Deck[]; session?: Session }) {
  const { study } = useCollection()
  const due = decks.reduce((sum, deck) => sum + deck.due, 0)
  return (
    <section className={styles.queue}>
      <ReviewArt />
      <div className={styles.kicker}><Layers size={17} />Daily review</div>
      <h2><span>{due}</span> {due === 1 ? 'card' : 'cards'} due</h2>
      <p>{countLabel(decks.length, 'deck')} <span>·</span> <Clock3 size={15} /> About {Math.ceil(due / 2)} min</p>
      <Button arrow onClick={() => study('review')}>{session ? 'Resume review' : 'Start review'}</Button>
      {session && <div className={styles.dailyProgress}>
        <Progress label="Daily session" value={session.done} max={session.done + due} variant="thin" />
        {session.done} of {session.done + due} completed
      </div>}
    </section>
  )
}

function Resume({ session, deck }: { session: Session; deck?: Deck }) {
  const { study } = useCollection()
  const { done, queue } = session
  const total = done + (session.mode === 'review' && deck ? deck.due : queue.length)
  return (
    <Card className={styles.resume}>
      <DeckIcon {...artwork[deck?.art ?? 'Book']} />
      <div>
        <span className={styles.kicker}>{session.mode === 'review' ? 'In progress' : 'Practice'}</span>
        <strong>{deck?.name ?? 'Daily review'}</strong>
      </div>
      <div className={styles.session}>
        {done} of {total} cards
        <Progress label="Session progress" value={done} max={total} variant="thin" />
      </div>
      <Button variant="secondary" onClick={() => study(session.mode, session.deckId)}><Play size={15} />Resume</Button>
    </Card>
  )
}

export function Today() {
  const { decks, week, create, sessions, today: date } = useCollection()
  const active = decks.filter(deck => !deck.archived).sort(byRecent)
  const recent = active.slice(0, 3)
  const queue = active.filter(deck => deck.due > 0)
  const paused = sessions.find(session => session.deckId && session.queue.length)
  const continuing = sessions.find(s => s.mode === 'review' && !s.deckId && s.queue.length)
  const today = new Date(date + 'T12:00:00')

  return (
    <div className={page.page}>
      <header className={page.heading}>
        <h1>Today<span>.</span></h1>
        <div className={styles.date}><CalendarDays size={16} />
          {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </div>
      </header>
      {active.length === 0 ? (
        <Card>
          <EmptyState scene="decks" title="Welcome to Kilas" description="Start with a deck for a topic you want to learn.">
            <Button arrow onClick={() => create()}>Create your first deck</Button>
          </EmptyState>
        </Card>
      ) : (
        <div className={styles.overview} data-page-group>
          <div className={styles.study} data-page-group>
            {queue.length ? <Queue decks={queue} session={continuing} /> : (
              <EmptyState scene="reviews" title="All caught up!" description="No reviews due. Take a break or explore your library.">
                <Link className={page.link} to="/library">Open library <ArrowRight size={16} /></Link>
              </EmptyState>
            )}
            {paused && <Resume session={paused} deck={decks.find(d => d.id === paused.deckId)} />}
          </div>
          <LearningProgress week={week} today={today} />
        </div>
      )}
      {recent.length > 0 && (
        <section className={styles.recent}>
          <div>
            <h2>{active[0]?.lastStudied ? 'Recent decks' : 'Your decks'}</h2>
            <Link className={page.link} to="/library">View all <ArrowRight size={17} /></Link>
          </div>
          <DeckGallery decks={recent} />
        </section>
      )}
    </div>
  )
}
