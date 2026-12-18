import { playSound } from '../../shared/sound/sound'
import { useState } from 'react'
import { ArrowLeftRight, ArrowUpDown, Minus, Plus, RotateCcw, Zap } from 'lucide-react'
import { Button, Choice, Dropdown, IconButton } from '../../shared/ui/Controls'
import { Card, Cluster, Stack } from '../../shared/ui/Layout'
import { Progress } from '../../shared/ui/Progress'
import { useProgressValue } from '../../shared/ui/useProgressValue'
import { FlashcardSurface, RatingControls, type FlipDirection } from '../../shared/ui/Study'
import styles from './Previews.module.css'
import lab from './DesignLab.module.css'
import study from './StudyLab.module.css'

const examples = [
  { label: 'Short', front: 'What does a capacitor store?', back: 'Energy in an electric field.' },
  {
    label: 'Long text',
    front: 'A battery, a resistor and an uncharged capacitor are connected in series. What happens to the current and the voltage across the capacitor after the switch closes?',
    back: [
      'At first, the capacitor has no voltage across its plates. The resistor limits the initial current to the battery voltage divided by the resistance.',
      'As charge collects on the plates, the voltage across the capacitor rises. Less voltage remains across the resistor, so the current falls.',
      'The time constant is τ = RC. After one time constant the capacitor reaches about 63% of its final voltage. After five time constants it reaches over 99%.',
      'In the ideal steady state, the capacitor voltage equals the battery voltage and no current flows through the circuit.',
    ].join('\n\n'),
  },
]

export function SurfaceLab() {
  const [direction, setDirection] = useState<FlipDirection>('vertical')
  const [index, setIndex] = useState(0)
  const [saved, setSaved] = useState<number[]>([])
  const bookmarked = saved.includes(index)
  return (
    <Card className={styles.wide}>
      <div className={styles.heading}>
        <h2>Flashcard surface</h2>
        <Cluster className={study.options}>
          <div className={lab.segments} role="radiogroup" aria-label="Flip direction">
            <Choice type="radio" name="flip" label="Vertical" icon={ArrowUpDown}
              checked={direction === 'vertical'} onChange={() => setDirection('vertical')} />
            <Choice type="radio" name="flip" label="Horizontal" icon={ArrowLeftRight}
              checked={direction === 'horizontal'} onChange={() => setDirection('horizontal')} />
          </div>
          <Dropdown aria-label="Flashcard content" value={index} onChange={event => setIndex(Number(event.target.value))}>
            {examples.map(({ label }, n) => <option value={n} key={label}>{label}</option>)}
          </Dropdown>
        </Cluster>
      </div>
      <div className={study.stage}>
        <FlashcardSurface key={index} direction={direction} deck="Electric circuits" icon={Zap} {...examples[index]} bookmarked={bookmarked}
          onBookmark={() => {
            playSound(bookmarked ? 'unmark' : 'bookmark')
            setSaved(bookmarked ? saved.filter(id => id !== index) : [...saved, index])
          }} />
      </div>
    </Card>
  )
}

export function RatingLab() {
  const [rating, setRating] = useState('')
  function preview(label: string) {
    setRating(label)
    if (label === 'Remembered' || label === 'Good') playSound('Good')
    else if (label === 'Hard' || label === 'Easy') playSound(label)
    else playSound('Again')
  }
  return (
    <Card>
      <div className={styles.heading}><h2>Rating controls</h2></div>
      <Stack>
        <p className={study.label}>Mastery</p>
        <RatingControls mode="mastery" value={rating} onRate={preview} />
        <p className={study.label}>Spaced repetition</p>
        <RatingControls mode="recall" value={rating} onRate={preview} />
      </Stack>
    </Card>
  )
}

export function ProgressLab() {
  const [value, setValue] = useState(16)
  const displayed = useProgressValue(value)
  const percent = Math.round(displayed / 24 * 100)
  const count = Math.round(displayed)
  return (
    <Card>
      <div className={styles.heading}>
        <h2>Progress</h2>
        <Cluster>
          <IconButton icon={Minus} label="Decrease progress" disabled={!value} onClick={() => setValue(value - 1)} />
          <IconButton icon={RotateCcw} label="Reset progress" onClick={event => {
            const factor = Number(getComputedStyle(event.currentTarget).getPropertyValue('--motion-factor'))
            event.currentTarget.querySelector('svg')?.animate([{ rotate: '0deg' }, { rotate: '-180deg' }], { duration: 260 * factor, easing: 'ease-out' })
            setValue(0)
          }} />
          <IconButton icon={Plus} label="Increase progress" disabled={value === 24} onClick={() => setValue(value + 1)} />
        </Cluster>
      </div>
      <Stack>
        <div className={styles.line}>Deck mastery<strong>{percent}%</strong></div>
        <Progress label="Deck mastery" value={Math.round(value / 24 * 100)} displayed={displayed / 24 * 100} />
        <div className={styles.line}>Study progress<span className={styles.muted}>{count} / 24 cards</span></div>
        <Progress variant="thin" label="Study progress" value={value} displayed={displayed} max={24} />
        <Cluster className={study.goal}>
          <Progress variant="circular" label="Daily goal" value={value} displayed={displayed} max={24} />
          <div>Daily goal<p className={styles.muted}>{count} of 24 cards</p></div>
          <Button size="small" variant="secondary" onClick={() => setValue(value === 24 ? 16 : 24)}>
            {value === 24 ? 'Restart' : 'Complete'}
          </Button>
        </Cluster>
      </Stack>
    </Card>
  )
}
