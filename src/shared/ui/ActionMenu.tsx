import { useEffect, useId, useRef, useState } from 'react'
import { Ellipsis, type LucideIcon } from 'lucide-react'
import { Button } from './Controls'
import styles from './ActionMenu.module.css'

export type Action = { label: string; icon: LucideIcon; run: () => void; danger?: boolean }

export function ActionMenu({ label, actions }: { label: string; actions: Action[] }) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const hide = () => panel.current?.hidePopover()
    window.addEventListener('resize', hide)
    window.addEventListener('scroll', hide)
    return () => {
      window.removeEventListener('resize', hide)
      window.removeEventListener('scroll', hide)
    }
  }, [open])

  function show(last = false) {
    const menu = panel.current!
    const rect = trigger.current!.getBoundingClientRect()
    menu.showPopover()
    const space = document.documentElement.clientWidth - menu.offsetWidth - 8
    const below = rect.bottom + 6
    const above = rect.top - menu.offsetHeight - 6
    menu.style.left = Math.max(8, Math.min(space, rect.right - menu.offsetWidth)) + 'px'
    const opensUp = below + menu.offsetHeight > window.innerHeight - 8 && above > 8
    menu.style.top = Math.max(8, opensUp ? above : Math.min(below, window.innerHeight - menu.offsetHeight - 8)) + 'px'
    menu.dataset.side = opensUp ? 'above' : 'below'
    menu.style.transformOrigin = (rect.right - rect.width / 2 - menu.offsetLeft) + 'px ' + (opensUp ? 'bottom' : 'top')
    const items = menu.querySelectorAll('button')
    items[last ? items.length - 1 : 0].focus({ preventScroll: true })
  }

  function dismiss() {
    panel.current!.hidePopover()
    trigger.current!.focus({ preventScroll: true })
  }

  return (
    <>
      <Button variant="ghost" ref={trigger} className={styles.trigger} aria-label={label}
        aria-haspopup="menu" aria-expanded={open} aria-controls={id}
        popoverTarget={id}
        onClick={event => {
          event.preventDefault()
          if (panel.current!.matches(':popover-open')) dismiss()
          else show()
        }}
        onKeyDown={event => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            show(event.key === 'ArrowUp')
          }
        }}>
        <Ellipsis size={20} aria-hidden />
      </Button>
      <div ref={panel} id={id} className={styles.menu} role="menu" popover="auto" aria-label={label}
        onToggle={event => setOpen(event.newState === 'open')}
        onKeyDown={event => {
          if (event.key === 'Tab' || event.key === 'Escape') {
            if (event.key === 'Escape') event.preventDefault()
            dismiss()
            return
          }
          const items = Array.from(event.currentTarget.querySelectorAll('button'))
          const i = items.indexOf(document.activeElement as HTMLButtonElement)
          const n = items.length
          const keys: Record<string, number> = { ArrowUp: (i + n - 1) % n, ArrowDown: (i + 1) % n, Home: 0, End: n - 1 }
          if (Object.hasOwn(keys, event.key)) {
            event.preventDefault()
            items[keys[event.key]].focus()
          }
        }}>
        {actions.map(({ label, icon: Icon, run, danger }) => (
          <button key={label} type="button" role="menuitem" tabIndex={-1} data-danger={danger}
            onClick={() => { dismiss(); run() }}>
            <Icon size={16} aria-hidden />{label}
          </button>
        ))}
      </div>
    </>
  )
}
