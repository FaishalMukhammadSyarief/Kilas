import { playSound } from '../sound/sound'
import { useEffect, useRef, useState } from 'react'
import { Bookmark, Check, ChevronsRight, Minus, RefreshCw, RotateCw, type LucideIcon } from 'lucide-react'
import { CardContent } from './CardContent'
import { Button } from './Controls'
import styles from './Study.module.css'

export type FlipDirection = 'vertical' | 'horizontal'

type SurfaceProps = {
  direction?: FlipDirection
  deck: string
  icon: LucideIcon
  cardId?: string
  markdown?: boolean
  reversed?: boolean
  front: string
  back: string
  bookmarked: boolean
  onBookmark: () => void
  onFlip?: (answer: boolean) => void
}

export function FlashcardSurface({ direction = 'vertical', deck, icon: Icon, front, back, cardId, markdown, reversed = false, bookmarked, onBookmark, onFlip }: SurfaceProps) {
  const faces = reversed ? [back, front] : [front, back]
  const [{ answer, axis }, setTurn] = useState({ answer: false, axis: direction })
  const control = useRef<HTMLButtonElement>(null)
  const press = useRef<{ x: number; y: number } | null>(null)
  // Capture the axis only on a flip. Changing the setting keeps the current side still.
  const flip = () => {
    playSound(answer ? 'back' : 'flip')
    setTurn({ answer: !answer, axis: direction })
    onFlip?.(!answer)
  }

  useEffect(() => {
    if (!onFlip) return
    function shortcut(event: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if (event.key !== ' ' || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof HTMLElement && event.target.closest('button, input, select, textarea, a, [tabindex="0"]:not(button)')) return
      event.preventDefault()
      if (!event.repeat) control.current?.click()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [onFlip])

  return (
    <article className={styles.sheet} data-player={!!onFlip} data-answer={answer} data-axis={axis} aria-label={deck}>
      <div className={styles.deck}><Icon size={16} aria-hidden />{deck}</div>
      <div className={styles.pile}>
        <div className={styles.space}
          onPointerDown={event => { press.current = { x: event.clientX, y: event.clientY } }}
          onClick={event => {
            const start = press.current
            press.current = null
            if (!event.currentTarget.contains(event.target as Node) || (event.target as Element).closest('button, a') || !window.getSelection()?.isCollapsed) return
            // A drag can end in a click even when it didn't select any text.
            if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return
            control.current?.focus({ preventScroll: true })
            flip()
          }}>
          <div className={styles.turn} aria-live="polite" aria-atomic="true">
            {faces.map((text, index) => {
              const hidden = answer !== Boolean(index)
              const long = text.length > 120 || text.split('\n').length > 5 || (markdown && /\x60{3}|^[-*] /m.test(text))
              return (
                <div className={styles.face} key={index} inert={hidden} aria-hidden={hidden}>
                  <div className={styles.top}>
                    <span>{Boolean(index) === reversed ? 'Question' : 'Answer'}</span>
                    <Button variant="ghost" aria-label="Bookmark flashcard" aria-pressed={bookmarked}
                      className={styles.mark} onClick={onBookmark}>
                      <Bookmark size={20} aria-hidden />
                    </Button>
                  </div>
                  <div className={styles.body} data-long={long || undefined} tabIndex={long || markdown ? 0 : undefined}>
                    <CardContent text={text} markdown={markdown} cardId={cardId}/>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <Button autoFocus={!!onFlip} ref={control} className={styles.flip} onClick={flip}>
        <RotateCw size={16} aria-hidden />
        <span aria-hidden={answer}>{reversed ? 'Show question' : 'Show answer'}</span>
        <span aria-hidden={!answer}>{reversed ? 'Show answer' : 'Show question'}</span>
      </Button>
    </article>
  )
}

const ratings = {
  mastery: [
    { label: 'Not yet', icon: RefreshCw, tone: 'error' },
    { label: 'Remembered', icon: Check, tone: 'success' },
  ],
  recall: [
    { label: 'Again', icon: RefreshCw, tone: 'error' },
    { label: 'Hard', icon: Minus, tone: 'warning' },
    { label: 'Good', icon: Check, tone: 'success' },
    { label: 'Easy', icon: ChevronsRight, tone: 'blue' },
  ],
}

type RatingProps = {
  mode: keyof typeof ratings
  value: string
  onRate: (rating: string) => void
  hints?: string[]
}

export function RatingControls({ mode, value, onRate, hints }: RatingProps) {
  const [strikes, setStrikes] = useState<Record<string, number>>({})
  return (
    <div role="group" aria-label={mode === 'mastery' ? 'Mastery' : 'Recall'} className={styles.ratings}>
      {ratings[mode].map(({ label, tone, icon: Icon }, index) => {
        const count = strikes[label] ?? 0
        // RefreshCw is symmetric every half turn. Keep it mounted so interrupted turns continue smoothly.
        const rotating = Icon === RefreshCw
        return (
          <button key={label} type="button" aria-pressed={value === label}
            aria-keyshortcuts={hints ? String(index + 1) : undefined}
            style={{ color: 'var(--color-' + tone + ')' }} onClick={() => {
              setStrikes(previous => ({ ...previous, [label]: (previous[label] ?? 0) + 1 }))
              onRate(label)
            }}>
            <span className={styles.keycap}>
              <Icon key={rotating ? 'rotate' : count} data-tone={tone} size={20} strokeWidth={2.2} aria-hidden
                style={rotating ? { rotate: count * 180 + 'deg' } : undefined} />
              {label}
              {hints && <small>{hints[index]}</small>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
