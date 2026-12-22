import { useLiveQuery } from 'dexie-react-hooks'
import { useLocation, useNavigate } from 'react-router'
import { db } from '../../data/database'
import type { Session } from '../../data/model'
import { Button } from '../../shared/ui/Controls'
import { RatingMark } from '../../shared/ui/RatingMark'
import { countLabel } from '../decks/decks'
import styles from './StudyPlayer.module.css'

const paper = 'var(--color-ivory)'
const ink = 'var(--color-petrol)'
const gold = 'var(--color-mustard)'
const coral = '#df704c'

function Arrival() {
  return <>
    <circle cx="172" cy="80" r="67" fill={gold}/>
    <path d="M142 41h117q-4-12-29-10-24-33-49-3-15-5-23 7Z" fill={paper}/>
    <path d="M33 53q10-6 17 2 2-11 17-10m-1-14q8-4 14 3 3-9 13-9" fill="none" stroke="var(--color-text)" strokeWidth="2" strokeLinecap="round"/>
    <g className={styles.boat}>
      <path d="M118 11h3v106h-3z" fill={ink}/>
      <path d="M119 11l-28 7 28 9Z" fill={coral}/>
      <path d="M112 28v71H52Z" fill="#91c6b8"/>
      <path d="M112 28v71H52Z" fill="url(#lines)"/>
      <path d="M127 34q45 19 55 65h-55Z" fill={coral}/>
      <path d="M127 59l42 13 8 16-50-16Z" fill="#f6aa80"/>
      <path d="M44 105h148l-25 24H67Z" fill={ink}/>
    </g>
    <path d="M9 122Q47 101 99 118T201 117Q249 105 278 122Q239 143 151 146T9 122" fill="#88b8aa"/>
    <path d="M32 133Q82 111 139 133T259 130Q148 183 32 133" fill="#36746e"/>
    <path d="M54 138q28-13 74 0t100 3" fill="none" stroke={paper} strokeWidth="1.5"/>
  </>
}

function Summit() {
  return <>
    <circle cx="115" cy="77" r="62" fill={coral}/>
    <path d="M11 56h134L55 61H11Zm49 16h114l-65 5H60Z" fill={paper}/>
    <path d="M10 123l73-58 61 60 74-49 54 55H16Z" fill="#efb783"/>
    <path d="M10 123l73-58 61 60 74-49 54 55H16Z" fill="url(#dots)" opacity=".43"/>
    <g className={styles.flag}>
      <path d="M169 46V7h3v39Z" fill="var(--color-text)"/>
      <path d="M172 7c17 8 23-5 44 2l-8 9 8 9c-20-7-29 5-44-2Z" fill={gold}/>
    </g>
    <path d="M68 135L170 39l96 93Z" fill="#78ab9e"/>
    <path d="M170 39l-23 80 47 25-126-9Z" fill="#396961"/>
    <path d="M125 81l45-42 42 41-37-12-11 15-6-13Z" fill={paper}/>
    <path d="M10 123Q71 100 132 123T272 130Q130 180 10 123" fill="#a7cdb2"/>
    <path d="M27 133q54 25 117 0t121 0q-121 46-238 0" fill={ink}/>
    <path d="M27 133q54 25 117 0t121 0q-121 46-238 0" fill="url(#lines)" opacity=".68"/>
  </>
}

function Orbit() {
  return <>
    <g transform="rotate(-21 139 86)">
      <circle cx="139" cy="86" r="64" fill="#9fcab1"/>
      <path d="M75 86a64 64 0 0 1 128 0Z" fill="#609b94"/>
      <clipPath id="summaryPlanet"><circle cx="139" cy="86" r="64"/></clipPath>
      <g clipPath="url(#summaryPlanet)" fill="none" stroke={paper} strokeWidth="1.3">
        {Array.from({ length: 16 }, (_, i) => <circle key={i} cx="172" cy="32" r={20 + i * 5}/>)}
      </g>
      <circle cx="184" cy="125" r="38" fill={coral}/>
      <path d="M147 115a38 38 0 0 1 56-23q-13 35-55 44a38 38 0 0 1-1-21" fill="#bd5035"/>
      <path d="M75 71C-65 69 43 121 178 109S302 65 202 70" fill="none" stroke="var(--color-text)" strokeWidth="1.5"/>
      <circle cx="49" cy="101" r="7" fill={gold}/>
    </g>
    <circle cx="222" cy="31" r="20" fill={gold}/>
    <use href="#spark" transform="translate(171 62) scale(1.3)" fill={paper}/>
  </>
}

function CompletionArt({ mode }: { mode: Session['mode'] }) {
  return (
    <svg className={styles.medal} viewBox="0 0 280 164" aria-hidden>
      {mode === 'free' ? <Arrival/> : mode === 'review' ? <Orbit/> : <Summit/>}
      <g className={styles.sparks}>
        <use href="#spark" transform="translate(35 83) scale(.57)" fill="var(--color-text)"/>
        <use href="#spark" transform="translate(52 66) scale(.32)" fill={gold}/>
        <use href="#spark" transform="translate(244 69) scale(.85)" fill="var(--color-text)"/>
        <use href="#spark" transform="translate(260 90) scale(.38)" fill={gold}/>
      </g>
    </svg>
  )
}

const breakdown = ['Easy', 'Good', 'Hard', 'Again'] as const

export function SessionSummary({ session, onExit, fromDeck }: { session: Session; onExit: () => void; fromDeck: boolean }) {
  const navigate = useNavigate()
  const fromProgress = useLocation().state?.fromProgress === true
  const free = session.mode === 'free'
  const spaced = session.mode === 'review'
  const logs = useLiveQuery(() => spaced ? db.logs.where('sessionId').equals(session.id).toArray() : [], [session.id, spaced])
  const title = free ? 'Review finished' : spaced ? 'Session complete' : 'All remembered'
  return (
    <section className={styles.finish} aria-live="polite">
      <div className={styles.report}>
        <CompletionArt mode={session.mode}/>
        <h2>{title}<span>.</span></h2>
        <p>{countLabel(session.done, 'card')} {free ? 'viewed' : spaced ? 'reviewed' : 'remembered'}</p>
        {spaced && logs && logs.length < session.done &&
          <p>{countLabel(session.done - logs.length, 'review')} before rating logs were available.</p>}
        {spaced && !!logs?.length && <dl>
          {breakdown.map(rating => <div key={rating}>
            <dt><RatingMark label={rating}/>{rating}</dt>
            <dd>{logs.filter(log => log.rating === rating).length}</dd>
          </div>)}
        </dl>}
        {!free && !spaced && <dl>
          <div><dt>Attempts</dt><dd>{session.done + session.retries}</dd></div>
          <div><dt>Repeats</dt><dd>{session.retries}</dd></div>
        </dl>}
      </div>
      <div className={styles.links}>
        <Button variant="secondary" onClick={() => navigate('/study' + (session.deckId ? '?deck=' + session.deckId : ''), { replace: true, state: { fromDeck, fromProgress } })}>
          Study again
        </Button>
        <Button autoFocus arrow onClick={onExit}>
          {fromProgress ? 'Back to Progress' : session.deckId ? 'Back to deck' : 'Back to Today'}
        </Button>
      </div>
    </section>
  )
}
