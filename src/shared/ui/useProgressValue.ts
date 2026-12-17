import { useEffect, useRef, useState } from 'react'

// Drive every visual readout from one frame, while exposing the real target to assistive tech.
export function useProgressValue(target: number, initial = target, durationMs = 220) {
  const [current, setCurrent] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? target : initial,
  )
  const last = useRef(current)
  useEffect(() => {
    const from = last.current
    if (from === target) return
    const duration = durationMs * Number(getComputedStyle(document.documentElement).getPropertyValue('--motion-factor'))
    const start = performance.now()
    let frame: number
    function tick(now: number) {
      const t = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1
      last.current = t === 1 ? target : from + (target - from) * t * t * (3 - 2 * t)
      setCurrent(last.current)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, durationMs])
  return current
}
