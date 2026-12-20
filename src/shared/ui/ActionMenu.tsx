import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Check, Ellipsis, type LucideIcon } from 'lucide-react'
import controls from './Controls.module.css'
import styles from './ActionMenu.module.css'

export type Action = { label: string; icon: LucideIcon; run: () => void; danger?: boolean }

export function ActionMenu({ label, actions }: { label: string; actions: Action[] }) {
  return (
    <Menu label={label} className={`${controls.button} ${controls.ghost} ${styles.trigger}`}
      items={actions.map(({ icon: Icon, ...action }) => ({ ...action, icon: <Icon size={16} aria-hidden /> }))}>
      <Ellipsis size={20} aria-hidden />
    </Menu>
  )
}

type MenuItem = Omit<Action, 'icon'> & { icon?: ReactNode; checked?: boolean; value?: string; description?: string }
type MenuProps = {
  id?: string
  label: string
  className: string
  disabled?: boolean
  children: ReactNode
  items: MenuItem[]
}

export function Menu({ id: triggerId, label, className, disabled, children, items }: MenuProps) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const hide = () => panel.current?.hidePopover()
    window.addEventListener('resize', hide)
    const onScroll = (event: Event) => {
      if (event.target !== panel.current) hide()
    }
    window.addEventListener('scroll', onScroll, true)
    return () => {
      window.removeEventListener('resize', hide)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open])

  function show(last = false) {
    const menu = panel.current!
    const rect = trigger.current!.getBoundingClientRect()
    menu.style.setProperty('--trigger-width', rect.width + 'px')
    menu.showPopover()
    const width = parseFloat(getComputedStyle(menu).width)
    const space = document.documentElement.clientWidth - width - 8
    const below = rect.bottom + 6
    const above = rect.top - menu.offsetHeight - 6
    menu.style.left = Math.max(8, Math.min(space, rect.right - width)) + 'px'
    const opensUp = below + menu.offsetHeight > window.innerHeight - 8 && above > 8
    menu.style.top = Math.max(8, opensUp ? above : Math.min(below, window.innerHeight - menu.offsetHeight - 8)) + 'px'
    menu.dataset.side = opensUp ? 'above' : 'below'
    menu.style.transformOrigin = (rect.right - rect.width / 2 - menu.offsetLeft) + 'px ' + (opensUp ? 'bottom' : 'top')
    const items = menu.querySelectorAll('button')
    const current = menu.querySelector<HTMLButtonElement>('[aria-checked=true]') ?? items[last ? items.length - 1 : 0]
    current.focus({ preventScroll: true })
    current.scrollIntoView({ block: 'nearest' })
  }

  function dismiss() {
    panel.current!.hidePopover()
    trigger.current!.focus({ preventScroll: true })
  }

  return (
    <>
      <button type="button" id={triggerId} disabled={disabled || !items.length} ref={trigger}
        className={className} aria-label={label} aria-description={items.find(item => item.checked)?.label}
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
        {children}
      </button>
      <span ref={panel} id={id} className={styles.menu} role="menu" popover="auto" aria-label={label}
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
          if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const next = [...items.slice(i + 1), ...items.slice(0, i + 1)]
            next.find(item => item.textContent.toLowerCase().startsWith(event.key.toLowerCase()))?.focus()
          }
          if (Object.hasOwn(keys, event.key)) {
            event.preventDefault()
            items[keys[event.key]].focus()
          }
        }}>
        {items.map(({ label, icon, run, danger, checked, value, description }) => (
          <button key={value ?? label} type="button" role={checked === undefined ? 'menuitem' : 'menuitemradio'}
            aria-checked={checked} tabIndex={-1} data-danger={danger}
            onClick={() => { dismiss(); run() }}>
            {icon}{description ? <span>{label}<small className={styles.description}>{description}</small></span> : label}
            {checked && <Check size={16} aria-hidden />}
          </button>
        ))}
      </span>
    </>
  )
}
