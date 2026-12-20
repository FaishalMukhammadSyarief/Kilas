import { useId } from 'react'

export function Star({ x, y, size = 10 }: { x: number; y: number; size?: number }) {
  return <path pathLength="1" transform={`translate(${x} ${y}) scale(${size / 10})`} fill="currentColor" stroke="none"
    d="M0-11Q1-1 10 0Q1 1 0 11Q-1 1-10 0Q-1-1 0-11"/>
}

export function Dot({ x, y, r = 2 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none"/>
}

export function Screen({ d, pitch = 4.6, radius = 1.2 }: { d: string; pitch?: number; radius?: number }) {
  const id = useId()
  return <>
    <pattern id={id} width={pitch} height={pitch} patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
      <circle cx={pitch / 2} cy={pitch / 2} r={radius} fill="currentColor" stroke="none" />
    </pattern>
    <path data-halftone d={d} fill={`url(#${id})`} stroke="none" />
  </>
}

export function Sounding() {
  return <>
    <Screen d="M-4-4H153Q85 14 44 17T-4 31ZM-4 41Q28 31 78 55T169 36Q117 78 60 66T-4 84Z" />
    <path data-line="first" pathLength="1" d="M-4 38Q28 28 78 52T169 36" />
    <path data-line="second" pathLength="1" d="M-4 76Q33 50 73 64T157 48" />
    <path data-silhouette pathLength="1" transform="translate(12 -3)" d="M81 47Q83 35 69 30Q60 26 60 15Q68 22 76 21Q86 22 88 32Q95 21 110 27Q117 30 124 25Q120 39 104 39Q92 39 90 50Z" fill="currentColor" stroke="none" />
    <g data-detail>
      <path pathLength="1" d="M83 49q14 9 34 3" />
      <path pathLength="1" d="M91 54q9 3 20 2" />
      <circle pathLength="1" cx="57" cy="23" r="2" /><circle pathLength="1" cx="123" cy="16" r="2.5" />
    </g>
  </>
}

export function Birds({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`} strokeWidth="1.9">
    <path pathLength="1" d="M0 3q7-4 12 2 2-8 10-9" />
    <path pathLength="1" d="M20 12q5-3 9 1 1-5 7-7" />
  </g>
}

export function Estuary() {
  return <>
    <Screen d="M-4-4H165C102 5 87 44 37 20Q15 9-4 19ZM-4 57Q33 38 86 59Q27 65-4 87Z" />
    <path data-line="first" pathLength="1" d="M-4 22C38 5 52 59 112 25Q145 5 176-2" />
    <path data-line="second" pathLength="1" d="M-4 27C38 10 49 64 111 31" />
    <path data-line="third" pathLength="1" d="M-4 51Q30 35 83 53T157 29" />
    <g data-detail><Birds x={114} y={28} /></g>
    <circle data-silhouette pathLength="1" cx="70" cy="14" r="8" fill="currentColor" stroke="none" />
  </>
}

export function LowTide() {
  const dots = useId()
  return <>
    <pattern id={dots} width="5" height="5" patternUnits="userSpaceOnUse">
      <Dot x={2} y={2} r={1.1}/>
    </pattern>
    <path d="M-4 58Q62 30 110 60L-4 87ZM72-4Q133 39 185-4Z" fill={`url(#${dots})`} stroke="none"/>
    <path d="M-4 8C46 8 63 65 119 35T184-3M-4 15C46 15 63 72 119 42T192 1"/>
    <path d="M65 16q8-4 12 3 1-8 10-10m-3 17q6-3 9 2 1-6 8-7" strokeWidth="2"/>
    <Dot x={131} y={21} r={6}/>
  </>
}

export function StarChart() {
  return <>
    <path data-line="first" pathLength="1" d="M-3 53 19 8 56 48 93 13 136 35 170 7" strokeWidth=".95"/>
    <path data-line="branch" pathLength="1" d="M56 48 81 72 136 35" strokeWidth=".95"/>
    <g data-constellation>
      <Star x={19} y={8} size={7}/><Dot x={56} y={48} r={3}/><Star x={93} y={13} size={13}/>
      <Dot x={81} y={72}/><Star x={136} y={35} size={8}/><Dot x={170} y={7} r={3}/>
    </g>
    <path data-dust d="M7 67h1m46-56h1m13 14h1m38 26h1m48-31h1m-8 36h1m-51 6h1" strokeWidth="3"/>
  </>
}
