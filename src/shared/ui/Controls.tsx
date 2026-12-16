import { useId, type ComponentProps, type ReactNode } from 'react'
import { Check, ChevronDown, type LucideIcon } from 'lucide-react'
import { Tooltip } from './Overlays'
import styles from './Controls.module.css'

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger'
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button type="button" className={`${styles.button} ${styles[variant]} ${className}`} {...props} />
}

type IconProps = ButtonProps & { icon: LucideIcon; label: string }

export function IconButton({ icon: Icon, label, variant = 'ghost', className = '', ...props }: IconProps) {
  return (
    <Tooltip text={label}>
      <Button variant={variant} className={`${styles.icon} ${className}`} aria-label={label} {...props}>
        <Icon size={19} aria-hidden />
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

type DropdownProps = ComponentProps<'select'> & {
  'aria-label': string
  icon?: LucideIcon
  compact?: boolean
}

export function Dropdown({ children, icon: Icon, compact, ...props }: DropdownProps) {
  return (
    <span className={styles.dropdown} data-compact={compact}>
      <select {...props}>{children}</select>
      {Icon && <Icon className={styles.leading} size={compact ? 18 : 15} aria-hidden />}
      <ChevronDown className={styles.chevron} size={15} aria-hidden />
    </span>
  )
}

type ChoiceProps = Omit<ComponentProps<'input'>, 'type'> & {
  type: 'checkbox' | 'radio' | 'switch'
  label: string
  icon?: LucideIcon
}

export function Choice({ type, label, icon: Icon, ...props }: ChoiceProps) {
  const isSwitch = type === 'switch'
  const segment = type === 'radio' && Icon
  return (
    <label className={styles.choice} data-kind={segment ? 'segment' : type}>
      <input type={isSwitch ? 'checkbox' : type} role={isSwitch ? 'switch' : undefined} {...props} />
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
