import { useId } from 'react'
import { Dot, Star } from '../study/QuestionArt'

export function Tides() {
  return <>
    {Array.from({length: 10}, (_, i) => <path key={i}
      d={`M-4 ${18+i*6}C48 ${-18+i*7} 62 ${54+i*5} ${105+i*7} -5`}/>)}
    <Star x={115} y={55} size={14}/><Star x={156} y={34} size={6}/>
    <Dot x={87} y={65}/><Dot x={139} y={59}/><Dot x={176} y={14}/>
  </>
}

export function Equinox() {
  return <>
    <path d="M-4 55Q49 69 109 33T175-5M-4 63Q56 74 115 36T186-5"/>
    <path d="M-5 12L97 42M-4 4L105 38M-4 20L89 47"/>
    <Dot x={105} y={16} r={16}/><Dot x={147} y={13} r={4}/>
    <Star x={74} y={13} size={7}/><Star x={129} y={49}/>
  </>
}

export function Atlas() {
  return <g transform="rotate(-17 34 10)">
    {Array.from({length: 12}, (_, i) =>
      <path key={i} transform={`translate(${i*3} ${i*4.5})`}
        d="M-65 7C-1 40-13-13 31 7S85 35 98 5S122-16 146-9"/>)}
  </g>
}

export function SunPrint({ x, y, original = false }: { x: number; y: number; original?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: original ? 34 : 60 }, (_, i) => {
        const reach = original && i > 24 ? 176 : 51 + (i % 2) * 12
        return <path key={i} transform={`rotate(${i * 6})`} d={`M21 0H${reach}`} />
      })}
      <Dot x={0} y={0} r={15} />
    </g>
  )
}

export function Rising() {
  return <SunPrint x={111} y={10} original />
}

export function Ridge() {
  return <>
    <path d="M-5 72 34 48 58 54 108 12 163 43 188-3M80 35l22-8 4 7 2-22 13 17 11-3"/>
    <path d="M-5 34 30 8 66 35 91 12M-3 41 30 14 66 41M-3 48 30 20 66 47"/>
    <Dot x={150} y={9} r={14}/>
    {Array.from({length: 6}, (_, i) => <path key={i} d={`M-5 ${83-i*2}Q42 ${43+i*7} 100 ${53+i*2}Q152 ${59+i} ${188-i*3} ${-4+i*4}`}/>)}
  </>
}

export function Halo() {
  const clip = useId()
  return <>
    <clipPath id={clip}><circle cx="8" cy="-24" r="103"/></clipPath>
    <g clipPath={`url(#${clip})`}>
      {Array.from({length: 19}, (_, i) => <ellipse key={i} cx="66" cy="-25" rx={18+i*6} ry={9+i*4}
        transform="rotate(32 66 -25)"/>)}
    </g>
    <circle cx="8" cy="-24" r="103"/>
    <path d="M-6 76C82 62 211-5 110 1"/>
    <Dot x={131} y={24} r={6}/><Star x={111} y={56}/><Star x={165} y={9} size={6}/>
  </>
}

export function Frond() {
  return <>
    <path d="M-6 80Q44 3 156 0" strokeWidth="1.8"/>
    {Array.from({length: 12}, (_, i) => {
      const t = i/12
      const x = -6 + 100*t + 62*t*t
      const y = 80 - 154*t + 74*t*t
      return <g key={i} transform={`translate(${x} ${y}) rotate(${-55+52*t})`}>
        <path d="M0 0Q19-6 30-43Q10-32 0 0ZM0 0Q9 21 39 38Q30 10 0 0Z"/>
        <path d="M0 0Q18 20 39 38" strokeWidth=".8"/>
      </g>
    })}
  </>
}

export function Passage() {
  return <>
    {Array.from({length: 9}, (_, i) => <path key={i}
      d={`M-3 ${21+i*7}H${52+i*3}a${23+i*6} ${23+i*6} 0 0 0 ${23+i*6} ${-23-i*6}v-8`}/>)}
    <Star x={150} y={54} size={13}/><Dot x={174} y={33} r={3}/>
  </>
}

export function Meteor() {
  return <>
    {Array.from({length: 7}, (_, i) => <path key={i} d={`M-6 ${11+i*11}Q10 ${46+i*5} 99 39`}/>)}
    <Star x={119} y={37} size={20}/><Star x={152} y={13} size={7}/>
    <Star x={162} y={52} size={5}/><Dot x={86} y={19}/><Dot x={103} y={66}/>
    <path d="M40-4 80 23M66-3 97 18M-5 87 60 69"/>
  </>
}

export function Dunes() {
  return <>
    {Array.from({length: 10}, (_, i) => <path key={i}
      d={`M-4 ${72-i*5}Q22 ${37-i*5} 87 ${54-i*3}Q148 ${70-i*2} ${191-i*3} -4`}/>)}
    <path d="M-4 10Q39-7 96 18T191-4"/>
    <path d="M80 15a19 19 0 0 1 36 9Z" fill="currentColor" stroke="none"/>
  </>
}
