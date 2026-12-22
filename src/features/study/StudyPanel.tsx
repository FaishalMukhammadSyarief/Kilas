import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Clock3, Layers, Play, SlidersHorizontal } from 'lucide-react'
import type { Session } from '../../data/model'
import { Button } from '../../shared/ui/Controls'
import { Progress } from '../../shared/ui/Progress'
import { useCollection } from '../decks/collection'
import { countLabel, type Deck } from '../decks/decks'
import { LandscapePatterns, WideLandscape } from './Landscape'
import { modeIcons, modeName } from './modes'
import { estimate, sessionProgress } from './progress'
import styles from './StudyPanel.module.css'

type Props = { session?: Session } & (
  | { deck: Deck; daily?: never; children?: never }
  | { deck?: never; daily: Deck[]; children: ReactNode }
)

export function ResumeButton({ session, fromDeck = false, compact = false }: {
  session: Session; fromDeck?: boolean; compact?: boolean
}) {
  const navigate = useNavigate()
  const { preferences } = useCollection()
  return <Button data-resume-id={session.id} size={compact ? 'regular' : 'large'}
    variant={compact ? 'secondary' : 'primary'} arrow={!compact}
    onClick={() => navigate('/study/' + session.id, {
      state: { fromDeck, startSession: preferences.transition },
    })}>
    {compact ? <><Play size={15} aria-hidden />Resume</> : 'Resume session'}
  </Button>
}

export function StudyPanel({ deck, daily, session, children }: Props) {
  const navigate = useNavigate()
  const due = deck ? deck.due : daily.reduce((sum, item) => sum + item.due, 0)
  const { done, total, remaining } = sessionProgress(session)
  const count = session ? remaining : due
  const duration = estimate(count || deck?.cards || 0)
  const mode = session ? (session.mode === 'marked' ? 'practice' : session.mode) : due ? 'review' : 'free'
  const Icon = daily && !session ? Layers : modeIcons[mode]
  function setup() {
    if (deck) navigate('/study?deck=' + deck.id, { state: { fromDeck: true, sessionId: session?.id } })
    else navigate('/study')
  }

  return (
    <section className={styles.panel} data-study-panel data-scene={daily ? 'daily' : mode}>
      {daily ? children : <div className={styles.art} aria-hidden>
        <LandscapePatterns />
        <WideLandscape mode={mode} />
      </div>}
      <div className={styles.content}>
        <div className={styles.kicker}>
          <Icon size={17} aria-hidden />
          {daily && !session ? 'Daily review' : modeName(mode)}{daily && session && ' · All decks'}
        </div>
        <h2>{count ? <><span>{count}</span> {count === 1 ? 'card' : 'cards'} {session ? 'left' : 'due'}</> : 'All caught up!'}</h2>
        <div className={styles.meta}>
          {daily && <>{session ? `${done} of ${total} completed` : countLabel(daily.length, 'deck')} <span>·</span></>}
          <Clock3 size={15} aria-hidden /> {duration}
        </div>
        {session && <div className={styles.progress}>
          <Progress label="Session progress" value={done} max={total} variant="thin" />
        </div>}
        <div className={styles.actions}>
          {session ? <>
            <ResumeButton session={session} fromDeck={!!deck} />
            <Button size="large" variant="secondary" onClick={setup} aria-label={daily ? 'Review options' : undefined}>
              <SlidersHorizontal size={16} aria-hidden />{deck ? 'Study options' : <span>Review options</span>}
            </Button>
          </> : <Button size="large" arrow onClick={setup}>
            {daily ? 'Set up review' : due ? 'Study deck' : 'Explore study modes'}
          </Button>}
        </div>
        {daily && session && <small>{due} due · {countLabel(daily.length, 'deck')}</small>}
      </div>
    </section>
  )
}
