import { useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useLocation, useNavigate } from 'react-router'
import { ArrowDownWideNarrow, ArrowUpRight, ChevronLeft, ChevronRight, Search, X, CalendarDays, CalendarRange, Calendar, Library, Sunrise } from 'lucide-react'
import { db } from '../../data/database'
import { ratings } from '../../engine/review'
import { Menu } from '../../shared/ui/ActionMenu'
import { Button, Choice, Dropdown, IconButton, Input } from '../../shared/ui/Controls'
import { DeckIcon, Segments } from '../../shared/ui/Deck'
import { RatingMark } from '../../shared/ui/RatingMark'
import { useSegmentMotion } from '../../shared/ui/useSegmentMotion'
import { useEntryView } from '../../shared/ui/useEntryView'
import { useCollection } from '../decks/collection'
import { artwork, countLabel, type Deck } from '../decks/decks'
import { LandscapePatterns } from '../study/Landscape'
import { Activity, Upcoming } from './Timeline'
import { analyze, offset, performanceStats, recall, schedule, type Period, type Stats } from './insights'
import page from '../../shared/ui/Page.module.css'
import panel from '../study/StudyPanel.module.css'
import styles from './ProgressPage.module.css'

const ratingOrder = [...ratings].reverse()
const periods = [
  { length: 7, label: 'Week', icon: Calendar },
  { length: 30, label: 'Month', icon: CalendarDays },
  { length: 365, label: 'Year', icon: CalendarRange },
] as const
type View = { deck: string; period: Period; horizon: 7 | 30 }
const views = new Map<string, View>()

function SunrisePrint() {
  return <>
    <LandscapePatterns />
    <svg viewBox="0 0 520 248" aria-hidden>
      <circle className={styles.sun} cx="364" cy="122" r="73" fill="var(--color-mustard)" />
      <path className={styles.clouds} fill="var(--color-ivory)" d="M160 82h154l-113 5h-65zm240 13h104l-80 4h-72z" />
      <path d="M202 52q12-1 18 7 4-11 18-14m-77 24q9 0 13 5 4-8 12-9m76-34q6 0 9 4 2-6 10-7"
        stroke="var(--color-ivory)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path fill="#639591" d="M0 248l64-59 134-18 49-44 40 5 58-29 78 40 97-35v140Z" />
      <path fill="url(#dots)" d="M0 248l64-59 134-18 49-44 40 5 58-29 78 40 97-35v140Z" />
      <path fill="#a1c7ac" d="M30 248q91-11 175-57t186-35l129 30v62Z" />
      <path fill="var(--color-cream)" d="M350 152q-117 25-51 39t-51 57h-72q158-40 101-48t73-48" />
      <path fill="var(--color-petrol)" d="M269 248Q393 175 520 154v94Z" />
      <path fill="url(#lines)" d="M269 248Q393 175 520 154v94Z" />
    </svg>
  </>
}

function Insight({ deck, revisit, due, total, streak }: {
  deck: string; revisit: string[]; due: number; total: number; streak: number
}) {
  const navigate = useNavigate()
  const focus = revisit.length > 0
  const title = !total ? 'Start with a deck' : focus ? countLabel(revisit.length, 'card') + ' to revisit'
    : streak > 1 ? 'A ' + streak + '-day streak' : due ? 'Ready for review' : 'All caught up'
  const detail = !total ? 'Add cards to start tracking your learning.'
    : focus ? 'Rated Again on at least two days in the last 30 days.'
    : due ? 'Review due cards with Spaced Repetition to track your recall.'
    : 'No cards are due right now. Practice anytime without changing your schedule.'
  function study() {
    const returnId = 'progress-study'
    if (!total) return navigate('/library', { state: { returnId } })
    navigate('/study' + (deck ? '?deck=' + encodeURIComponent(deck) : ''), {
      state: { fromProgress: true, returnId, revisit: focus ? revisit : undefined },
    })
  }
  return (
    <section className={panel.panel} data-study-panel data-scene="progress">
      <SunrisePrint />
      <div className={panel.content}>
        <div className={panel.kicker}><Sunrise size={18} aria-hidden />{focus ? 'Needs attention' : 'Learning insight'}</div>
        <h2>{title}<span>.</span></h2>
        <p className={panel.meta}>{detail}</p>
        <div className={panel.actions}>
          <Button id="progress-study" arrow size="large" onClick={study}>{!total ? 'Open library' : focus ? 'Practice these cards' : due ? 'Set up review' : 'Explore modes'}</Button>
        </div>
      </div>
    </section>
  )
}

function Recall({ stats }: { stats: Stats }) {
  const { percent, change } = recall(stats)
  return <div className={styles.result}>
    <strong>{percent === null ? '—' : percent + '%'}</strong>
    {change !== null && <span title="Percentage point change from the previous period" data-down={change < 0}>
      {change > 0 ? '+' : ''}{change} pp
    </span>}
  </div>
}

function Memory({ stats, intervals }: { stats: Stats; intervals: number[] }) {
  const { current } = stats
  return <section className={styles.card} data-segment-item>
    <h2>Memory &amp; retention</h2>
    <div className={styles.breakdown}>
      {current.total > 0 ? <>
        <div className={styles.metric}>
          <Recall stats={stats} />
          <p>Recall · {countLabel(current.total, 'first attempt')}</p>
        </div>
        <div className={styles.band} aria-hidden>
          {ratingOrder.map(rating => <span key={rating} data-rating={rating} style={{ flexGrow: current[rating] }} />)}
        </div>
      </> : <p>Recall needs at least one rating in this period.</p>}
      <dl className={styles.legend} data-empty={!current.total}>
        {ratingOrder.map(rating => <div key={rating} data-rating={rating}>
          <dt><RatingMark label={rating} />{rating}</dt>
          <dd>{current.total ? current[rating] : 'No ratings'}</dd>
        </div>)}
      </dl>
      <p>Recall counts Easy, Good and Hard on the first scheduled attempt per card each day.</p>
    </div>
    <h3>Current card intervals</h3>
    <dl className={styles.intervals}>
      {['Under 1d', '1–6d', '7–29d', '30d+'].map((label, i) => <div key={label}><dt>{label}</dt><dd>{intervals[i]}</dd></div>)}
    </dl>
  </section>
}

const pageSize = 5
const sortOptions = ['Most reviewed', 'Lowest recall', 'Highest recall', 'Alphabetical'] as const
type ListView = { query: string; searching: boolean; sort: typeof sortOptions[number]; index: number }
const lists = new Map<string, ListView>()

function DeckPerformance({ entry, selected, deck, period, statsByDeck, incomplete, onFilter }: {
  entry: string; selected: Deck[]; deck: string; period: Period; statsByDeck: Map<string, Stats>
  incomplete: boolean; onFilter: (id: string) => void
}) {
  const [view, update] = useEntryView<ListView>(lists, entry, {
    query: '', searching: false, sort: 'Most reviewed', index: 0,
  })
  const comparison = useRef<HTMLHeadingElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const tools = selected.length > pageSize
  const query = tools ? view.query.trim().toLowerCase() : ''
  const results = selected.filter(d => d.name.toLowerCase().includes(query)).map(d => {
    const stats = statsByDeck.get(d.id) ?? performanceStats()
    return { d, stats, score: recall(stats).percent }
  })
  if (tools) results.sort((a, b) => {
    if (view.sort === 'Most reviewed') return b.stats.reviews - a.stats.reviews
    if (view.sort === 'Alphabetical') return a.d.name.localeCompare(b.d.name, undefined, { numeric: true })
    if (a.score === null || b.score === null) return Number(a.score === null) - Number(b.score === null)
    return view.sort === 'Lowest recall' ? a.score - b.score : b.score - a.score
  })
  const pages = Math.ceil(results.length / pageSize)
  const index = Math.min(view.index, Math.max(0, pages - 1))
  const start = index * pageSize
  const list = useSegmentMotion(view.index, 'rows', view.sort)
  function focusDeck(id: string) {
    onFilter(id)
    comparison.current?.focus({ preventScroll: true })
  }
  return (
    <section className={styles.card} data-segment-item>
      <div className={styles.bar}>
        <h2 ref={comparison} tabIndex={-1}>Deck performance</h2>
        {tools && <div className={styles.actions}>
          <IconButton icon={view.searching ? X : Search} label={view.searching ? 'Close search' : 'Search decks'}
            aria-expanded={view.searching} onClick={() => {
              update({ searching: !view.searching, query: '', index: view.query ? 0 : view.index })
              if (!view.searching) requestAnimationFrame(() => search.current?.focus({ preventScroll: true }))
            }} />
          <Menu label="Sort decks" className={styles.sort} items={sortOptions.map(label => ({
            label, checked: view.sort === label, run: () => update({ sort: label, index: 0 }),
          }))}><ArrowDownWideNarrow size={19} aria-hidden /></Menu>
        </div>}
      </div>
      {tools && view.searching && <Input ref={search} label="" aria-label="Search deck performance"
        type="search" icon={Search} placeholder="Search decks…" value={view.query}
        onChange={event => update({ query: event.target.value, index: 0 })} />}
      <p>Recall compared with the previous {period} days, in percentage points.</p>
      {!selected.length && <p>No active decks yet.</p>}
      <div className={styles.list} ref={list}>
        {tools && !results.length && <p role="status">No matching decks.</p>}
        <ul data-paged={pages > 1}>
          {results.slice(start, start + pageSize).map(({ d, stats }) => {
            const summary = <>
              <DeckIcon {...artwork[d.art]} />
              <div className={styles.name}><strong>{d.name}</strong>
                <p>{countLabel(stats.reviews, 'review')} · {countLabel(d.cards, 'card')}</p>
              </div>
              <Recall stats={stats} />
            </>
            if (deck) return <li className={styles.row} key={d.id}>{summary}</li>
            return <li key={d.id}><button className={styles.row} aria-label={'Filter by ' + d.name} onClick={() => focusDeck(d.id)}>
              {summary}
              <ArrowUpRight size={16} aria-hidden />
            </button></li>
          })}
        </ul>
      </div>
      {pages > 1 && <div className={styles.pager}>
        <IconButton label="Previous page" icon={ChevronLeft} disabled={!index} onClick={() => update({ index: index - 1 })} />
        <span role="status" aria-atomic="true">{index + 1} / {pages}</span>
        <IconButton label="Next page" icon={ChevronRight} disabled={index === pages - 1} onClick={() => update({ index: index + 1 })} />
      </div>}
      {deck && <Button variant="secondary" onClick={() => focusDeck('')}>Compare all decks</Button>}
      {!deck && incomplete && <p>Activity includes all scheduled reviews. Deck stats use available ratings from active decks.</p>}
    </section>
  )
}

export function ProgressPage() {
  const { key } = useLocation()
  return <Report key={key} entry={key} />
}

function Report({ entry }: { entry: string }) {
  const { cards, decks, today } = useCollection()
  const [view, update] = useEntryView<View>(views, entry, { deck: '', period: 7, horizon: 7 })
  const { period, horizon } = view
  const active = decks.filter(d => !d.archived)
  const filter = active.find(d => d.id === view.deck)
  const deck = filter?.id ?? ''
  const history = useSegmentMotion(period, 'sections', deck)
  const selected = active.filter(d => !deck || deck === d.id)
  const ids = new Set(selected.map(d => d.id))
  const scoped = cards.filter(card => ids.has(card.deckId))
  const records = useLiveQuery(async () => {
    const since = new Date(offset(today, -729) + 'T00:00:00').getTime()
    const [logs, history] = await Promise.all([
      db.logs.where('at').aboveOrEqual(since).toArray(), db.history.toArray(),
    ])
    return { logs, history }
  }, [today])
  const report = records && analyze(records, today, period, deck)
  const { upcoming, intervals } = schedule(scoped, today)
  const recorded = report?.activity.reduce((sum, day) => sum + day.count, 0)
  const attributed = selected.reduce((sum, d) => sum + (report?.decks.get(d.id)?.reviews ?? 0), 0)
  const due = selected.reduce((sum, d) => sum + d.due, 0)
  return <div className={page.page}>
    <header className={page.heading}>
      <h1 tabIndex={-1}>Progress<span>.</span></h1>
      <div className={styles.filter}>
        <Dropdown aria-label="Filter by deck" icon={filter ? artwork[filter.art].icon : Library} value={deck} onChange={deck => update({ deck })}
          options={[{ value: '', label: 'All decks' }, ...active.map(d => {
            const Icon = artwork[d.art].icon
            return { value: d.id, label: d.name, icon: <Icon size={16} aria-hidden /> }
          })]} />
      </div>
    </header>
    {!report ? <p role="status" data-page-pending>Loading progress…</p> : <>
      <Insight deck={deck} revisit={scoped.filter(c => report.revisit.has(c.id)).map(c => c.id)}
        due={due} total={scoped.length} streak={report.streak} />
      <div className={styles.toolbar}>
        <div><h2>Learning history</h2><p>Last {period} days · Spaced Repetition</p></div>
        <Segments prominent label="History period" className={styles.period}>
          {periods.map(({ length, label, icon }) =>
            <Choice key={length} name="period" type="radio" label={label} icon={icon}
              checked={period === length} onChange={() => update({ period: length })} />)}
        </Segments>
      </div>
      <div className={styles.grid} data-page-group ref={history}>
        <Activity days={report.activity} streak={report.streak} />
        <div className={styles.right} data-page-group>
          <Memory stats={report.overall} intervals={intervals} />
          <Upcoming days={upcoming.slice(0, horizon)} onChange={horizon => update({ horizon })} />
        </div>
        <DeckPerformance entry={entry} selected={selected} deck={deck} period={period} statsByDeck={report.decks}
          incomplete={recorded !== attributed} onFilter={deck => update({ deck })} />
      </div>
    </>}
  </div>
}
