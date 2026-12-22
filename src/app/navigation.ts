type Destination = { pathname: string; search: string }

function level(path: string) {
  if (path.startsWith('/study/')) return 3
  if (path === '/study' || path.startsWith('/write/')) return 2
  if (path.startsWith('/deck/')) return 1
  return 0
}

export function navigationMotion(from: Destination, to: Destination, viaSidebar = false) {
  const a = from.pathname.replace(/\/$/, '')
  const b = to.pathname.replace(/\/$/, '')
  if (!a || a === '/library/favorites' || (a === b && from.search === to.search)) return

  const depth = Math.max(level(a), level(b))
  if (viaSidebar || depth === 0) return { kind: 'menu' } as const

  const deck = [a, b].find(path => path.startsWith('/deck/'))
  const hasPanel = !!deck || [a, b].some(path => path === '/today' || path === '/progress')
  return {
    kind: depth >= 2 ? 'study' : 'deck',
    back: level(a) > level(b),
    deckId: deck?.slice('/deck/'.length),
    panel: (a === '/study' || b === '/study') && depth === 2 && hasPanel,
  } as const
}
