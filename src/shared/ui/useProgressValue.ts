import { useEffect, useRef, useState } from 'react'

// Drive every visual readout from one frame, while exposing the real target to assistive tech.
export function useProgressValue(target: number, initial = target) {
  const [current, setCurrent] = useState(initial)
  const last = useRef(initial)
  useEffect(() => {
    const from = last.current
    if (from === target) return
    const duration = 220 * Number(getComputedStyle(document.documentElement).getPropertyValue('--motion-factor'))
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
  }, [target])
  return current
}
