import { useRef, type TouchEvent } from 'react'
import { ArrowDownUp } from 'lucide-react'
import { IconButton } from '../../shared/ui/Controls'
import { useCardStack } from '../study/useCardStack'
import type { Sheet } from './drafts'
import type { Paging } from './DraftPreview'
import { RichField } from './RichField'
import styles from './CardEditor.module.css'

export function DraftFields({ sheets, index, update, visible, motion, step, swap, disabled, processing }: {
  sheets: Sheet[]
  visible: boolean
  index: number
  update: (patch: Partial<Sheet>) => void
  motion: Paging
  step: (delta: number) => void
  swap: () => void
  disabled: boolean
  processing: (busy: boolean) => void
}) {
  const touch = useRef<{ x: number; y: number } | null>(null)
  function startSwipe(event: TouchEvent) {
    const target = event.target as Element
    const point = event.touches[0]
    touch.current = event.touches.length === 1 && !target.closest('[contenteditable], button, a, pre, math, img')
      ? { x: point.clientX, y: point.clientY } : null
  }
  function endSwipe(event: TouchEvent) {
    if (!touch.current) return
    const dx = event.changedTouches[0].clientX - touch.current.x
    const dy = event.changedTouches[0].clientY - touch.current.y
    touch.current = null
    if (Math.abs(dx) > Math.max(52, Math.abs(dy) * 1.5) && window.getSelection()?.isCollapsed) step(Math.sign(dx))
  }
  const active = sheets[index]
  const { stack } = useCardStack(active, active.id, () => motion, (snapshot, leaving) => {
    const item = leaving ? sheets.find(s => s.id === snapshot.id) ?? snapshot : active
    const { front, back, swapped, images } = item
    const props = {
      images, disabled: disabled || leaving, onProcessing: processing,
      onImages: (images: Sheet['images']) => update({ images }),
    }
    return <div className={styles.sides} data-writing-sheet="" onTouchStart={startSwipe} onTouchEnd={endSwipe}
      onTouchCancel={() => { touch.current = null }}>
      <RichField key={swapped ? 'b' : 'a'} {...props} label="Question" value={front} other={back}
        state={item.question} change={(front, question) => update({ front, question })}/>
      <RichField key={swapped ? 'a' : 'b'} {...props} label="Answer" value={back} other={front}
        state={item.answer} change={(back, answer) => update({ back, answer })}/>
      <div className={styles.swap}>
        <IconButton disabled={disabled || leaving} icon={ArrowDownUp} label="Swap sides" variant="secondary" onClick={swap}/>
      </div>
    </div>
  }, visible)
  return <div className={styles.fields}>{stack}</div>
}
