import { useLayoutEffect, useRef, useState, type Touch } from 'react'
import type { Flashcard, Mode } from '../../data/model'
import { CardContent } from '../../shared/ui/CardContent'
import { Landscape, LandscapePatterns } from './Landscape'
import { modes } from './modes'
import styles from './SessionCards.module.css'

type Question = Pick<Flashcard, 'id' | 'front' | 'markdown'>

type PreviewProps = { cards: Question[]; mode: Mode }

export type Preview = PreviewProps & { queueKey: string }

type SceneProps = { current: Preview; previous?: Preview; onSettled: () => void }

export function SessionCards({ current, previous, onSettled }: SceneProps) {
  const arrival = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!previous) return
    // Only the entrance controls the handoff. Hover and browsing can start independently.
    const motion = arrival.current!.getAnimations()
    let cancelled = false
    Promise.allSettled(motion.map(animation => animation.finished)).then(() => {
      if (!cancelled) onSettled()
    })
    return () => { cancelled = true }
  }, [current.mode, previous, onSettled])

  return (
    <section className={styles.stage} data-study-panel data-mode={current.mode} aria-label="Card previews">
      <LandscapePatterns />
      {/* The print starts in the scenery and lands on the first queued card. */}
      <div className={styles.inkOrigin} aria-hidden />
      {modes.map(({ id }) => (
        <div className={styles.landscape} key={id} data-active={id === current.mode} aria-hidden>
          <Landscape mode={id} />
        </div>
      ))}
      {previous && (
        <div key={previous.mode} className={styles.departure} inert>
          <PreviewFan key={previous.queueKey} cards={previous.cards} mode={previous.mode} />
        </div>
      )}
      <div key={current.mode} className={styles.arrival} ref={arrival} data-enter={!!previous || undefined}>
        <PreviewFan key={current.queueKey} cards={current.cards} mode={current.mode} />
      </div>
    </section>
  )
}

function PreviewFan({ cards, mode }: PreviewProps) {
  const [position, setPosition] = useState(0)
  const [direction, setDirection] = useState(0)
  const pending = useRef(0)
  const fan = useRef<HTMLDivElement>(null)
  const touch = useRef<Touch | null>(null)
  const count = cards.length
  const index = Math.min(position, count - 1)
  const previous = count > 2 || (count === 2 && index === 1)
  const next = count > 2 || (count === 2 && index === 0)
  const sides = count > 2 ? [-1, 0, 1] : count === 2 ? (previous ? [-1, 0] : [0, 1]) : [0]

  function step(delta: number) {
    if (count < 2) return
    // Keep the most recent extra tap without interrupting a card in flight.
    if (direction) pending.current = delta
    else setDirection(count === 2 ? (next ? 1 : -1) : delta)
  }

  useLayoutEffect(() => {
    if (!direction || !fan.current) return
    const incoming = fan.current.querySelector<HTMLElement>('[data-move="in"]')!
    // Keep the same DOM nodes and their contents until the papers have traded places.
    const animations = incoming.getAnimations().filter(animation => animation instanceof CSSAnimation)
    let cancelled = false
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (cancelled) return
      setPosition((index + direction + count) % count)
      setDirection(pending.current && count === 2 ? -direction : pending.current)
      pending.current = 0
    })
    return () => { cancelled = true }
  }, [direction, count, index])

  return (
    <div className={styles.carousel}
      onKeyDown={event => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || count < 2) return
        event.preventDefault()
        step(event.key === 'ArrowRight' ? 1 : -1)
      }}
      onTouchStart={event => {
        const target = event.target as Element
        touch.current = event.touches.length === 1 && !target.closest('pre, a') ? event.touches[0] : null
      }}
      onTouchCancel={() => { touch.current = null }}
      onTouchEnd={event => {
        if (!touch.current) return
        const { clientX, clientY } = event.changedTouches[0]
        const dx = clientX - touch.current.clientX
        const dy = clientY - touch.current.clientY
        touch.current = null
        if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) step(dx < 0 ? 1 : -1)
      }}>
      {count ? (
        <div className={styles.fan} ref={fan} data-count={count} data-direction={direction}>
          {sides.map(side => {
            const card = cards[(index + side + count) % count]
            const move = !direction ? undefined : side === 0 ? 'out' : side === direction ? 'in' : 'behind'
            const long = card.front.length > 80 || card.front.split('\n').length > 4
            return (
              <div key={card.id} className={styles.sheet} data-side={side} data-move={move} aria-hidden={side !== 0} inert={side !== 0}>
                <div className={styles.question} data-long={long || undefined}>
                  <CardContent text={card.front} markdown={card.markdown} cardId={card.id} />
                </div>
              </div>
            )
          })}
          {previous && <button key={count === 2 ? 'other' : 'previous'} className={styles.prev}
            aria-label="Previous card" onClick={() => step(-1)} />}
          {next && <button key={count === 2 ? 'other' : 'next'} className={styles.next}
            aria-label="Next card" onClick={() => step(1)} />}
          <span className={styles.announcement} role="status">Preview {index + 1} of {count}</span>
        </div>
      ) : (
        <div className={styles.empty}>
          <h2>{mode === 'review' ? 'All caught up' : 'No matching cards'}</h2>
          <p>{mode === 'review' ? 'Choose another mode to keep studying.' : 'Change your selection or add cards to this deck.'}</p>
        </div>
      )}
    </div>
  )
}
