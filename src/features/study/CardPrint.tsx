import type { Mode } from '../../data/model'
import { Estuary, Sounding, StarChart } from './QuestionArt'
import styles from './StudyPlayer.module.css'

export function QuestionPrint({ mode }: { mode: Mode }) {
  return (
    <svg className={styles.sky} viewBox="0 0 192 88" fill="none" stroke="currentColor"
      strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {mode === 'free' ? <Sounding/> : mode === 'review' ? <StarChart/> : <Estuary/>}
    </svg>
  )
}

function Coast() {
  return <>
    <path d="M95 32a21 21 0 0 1 42 0Z" fill="currentColor" stroke="none"/>
    <path d="M83 36h61m-45 5h31m-22 5h15M58 28q7-3 10 3 2-7 9-8m-43 22q5-2 8 2 2-5 7-6"/>
    {Array.from({ length: 9 }, (_, i) => (
      <path key={i} transform={`translate(0 ${i * 5})`}
        d="M-8 94C47 99 46 44 92 57S141 75 192 34"/>
    ))}
  </>
}

function Summit() {
  return <>
    <circle cx="77" cy="31" r="18" fill="currentColor" stroke="none"/>
    <path d="M31 32h22m-31 5h20m94-17h35m-13-5h30M0 96l59-44 23 9" />
    <path d="M32 96l98-69 32 23 26-16M93 53l24-7 4 6 9-25 6 17 17 0" />
    {Array.from({ length: 10 }, (_, i) => (
      <path key={i} transform={`translate(0 ${i * 5})`} d="M51 98l60-37 21 12 37-16 19 12"/>
    ))}
  </>
}

function Orbit() {
  return <>
    {Array.from({ length: 8 }, (_, i) => (
      <circle key={i} cx="149" cy="119" r={49 + i * 4.6}/>
    ))}
    <path d="M107 55C-50 127 52 101 138 55S200 14 168 27"/>
    <g fill="currentColor" stroke="none">
      <circle cx="58" cy="77" r="5"/>
      <circle cx="73" cy="24" r="2"/>
      <path d="M101 10q0 13 12 13-12 0-12 13 0-13-12-13 12 0 12-13M40 44q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7"/>
    </g>
  </>
}

export function CardPrint({ mode }: { mode: Mode }) {
  return (
    <svg className={styles.print} viewBox="0 0 184 92" preserveAspectRatio="xMaxYMax meet"
      stroke="currentColor" strokeWidth="1.4" fill="none" aria-hidden>
      {mode === 'free' ? <Coast/> : mode === 'review' ? <Orbit/> : <Summit/>}
    </svg>
  )
}
