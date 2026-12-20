import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { ArrowUpRight, Check, ChevronDown, type LucideIcon } from 'lucide-react'
import { Menu } from './ActionMenu'
import { Tooltip } from './Overlays'
import styles from './Controls.module.css'

type ButtonProps = ComponentProps<'button'> & {
  size?: 'small' | 'regular' | 'large' | 'full'
  arrow?: boolean
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger'
}

export function Button({ size, arrow, children, variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button type="button" data-size={size} className={`${styles.button} ${styles[variant]} ${className}`} {...props}>
      {children}
      {arrow && <span className={styles.arrow}><ArrowUpRight size={12} strokeWidth={2.5} aria-hidden /></span>}
    </button>
  )
}

type IconProps = Omit<ButtonProps, 'arrow'> & { icon: LucideIcon; label: string }

export function IconButton({ icon: Icon, label, variant = 'ghost', className = '', onClick, ...props }: IconProps) {
  const [popping, setPopping] = useState(false)
  const pressed = props['aria-pressed']
  return (
    <Tooltip text={label}>
      <Button variant={variant} className={`${styles.icon} ${className}`} aria-label={label} {...props}
        onClick={event => {
          if (pressed !== undefined) setPopping(pressed === false || pressed === 'false')
          onClick?.(event)
        }}>
        <Icon size={pressed === undefined ? 19 : 20} aria-hidden data-pop={popping || undefined}
          onAnimationEnd={() => setPopping(false)} />
      </Button>
    </Tooltip>
  )
}

type InputProps = ComponentProps<'input'> & {
  label: string
  icon?: LucideIcon
  error?: string
}

export function Input({ label, icon: Icon, error, ...props }: InputProps) {
  const errorId = useId()
  return (
    <label className={styles.field}>
      {label}
      <span className={styles.control}>
        {Icon && <Icon size={18} aria-hidden />}
        <input {...props} aria-invalid={!!error} aria-describedby={error ? errorId : undefined} />
      </span>
      {error && <span id={errorId} className={styles.error}>{error}</span>}
    </label>
  )
}

type TextareaProps = ComponentProps<'textarea'> & { label: string; hint?: string; error?: string }

export function Textarea({ label, error, hint, ...props }: TextareaProps) {
  const id = useId()
  return (
    <label className={styles.field}>
      {label}
      <span className={styles.control}>
        <textarea rows={3} {...props} aria-invalid={!!error} aria-describedby={error || hint ? id : undefined} />
      </span>
      {(error || hint) && <span id={id} className={error ? styles.error : styles.hint}>{error || hint}</span>}
    </label>
  )
}

type DropdownProps = {
  id?: string
  'aria-label': string
  icon?: LucideIcon
  disabled?: boolean
  value: string | number
  options: (string | { value: string | number; label: string; icon?: ReactNode })[]
  onChange: (value: string) => void
}

export function Dropdown({ options, value, onChange, icon: Icon, 'aria-label': label, ...props }: DropdownProps) {
  const items = options.map(option => {
    const item = typeof option === 'string' ? { label: option, value: option } : option
    const key = String(item.value)
    const checked = key === String(value)
    return {
      ...item, value: key, checked,
      run: () => {
        if (!checked) onChange(key)
      },
    }
  })
  const selected = items.find(item => item.checked)?.label
  return (
    <span className={styles.dropdown}>
      <Menu {...props} label={label} className={styles.picker} items={items}>
        {Icon && <Icon className={styles.leading} size={15} aria-hidden />}
        {selected}
        <ChevronDown className={styles.chevron} size={15} aria-hidden />
      </Menu>
    </span>
  )
}

type ChoiceProps = Omit<ComponentProps<'input'>, 'type'> & {
  type: 'checkbox' | 'radio' | 'switch'
  label: string
  icon?: LucideIcon
}

export function Choice({ type, label, icon: Icon, onChange, onClick, ...props }: ChoiceProps) {
  const drag = useRef<{ start: number; moved: boolean } | null>(null)
  const isSwitch = type === 'switch'
  const segment = type === 'radio' && Icon
  return (
    <label className={styles.choice} data-kind={segment ? 'segment' : type}>
      <input type={isSwitch ? 'checkbox' : type} role={isSwitch ? 'switch' : undefined}
        onPointerDown={event => {
          if (!isSwitch || event.button !== 0) return
          drag.current = { start: event.clientX, moved: false }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={event => {
          if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
          const dx = event.clientX - drag.current.start
          if (!drag.current.moved && Math.abs(dx) < 4) return
          drag.current.moved = true
          const x = Math.min(22, Math.max(0, (event.currentTarget.checked ? 22 : 0) + dx))
          const label = event.currentTarget.parentElement!
          label.dataset.dragging = 'true'
          label.style.setProperty('--drag-x', x + 'px')
        }}
        onPointerUp={event => {
          const gesture = drag.current
          if (!gesture?.moved) return
          // Touch browsers can omit click after a swipe. Commit the drag on release.
          const dx = event.clientX - gesture.start
          const input = event.currentTarget
          if (input.checked ? dx <= -11 : dx >= 11) input.click()
        }}
        onLostPointerCapture={event => {
          const label = event.currentTarget.parentElement!
          delete label.dataset.dragging
          label.style.removeProperty('--drag-x')
        }}
        onPointerCancel={() => { drag.current = null }}
        onClick={event => {
          // Ignore a follow-up pointer click, preserving keyboard and native activation.
          if (event.detail && drag.current?.moved) {
            event.preventDefault()
            return
          }
          onClick?.(event)
        }}
        onChange={event => {
          if (!event.nativeEvent.defaultPrevented) onChange?.(event)
        }}
        {...props} />
      {segment ? <Icon size={16} aria-hidden /> : (
        <span className={styles.indicator} aria-hidden>
          {type === 'checkbox' && <Check size={15} strokeWidth={3} />}
          {isSwitch && <span className={styles.thumb}>{Icon && <Icon size={13} />}</span>}
        </span>
      )}
      {label}
    </label>
  )
}

type FeedbackProps = {
  tone: 'success' | 'warning' | 'error' | 'info'
  children: ReactNode
}

export function Feedback({ tone, children }: FeedbackProps) {
  return (
    <div className={`${styles.feedback} ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}
