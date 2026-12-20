import { useId } from 'react'
import styles from './RichField.module.css'

const star = 'M0 -12Q1 -1 12 0Q1 1 0 12Q-1 1 -12 0Q-1 -1 0 -12'
const gold = 'var(--color-mustard)'

export function SideArt({ answer }: { answer: boolean }) {
  const id = useId()
  const angle = answer ? 21 : -25
  return (
    <svg aria-hidden className={styles.art} viewBox="0 0 144 96" fill="none">
      <defs>
        <clipPath id={id}>
          <circle cx="48" cy="60" r="24" />
        </clipPath>
        {answer && <pattern id={id + '-lines'} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <path d="M1 0V7" stroke="var(--color-ivory)" strokeWidth="2" />
        </pattern>}
      </defs>
      <g transform={answer ? 'translate(144 0) scale(-1 1)' : undefined}>
        <circle cx="48" cy="60" r="24" fill={answer ? '#65a69d' : '#e17b57'} />
        <circle cx="83" cy="43" r="32" fill={answer ? '#a1c7ac' : gold} />
        {answer && <circle cx="83" cy="43" r="32" fill={'url(#' + id + '-lines)'} />}
        <circle cx="83" cy="43" r="32" clipPath={'url(#' + id + ')'}
          fill={answer ? '#28615b' : 'var(--color-vermilion)'} />
      </g>
      <g className={styles.orbit}>
        <g transform={`translate(72 48) rotate(${angle})`}>
          <ellipse rx="67" ry="16" stroke="currentColor" strokeWidth="1.7" />
          <circle cx={answer ? -53 : 53} cy="9.8" r="5.5" fill={answer ? 'var(--color-vermilion)' : 'currentColor'} />
        </g>
      </g>
      {answer ? <>
        <path d={star} transform="translate(106 19) scale(1.24)" fill={gold} />
        <path d={star} transform="translate(122 34) scale(.5)" fill="currentColor" />
      </> : <>
        <path d={star} transform="translate(34 23)" fill="currentColor" />
        <circle cx="49" cy="13" r="3" fill="var(--color-vermilion)" />
      </>}
    </svg>
  )
}
