import styles from './Progress.module.css'

type ProgressProps = {
  label: string
  value: number
  displayed?: number
  max?: number
  variant?: 'linear' | 'thin' | 'circular'
}

export function Progress({ label, value, displayed = value, max = 100, variant = 'linear' }: ProgressProps) {
  const percent = Math.min(100, Math.max(0, 100 * displayed / max))
  const complete = percent === 100 && value === max
  return (
    <div className={styles.progress} data-variant={variant} role="progressbar" aria-label={label}
      aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      {variant === 'circular' ? (
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="45" />
          <circle cx="50" cy="50" r="45" pathLength="100" strokeDasharray="100"
            strokeDashoffset={100 - percent} opacity={percent ? 1 : 0} transform="rotate(-90 50 50)" />
          {complete ? (
            <>
              <path className={styles.check} d="M32 50l12 12 24-25" pathLength="1" />
              <g className={styles.burst}>
                {[0, 60, 120, 180, 240, 300].map(angle => (
                  <path key={angle} transform={'rotate(' + angle + ' 50 50)'} d="M50 -17Q51 -9 57 -9Q51 -9 50 -1Q49 -9 43 -9Q49 -9 50 -17" />
                ))}
              </g>
            </>
          ) : <text x="50" y="51" textAnchor="middle" dominantBaseline="middle">{Math.round(percent)}%</text>}
        </svg>
      ) : <div style={{ width: percent + '%' }} />}
    </div>
  )
}
