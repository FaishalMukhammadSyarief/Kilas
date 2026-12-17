import type { Mode } from '../../data/model'

export function ModeArt({ mode }: { mode: Mode }) {
  const ink = 'light-dark(var(--color-petrol), #a0c6b4)'
  const red = 'var(--color-vermilion)'
  const gold = 'var(--color-mustard)'
  const paper = 'var(--color-ivory)'
  return (
    <svg viewBox="0 0 164 90" aria-hidden="true">
      {mode === 'free' ? <g stroke={ink} strokeWidth="2">
        <rect x="34" y="19" width="56" height="62" rx="6" fill={red} transform="rotate(-18 62 50)" />
        <rect x="53" y="12" width="56" height="65" rx="6" fill={gold} transform="rotate(-5 81 45)" />
        <g transform="rotate(13 100 42)">
          <rect x="71" y="9" width="56" height="66" rx="6" fill={paper} />
          <path d="M99 17 Q99 36 81 36 Q99 36 99 54 Q99 36 117 36 Q99 36 99 17" fill={ink} />
          <path d="M83 61h32m-26 6h20" />
        </g>
      </g> : mode === 'practice' ? <>
        {[39, 30, 22, 14, 7].map((r, i) => <circle key={r} cx="76" cy="46" r={r} fill={[ink,paper,red,paper,red][i]} />)}
        <path d="M76 46l52-34" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        <path d="m103 28 7-16 21-10-5 11 14 2-21 12z" fill={gold} stroke={ink} strokeWidth="2" />
      </> : <>
        <circle cx="99" cy="36" r="31" fill={gold}/>
        <path d="M20 78Q32 20 55 55Q67 17 91 40Q108 8 144 13" stroke={ink} strokeWidth="3" fill="none"/>
        {[20,55,91,144].map((x,i) => <g key={x}>
          <path d={'M' + x + ' 80V' + [78,55,40,13][i]} stroke={ink} strokeDasharray="3 3"/>
          <circle cx={x} cy={[78,55,40,13][i]} r="5" fill={red} stroke={paper} strokeWidth="2"/>
        </g>)}
        <path d="M14 81h136" stroke={ink} strokeWidth="2"/>
      </>}
    </svg>
  )
}
