import { useLayoutEffect, useRef, useState } from 'react'
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocation } from 'react-router'
import { useEntryView } from '../../shared/ui/useEntryView'
import { useSegmentMotion } from '../../shared/ui/useSegmentMotion'
import { Choice, IconButton } from '../../shared/ui/Controls'
import { Segments } from '../../shared/ui/Deck'
import { countLabel } from '../decks/decks'
import { estimate } from '../study/progress'
import type { Daily } from './insights'
import styles from './ProgressPage.module.css'

const dates = new Map<string, { day?: string }>()
const dateLabel = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' })
const month = new Intl.DateTimeFormat('en', { month: 'short' })
function date(day: string) {
  return new Date(day + 'T12:00:00')
}

function Days({ days, forecast = false }: { days: Daily[]; forecast?: boolean }) {
  const year = days.length === 365
  const week = days.length === 7
  const { key } = useLocation()
  const [view, update] = useEntryView<{ day?: string }>(dates, key + (forecast ? '/due' : '/activity'), {})
  const [hover, preview] = useState<string>()
  const selection = days.findIndex(d => d.day === view.day)
  const chosen = selection >= 0 ? selection : forecast ? 0 : days.length - 1
  const hovered = hover ? days.findIndex(d => d.day === hover) : -1
  const grid = useRef<HTMLDivElement>(null)
  const max = Math.max(1, ...days.map(d => d.count))
  const start = days[0].day
  const first = date(start).getDay()
  const active = hovered >= 0 ? hovered : chosen
  const emptyWeek = week && !days.some(d => d.count)
  const unit = forecast ? 'card' : 'review'
  const selected = days[active]
  const shift = year ? 7 : 1
  const vertical = year ? 1 : 7

  useLayoutEffect(() => {
    const viewport = grid.current
    const cell = viewport?.querySelector<HTMLElement>('button[aria-pressed=true]')
    if (!year || !viewport || !cell) return
    const revealDate = () => {
      const left = cell.offsetLeft
      if (left < viewport.scrollLeft + 4 || left + cell.offsetWidth > viewport.scrollLeft + viewport.clientWidth - 4) {
        viewport.scrollLeft = left - (viewport.clientWidth - cell.offsetWidth) / 2
      }
    }
    revealDate()
    const observer = new ResizeObserver(revealDate)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [year, chosen, start])

  function select(index: number) {
    preview(undefined)
    update({ day: days[index].day })
  }

  return <>
    <div className={styles.scroll} ref={grid} data-empty={emptyWeek}>
      <div className={year ? styles.year : week ? styles.week : styles.month}
        role="group" aria-label={forecast ? 'Cards due by date' : 'Reviews by date'}
        onPointerLeave={() => preview(undefined)}>
        {!week && !year && ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, i) =>
          <span key={i} aria-hidden>{label}</span>)}
        {days.map(({ day, count }, i) => {
          const when = date(day)
          const intensity = count && Math.ceil(4 * Math.sqrt(count / max))
          return <button key={day} type="button" aria-pressed={chosen === i} tabIndex={chosen === i ? 0 : -1}
            aria-label={dateLabel.format(when) + ', ' + countLabel(count, unit)}
            data-highlight={i === active} data-level={intensity}
            style={week || i ? undefined : year ? { gridRowStart: first + 1 } : { gridColumnStart: first + 1 }}
            onPointerEnter={e => { if (e.pointerType === 'mouse') preview(day) }}
            onFocus={() => preview(undefined)}
            onClick={() => select(i)}
            onKeyDown={e => {
              const keys: Record<string, number> = {
                ArrowLeft: i - shift, ArrowRight: i + shift, ArrowUp: i - vertical,
                ArrowDown: i + vertical, Home: 0, End: days.length - 1,
              }
              if (!Object.hasOwn(keys, e.key)) return
              e.preventDefault()
              const next = Math.min(days.length - 1, Math.max(0, keys[e.key]))
              select(next)
              e.currentTarget.parentElement?.querySelectorAll('button')[next].focus()
            }}>
            {emptyWeek ? <>
              <strong>{when.getDate()}</strong>{weekday.format(when)}
            </> : week ? <>
              <strong>{count || ''}</strong>
              <span><i style={{ height: 100 * count / max + '%' }} /></span>
              {weekday.format(when)}
            </> : year ? when.getDate() <= 7 && when.getDay() === 0 && i < days.length - 14 &&
              <span>{month.format(when)}</span> : when.getDate()}
          </button>
        })}
      </div>
    </div>
    {!week && <div className={styles.scale} aria-hidden>
      Less {[0, 1, 2, 3, 4].map(level => <i data-level={level} key={level} />)} More
    </div>}
    <div className={styles.date}>
      {year && <IconButton icon={ChevronLeft} label="Back four weeks" disabled={!chosen}
        onClick={() => select(Math.max(0, chosen - 28))} />}
      <p className={styles.detail} aria-live="polite" aria-atomic="true">
        {dateLabel.format(date(selected.day))} · {countLabel(selected.count, unit)}
        {forecast && selected.count > 0 && ' · ' + estimate(selected.count)}
      </p>
      {year && <IconButton icon={ChevronRight} label="Forward four weeks" disabled={chosen === days.length - 1}
        onClick={() => select(Math.min(days.length - 1, chosen + 28))} />}
    </div>
  </>
}

function total(days: Daily[]) {
  return days.reduce((sum, day) => sum + day.count, 0)
}

export function Activity({ days, streak }: { days: Daily[]; streak: number }) {
  const count = total(days)
  const active = days.filter(d => d.count > 0).length
  return <section className={styles.card} data-segment-item>
    <h2>Activity calendar</h2>
    <div className={styles.timeline}>
      {count ? <div className={styles.metric}>
        <strong>{count}</strong>
        <p>{count === 1 ? 'Review' : 'Reviews'} across {countLabel(active, 'active day')}</p>
      </div> : <p>No scheduled reviews in this period.</p>}
      <Days days={days} />
      <p>{streak ? 'Current streak · ' + countLabel(streak, 'day') : 'Review a due card to start a streak.'}</p>
    </div>
  </section>
}

export function Upcoming({ days, onChange }: { days: Daily[]; onChange: (days: 7 | 30) => void }) {
  const count = total(days)
  const content = useSegmentMotion(days.length)
  return <section className={styles.card} data-segment-item>
    <div className={styles.bar}>
      <h2>Upcoming reviews</h2>
      <Segments label="Review forecast">
        <Choice type="radio" name="horizon" label="7d" icon={CalendarDays} checked={days.length === 7} onChange={() => onChange(7)} />
        <Choice type="radio" name="horizon" label="30d" icon={CalendarRange} checked={days.length === 30} onChange={() => onChange(30)} />
      </Segments>
    </div>
    <div className={styles.timeline} ref={content}>
      <p>{countLabel(count, 'card')} due{count > 0 && ' · ' + estimate(count)}</p>
      <Days days={days} forecast />
      <p>Today includes overdue cards. Each card is counted once.</p>
    </div>
  </section>
}
