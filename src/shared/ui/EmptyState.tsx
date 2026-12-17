import { useId, type ReactNode } from 'react'
import styles from './EmptyState.module.css'

export type Scene = 'decks' | 'cards' | 'search' | 'reviews'

function Illustration({ scene }: { scene: Scene }) {
  const id = useId()
  const petrol = 'var(--color-petrol)'
  const gold = 'var(--color-mustard)'
  const red = 'var(--color-vermilion)'
  const paper = 'var(--color-ivory)'
  const hatch = 'url(#' + id + ')'
  return (
    <svg viewBox="0 0 264 152" aria-hidden className={styles.art} fill="none">
      <defs>
        <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">
          <path d="M1 0V6" stroke={paper} strokeWidth="2" />
        </pattern>
      </defs>
      <g className={styles.orbit}>
        <ellipse cx="132" cy="80" rx="121" ry="39" stroke="var(--color-control-border)" transform="rotate(-15 132 80)" />
        <circle cx="30" cy="119" r="5" fill={red} />
        <circle cx="226" cy="33" r="6" fill={gold} />
      </g>
      {scene === 'decks' && (
        <g className={styles.subject}>
          <rect x="60" y="34" width="122" height="88" rx="11" fill={red} transform="rotate(-14 121 78)" />
          <rect x="80" y="28" width="122" height="88" rx="11" fill={gold} transform="rotate(14 141 72)" />
          <rect x="70" y="36" width="124" height="88" rx="11" fill={paper} stroke={petrol} strokeWidth="2" />
          <circle cx="132" cy="80" r="23" fill={petrol} />
          <path d="M132 68v24m-12-12h24" stroke={gold} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {scene === 'cards' && (
        <g className={styles.subject}>
          <circle cx="94" cy="72" r="48" fill={gold} />
          <g transform="rotate(-9 136 74)">
            <rect x="81" y="28" width="114" height="92" rx="9" fill={paper} stroke={petrol} strokeWidth="2" />
            <path stroke={petrol} strokeWidth="3" strokeLinecap="round" d="M96 52h65M96 65h48M96 78h28" />
          </g>
          <path d="M130 125 142 98 203 37 219 53 158 114Z" fill={red} stroke={petrol} strokeWidth="2" />
          <path d="m141 98 17 16-28 11z" fill={paper} stroke={petrol} strokeWidth="2" />
          <path d="m136 112 7 7-13 6z" fill={petrol} />
        </g>
      )}
      {scene === 'search' && (
        <g className={styles.subject}>
          <circle cx="88" cy="91" r="40" fill={gold} />
          <circle cx="173" cy="65" r="39" fill={red} />
          <path d="m158 96 41 39" stroke={petrol} strokeWidth="15" strokeLinecap="round" />
          <circle cx="125" cy="64" r="46" fill="#97bda4" stroke={petrol} strokeWidth="8" />
          <circle cx="125" cy="64" r="42" fill={hatch} />
          <path d="M97 62q3-21 23-25" stroke={paper} strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
      {scene === 'reviews' && (
        <g className={styles.landscape}>
          <defs>
            <clipPath id={id + '-land'}>
              <path d="M38 0H226V112Q226 127 212 131Q132 153 52 131Q38 127 38 112Z" />
            </clipPath>
            <path id={id + '-ridge'} d="M84 146C123 129 150 78 184 80Q211 81 230 132V150H84Z" />
          </defs>
          <g clipPath={'url(#' + id + '-land)'}>
            <g transform="translate(132 68)">
              <g className={styles.sun} fill={gold}>
                {Array.from({ length: 12 }, (_, i) => (
                  <rect key={i} x="-4" y="-59" width="8" height="118" transform={'rotate(' + i * 15 + ')'} />
                ))}
                <circle r="44" />
                <path className={styles.check} d="m-19 -1 13 14 27-29" fill="none" pathLength="1"
                  stroke={petrol} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </g>
            <path d="M27 134C62 76 91 79 132 105Q163 125 218 112V150H34Z" fill={red} />
            <use href={'#' + id + '-ridge'} fill={petrol} />
            <use href={'#' + id + '-ridge'} fill={hatch} />
          </g>
        </g>
      )}
      <g fill="var(--color-text)" className={styles.spark}>
        <path d="M40 20q0 16 16 16-16 0-16 16 0-16-16-16 16 0 16-16" />
        <path transform={scene === 'reviews' ? 'translate(13 -4)' : undefined} d="M224 95q0 11 11 11-11 0-11 11 0-11-11-11 11 0 11-11"/>
        <circle cx="56" cy="16" r="2.5" />
      </g>
    </svg>
  )
}

type Props = { scene: Scene; title: string; description: string; children?: ReactNode }

export function EmptyState({ scene, title, description, children }: Props) {
  return (
    <div className={styles.empty} key={scene}>
      <Illustration scene={scene} />
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  )
}
