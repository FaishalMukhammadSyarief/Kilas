import type { ReactNode } from 'react'
import type { Mode } from '../../data/model'

const ivory = 'var(--color-ivory)'
const gold = 'var(--color-mustard)'
const red = 'var(--color-vermilion)'
const ink = 'var(--color-petrol)'

// Keep the same coordinate space for each independently moving print layer.
function Plane({ depth, children }: { depth: 'sky' | 'far' | 'near'; children: ReactNode }) {
  return (
    <div data-plane={depth}>
      <svg viewBox="0 0 960 320" preserveAspectRatio="none" aria-hidden>
        <g data-depth={depth}>{children}</g>
      </svg>
    </div>
  )
}

function Night() {
  return <>
    <Plane depth="sky">
      <g fill={ivory}>
        <use href="#spark" transform="translate(50 66) scale(.85)" />
        <use href="#spark" transform="translate(226 26) scale(.42)" />
        <use href="#spark" transform="translate(868 84) scale(1.1)" />
        <use href="#spark" transform="translate(891 61) scale(.5)" />
        <use href="#spark" transform="translate(770 49) scale(.65)" fill={gold} />
        <use href="#spark" transform="translate(106 170) scale(.45)" fill={gold} />
        <path d="M18 184l52-35-50 38zM777 115l67-48-65 51zm107 41 49-33-47 36z" />
        {[ [19,24],[154,26],[79,41],[115,137],[15,199],[186,180],[233,94],[735,100],[838,34],[865,168],[926,90],[753,184],[934,23] ].map(([x,y]) =>
          <circle key={x} cx={x} cy={y} r={x % 2 ? 1.4 : 2.3} opacity=".8" />)}
      </g>
      <g transform="rotate(-24 128 91)">
        <circle cx="128" cy="91" r="50" fill={gold} />
        <path d="M78 91a50 50 0 0 0 100 0Z" fill="#d9973c" />
        <ellipse cx="128" cy="91" rx="99" ry="15" stroke={ivory} strokeWidth="1.6" fill="none" />
        <path d="M78 91a50 50 0 0 1 100 0Z" fill={gold} />
        <circle cx="210" cy="82.5" r="8" fill={red} />
      </g>
    </Plane>
    <Plane depth="far">
      <path d="M0 193Q84 172 207 248T522 244Q698 254 805 202T960 148V320H0Z" fill="#70a59e"/>
      <path d="M0 193Q84 172 207 248T522 244Q698 254 805 202T960 148V320H0Z" fill="url(#dots)"/>
      <path d="M0 270Q167 143 347 226T727 269Q902 152 960 208V320H0Z" fill="#a3c9b0"/>
      <path d="M711 320Q860 182 960 201V320Z" fill={gold}/>
    </Plane>
    <Plane depth="near">
      <path d="M0 211Q66 201 213 288T591 295Q725 191 843 259T960 250V320H0Z" fill="#153333"/>
      <path d="M0 211Q66 201 213 288T591 295Q725 191 843 259T960 250V320H0Z" fill="url(#lines)"/>
    </Plane>
  </>
}

function Sea() {
  return <>
    <Plane depth="sky">
      <circle cx="834" cy="98" r="62" fill={gold}/>
      <path d="M-10 69h188q0-18-32-16-28-59-67-8-32-15-44 10-37-4-45 14M751 113h210V78q-35-18-56 11-43-9-55 14-63-5-99 10" fill={ivory}/>
      <path d="M776 55q12-5 19 4 3-12 16-14M192 88q10-3 17 3 0-9 12-12M731 69q9-4 14 4 2-8 10-10" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round"/>
    </Plane>
    <Plane depth="far">
      <path d="M0 176Q80 128 223 205L742 202Q897 185 960 126V320H0Z" fill="#7bae99"/>
      <path d="M0 178H960V320H0Z" fill="#59978e"/>
      <path d="M837 178l40 140h-92l44-140Z" fill={gold} />
      <path d="M0 198h960M0 214h960M0 237h960" stroke="#59978e" strokeWidth="8" />
      <path d="M16 187h81m789 30h69M743 201h46M33 227h93m39-34h43" stroke={ivory} strokeWidth="2"/>
      <g transform="translate(106 151)">
        <path d="M-6-63V61" stroke={ink} strokeWidth="3"/>
        <path d="M-12-61V41H-75Z" fill={ivory}/>
        <path d="M0-49Q54-15 58 41H0Z" fill={red}/>
        <path d="M0-13L49 13 56 30 0 1Z" fill="#e78a64"/>
        <path d="M-6-65l-34 8 34 10Z" fill={red}/>
        <path d="M-82 49H72L48 72H-57Z" fill={ink}/>
      </g>
    </Plane>
    <Plane depth="near">
      <path d="M0 229Q55 198 142 232T354 228L707 260Q877 180 960 235V320H0Z" fill="#356e68"/>
      <path d="M0 252Q55 221 142 255T354 251M0 264Q55 233 142 267T354 263M719 270Q877 198 960 252" stroke={ivory} strokeWidth="1.5" fill="none"/>
      <path d="M0 309Q216 214 393 288L663 307Q818 318 960 241V320H0Z" fill={ink}/>
      <path d="M0 309Q216 214 393 288L663 307Q818 318 960 241V320H0Z" fill="url(#lines)"/>
    </Plane>
  </>
}

function Peaks() {
  return <>
    <Plane depth="sky">
      <circle cx="97" cy="107" r="65" fill="#df6840"/>
      <path d="M0 99h180l-80 6H0zm24 17h212l-110 7H24zm704-44h75l-41 4h-34zm147 26h85v6z" fill={ivory}/>
    </Plane>
    <Plane depth="far">
      <path d="M0 125l86 71 126-104 139 121 359-20 68-76 95 77 87-69v195H0Z" fill="#df9064"/>
      <path d="M0 125l86 71 126-104 139 121 359-20 68-76 95 77 87-69v195H0Z" fill="url(#dots)"/>
      <path d="M862 80V22" stroke={ink} strokeWidth="3"/>
      <path d="M863 22q19 9 47 0v25q-30 12-47 0Z" fill={red}/>
      <path d="M0 269L134 128 282 259 663 279 862 78 960 191V320H0Z" fill="#64958c"/>
      <path d="M134 128l-30 101 85 91h142zM862 78l-34 123 64 119h68V191Z" fill="#355d58"/>
      <path d="M134 128l-56 59 40-18 13 17 8-18 49 8zM862 78l-81 82 54-21 15 21 16-34 56 21z" fill={ivory}/>
    </Plane>
    <Plane depth="near">
      <path d="M0 204Q93 297 305 273L686 300Q855 264 960 196V320H0Z" fill={ink}/>
      <path d="M0 204Q93 297 305 273L686 300Q855 264 960 196V320H0Z" fill="url(#lines)"/>
      <g fill="#122e2b">
        {[ [16,217],[44,201],[73,240],[105,265],[175,275],[829,266],[891,241],[933,190] ].map(([x,y]) =>
          <path key={x} transform={'translate(' + x + ' ' + y + ')'} d="M0 0l-18 46h10l-18 36h19v55H7V82h19L8 46h10Z" />)}
      </g>
    </Plane>
  </>
}

export function LandscapePatterns() {
  return (
    <svg width="0" height="0" aria-hidden>
      <defs>
        <path id="spark" d="M0-16Q1-1 14 0Q1 1 0 16Q-1 1-14 0Q-1-1 0-16" />
        <pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.25" fill={ink} opacity=".62"/>
        </pattern>
        <pattern id="lines" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M-1 1L1-1M-1 11L11-1M9 11L11 9" stroke={ivory} strokeWidth="1.5" opacity=".85"/>
        </pattern>
      </defs>
    </svg>
  )
}

export function WideLandscape({ mode }: { mode: Mode }) {
  return <div data-wide>
    {mode === 'review' ? <Night/> : mode === 'free' ? <Sea/> : <Peaks/>}
  </div>
}

export function Landscape({ mode }: { mode: Mode }) {
  return (
    <>
      <WideLandscape mode={mode} />
      <div data-narrow data-plane="far">
        <svg data-depth="sky" viewBox="0 0 360 100" aria-hidden>
          {mode === 'review' ? <g fill={ivory}>
            <use href="#spark" transform="translate(24 22) scale(.48)" />
            <use href="#spark" transform="translate(276 40) scale(.76)" />
            <use href="#spark" transform="translate(290 29) scale(.35)" fill={gold}/>
            <path d="M157 45l48-29-46 32zm152 20 34-21-32 23z"/>
            <g transform="rotate(-23 82 37)">
              <circle cx="82" cy="37" r="23" fill={gold}/>
              <ellipse cx="82" cy="37" rx="46" ry="7" stroke={ivory} fill="none"/>
              <path d="M59 37a23 23 0 0 1 46 0Z" fill={gold}/>
              <circle cx="120" cy="33" r="4" fill={red}/>
            </g>
          </g> : mode === 'free' ? <>
            <circle cx="283" cy="40" r="25" fill={gold}/>
            <path d="M225 49H379Q371 33 346 35Q329 13 312 38Q299 35 289 45Z" fill={ivory}/>
            <path d="M74 10v43H46Z" fill={ivory}/>
            <path d="M77 17v36h23q-1-24-23-36" fill={red}/>
            <path d="M40 56h67l-9 10H50Z" fill={ink}/>
            <path d="M-80 64Q-20 59 16 60T62 62Q90 60 115 59L192 64Q96 77-80 64Z" fill="#59978e"/>
            <path d="M163 31q7-3 12 2 1-7 10-8m9 18q5-3 8 1 2-6 8-6" stroke={ink} strokeWidth="2" fill="none"/>
          </> : <>
            <circle cx="77" cy="43" r="24" fill="#df6840"/>
            <path d="M-76 76L41 41 83 66 142 35 214 76Q66 84-76 76Z" fill="#df9064"/>
            <path d="M284 38V11" stroke={ink} strokeWidth="2"/>
            <path d="M285 11q14 6 26 0v12q-12 6-26 0Z" fill={red}/>
            <path d="M214 78L284 35 332 69 360 55 445 78Q316 86 214 78Z" fill="#52847d"/>
            <path d="M255 60l29-25 28 22-26-7-5 9-4-7Z" fill={ivory}/>
          </>}
        </svg>
      </div>
      <div data-narrow data-plane="near">
        <svg data-depth="near" viewBox="0 0 360 110" preserveAspectRatio="none" aria-hidden>
          <path d="M0 5Q101 93 218 57T360 17V110H0Z" fill="#8cbba6"/>
          <path d="M0 5Q101 93 218 57T360 17V110H0Z" fill="url(#dots)"/>
          <path d="M0 49Q177 133 360 29V110H0Z" fill={mode === 'review' ? gold : '#437972'}/>
          <path d="M0 38Q118 58 161 84T360 61V110H0Z" fill="#153333"/>
          <path d="M0 38Q118 58 161 84T360 61V110H0Z" fill="url(#lines)"/>
        </svg>
      </div>
    </>
  )
}
