type Sun = { center: number }

function Glint({ x, y, size = 6 }: { x: number; y: number; size?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${size / 10})`} fill="currentColor" stroke="none"
    d="M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12" />
}

function Corona({ count, radius, length, start = 0, arc = 360 }: {
  count: number; radius: number; length: (i: number) => number; start?: number; arc?: number
}) {
  return Array.from({ length: count }, (_, i) => (
    <path key={i} transform={`rotate(${start + i * arc / count})`}
      d={`M${radius} 0h${length(i)}`} strokeWidth={i % 4 ? 1.1 : 1.9} />
  ))
}

export function Solstice({ center }: Sun) {
  return <g transform={`translate(${center} 53)`}>
    <g transform={`scale(${(center - 9) / 33} 1)`}>
      <path d="M-33 0a33 33 0 0 1 66 0" strokeWidth="2" />
      <Corona count={32} radius={37} start={185.625} arc={180} length={i => [7, 12, 7, 21][i % 4]} />
    </g>
    <path d={`M-70 0H${center + 28}M-64 5H-27m6 0h43m7 0h25M-32 10H-9m7 0h35M-17 15H12m-18 5H5`} />
    <Glint x={center + 12} y={0} size={7} />
    <Glint x={-20} y={10} size={4} />
  </g>
}

export function Sunstream({ center }: Sun) {
  return <g transform={`translate(${center + 62} 6)`}>
    <circle r="16" fill="currentColor" stroke="none" />
    <circle r="20" strokeWidth="1" />
    {Array.from({ length: 38 }, (_, i) =>
      <path key={i} transform={`rotate(${i * 5 - 10})`} strokeWidth={i % 3 ? 1 : 2}
        d={i >= 32 ? 'M25 0C60 0 81-22 174 3' : `M25 0Q45 0 ${i % 3 ? 51 : 65} -10`} />)}
    <Glint x={33} y={54} />
    <Glint x={48} y={44} size={3} />
  </g>
}

export function Sunwash({ center }: Sun) {
  return <g transform={`translate(${center * 2 + 15} 42)`}>
    <path d="M-23 0a23 23 0 0 1 46 0Z" fill="currentColor" stroke="none" />
    <Corona count={23} radius={28} start={187.5} arc={172.5} length={i => i % 2 ? 12 : 6} />
    <path d="M-37 0H75M-15 5H26M-7 10H11M-2 15H6" />
    {Array.from({ length: 7 }, (_, i) => <path key={i}
      d={`M-175 ${18 + i * 5}C-85 ${-7 + i * 3} -48 ${27 + i * 4} 0 ${20 + i * 2}Q29 ${15 + i * 2} ${54 - i * 3} ${3 + i * 3}`} />)}
    <Glint x={33} y={4} size={5} />
  </g>
}

export function Meridian({ center }: Sun) {
  return <g transform={`translate(${center} 53)`}>
    <g transform={`scale(${(center - 10) / 32} 1)`}>
      {Array.from({ length: 17 }, (_, i) => (
        <g key={i} transform={`rotate(${185 + i * 10})`}>
          <path d={`M35-2.5L${i % 2 ? 48 : 63} 0 35 2.5Z`} fill="currentColor" stroke="none" />
          {i % 2 === 1 && <circle cx="53" r="1.7" fill="currentColor" stroke="none" />}
        </g>
      ))}
    </g>
    <path d={`M-64 0H${center + 31}M-64 4H${center + 20}M-64 8H-11M11 8H${center + 8}`} />
    <path fill="currentColor" d="M-7 8L0 12L7 8L0 6Z" />
  </g>
}

export function Marigold({ center }: Sun) {
  return <g transform={`translate(${center} 35) scale(${(center - 13) / 29} 0.88)`}>
    <ellipse rx="29" ry="29" strokeWidth="2" />
    {Array.from({ length: 24 }, (_, i) => <path key={i} transform={`rotate(${15 * i})`}
      d={i % 2 ? 'M33 0Q39 3 43-1' : 'M32-3C42-4 40 4 54-2Q43 9 32 3Z'}
      fill={i % 2 ? 'none' : 'currentColor'} strokeWidth="1.2" />)}
  </g>
}

export function Sundial({ center }: Sun) {
  return <g transform={`translate(${center + 68} 2)`}>
    <path d="M-23-5H23V0A23 23 0 0 1-23 0Z" fill="currentColor" stroke="none" />
    <Corona count={36} start={0} arc={180} radius={28} length={i => i >= 31 ? 153 : [48, 21, 32, 21][i % 4]} />
    <path d="M-39 0a39 39 0 0 0 78 0M-61 0a61 61 0 0 0 122 0" strokeWidth=".85" />
    <Glint x={-31} y={53} size={6} />
    <Glint x={39} y={47} size={4} />
  </g>
}

export function AlpineGlow({ center }: Sun) {
  return <g transform={`translate(${center * 2 + 18} 31)`}>
    <circle r="15" fill="currentColor" stroke="none" />
    <Corona count={26} start={164} arc={221} radius={19} length={i => i % 2 ? 7 : 14} />
    <path d="M-165 50L-92 24L-65 30L-35 16L-1 25L30 1L52 22
      M-54 25L-41 23L-39 25L-35 16L-31 22L-27 20M13 14L25 10L30 1L32 11L37 9" />
    {Array.from({ length: 6 }, (_, i) => <path key={i}
      d={`M-165 ${28 + i * 6}C-91 ${47 + i * 3} -48 ${2 + i * 8} 7 ${33 + i * 2}Q31 ${45 + i} 52 22`} />)}
    <path d="M35-16q6-1 9 3q2-6 9-7M46-4q4-1 6 2q1-4 6-5" strokeWidth="1.8" />
  </g>
}

export function Eclipse({ center }: Sun) {
  return <g transform={`translate(${center} 36) scale(${(center - 6) / 32} 1)`}>
    <path d="M-18-23A29 29 0 1 0 21-20A25 25 0 1 1-18-23" fill="currentColor" stroke="none" />
    <Corona count={48} radius={33} length={i => i % 12 === 0 ? 26 : i % 3 === 0 ? 13 : 5} />
    <Glint x={24} y={-19} size={7} />
    <Glint x={49} y={12} size={4} />
  </g>
}
