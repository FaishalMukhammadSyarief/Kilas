import { Birds, Screen } from '../study/QuestionArt'

function Star({ x, y, r }: { x: number; y: number; r: number }) {
  return <path transform={`translate(${x} ${y}) scale(${r / 10})`} fill="currentColor" stroke="none"
    d="M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12" />
}

// Combine a field of variable-size dots into one path.
function dot(x: number, y: number, r: number) {
  if (r < .35) return ''
  const radius = r.toFixed(2)
  return `M${(x-r).toFixed(2)} ${y.toFixed(2)}a${radius} ${radius} 0 1 0 ${2*Number(radius)} 0a${radius} ${radius} 0 1 0 -${2*Number(radius)} 0`
}

const halo = Array.from({ length: 13 }, (_, i) => {
  const r = 21 + i * 4.8
  return Array.from({ length: Math.ceil(r * .4) }, (_, j) => {
    const a = (j + i % 2 / 2) * 4.7 / r
    return dot(r * Math.cos(a), r * Math.sin(a), 1.93 - i * .128)
  }).join('')
}).join('')

export function Afterglow() {
  return <>
    <path d={halo} fill="currentColor" stroke="none" />
    <circle r="15" fill="currentColor" />
    <path d="M-4 70Q49 41 91 14T153-2M-4 76Q53 44 91 20T156-2" />
    <Star x={81} y={26} r={7} /><Star x={103} y={31} r={3} />
  </>
}

export function Passage() {
  return <>
    <Screen d="M-4-5H172Q106 26 45 15T-4 38ZM-4 43Q19 33 71 51T155 31Q85 81-4 78Z" />
    <path d="M-4 40Q26 30 69 47T155 31M-4 66Q15 61 60 63T124 51" />
    <g transform="translate(96 19) rotate(-8)" fill="currentColor" stroke="none">
      <path d="M-16 24H17L10 29H-9ZM-1-4V21H-14Q-6 12-1-4M2 2L15 21H2Z" />
    </g>
    <Birds x={119} y={14} />
  </>
}

const spiral = Array.from({ length: 520 }, (_, i) => {
  const angle = i * 2.399963
  const radius = Math.sqrt(i) * 3.55
  return dot(8 + radius * Math.cos(angle), 3 + radius * Math.sin(angle), 2.5 - i * .0042)
}).join('')

export function Nautilus() {
  return <>
    <path d={spiral} fill="currentColor" stroke="none" />
    <path d="M-5 68C91 61 93 12 49-3M-5 74C99 65 109 6 51-5M-5 81C104 67 127 6 50-8" />
    <circle cx="88" cy="40" r="4" fill="currentColor" />
    <circle cx="98" cy="28" r="2" />
  </>
}

export function DuneSea() {
  return <>
    <Screen d="M-4 3C30 5 72 60 166-4H-4ZM-4 34C57 1 76 80 161 31Q113 76-4 75Z" pitch={4.4} radius={1.4} />
    <path d="M-4 28C52-6 81 76 163 29M-4 61Q24 42 73 58T164 30" />
    <path d="M-4 83Q37 57 84 68M-4 77Q28 57 69 63" />
    <path d="M83 36a17 17 0 0 1 33 5Q99 42 83 36" fill="currentColor" stroke="none" />
  </>
}

export function Breaker() {
  return <>
    <Screen d="M-5-5H121Q68 34 26 14Q8 8-5 20ZM-4 84C41 81 39 10 84 14Q105 17 101 37C89 17 68 45 95 51Q48 80-4 84Z" pitch={4} />
    <path d="M-4 70C39 65 37 12 77 10Q110 7 104 42Q97 25 87 34Q77 45 99 49Q51 79-4 84" />
    <path d="M-4 58Q20 55 36 36T70 8M-4 49Q16 45 28 30" />
    <path d="M73 36Q65 55 119 49Q145 46 164 27M77 30Q70 50 122 43" />
    <g fill="currentColor" stroke="none">
      <circle cx="110" cy="16" r="3" /><circle cx="119" cy="26" r="2" /><circle cx="101" cy="6" r="1.6" />
    </g>
  </>
}

export function Starfall() {
  return <>
    <Screen d="M-4-5H151C94 9 48 60-4 62Z" pitch={5} radius={1.1} />
    <path d="M-4 76Q58 55 95 25T169-4M-4 82Q52 63 100 27T172-2" />
    <path d="M-4 43Q26 43 72 12T165-10" />
    <Star x={19} y={15} r={11} /><Star x={65} y={41} r={8} />
    <Star x={87} y={13} r={4} /><Star x={79} y={56} r={3} />
    <circle cx="107" cy="37" r="3" fill="currentColor" />
  </>
}

export function Fjord() {
  return <>
    <Screen d="M-4-4H152Q96 28 37 16T-4 26ZM-4 71L25 44L39 51L76 19L64 46L103 56L-4 81Z" />
    <path d="M-4 65L24 40L38 48L76 16L110 48L125 42L149 54M54 35L69 30L68 35L76 16L81 32L89 29" />
    <path d="M-4 60Q30 50 71 60T151 54M-4 71Q34 59 74 66T136 61M-4 80Q31 66 85 72" />
    <circle cx="106" cy="23" r="10" fill="currentColor" stroke="none" />
    <Birds x={125} y={14} />
  </>
}

export function Monsoon() {
  return <>
    <Screen d="M-4-4H161Q137 16 108 11Q78 41 49 22Q13 42-4 28Z" pitch={4.2} radius={1.4} />
    <path d="M-4 33Q14 48 49 27Q78 46 111 16Q135 20 159 2" />
    {Array.from({ length: 15 }, (_, i) => <path key={i}
      transform={`translate(${i * 8 + 5} ${42 - Math.floor(i / 4) * 5}) skewX(-25)`}
      strokeDasharray={i % 3 ? '0.2 5' : '10 7 0.2 6'} strokeWidth="2" d={`M0 0v${22 + 12 * Math.cos(i * .9)}`} />)}
    <Star x={119} y={37} r={6} />
  </>
}

const current = Array.from({ length: 14 }, (_, row) =>
  Array.from({ length: 39 }, (_, col) => {
    const t = col / 38
    const y = 33 + 17 * Math.sin(7 * t - 1) - 33 * t
    return dot(col * 4.25, y + (row - 6) * (4.25 + 1.4 * Math.cos(t * 13)), (1.9 - t) * (1 - .08 * Math.abs(row - 6)))
  }).join('')).join('')

export function Current() {
  return <>
    <path d={current} fill="currentColor" stroke="none" />
    <path d="M-4 53C54 100 85 16 140-4M-4 60C54 107 92 14 150-4" />
    <Star x={88} y={31} r={7} />
  </>
}

export function Ginkgo() {
  return <>
    <Screen d="M-4-4H140Q139 18 115 27Q106 41 78 40L48 23L68 48Q57 70 27 69Q9 84-4 71Z" />
    {Array.from({ length: 10 }, (_, i) => <path key={i}
      d={`M-4-4Q${i * 7} ${61 - i * 6} ${i * 14 + 3} ${76 - i * 7}`} />)}
    <path d="M-4 76Q12 87 32 73Q56 76 74 50L60 35L80 45Q105 46 119 30Q142 22 145-3" />
    <Star x={94} y={58} r={6} />
  </>
}
