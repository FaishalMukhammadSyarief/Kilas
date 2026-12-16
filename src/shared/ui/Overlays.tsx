import { useEffect, useLayoutEffect, useId, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import styles from './Overlays.module.css'

type DialogProps = {
  title: string
  children: ReactNode
  onClose: () => void
  drawer?: boolean
}

// Mount only while open. The browser manages inert content and focus restoration.
export function Dialog({ title, children, onClose, drawer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={drawer ? styles.drawer : styles.dialog}
      aria-labelledby={heading}
      onCancel={event => {
        event.preventDefault()
        onClose()
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={styles.content}>
        <div className={styles.heading}>
          <h2 id={heading}>{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose}><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const [position, setPosition] = useState<{ left: number; top: number }>()
  const ref = useRef<HTMLSpanElement>(null)

  function show() {
    if (!text) return
    const box = ref.current!.getBoundingClientRect()
    setPosition({
      left: Math.min(window.innerWidth - 100, Math.max(100, box.left + box.width / 2)),
      top: box.top > 48 ? box.top - 40 : box.bottom + 8,
    })
  }

  useEffect(() => {
    if (!position) return
    const dismiss = () => setPosition(undefined)
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', dismiss, true)
    window.addEventListener('resize', dismiss)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', dismiss, true)
      window.removeEventListener('resize', dismiss)
    }
  }, [position])

  return (
    <span
      className={styles.anchor}
      ref={ref}
      onFocus={show}
      onBlur={() => setPosition(undefined)}
      onPointerEnter={event => { if (event.pointerType === 'mouse') show() }}
      onPointerLeave={() => setPosition(undefined)}
      onClick={() => setPosition(undefined)}
    >
      {children}
      {text && position && <span role="tooltip" style={position} className={styles.tip}>{text}</span>}
    </span>
  )
}
