import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { db } from '../../data/database'
import type { Session } from '../../data/model'
import { ratings } from '../../engine/review'
import { Button } from '../../shared/ui/Controls'
import { countLabel } from '../decks/decks'
import { ModeArt } from './ModeArt'
import styles from './StudyPlayer.module.css'

export function SessionSummary({ session, returnTo }: { session: Session; returnTo: string }) {
  const logs = useLiveQuery(() => db.logs.where('sessionId').equals(session.id).toArray(), [session.id])
  const navigate = useNavigate()
  const free = session.mode === 'free'
  const spaced = session.mode === 'review'
  const next = logs?.reduce((first, log) => Math.min(first, log.nextDue ?? Infinity), Infinity)
  const title = free ? 'Review finished' : spaced ? 'Session complete' : 'All remembered'
  return (
    <section className={styles.finish} aria-live="polite">
      <div className={styles.report}>
        <ModeArt mode={session.mode === 'marked' ? 'practice' : session.mode}/>
        <h2>{title}<span>.</span></h2>
        <p>{countLabel(session.done, 'card')} {free ? 'viewed' : spaced ? 'reviewed' : 'remembered'}</p>
        {spaced && logs && logs.length < session.done &&
          <p>{countLabel(session.done - logs.length, 'review')} before rating logs were available.</p>}
        {spaced && !!logs?.length && <dl>
          {ratings.map(rating => <div key={rating}>
            <dt>{rating}</dt><dd>{logs.filter(log => log.rating === rating).length}</dd>
          </div>)}
        </dl>}
        {!free && !spaced && <dl>
          <div><dt>Attempts</dt><dd>{session.done + session.retries}</dd></div>
          <div><dt>Repeats</dt><dd>{session.retries}</dd></div>
        </dl>}
        {!spaced && <p>Your review schedule is unchanged.</p>}
        {spaced && next && next !== Infinity && <p>Next scheduled review · {new Date(next).toLocaleString([], {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
        })}</p>}
      </div>
      <div className={styles.links}>
        <Button variant="secondary" onClick={() => navigate('/study' + (session.deckId ? '?deck=' + session.deckId : ''), { replace: true })}>
          Study again
        </Button>
        <Button autoFocus arrow onClick={() => navigate(returnTo, { replace: true })}>
          {session.deckId ? 'Back to deck' : 'Back to Today'}
        </Button>
      </div>
    </section>
  )
}
