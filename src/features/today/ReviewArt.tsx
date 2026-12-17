import { useId } from 'react'

export function ReviewArt() {
  const id = useId()
  const paper = 'var(--color-ivory)'
  const green = 'var(--color-petrol)'
  const gold = 'var(--color-mustard)'
  const red = 'var(--color-vermilion)'
  return (
    <svg preserveAspectRatio="xMaxYMax meet" viewBox="0 0 330 264" fill="none" aria-hidden>
      <defs>
        <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
          <path d="M1 0V7" stroke={paper} strokeWidth="2" />
        </pattern>
        <pattern id={id + 'dots'} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill={green} />
        </pattern>
        <path id={id + 'spark'} d="M0 -15Q0 0 15 0Q0 0 0 15Q0 0 -15 0Q0 0 0 -15" fill={paper} />
      </defs>
      <circle cx="280" cy="106" r="85" fill={gold} />
      <ellipse cx="184" cy="141" rx="164" ry="53" transform="rotate(-30 184 141)" stroke={paper} />
      <circle cx="61" cy="169" r="5" fill={red} />
      <use href={'#' + id + 'spark'} transform="translate(61 68) scale(1.3)" />
      <use href={'#' + id + 'spark'} transform="translate(87 44) scale(.57)" />
      <circle cx="120" cy="22" r="2.5" fill={paper}/>
      <g stroke={green} strokeWidth="2.5">
        <rect x="85" y="82" width="127" height="158" rx="12" fill={red} transform="rotate(-19 148 161)" />
        <rect x="109" y="62" width="127" height="158" rx="12" fill="#a1c7ac" transform="rotate(-5 172 141)" />
        <g transform="rotate(12 197 132)">
          <rect x="134" y="47" width="127" height="165" rx="12" fill={paper} />
          <g transform="translate(197 112)" stroke="none" fill={red}>
            {Array.from({ length: 8 }, (_, i) => <rect key={i} x="-4" y="-38" width="8" height="76" transform={'rotate(' + i * 22.5 + ')'} />)}
            <circle r="26" />
            <path d="m-12 1 8 8 16-18" stroke={paper} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
          <path d="M163 169H231M178 181H216" strokeLinecap="round" strokeWidth="3" />
        </g>
      </g>
      <path d="M9 264C46 226 93 207 144 228L230 264" fill="#a1c7ac" />
      <path d="M9 264C46 226 93 207 144 228L230 264" fill={'url(#' + id + 'dots)'} />
      <path d="M129 264Q229 150 330 164V264" fill={green} />
      <path d="M129 264Q229 150 330 164V264" fill={'url(#' + id + ')'} />
      <use href={'#' + id + 'spark'} transform="translate(292 134) scale(1.15)" />
      <circle cx="305" cy="106" r="3" fill={paper} />
    </svg>
  )
}
