import { QuietLandscape } from '../study/QuietLandscape'
import { Screen } from '../study/QuestionArt'

// The player mirrors the right corner. Both planes share its foreground and print textures.
function valley(right: boolean) {
  return <>
    {right ? <>
      <path d="M-10 154c70 2 99-48 68-57s-26 54 48 23" stroke="currentColor" strokeWidth="2.5"
        strokeDasharray="4 8" strokeLinecap="round" opacity=".68" fill="none"/>
      <g transform="translate(93 55) rotate(-10 67 50)">
        <path d="M0 31 151 4 50 54Z" fill="#ef7447"/>
        <path d="M50 54 151 4 62 94Z" fill="#a4351c"/>
        <path d="M62 64 151 4 62 94Z" fill="#cb4e29"/>
        <path d="M62 64 151 4 124 91Z" fill="#ff9862"/>
        <path d="M62 64 151 4 75 69Z" fill="#ffe0ad"/>
      </g>
      <path d="M-20 197h222q-3-14-43-12-39-47-70 0-33-11-42 4H-20Z" fill="var(--color-ivory)"/>
    </> : <>
      <circle cx="122" cy="153" r="74" fill="var(--color-mustard)"/>
      <path d="M-15 145h158q-6-10-32-10-24-42-58-3-17-5-28 5h-40Zm140 28h108l-25-6h-65Z" fill="var(--color-ivory)"/>
      <path d="M185 86q14-7 23 5 2-12 16-17m-20 38q8-4 14 3 1-8 10-10" stroke="currentColor" strokeWidth="2.6" fill="none"/>
    </>}
    <g transform={right ? 'translate(0 34)' : undefined}>
      <path d="M0 214 65 169 146 244 220 204 309 397H0Z" fill="#eaa26e"/>
      <path d="M0 214 65 169 146 244 220 204 309 397H0Z" fill="url(#dots)" opacity=".5"/>
      <path d="M0 229 65 169 118 284 220 204 292 354H0Z" fill="#adcbaf"/>
      <path d="M65 169 49 260 118 284ZM220 204 207 289 292 348Z" fill="#73aa98"/>
    </g>
    <path d={right ? 'M0 221 132 302 181 275 360 440H0Z' : 'M0 282 132 224 261 343 360 440H0Z'} fill="#5f9b90"/>
    <path d={right ? 'M0 221 57 320 132 302Z M181 275 155 326 292 380Z' : 'M132 224 91 339 261 343Z'} fill="#386e68"/>
    <path d="M0 279 156 349 253 330 364 440H0Z" fill="#85b49c"/>
    <path d="M156 349 253 330 364 440Z" fill="#51847c"/>
    <g fill="#163d3a">
      {(right ? [[26, 326, 1.2], [86, 351, .8], [121, 367, 1.3], [206, 386, .65]] :
        [[19, 324, .9], [52, 341, 1.4], [103, 350, .7], [177, 375, .94]]).map(([x,y,s]) =>
        <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M0-87-17-46H-8L-25-12H-3V4H3V-12H25L8-46H17Z"/>)}
    </g>
  </>
}

export function PaperValley() {
  return <QuietLandscape corner={valley}/>
}

export function PaperPrint({ answer }: { answer: boolean }) {
  return <svg data-paper-print={answer ? 'answer' : 'question'} viewBox="0 0 192 88" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
    {answer ? <>
      <circle cx="125" cy="35" r="19" fill="currentColor" stroke="none"/>
      <path d="M73 32h47m-16 5h36m-2-17h25"/>
      {Array.from({length: 8}, (_, i) => <path key={i} transform={`translate(0 ${i * 5})`}
        d="M10 92 98 46 132 64 183 35 198 42"/>)}
    </> : <>
      <Screen d="M-4-3H132L65 34 32 21-4 43Z" />
      <path d="M-2 55 33 30 62 42 108 21M-2 64 33 36 62 48 104 27M-2 74 34 43 62 54 98 36"/>
      <path d="M68 64q60 12 65-14" strokeDasharray="3 4"/>
      <path d="M107 26 174 13 152 50 132 39 127 48 125 34Z M125 34 174 13 132 39"/>
    </>}
  </svg>
}
