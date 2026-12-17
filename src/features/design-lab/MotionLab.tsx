import { useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { Activity, RotateCcw } from 'lucide-react'
import { Button, Choice, Dropdown } from '../../shared/ui/Controls'
import { Progress } from '../../shared/ui/Progress'
import { useProgressValue } from '../../shared/ui/useProgressValue'
import styles from './MotionLab.module.css'

const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(listener: () => void) {
  preference.addEventListener('change', listener)
  return () => preference.removeEventListener('change', listener)
}

function Sample() {
  const displayed = useProgressValue(100, 0)
  return <Progress variant="circular" label="Completion preview" value={100} displayed={displayed} />
}

export function MotionLab() {
  const system = useSyncExternalStore(subscribe, () => preference.matches)
  const [reduce, setReduce] = useState(false)
  const [speed, setSpeed] = useState('1')
  const [replay, setReplay] = useState(0)
  const reduced = reduce || system

  useLayoutEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--preview-factor', reduced ? '0' : speed)
    return () => { root.style.removeProperty('--preview-factor') }
  }, [reduced, speed])

  return (
    <section className={styles.bar} aria-label="Motion preview">
      <div className={styles.title}><Activity size={18} aria-hidden />Motion preview</div>
      <Dropdown aria-label="Animation speed" disabled={reduced} value={speed} onChange={event => setSpeed(event.target.value)}>
        <option value="1">1×</option><option value="2">0.5×</option><option value="4">0.25×</option>
      </Dropdown>
      <Choice type="switch" label={system ? 'Reduced by system' : 'Reduced motion'} disabled={system}
        checked={reduced} onChange={event => setReduce(event.target.checked)} />
      <div className={styles.replay}>
        <Sample key={replay} />
        <Button variant="secondary" size="small" disabled={reduced} onClick={() => setReplay(n => n + 1)}>
          <RotateCcw size={15} aria-hidden />Replay
        </Button>
      </div>
    </section>
  )
}
