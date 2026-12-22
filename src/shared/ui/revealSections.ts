// Stagger visible items in reading order, bounding the delay even on tall screens.
export function revealSections(elements: NodeListOf<Element>, kind: 'page' | 'results' = 'page') {
  const { duration, interval, maxDelay } = kind === 'results'
    ? { duration: 480, interval: 100, maxDelay: 420 }
    : { duration: 400, interval: 70, maxDelay: 280 }
  const sections = Array.from(elements).filter(section => {
    if (!section.matches('li')) return true
    const rect = section.getBoundingClientRect()
    return rect.bottom > 0 && rect.top < innerHeight
  })
  const stagger = Math.min(interval, maxDelay / Math.max(1, sections.length - 1))
  return sections.map((section, index) => {
    const frames = section.matches('ul, :not(li):has(ul)')
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }]
    return section.animate(frames, {
      duration,
      delay: index * stagger,
      easing: 'cubic-bezier(.22,.7,.25,1)',
      fill: 'backwards',
    })
  })
}
