import { playSound } from '../sound/sound'
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Bookmark, Check, ChevronsRight, Minus, RefreshCw, RotateCw, type LucideIcon } from 'lucide-react'
import { CardContent } from './CardContent'
import type { Images } from '../../data/media'
import { Button } from './Controls'
import { RatingMark } from './RatingMark'
import styles from './Study.module.css'

export type FlipDirection = 'vertical' | 'horizontal'

type Side = 'Question' | 'Answer'
type Prints = { question: ReactNode; answer: ReactNode }

type Paper = {
  text: string
  number?: string
  markdown?: boolean
  cardId?: string
  bookmarked?: boolean
}

type SurfaceProps = {
  adjacent?: (step: number) => Paper | undefined
  direction?: FlipDirection
  deck: string
  icon: LucideIcon
  cardId?: string
  markdown?: boolean
  reversed?: boolean
  front: string
  back: string
  onFlip?: (answer: boolean) => void
  onSwipe?: (step: number, pull: number) => void
  number?: string
  art?: Prints
  depth?: number
  leaving?: boolean
} & (
  | { preview: true; images?: Images; bookmarked?: never; onBookmark?: never }
  | { preview?: false; images?: never; bookmarked: boolean; onBookmark: () => void }
)

type FaceProps = Paper & {
  side: Side
  hidden: boolean
  images?: Images
  art?: Prints
  onBookmark?: () => void
}

function answerPrint(art?: Prints, paper?: Paper) {
  if (!paper || paper.text.length > 64 || paper.text.includes('\n')) return null
  if (paper.markdown && /!\[|\$\$|^\s*(?:>|[-*+] |\d+\. )/.test(paper.text)) return null
  return art?.answer
}

function PaperFace({ text, side, hidden, number, bookmarked, onBookmark, markdown, cardId, images, art }: FaceProps) {
  const long = text.length > 120 || text.split('\n').length > 5 || (markdown && /\x60{3}|^[-*] /m.test(text))
  return (
    <div className={styles.face} data-side={side} inert={hidden} aria-hidden={hidden}>
      {side === 'Question' ? art?.question : answerPrint(art, { text, markdown })}
      <div className={styles.top}>
        {number && <span className={styles.number}>{number}</span>}
        <span className={styles.sideLabel}>{side}</span>
        {bookmarked !== undefined && <Button variant="ghost" aria-label="Bookmark flashcard" aria-pressed={bookmarked}
          className={styles.mark} onClick={onBookmark}>
          <Bookmark size={20} aria-hidden />
        </Button>}
      </div>
      <div className={styles.body} data-long={long || undefined}
        data-short={text.length <= 18 && !text.includes('\n') || undefined} tabIndex={long || markdown ? 0 : undefined}>
        <CardContent text={text} markdown={markdown} cardId={cardId} images={images}/>
      </div>
    </div>
  )
}

export function FlashcardSurface({ direction = 'vertical', deck, icon: Icon, front, back, cardId, markdown, reversed = false, bookmarked, onBookmark, onFlip, preview, images, onSwipe, adjacent, leaving, number, depth, art }: SurfaceProps) {
  const [{ flipped, axis }, setTurn] = useState({ flipped: false, axis: direction })
  const answer = flipped !== reversed
  const [peek, setPeek] = useState<{ paper: Paper; way: 'previous' | 'next' }>()
  const control = useRef<HTMLButtonElement>(null)
  const pile = useRef<HTMLDivElement>(null)
  const press = useRef<{
    x: number; y: number; swipe: boolean; dragged: boolean; width: number
    sample: number; time: number; speed: number; pull: number
  } | null>(null)

  function begin(event: PointerEvent<HTMLDivElement>) {
    const target = event.target as Element
    const swipe = !!onSwipe && event.isPrimary && event.button === 0 && !event.shiftKey &&
      !target.closest('button, a, pre, code, math, img')
    const stack = pile.current!
    stack.toggleAttribute('data-select', event.shiftKey)
    if (swipe) {
      if (event.pointerType === 'mouse') event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    press.current = { x: event.clientX, y: event.clientY, swipe, dragged: false, width: stack.clientWidth,
      sample: event.clientX, time: event.timeStamp, speed: 0, pull: 0 }
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const origin = press.current
    if (!origin?.swipe || !event.isPrimary || !event.buttons) return
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    if (!origin.dragged && Math.hypot(dx, dy) < 7) return
    if (!origin.dragged && Math.abs(dy) > Math.abs(dx)) {
      origin.swipe = false
      return
    }
    origin.dragged = true
    const elapsed = event.timeStamp - origin.time
    if (elapsed >= 12) {
      origin.speed = (event.clientX - origin.sample) / elapsed
      origin.sample = event.clientX
      origin.time = event.timeStamp
    }
    // Limit the pull to the first part of the arc, leaving room for the handoff.
    origin.pull = Math.min(1, Math.abs(dx) / (origin.width * .65))
    const stack = pile.current!
    const way = dx < 0 ? 'previous' : 'next'
    if (stack.dataset.drag !== way && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const paper = adjacent?.(dx < 0 ? -1 : 1)
      setPeek(paper && { paper, way })
    }
    stack.dataset.drag = way
    stack.style.setProperty('--drag', String(origin.pull))
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const origin = press.current
    if (!origin?.swipe) return
    origin.swipe = false
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    const elapsed = event.timeStamp - origin.time
    const delta = event.clientX - origin.sample
    const velocity = Math.abs(delta) > 2 ? delta / Math.max(12, elapsed) : origin.speed
    const speed = elapsed < 90 ? velocity * Math.sign(dx) : 0
    const far = Math.abs(dx) >= Math.min(100, origin.width * .22)
    const flick = Math.abs(dx) > 22 && speed > .55
    if (event.type === 'pointerup' && Math.abs(dx) > Math.abs(dy) * 1.4 && speed > -.3 && (far || flick)) {
      origin.dragged = true
      onSwipe?.(Math.sign(dx), origin.pull)
    } else {
      const stack = pile.current!
      delete stack.dataset.drag
      stack.style.removeProperty('--drag')
    }
  }

  // Capture the axis only on a flip. Changing the setting keeps the current side still.
  const flip = () => {
    playSound(answer ? 'back' : 'flip')
    setTurn({ flipped: !flipped, axis: direction })
    onFlip?.(!answer)
  }

  useEffect(() => {
    if (!onFlip || leaving) return
    function shortcut(event: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if (event.key !== ' ' || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof HTMLElement && event.target.closest('button, input, select, textarea, a, [tabindex="0"]:not(button)')) return
      event.preventDefault()
      if (!event.repeat) control.current?.click()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [onFlip, leaving])

  return (
    <article className={styles.sheet} data-player={!!onFlip || preview} data-session={!!onFlip || undefined} data-preview={preview}
      data-answer={answer} data-reversed={reversed || undefined} data-axis={axis} aria-label={deck}>
      {!preview && !onFlip && <div className={styles.deck}><Icon size={16} aria-hidden />{deck}</div>}
      <div ref={pile} className={styles.pile} data-count={depth} data-peek={leaving ? undefined : peek?.way}
        onTransitionEnd={event => {
          // A cancelled pull returns either the front or rear sheet to its slot.
          if (event.target instanceof Element && event.target.parentElement === event.currentTarget &&
            event.propertyName === 'transform' && !event.currentTarget.dataset.drag) setPeek(undefined)
        }}>
        {depth === 3 && <div className={styles.rear} aria-hidden>
          {reversed ? answerPrint(art, adjacent?.(-1)) : art?.question}
        </div>}
        {depth && depth > 1 && <div className={styles.second} aria-hidden>
          {reversed ? answerPrint(art, adjacent?.(1)) : art?.question}
        </div>}
        {peek && !leaving && <PaperFace {...peek.paper} hidden side={reversed ? 'Answer' : 'Question'} art={art}/>}
        <div className={styles.space} data-swipe={!!onSwipe || undefined}
          onPointerDown={begin} onPointerMove={drag} onPointerUp={release} onPointerCancel={release}
          onClick={event => {
            const start = press.current
            press.current = null
            if (!event.currentTarget.contains(event.target as Node) || (event.target as Element).closest('button, a') || !window.getSelection()?.isCollapsed) return
            // A drag can end in a click even when it didn't select any text.
            if (start && (start.dragged || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6)) return
            control.current?.focus({ preventScroll: true })
            flip()
          }}>
          {onFlip && <button ref={control} className={styles.cardAction} type="button" autoFocus
            aria-label={answer ? 'Flip to question' : 'Flip to answer'}
            aria-keyshortcuts="Space Enter" onClick={flip}/>}
          <div className={styles.turn} aria-live="polite" aria-atomic="true">
            {[front, back].map((text, index) => (
              <PaperFace key={index} text={text} side={index ? 'Answer' : 'Question'}
                hidden={answer !== Boolean(index)} number={number} bookmarked={bookmarked} onBookmark={onBookmark}
                markdown={markdown} cardId={cardId} images={images} art={art}/>
            ))}
          </div>
        </div>
      </div>
      {!onFlip && <Button autoFocus={preview} ref={control} className={styles.flip} onClick={flip}>
        <RotateCw size={16} aria-hidden />
        <span aria-hidden={answer}>Show answer</span>
        <span aria-hidden={!answer}>Show question</span>
      </Button>}
    </article>
  )
}

const ratings = {
  mastery: [
    { label: 'Not yet', icon: RefreshCw, tone: 'error' },
    { label: 'Remembered', icon: Check, tone: 'success' },
  ],
  recall: [
    { label: 'Easy', icon: ChevronsRight, tone: 'blue' },
    { label: 'Good', icon: Check, tone: 'success' },
    { label: 'Hard', icon: Minus, tone: 'warning' },
    { label: 'Again', icon: RefreshCw, tone: 'error' },
  ],
} as const

type RatingProps = {
  mode: keyof typeof ratings
  value: string
  onRate: (rating: string) => void
  session?: boolean
}

export function RatingControls({ mode, value, onRate, session }: RatingProps) {
  const [strikes, setStrikes] = useState<Record<string, number>>({})
  return (
    <div role="group" aria-label={mode === 'mastery' ? 'Mastery' : 'Recall'} className={styles.ratings} data-session={session}>
      {ratings[mode].map(({ label, tone, icon: Icon }, index) => {
        const count = strikes[label] ?? 0
        // RefreshCw is symmetric every half turn. Keep it mounted so interrupted turns continue smoothly.
        const rotating = Icon === RefreshCw
        return (
          <button key={label} type="button" aria-pressed={value === label} data-rating={session ? label : undefined}
            aria-keyshortcuts={session ? String(mode === 'mastery' ? index + 1 : ratings.recall.length - index) : undefined}
            style={session ? undefined : { color: 'var(--color-' + tone + ')' }} onClick={() => {
              setStrikes(previous => ({ ...previous, [label]: (previous[label] ?? 0) + 1 }))
              onRate(label)
            }}>
            <span className={styles.keycap}>
              {session ? <RatingMark label={label}/> : <Icon key={rotating ? 'rotate' : count} data-tone={tone} size={20} strokeWidth={2.2} aria-hidden
                style={rotating ? { rotate: count * 180 + 'deg' } : undefined} />}
              <span>{label}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
