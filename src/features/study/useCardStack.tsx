import { useState, type CSSProperties, type ReactNode } from 'react'
import styles from './StudyPlayer.module.css'

type Movement = { action: 'next' | 'previous' | 'shuffle'; pull: number }

// Keep the live outgoing sheet (including its flip and scroll position) until
// it clears the stack. A new turn supersedes any previous outgoing sheet.
export function useCardStack<T>(
  item: T | undefined,
  identity: string | undefined,
  movement: (previous: T | undefined) => Movement | 'reverse',
  render: (value: T, leaving: boolean) => ReactNode,
  visible = true,
) {
  const [{ top, last, turn, key, motion }, update] = useState<{
    top?: T; last?: T; turn: number; key?: string; motion?: Movement
  }>({ top: item, key: identity, turn: 0 })
  if (identity !== key) {
    const move = movement(top)
    if (move === 'reverse') update({ top: item, key: identity, turn })
    else update({
      top: item, key: identity, turn: turn + 1, motion: move,
      last: !visible || matchMedia('(prefers-reduced-motion: reduce)').matches ? undefined : top,
    })
  } else if (!visible && last) {
    // Hidden stacks cannot receive animationend. Drop the outgoing sheet now.
    update({ top, key, turn })
  }
  function round(value: T, leaving: boolean) {
    return <section className={styles.round} key={leaving ? turn - 1 : turn}
      aria-label="Flashcard" inert={leaving} aria-hidden={leaving}
      onAnimationEnd={event => {
        if (leaving && event.target === event.currentTarget) update({ top, key, turn })
      }}>
      {render(value, leaving)}
    </section>
  }
  const stack = <div className={styles.stack} data-cycle={item && last && motion?.action}
    style={{ '--pull': last ? motion?.pull : 0 } as CSSProperties}>
    {last && round(last, true)}
    {item && round(item, false)}
  </div>
  return { stack, last }
}
