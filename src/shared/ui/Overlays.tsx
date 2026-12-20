import { useCallback, useEffect, useLayoutEffect, useId, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import styles from './Overlays.module.css'

type DialogProps = {
  title: ReactNode
  children: ReactNode | ((close: () => void) => ReactNode)
  onClose: () => void
  wide?: boolean
  className?: string
  drawer?: boolean
  canDismiss?: () => boolean
}

// Mount only while open. The browser manages inert content and focus restoration.
export function Dialog({ title, children, onClose, drawer, wide, className = '', canDismiss }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const [closing, setClosing] = useState(false)
  const close = () => setClosing(true)
  const dismiss = () => { if (!canDismiss || canDismiss()) close() }

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  useLayoutEffect(() => {
    if (!closing) return
    // Keep the native modal open until the panel and backdrop have finished.
    const transitions = ref.current!.getAnimations()
    let cancelled = false
    Promise.allSettled(transitions.map(animation => animation.finished)).then(() => {
      if (!cancelled) onClose()
    })
    return () => { cancelled = true }
  }, [closing, onClose])

  return (
    <dialog
      ref={ref}
      className={`${drawer ? styles.drawer : styles.dialog} ${className}`}
      aria-labelledby={heading}
      data-wide={wide || undefined}
      data-closing={closing || undefined}
      onSubmitCapture={event => {
        if (!closing) return
        event.preventDefault()
        event.stopPropagation()
      }}
      onCancel={event => {
        event.stopPropagation()
        event.preventDefault()
        dismiss()
      }}
      onClick={event => {
        if (event.target === event.currentTarget) dismiss()
      }}
    >
      <div className={styles.content} inert={closing}>
        <div className={styles.heading}>
          <h2 id={heading}>{title}</h2>
          <button type="button" aria-label="Close" onClick={dismiss}><X size={20} /></button>
        </div>
        {typeof children === 'function' ? children(close) : children}
      </div>
    </dialog>
  )
}

const recentTooltips = new WeakMap<Element, number>()

export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const [position, setPosition] = useState<{ left: number; top: number }>()
  const ref = useRef<HTMLSpanElement>(null)

  const [pending, setPending] = useState(false)

  const show = useCallback(() => {
    setPending(false)
    if (!text || !ref.current) return
    const box = ref.current!.getBoundingClientRect()
    setPosition({
      left: Math.min(window.innerWidth - 100, Math.max(100, box.left + box.width / 2)),
      top: box.top > 48 ? box.top - 40 : box.bottom + 8,
    })
  }, [text])

  function hide() {
    const group = ref.current?.parentElement
    if (position && group) recentTooltips.set(group, performance.now())
    setPending(false)
    setPosition(undefined)
  }

  useEffect(() => {
    if (!pending && !position) return
    const timer = pending ? window.setTimeout(show, 400) : undefined
    const dismiss = () => {
      setPending(false)
      setPosition(undefined)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', dismiss, true)
    window.addEventListener('resize', dismiss)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', dismiss, true)
      window.removeEventListener('resize', dismiss)
    }
  }, [pending, position, show])

  return (
    <span
      className={styles.anchor}
      ref={ref}
      onFocus={event => { if (event.target.matches(':focus-visible')) show() }}
      onBlur={hide}
      onPointerEnter={event => {
        if (event.pointerType !== 'mouse' || !text) return
        const last = recentTooltips.get(event.currentTarget.parentElement!)
        if (last && performance.now() - last < 300) show()
        else setPending(true)
      }}
      onPointerLeave={hide}
      onClick={hide}
    >
      {children}
      {text && position && <span role="tooltip" style={position} className={styles.tip}>{text}</span>}
    </span>
  )
}
