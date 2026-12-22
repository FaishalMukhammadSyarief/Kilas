import { useLayoutEffect, useRef } from 'react'
import { revealSections } from './revealSections'

// Move only the content below the selector. Searching and typing stay still.
export function useSegmentMotion(index: number, layout?: 'grid' | 'list' | 'rows' | 'sections', filter?: string) {
  const content = useRef<HTMLDivElement>(null)
  const previous = useRef({ index, layout, filter })
  useLayoutEffect(() => {
    const last = previous.current
    previous.current = { index, layout, filter }
    const group = content.current
    if (!group || (last.index === index && last.layout === layout && last.filter === filter) ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (layout) {
      const rows = group.querySelectorAll(layout === 'sections' ? '[data-segment-item]' : ':scope > ul > li')
      // Only the empty state moves when there are no results. Keep the toolbar still.
      const animations = revealSections(rows.length ? rows : group.querySelectorAll(':scope > :last-child'), 'results')
      return () => animations.forEach(animation => animation.cancel())
    }
    const shift = index > last.index ? '12px 0' : '-12px 0'
    const animation = group.animate([{ opacity: .3, translate: shift }, { opacity: 1, translate: '0 0' }],
      { duration: 220, easing: 'cubic-bezier(.22,.7,.25,1)' })
    return () => animation.cancel()
  }, [index, layout, filter])
  return content
}
