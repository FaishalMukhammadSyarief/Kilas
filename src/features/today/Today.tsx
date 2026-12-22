import { useState } from 'react'
import { ResumeButton, StudyPanel } from '../study/StudyPanel'
import { sessionProgress } from '../study/progress'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, CalendarDays, ChevronDown } from 'lucide-react'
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
import { modeName } from '../study/modes'
import { ReviewArt } from './ReviewArt'
import page from '../../shared/ui/Page.module.css'
import styles from './Today.module.css'

function LearningProgress({ week, today }: { week: number[]; today: Date }) {
  const { preferences: { goal: dailyGoal } } = useCollection()
  const [expanded, setExpanded] = useState(false)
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
          <p>Scheduled reviews</p>
        </div>
      </div>
      <Button variant="ghost" className={styles.toggle} aria-expanded={expanded} aria-controls="activity" onClick={() => setExpanded(!expanded)}>
        Last 7 days <ChevronDown size={16} />
      </Button>
      <div className={styles.week} id="activity" data-expanded={expanded}>
        <div className={styles.chart}>
          <div><span>Last 7 days</span> <strong>{countLabel(week.reduce((a, b) => a + b, 0), 'review')}</strong></div>
          <ol>
            {week.map((count, index) => {
              const date = new Date(today)
              date.setDate(date.getDate() - week.length + index + 1)
              const label = date.toLocaleDateString('en-US', { weekday: 'long' }) + ', ' + countLabel(count, 'review')
              return (
                <li key={index} aria-label={label} title={label}>
                  <div><span style={{ height: 100 * count / peak + '%', '--day': index } as React.CSSProperties} /></div>
                  {date.toLocaleDateString('en-US', { weekday: 'short' })}
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </Card>
  )
}

function Resume({ session, deck }: { session: Session; deck?: Deck }) {
  const { done, total, remaining } = sessionProgress(session)
  return (
    <Card className={styles.resume}>
      <DeckIcon {...artwork[deck?.art ?? 'Book']} />
      <div>
        <span className={styles.kicker}>{modeName(session.mode)}</span>
        <strong>{deck?.name ?? 'All decks'}</strong>
      </div>
      <div className={styles.session}>
        {countLabel(remaining, 'card')} left
        <Progress label="Session progress" value={done} max={total} variant="thin" />
      </div>
      <ResumeButton session={session} compact />
    </Card>
  )
}

export function Today() {
  const navigate = useNavigate()
  const { decks, week, create, sessions, today: date, nextReview: upcoming } = useCollection()
  const active = decks.filter(deck => !deck.archived).sort(byRecent)
  const studied = active.filter(deck => deck.lastStudied !== null)
  const recent = (studied.length ? studied : active).slice(0, 3)
  const queue = active.filter(deck => deck.due > 0)
  const continuing = sessions.find(s => s.mode === 'review' && !s.deckId && s.queue.length)
  const paused = sessions.find(session => session.queue.length && session.id !== continuing?.id)
  const today = new Date(date + 'T12:00:00')

  return (
    <div className={page.page}>
      <header className={`${page.heading} ${styles.heading}`}>
        <h1 tabIndex={-1}>Today<span>.</span></h1>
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
            {queue.length ? <StudyPanel daily={queue} session={continuing}><ReviewArt /></StudyPanel> : (
              <EmptyState scene="reviews" title="All caught up!" description={Number.isFinite(upcoming) ? 'Next review ' + new Date(upcoming).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'No reviews due right now.'}>
                {active.some(d => d.cards) ? <Button arrow onClick={() => navigate('/study')}>Explore study modes</Button>
                  : <Link className={page.link} to="/library">Open library <ArrowRight size={16} /></Link>}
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
            <h2>{studied.length ? 'Recent decks' : 'Your decks'}</h2>
            <Link className={page.link} to="/library">View all <ArrowRight size={17} /></Link>
          </div>
          <DeckGallery decks={recent} />
        </section>
      )}
    </div>
  )
}
