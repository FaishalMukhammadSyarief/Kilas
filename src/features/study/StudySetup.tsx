import { playSound, prepareSound } from '../../shared/sound/sound'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Bookmark, Check, Clock3, Layers, Library, Play, Shuffle, Zap, X } from 'lucide-react'
import type { Mode, Selection, Session } from '../../data/model'
import { scopeKey, selectCards, selectionOf } from '../../data/queues'
import { begin } from '../../data/sessions'
import { Dialog } from '../../shared/ui/Overlays'
import { Button, Choice } from '../../shared/ui/Controls'
import { useCollection } from '../decks/collection'
import { countLabel } from '../decks/decks'
import { modeName, modes } from './modes'
import { ModeArt } from './ModeArt'
import styles from './StudySetup.module.css'

const choices = [
  { id: 'all', label: 'All cards', icon: Layers },
  { id: 'bookmarked', label: 'Bookmarked', icon: Bookmark },
  { id: 'difficult', label: 'Difficult', icon: Zap },
  { id: 'due', label: 'Due now', icon: Clock3 },
] as const

export function StudySetup() {
  const { cards, decks, sessions, now, notify } = useCollection()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const deckId = params.get('deck') ?? undefined
  const deck = decks.find(d => d.id === deckId && !d.archived)
  const back = deck ? '/deck/' + deck.id : '/today'
  const counts = choices.map(choice => ({ ...choice,
    count: selectCards(cards, decks, deckId, choice.id, new Date(now)).length }))
  const [mode, setMode] = useState<Mode>(counts[3].count ? 'review' : 'free')
  const [filter, setFilter] = useState<Selection>('all')
  const [size, setSize] = useState('all')
  const [custom, setCustom] = useState('')
  const [shuffle, setShuffle] = useState(false)
  const [confirm, setConfirm] = useState<Session>()
  const [busy, setBusy] = useState(false)
  const selection = mode === 'review' ? 'due' : filter
  const total = counts.find(c => c.id === selection)!.count
  const limit = size === 'all' ? total : Math.min(total, Number(size === 'custom' ? custom : size))
  const valid = Number.isInteger(limit) && limit > 0
  const paused = sessions.filter(s => s.deckId === deckId && s.queue.length)
  const existing = paused.find(s => scopeKey(s) === scopeKey({ mode, deckId, selection }))

  useEffect(() => {
    window.scrollTo(0, 0)
    function escape(e: KeyboardEvent) {
      if (!confirm && e.key === 'Escape') navigate(back, { replace: true })
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [back, navigate, confirm])

  async function start() {
    if (!valid || busy) return
    const sound = prepareSound()
    setBusy(true)
    try {
      const id = await begin(mode, deckId, { size: limit, selection, shuffle, replace: confirm })
      if (id) {
        sound?.('page')
        navigate('/study/' + id, { replace: true })
      } else notify({ tone: 'archive', message: 'No matching cards are available now.' })
    } catch {
      notify({ tone: 'error', message: 'Could not start. Check the latest session and try again.' })
    } finally {
      setBusy(false)
      setConfirm(undefined)
    }
  }

  if (deckId && !deck) return <main className="startup">Deck unavailable<Link to="/today">Go to Today</Link></main>
  return (
    <main className={styles.setup}>
      <header>
        <Link to={back} className={styles.brand}>kilas<span>.</span></Link>
        <Button variant="ghost" onClick={() => navigate(back, { replace: true })}><X size={17}/>Close</Button>
      </header>
      <div className={styles.heading}>
        <h1>Study setup<span>.</span></h1>
        <p><Library size={17}/>{deck?.name ?? 'All decks'}</p>
      </div>
      {paused.length > 0 && <div className={styles.resume}>
        {paused.map(s => <Link key={s.id} to={'/study/' + s.id} replace>
          <Play size={15}/> Resume {modeName(s.mode)} · {choices.find(c => c.id === selectionOf(s))?.label}
          <span>{s.mode === 'free' ? s.seen?.length + ' seen' : s.queue.length + ' left'}</span>
        </Link>)}
      </div>}
      <div className={styles.modes} role="group" aria-label="Learning mode">
        {modes.map(m => <button key={m.id} aria-pressed={m.id === mode} onClick={() => {
          if (mode !== m.id) playSound('detent')
          setMode(m.id)
          setSize('all')
        }}>
          <ModeArt mode={m.id}/>
          <span><strong>{m.title}</strong>{m.copy}</span>
          <i>{m.id === mode && <Check size={14} strokeWidth={3}/>}</i>
        </button>)}
      </div>
      <section className={styles.panel}>
        <h2>Choose cards</h2>
        <div className={styles.filters} role="group" aria-label="Card selection">
          {counts.map(({ id, icon: Icon, count, label }) => (
            <button key={id} aria-pressed={id === selection} disabled={mode === 'review' && id !== 'due'}
              onClick={() => { setFilter(id); setSize('all') }}>
              <Icon size={17}/>{label}<span>{count}</span>
            </button>
          ))}
        </div>
        <p>{mode === 'review' ? 'Only due cards update your schedule and daily goal.'
          : selection === 'difficult' ? 'Cards last rated Again, Hard or Not yet.'
          : 'Your review schedule and daily goal stay unchanged.'}</p>
        <div className={styles.bottom}>
          <div>
            <div className={styles.sizeHeading}>
              <h2>Session size</h2>
              {mode !== 'review' && <Choice type="switch" label="Shuffle" icon={Shuffle} checked={shuffle}
                onChange={e => setShuffle(e.target.checked)}/>}
            </div>
            <div className={styles.sizes} role="group" aria-label="Session size">
              {['all', '5', '10', '20'].map(n => <button key={n} aria-pressed={size === n}
                disabled={n !== 'all' && Number(n) > total && size !== n} onClick={() => setSize(n)}>
                {n === 'all' ? 'All' : n}
              </button>)}
              <input aria-label="Custom size" type="number" min={1} max={total || 1} placeholder="Custom"
                value={size === 'custom' ? custom : ''} onChange={e => { setSize('custom'); setCustom(e.target.value) }}/>
            </div>
          </div>
          <Button arrow size="large" disabled={!valid || busy} onClick={() => existing ? setConfirm(existing) : start()}>
            {total === 0 ? 'No matching cards' : !valid ? 'Choose a size' :
              (existing ? 'Restart' : 'Start') + ' · ' + countLabel(limit, 'card')}
          </Button>
        </div>
      </section>
      {confirm && <Dialog title="Restart this session?" canDismiss={() => !busy} onClose={() => setConfirm(undefined)}>
        {close => <>
          <p>Your unfinished queue will be replaced. Past ratings and review dates will stay saved.</p>
          <div className={styles.resume}>
            <Button disabled={busy} variant="secondary" onClick={close}>Cancel</Button>
            <Button disabled={busy} onClick={start}>Restart session</Button>
          </div>
        </>}
      </Dialog>}
    </main>
  )
}
