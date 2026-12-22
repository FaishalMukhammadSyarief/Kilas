import type { Mode } from '../../data/model'
import type { ReactNode } from 'react'
import { LandscapePatterns } from './Landscape'
import styles from './QuietLandscape.module.css'

const gold = 'var(--color-mustard)'
const paper = 'var(--color-ivory)'
const ink = 'var(--color-text)'
const clay = 'var(--sun)'
const jade = 'var(--mountain)'
const pine = '#396961'

function Orbit() {
  return <>
    <g transform="translate(133 151) rotate(-24)">
      <g className={styles.planet}>
        <circle r="62" fill={gold}/>
        <path d="M-62 0a62 62 0 0 0 124 0Z" fill="#da9344"/>
        <ellipse rx="125" ry="19" stroke={ink} strokeWidth="1.6" fill="none"/>
        <g transform="translate(101 -11.2)">
          <circle className={styles.satellite} r="9" fill={clay}/>
        </g>
        <path d="M-62 0a62 62 0 0 1 124 0Z" fill={gold}/>
      </g>
    </g>
    <g fill={ink}>
      <use href="#spark" transform="translate(61 77) scale(.74)"/>
      <use href="#spark" transform="translate(227 191) scale(.55)"/>
      <use href="#spark" transform="translate(241 179) scale(.24)"/>
      <circle cx="136" cy="40" r="2.5"/><circle cx="39" cy="140" r="2"/>
      <circle cx="187" cy="236" r="2"/><circle cx="264" cy="93" r="2"/>
    </g>
  </>
}

function Stars() {
  return <>
    <path d="M53 46l95 61-5 2ZM114 163l74 49-6 1ZM25 177l36 24-6 1Z" fill={jade}/>
    <use href="#spark" transform="translate(191 70)" fill={gold}/>
    <use href="#spark" transform="translate(212 48) scale(.45)" fill={ink}/>
    <use href="#spark" transform="translate(87 127) scale(.7)" fill={ink}/>
    <circle cx="243" cy="174" r="3" fill={gold}/>
    <circle cx="62" cy="215" r="2" fill={ink}/>
    <path d="M-62 160A128 128 0 0 1 173 279L0 323Z" fill={clay}/>
    <path d="M-62 160A128 128 0 0 1 173 279L0 323Z" fill="url(#dots)" opacity=".44"/>
  </>
}

function Hills({ right }: { right: boolean }) {
  const far = right ? 'M0 243Q120 174 238 318T430 446H0Z' : 'M0 242C125 267 186 394 389 440H0Z'
  return <>
    <path d={far} fill={right ? '#a7cdb2' : jade}/>
    {!right && <path d={far} fill="url(#dots)" opacity=".62"/>}
    <path d="M0 338C121 236 220 382 332 440H0Z" fill={right ? gold : '#a7cdb2'}/>
  </>
}

function Coast({ right }: { right: boolean }) {
  return <>
    {right ? <>
      <circle className={styles.sun} cx="133" cy="159" r="74" fill={gold}/>
      <path d="M0 163h217q-4-16-37-14-29-50-66-7-35-9-47 9H0Z" fill={paper}/>
      <path d="M0 167l113 27 88 48H0Z" fill={jade}/>
      <path className={styles.birds} d="M187 75q14-7 24 6 3-16 20-17m-17 40q11-7 16 2 2-9 13-11" fill="none" stroke={ink} strokeWidth="2.5"/>
    </> : <>
      <path d="M0 147q67-12 136 49l87 43H0Z" fill="#aad0b7"/>
      <path className={styles.cloud} d="M-24 111h192q-4-14-38-14-33-57-69-7-20-10-38 7H-24Z" fill={paper}/>
      <g className={styles.boat}>
        <path d="M146 108v132" stroke={ink} strokeWidth="3"/>
        <path d="M139 112v102H75Z" fill={paper}/>
        <path d="M152 135q49 30 54 79h-54Z" fill={clay}/>
        <path className={styles.flag} d="M146 106l-36 8 36 11Z" fill={clay}/>
        <path d="M64 222h155l-22 24H91Z" fill={pine}/>
      </g>
    </>}
    <path d="M0 236H220Q301 262 361 440H0Z" fill={jade}/>
    {right && <path d="M131 236h10l41 99H77Z" fill={gold}/>}
    <path d="M0 263h195M78 283h117" stroke={jade} strokeWidth="9"/>
    <path className={styles.ripples} d="M16 252h80m99 16h49M107 277h57" stroke={paper} strokeWidth="2"/>
    <path d="M0 326Q60 274 154 307T259 333L364 440H0Z" fill="#558e8a"/>
    <path className={styles.wave} d="M0 340Q60 288 154 321T259 347M0 350Q60 298 154 331T259 357" stroke={paper} fill="none" strokeWidth="2"/>
  </>
}

function Summit({ right }: { right: boolean }) {
  return <>
    {right ? <g>
      <path d="M139 141V77" stroke={ink} strokeWidth="3"/>
      <path className={styles.flag} d="M138 77q-22 9-53 0v26q30 10 53 0Z" fill={clay}/>
    </g> : <>
      <circle className={styles.sun} cx="130" cy="149" r="69" fill={clay}/>
      <path className={styles.cloud} d="M-24 127h146l-63 6H-24ZM70 150h189l-100 7H70Z" fill={paper}/>
    </>}
    <g className={styles.ridge}>
      <path d="M0 155l96 96 106-76 121 149 56 116H0Z" fill="var(--ridge)"/>
      <path d="M0 155l96 96 106-76 121 149 56 116H0Z" fill="url(#dots)" opacity=".42"/>
    </g>
    <g transform={right ? undefined : 'translate(-67 82)'}>
      <path d="M0 290L139 128 342 352 387 440H0Z" fill={jade}/>
      <path d="M139 128l-23 122 87 147H0V290Z" fill={pine}/>
      <path className={styles.snow} d="M139 128l-56 65 33-10 12 20 14-30 53 17Z" fill={paper}/>
    </g>
    <path d="M0 329Q103 260 207 315T375 440H0Z" fill="var(--hill)"/>
    {[32, 70, 111, 179, 210].map((x,i) =>
      <path key={x} transform={'translate(' + x + ' ' + [254,279,242,292,323][i] + ')'}
        d="M0 0l-18 49h10l-19 37h23v50H4V86h23L8 49h10Z" fill={pine}/>)}
  </>
}

// Anchor each print to its own corner so the artwork never stretches across the reading area.
export function QuietLandscape(props: { mode: Mode } | { corner: (right: boolean) => ReactNode }) {
  return (
    <div className={styles.scene} aria-hidden>
      <LandscapePatterns/>
      {[false, true].map(right => (
        <div key={String(right)} className={styles.plane} data-plane={right ? 'near' : 'far'}>
          <svg className={styles.print} viewBox="0 0 400 440">
            {'corner' in props ? props.corner(right) : props.mode === 'review' ? <>
              {right ? <Stars/> : <Orbit/>}
              <Hills right={right}/>
            </> : props.mode === 'free' ? <Coast right={right}/> : <Summit right={right}/>}
            <path d="M0 316C135 350 168 451 400 440H0Z" fill="#254945"/>
            <path d="M0 316C135 350 168 451 400 440H0Z" fill="url(#lines)" opacity=".72"/>
          </svg>
        </div>
      ))}
    </div>
  )
}
