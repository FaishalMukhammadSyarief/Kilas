import { prepareSound } from '../sound/sound'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Archive, CircleAlert, CircleCheck, Undo2, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import styles from './Toast.module.css'

export type Notice = { message: string; tone?: 'success' | 'archive' | 'error'; undo?: () => void | Promise<void> }

export function Toast({ id, message, tone = 'success', undo, onDismiss }: Notice & { id: number; onDismiss: () => void }) {
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [closingId, setClosingId] = useState<number>()
  const [restoredId, setRestoredId] = useState<number>()
  const [pendingId, setPendingId] = useState<number>()
  const [failedId, setFailedId] = useState<number>()
  const pending = pendingId === id
  const failed = failedId === id
  const toast = useRef<HTMLDivElement>(null)
  const lastHeight = useRef(0)
  const origin = useRef<number | null>(null)
  const closing = closingId === id
  const restored = restoredId === id
  const Icon = failed ? CircleAlert : restored ? Undo2 : { success: CircleCheck, archive: Archive, error: CircleAlert }[tone]

  useLayoutEffect(() => {
    const panel = toast.current!
    panel.style.removeProperty('translate')
    const from = lastHeight.current
    const height = panel.offsetHeight
    lastHeight.current = height
    if (!from || from === height) return
    const factor = Number(getComputedStyle(panel).getPropertyValue('--motion-factor'))
    const resize = panel.animate([{ height: from + 'px' }, { height: height + 'px' }], {
      duration: 180 * factor, easing: 'ease-out',
    })
    return () => resize.cancel()
  }, [id, restored])

  useEffect(() => {
    if (pending || hover || focus || closing) return
    const timer = window.setTimeout(() => setClosingId(id), undo && !restored ? 8000 : 4000)
    return () => window.clearTimeout(timer)
  }, [pending, hover, focus, closing, undo, id, restored])

  return createPortal(
    <div ref={toast} className={styles.toast} data-closing={closing} data-tone={failed ? 'error' : restored ? 'success' : tone}
      onPointerDown={event => {
        if (event.pointerType !== 'touch' || (event.target as Element).closest('button')) return
        origin.current = event.clientX
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        if (origin.current !== null) event.currentTarget.style.translate = (event.clientX - origin.current) + 'px'
      }}
      onPointerUp={event => {
        if (origin.current !== null && Math.abs(event.clientX - origin.current) > 64) {
          origin.current = null
          setClosingId(id)
        }
      }}
      onLostPointerCapture={event => {
        if (origin.current === null) return
        origin.current = null
        const panel = event.currentTarget
        const translate = panel.style.translate
        panel.style.removeProperty('translate')
        if (translate && !closing) {
          const factor = Number(getComputedStyle(panel).getPropertyValue('--motion-factor'))
          panel.animate([{ translate }, { translate: '0px' }], { duration: 180 * factor, easing: 'ease-out' })
        }
      }}
      onPointerEnter={event => setHover(event.pointerType === 'mouse')} onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
      onKeyDown={event => { if (event.key === 'Escape') setClosingId(id) }}
      onAnimationEnd={event => { if (closing && event.target === event.currentTarget) onDismiss() }}>
      <div key={id + '-' + restored} className={styles.message}>
        <Icon size={20} aria-hidden />
        <span role={failed || tone === 'error' ? 'alert' : 'status'}>
          {failed ? 'Could not undo. Check the latest changes.' : restored ? 'Action undone.' : message}
        </span>
        {undo && !restored && !failed && <button type="button" disabled={pending || closing} onClick={async () => {
          const sound = prepareSound()
          setPendingId(id)
          try {
            await undo()
            sound?.('undo')
            setRestoredId(id)
          } catch {
            setFailedId(id)
          } finally {
            setPendingId(undefined)
            setFocus(false)
          }
        }}>
          <Undo2 size={16} aria-hidden />Undo
        </button>}
      </div>
      <button type="button" aria-label="Dismiss notification" onClick={() => setClosingId(id)}><X size={18} /></button>
    </div>, document.body,
  )
}
