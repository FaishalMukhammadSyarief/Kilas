import { playSound } from '../sound/sound'
import { useId, type ComponentProps } from 'react'
import { LayoutGrid, List, type LucideIcon } from 'lucide-react'
import { Choice } from './Controls'
import styles from './Deck.module.css'

export type LayoutMode = 'grid' | 'list'

type SwitchProps = { value?: LayoutMode; onChange?: (mode: LayoutMode) => void; compact?: boolean }

export function LayoutSwitch({ value, onChange, compact }: SwitchProps) {
  const name = useId()
  return (
    <div className={styles.segments} role="radiogroup" aria-label="Deck layout" data-compact={compact}>
      {(['grid', 'list'] as const).map(mode => {
        const title = mode === 'grid' ? 'Grid' : 'List'
        return (
          <Choice key={mode} type="radio" name={name} value={mode} aria-label={title}
            label={compact ? '' : title} icon={mode === 'grid' ? LayoutGrid : List}
            checked={value === undefined ? undefined : mode === value}
            defaultChecked={value === undefined ? mode === 'grid' : undefined}
            onChange={() => { playSound('detent'); onChange?.(mode) }} />
        )
      })}
    </div>
  )
}

type Artwork = { icon: LucideIcon; color: string; deckId?: string }

export function DeckIcon({ icon: Icon, color, deckId }: Artwork) {
  return (
    <span className={styles.tile} aria-hidden data-deck-icon={deckId}>
      <span style={{ background: color }}><Icon size={22} strokeWidth={1.8} /></span>
    </span>
  )
}

export function DeckCard({ icon, color, deckId, children, className = '', ...props }: Artwork & ComponentProps<'button'>) {
  return (
    <button type="button" className={`${styles.deck} ${className}`} aria-haspopup="dialog" {...props}>
      <DeckIcon icon={icon} color={color} deckId={deckId} />
      {children}
    </button>
  )
}
