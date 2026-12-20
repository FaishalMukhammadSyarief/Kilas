import { startTransition, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { navigationMotion } from './navigation'
import './navigation.css'

function visibleElement(selector: string) {
  const element = document.querySelector<HTMLElement>(selector)
  const rect = element?.getBoundingClientRect()
  if (rect && rect.bottom > 0 && rect.top < innerHeight) return element
}

// The heading is immediately readable. Only visible cards need a place in the sequence.
function revealSections(cardsOnly: boolean) {
  const selector = cardsOnly
    ? '#main ul[data-page-group] > li'
    : '#main > * > :not(header, [data-page-group]), #main [data-page-group] > :not([data-page-group])'
  const sections = Array.from(document.querySelectorAll(selector)).filter(section => {
    if (!section.matches('li')) return true
    const rect = section.getBoundingClientRect()
    return rect.bottom > 0 && rect.top < innerHeight
  })
  const stagger = Math.min(70, 280 / Math.max(1, sections.length - 1))
  return sections.map((section, index) => {
    const frames = section.matches('ul, :has(ul)')
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }]
    return section.animate(frames, {
      duration: 400,
      delay: index * stagger,
      easing: 'cubic-bezier(.22,.7,.25,1)',
      fill: 'backwards',
    })
  })
}

// Hold the old outlet until the browser has photographed it. This covers links,
// programmatic navigation and history traversal without intercepting clicks.
export function usePageTransition() {
  const target = useLocation()
  const action = useNavigationType()
  const [page, setPage] = useState(target)
  const positions = useRef(new Map<string, number>())
  const committed = useRef<() => void>(undefined)

  useLayoutEffect(() => {
    const previous = history.scrollRestoration
    history.scrollRestoration = 'manual'
    return () => { history.scrollRestoration = previous }
  }, [])

  const changePage = useEffectEvent(() => {
    if (page === target) return
    const motion = navigationMotion(page, target, action === 'PUSH' && target.state?.sidebar)
    const root = document.documentElement
    const launch = page.pathname === '/study' && target.pathname.startsWith('/study/') && target.state?.startSession
    const reduced = getComputedStyle(root).getPropertyValue('--motion-factor').trim() === '0'
    if (motion) {
      const recent = positions.current
      if (recent.size >= 60) recent.delete(recent.keys().next().value!)
      recent.set(page.key, window.scrollY)
    }

    let cancelled = false
    let entrances: Animation[] = []
    function reveal() {
      if (!cancelled) entrances = revealSections(motion?.kind === 'deck')
    }
    function cancel() {
      cancelled = true
      entrances.forEach(animation => animation.cancel())
    }
    if (!motion || !document.startViewTransition || reduced) {
      if (motion && !reduced && !launch) {
        committed.current = motion.kind === 'menu' ? reveal : () => {
          const main = document.querySelector('main')
          if (main) entrances.push(main.animate([{ opacity: 0 }, { opacity: 1 }], 320))
        }
      }
      startTransition(() => setPage(target))
      return () => {
        cancel()
        committed.current = undefined
      }
    }

    const capture = (phase: 'out' | 'in') => {
      if (launch) {
        root.dataset.launch = launch === 'imprint' ? 'imprint' : 'horizon'
        return
      }
      root.dataset.navigation = motion.kind
      if (motion.kind === 'menu') {
        const period = visibleElement('#main > * > header h1 > span')
        if (period) period.dataset.sharedPeriod = ''
        return
      }
      root.dataset.phase = phase
      root.toggleAttribute('data-back', motion.back)
      root.toggleAttribute('data-panel', motion.panel)
      root.toggleAttribute('data-resume', !motion.back && target.pathname.startsWith('/study/'))
      const tile = motion.deckId && visibleElement(`[data-deck-icon="${CSS.escape(motion.deckId)}"]`)
      if (tile) tile.dataset.sharedTile = ''
    }

    function clear() {
      delete root.dataset.launch
      delete root.dataset.navigation
      delete root.dataset.phase
      delete root.dataset.back
      delete root.dataset.panel
      delete root.dataset.resume
      document.querySelector('[data-shared-period]')?.removeAttribute('data-shared-period')
      document.querySelector('[data-shared-tile]')?.removeAttribute('data-shared-tile')
    }

    capture('out')
    const transition = document.startViewTransition(async () => {
      if (cancelled) return
      // Wait for React to commit the destination, including a lazy route.
      await new Promise<void>(resolve => {
        committed.current = resolve
        startTransition(() => setPage(target))
      })
      if (!cancelled) capture('in')
    })
    // If the browser skips capture, the sections can still enter normally.
    if (motion.kind === 'menu' || (motion.kind === 'deck' && motion.back)) transition.ready.then(reveal, reveal)
    else transition.ready.catch(() => {})
    transition.finished.then(() => { if (!cancelled) clear() })
    return () => {
      cancel()
      committed.current?.()
      committed.current = undefined
      transition.skipTransition()
      clear()
    }
  })
  useLayoutEffect(() => changePage(), [target])

  useLayoutEffect(() => {
    window.scrollTo(0, positions.current.get(page.key) ?? 0)
    committed.current?.()
    committed.current = undefined
  }, [page.key])
  return page
}
