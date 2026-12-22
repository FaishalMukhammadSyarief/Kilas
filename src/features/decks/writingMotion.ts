import { flushSync } from 'react-dom'
import type { FlipDirection } from '../../shared/ui/Study'

let switching: ViewTransition | undefined

// Match the visible face to its editable sheet. The other side unfolds behind it.
export function changeView(canvas: HTMLElement, change: (side: 'Question' | 'Answer') => void) {
  const face = canvas.querySelector('section:not([inert]) [data-preview][data-answer=true]')
  const side = face ? 'Answer' : 'Question'
  const root = document.documentElement
  if (!document.startViewTransition || root.dataset.navigation || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change(side)
    return
  }
  root.dataset.writingFace = side
  const transition = document.startViewTransition(() => flushSync(() => change(side)))
  switching = transition
  transition.ready.catch(() => {})
  transition.finished.then(() => {
    if (transition === switching) {
      switching = undefined
      delete root.dataset.writingFace
    }
  })
}

export async function exchange(canvas: HTMLElement, direction: FlipDirection, change: () => void) {
  const stack = canvas.querySelector('section:not([inert]) > [data-writing-sheet]')
  const sheets = stack?.querySelectorAll<HTMLElement>(':scope > [data-side]')
  if (!stack || !sheets || sheets.length !== 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    flushSync(change)
    return
  }

  const distance = sheets[1].offsetTop - sheets[0].offsetTop
  const axis = direction === 'horizontal' ? 'rotateY' : 'rotateX'
  const shuffle = 430
  const halfTurn = 260
  const overlap = 155
  const turn = (degrees: number) => `perspective(2000px) ${axis}(${degrees}deg)`
  stack.querySelector('[aria-label="Swap sides"] svg')?.animate(
    [{ rotate: '0deg' }, { rotate: '180deg' }], { duration: shuffle, easing: 'ease-in-out' })

  const first = Array.from(sheets).flatMap((sheet, i) => {
    const sign = i ? -1 : 1
    const zIndex = i ? '1' : '4'
    const arc = `translateX(${sign * 5}%) rotate(${sign * 1.8}deg) scale(${i ? .966 : 1.012})`
    // Round the lateral arc independently so the sheet keeps travelling
    // vertically as it changes horizontal direction.
    const travel = sheet.animate([
      { translate: '0 0', zIndex },
      { translate: `0 ${sign * distance}px`, zIndex },
    ], { duration: shuffle, easing: 'cubic-bezier(.4,0,.48,1)', fill: 'both' })
    const lift = sheet.animate([
      { transform: 'none', easing: 'ease-in-out' },
      { transform: arc, offset: .45, easing: 'ease-in-out' },
      { transform: 'none' },
    ], { duration: shuffle, fill: 'both' })
    // Begin turning only after the sheets have crossed. The turn picks up
    // speed while the remaining travel eases out, without a flat rest frame.
    const flip = sheet.animate([{ transform: turn(0) }, { transform: turn(-90) }], {
      composite: 'add', delay: shuffle - overlap, duration: halfTurn,
      easing: 'cubic-bezier(.33,0,.67,.45)', fill: 'forwards',
    })
    return [travel, lift, flip]
  })
  await Promise.allSettled(first.map(a => a.finished))
  if (!stack.isConnected) return

  // Change the keyed editors, paper color and print only at the edge-on frame.
  flushSync(change)
  first.forEach(a => a.cancel())
  const finish = Array.from(sheets, sheet => sheet.animate(
    [{ transform: turn(90) }, { transform: turn(0) }],
    { duration: halfTurn, easing: 'cubic-bezier(.33,.55,.67,1)', fill: 'both' }))
  await Promise.allSettled(finish.map(a => a.finished))
  finish.forEach(a => a.cancel())
}
