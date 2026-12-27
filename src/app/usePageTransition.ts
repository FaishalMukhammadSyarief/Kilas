import { startTransition, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { prepareLaunch, stopSound } from '../shared/sound/sound'
import { navigationMotion } from './navigation'
import { revealSections } from '../shared/ui/revealSections'
import './navigation.css'

function visibleElement(selector: string) {
  const element = document.querySelector<HTMLElement>(selector)
  const rect = element?.getBoundingClientRect()
  if (rect && rect.bottom > 0 && rect.top < innerHeight) return element
}

// The heading is immediately readable. Only visible cards need a place in the sequence.
function revealPage(cardsOnly: boolean) {
  const selector = cardsOnly
    ? '#main ul[data-page-group] > li'
    : '#main > * > :not(header, [data-page-group]), #main [data-page-group] > :not([data-page-group])'
  return revealSections(document.querySelectorAll(selector))
}

// A live query can commit its placeholder before the panel that participates
// in the transition. Never hold a browser snapshot open for a slow query.
function whenPageReady(commit: () => void) {
  const pending = document.querySelector('#main [data-page-pending]')
  if (!pending?.parentElement) return commit()
  const observer = new MutationObserver(() => {
    if (!pending.isConnected) finish()
  })
  const timeout = window.setTimeout(finish, 250)
  function cleanup() {
    window.clearTimeout(timeout)
    observer.disconnect()
  }
  function finish() {
    cleanup()
    commit()
  }
  observer.observe(pending.parentElement, { childList: true })
  return cleanup
}

// Hold the old outlet until the browser has photographed it. This covers links,
// programmatic navigation and history traversal without intercepting clicks.
export function usePageTransition() {
  const target = useLocation()
  const action = useNavigationType()
  const [page, setPage] = useState(target)
  const positions = useRef(new Map<string, { top: number; focus?: string }>())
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
    const launch = action !== 'POP' && target.pathname.startsWith('/study/') && target.state?.startSession
    const reduced = getComputedStyle(root).getPropertyValue('--motion-factor').trim() === '0'
    if (motion) {
      const recent = positions.current
      if (recent.size >= 60) recent.delete(recent.keys().next().value!)
      recent.set(page.key, { top: window.scrollY, focus: target.state?.returnId })
    }

    let cancelled = false
    let entrances: Animation[] = []
    stopSound()
    function reveal() {
      if (!cancelled) entrances = revealPage(motion?.kind === 'deck')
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
        root.dataset.launch = launch === 'horizon' ? 'horizon' : 'imprint'
        if (phase === 'out' && page.pathname !== '/study') {
          // Today can show two paused sessions. Expand only the selected one.
          const id = CSS.escape(target.pathname.slice('/study/'.length))
          const button = visibleElement(`[data-resume-id="${id}"]`)
          const panel = button?.closest('section')
          if (panel) {
            root.dataset.resume = ''
            panel.dataset.resumeSource = ''
            const emblem = visibleElement('#main > * > header [data-deck-icon]')
            if (emblem) emblem.dataset.resumeEmblem = ''
          }
        }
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
      document.querySelector('[data-resume-emblem]')?.removeAttribute('data-resume-emblem')
      document.querySelector('[data-resume-source]')?.removeAttribute('data-resume-source')
      document.querySelector('[data-shared-period]')?.removeAttribute('data-shared-period')
      document.querySelector('[data-shared-tile]')?.removeAttribute('data-shared-tile')
    }

    const play = launch && prepareLaunch()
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
    transition.ready.then(() => {
      if (play && !cancelled && document.querySelector('main[data-complete="false"]')) {
        play(launch === 'horizon' ? 'horizon' : 'imprint')
      }
    }, () => {})
    // If the browser skips capture, the sections can still enter normally.
    if (motion.kind === 'menu' || (motion.kind === 'deck' && motion.back)) transition.ready.then(reveal, reveal)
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

  useLayoutEffect(() => whenPageReady(() => {
    const saved = positions.current.get(page.key)
    window.scrollTo(0, saved?.top ?? 0)
    if (saved?.focus) {
      const item = document.getElementById(saved.focus)
      const destination = item ?? document.querySelector<HTMLElement>('#main h1')
      destination?.focus({ preventScroll: true })
      if (!item) window.scrollTo(0, 0)
      else item.scrollIntoView({ block: 'nearest' })
    } else if (!saved && page.pathname.startsWith('/deck/')) {
      const card = new URLSearchParams(page.search).get('card')
      const row = card && document.getElementById('card-' + card)
      if (row) {
        row.focus({ preventScroll: true })
        row.scrollIntoView({ block: 'center' })
      }
    }
    committed.current?.()
    committed.current = undefined
  }), [page.key, page.pathname, page.search])
  return page
}
