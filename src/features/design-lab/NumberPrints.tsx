type Frame = { center: number; end: number }

function Spark({ x, y, r }: { x: number; y: number; r: number }) {
  return <path fill="currentColor" stroke="none" transform={`translate(${x} ${y}) scale(${r / 10})`}
    d="M0-11Q1-1 10 0Q1 1 0 11Q-1 1-10 0Q-1-1 0-11" />
}

export function Dawn({ center, end }: Frame) {
  return <>
    {Array.from({ length: 25 }, (_, i) => {
      const a = i * Math.PI / 24
      const x = Math.cos(a), y = Math.sin(a)
      const length = i % 3 ? 9 : 18
      return <line key={i} x1={center + x * (center - 8)} y1={51 - y * 38}
        x2={center + x * (center - 8 + length)} y2={51 - y * (38 + length)} />
    })}
    <path d={`M-2 55H${end + 30} M9 60H${end + 12} M22 65H${end - 10}`} />
    <Spark x={end + 38} y={55} r={6} />
  </>
}

export function Swell({ end }: Frame) {
  return <>
    {Array.from({ length: 8 }, (_, i) =>
      <path key={i} d={`M-4 ${54 + i * 5}C36 ${43 + i * 3} ${end + 20} ${85 + i * 2} ${end + 56 - i * 3} -5`} />)}
    <Spark x={end + 10} y={29} r={9} />
    <Spark x={end + 23} y={12} r={4} />
  </>
}

export function Seal({ center }: Frame) {
  const radius = center - 6
  return <>
    {Array.from({ length: 28 }, (_, i) => {
      const a = i * Math.PI / 14
      return <circle key={i} cx={center + radius * Math.cos(a)} cy={36 + 31 * Math.sin(a)}
        r="1.8" stroke="none" fill="currentColor" />
    })}
    <ellipse cx={center} cy="36" rx={radius - 4} ry="27" />
    <ellipse cx={center} cy="36" rx={radius - 7} ry="24" />
  </>
}

export function Summit({ end }: Frame) {
  return <>
    <path d={`M-3 73L18 55L40 63L${end} 51L${end + 14} 56L${end + 45} 15L${end + 71} 42
      M${end + 27} 39l13-7 2 5 3-22 7 16 5-3 M-4 63L10 53L18 55`} />
    {Array.from({ length: 5 }, (_, i) =>
      <path key={i} d={`M-4 ${84 - i * 2}Q29 ${57 + i * 4} ${end} ${69 - i * 2}T${end + 86 - i * 6} 38`} />)}
    <circle cx={end + 16} cy="22" r="12" fill="currentColor" stroke="none" />
  </>
}

export function Laurel({ center }: Frame) {
  return <g transform={`translate(${center} 0)`}>
    {[1, -1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <path d={`M9 65Q${center} 61 ${center - 5} 9`} />
      {Array.from({ length: 6 }, (_, i) => {
        const t = (i + 1) / 7
        const x = 9 * (1 - t) ** 2 + 2 * center * (1 - t) * t + (center - 5) * t * t
        return <path key={i} transform={`translate(${x} ${65 - 8 * t - 48 * t * t}) rotate(${65 - i * 9})`}
          d="M0 0Q-6-7 0-15Q6-7 0 0M0 0Q-9 2-13-5Q-5-7 0 0" fill="currentColor" stroke="none" />
      })}
    </g>)}
    <Spark x={0} y={65} r={6} />
  </g>
}

export function Ribbon({ end }: Frame) {
  return <>
    <path d={`M9-1V78L${(end + 18) / 2} 65L${end + 9} 78V-1Z`} fill="currentColor" stroke="none" />
    <path d={`M4-2V85L${(end + 18) / 2} 71L${end + 14} 85V-2`} />
  </>
}

export function Comet({ end }: Frame) {
  return <>
    <Spark x={end + 21} y={30} r={16} />
    <Spark x={end + 42} y={11} r={6} />
    {Array.from({ length: 5 }, (_, i) =>
      <path key={i} d={`M-5 ${56 + i * 6}Q${end} ${50 + i * 6} ${end + 13} 40`} />)}
    <path d={`M${end + 35} 44l21 12m-27-7 7 12m5-25 23 3`} />
  </>
}

export function Deco({ end }: Frame) {
  return <>
    {Array.from({ length: 5 }, (_, i) => <path key={i}
      d={`M-1 ${55 + i * 5}H${end - 14}a${24 + i * 5} ${24 + i * 5} 0 0 0 ${24 + i * 5} -${24 + i * 5}V-2`} />)}
    <Spark x={end + 29} y={67} r={10} />
    <Spark x={end + 43} y={51} r={4} />
  </>
}
