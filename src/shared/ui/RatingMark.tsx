type RatingLabel = 'Not yet' | 'Remembered' | 'Easy' | 'Good' | 'Hard' | 'Again'

function Symbol({ label }: { label: RatingLabel }) {
  switch (label) {
    case 'Again':
    case 'Not yet':
      return <g data-motion="repeat">
        <path d="M19.5 9a8 8 0 1 0 .25 5M19.5 3.5V9H14"/>
      </g>
    case 'Easy':
      return <g data-motion="advance">
        <path d="m5 6 6 6-6 6"/>
        <path d="m13 6 6 6-6 6"/>
      </g>
    case 'Hard':
      return <g data-motion="lift">
        <path transform="rotate(-45 12 12)" d="M6 12h12M6 6v12M18 6v12M2.5 9v6M21.5 9v6"/>
      </g>
    case 'Good':
    case 'Remembered':
      return <path data-motion="check" pathLength="1" d="m4 12 5.5 5.5L20 6.5"/>
  }
}

export function RatingMark({ label }: { label: RatingLabel }) {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
      strokeWidth="2.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <Symbol label={label}/>
    </svg>
  )
}
