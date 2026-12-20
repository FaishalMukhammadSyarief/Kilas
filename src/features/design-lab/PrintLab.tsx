import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw, Bookmark, Heart, Maximize2 } from 'lucide-react'
import { Button, Dropdown, IconButton } from '../../shared/ui/Controls'
import { Dialog } from '../../shared/ui/Overlays'
import { Estuary, LowTide, Sounding, StarChart } from '../study/QuestionArt'
import * as Prints from './CornerPrints'
import * as Frames from './NumberPrints'
import * as Solar from './SolarPrints'
import * as Tides from './TidePrints'
import styles from './PrintLab.module.css'

const prints = [
  { name: 'Tidal silk', Art: Prints.Tides }, { name: 'Equinox', Art: Prints.Equinox },
  { name: 'Contour map', Art: Prints.Atlas }, { name: 'Star chart', Art: StarChart },
  { name: 'First light', Art: Prints.Rising }, { name: 'Alpine fold', Art: Prints.Ridge },
  { name: 'Gas giant', Art: Prints.Halo }, { name: 'Palm study', Art: Prints.Frond },
  { name: 'Arcade', Art: Prints.Passage }, { name: 'Low tide', Art: LowTide },
  { name: 'Shooting star', Art: Prints.Meteor }, { name: 'Desert sun', Art: Prints.Dunes },
]

const frames = [
  { name: 'Daybreak', Art: Frames.Dawn }, { name: 'Crest', Art: Frames.Swell },
  { name: 'Letterpress', Art: Frames.Seal }, { name: 'Highlands', Art: Frames.Summit },
  { name: 'Laurel', Art: Frames.Laurel }, { name: 'Bookmark', Art: Frames.Ribbon },
  { name: 'Comet tail', Art: Frames.Comet }, { name: 'Deco', Art: Frames.Deco },
]

const solar = [
  { name: 'Solstice', Art: Solar.Solstice }, { name: 'Sunstream', Art: Solar.Sunstream },
  { name: 'Sunwash', Art: Solar.Sunwash }, { name: 'Meridian', Art: Solar.Meridian },
  { name: 'Marigold', Art: Solar.Marigold }, { name: 'Sundial', Art: Solar.Sundial },
  { name: 'Alpine glow', Art: Solar.AlpineGlow }, { name: 'Eclipse', Art: Solar.Eclipse },
]

type Position = { x: number; y: number }

const placements = [
  { name: 'Beyond the corner', x: -12, y: -12 },
  { name: 'Corner cut', x: 0, y: 0 },
  { name: 'Inset', x: 10, y: 10 },
  { name: 'Full disc', x: 18, y: 18 },
  { name: 'Above the edge', x: 32, y: -9 },
  { name: 'Top edge', x: 50, y: 0 },
  { name: 'Left edge', x: 0, y: 32 },
  { name: 'Low on the left', x: 0, y: 52 },
]

const tides = [
  { name: 'Estuary', Art: Estuary }, { name: 'Afterglow', Art: Tides.Afterglow },
  { name: 'Sea passage', Art: Tides.Passage }, { name: 'Nautilus', Art: Tides.Nautilus },
  { name: 'Dune sea', Art: Tides.DuneSea }, { name: 'Breaker', Art: Tides.Breaker },
  { name: 'Starfall', Art: Tides.Starfall }, { name: 'Fjord', Art: Tides.Fjord },
  { name: 'Monsoon', Art: Tides.Monsoon }, { name: 'Current', Art: Tides.Current },
  { name: 'Ginkgo', Art: Tides.Ginkgo }, { name: 'Sounding', Art: Sounding },
]

const inks = [
  { value: '0.22', label: 'Light ink' },
  { value: '0.34', label: 'Medium ink' },
  { value: '0.48', label: 'Deep ink' },
]
const samples = [
  ...tides.map((print, i) => ({ ...print, series: 'Halftone tides' as const, letter: 'T' + (i + 1) })),
  ...placements.map((print, i) => ({ ...print, series: 'Sun placement' as const, letter: 'P' + (i + 1) })),
  ...solar.map((print, i) => ({ ...print, series: 'Solar studies' as const, letter: 'S' + (i + 1) })),
  ...frames.map((print, i) => ({ ...print, series: 'Number first' as const, letter: String.fromCharCode(77 + i) })),
  ...prints.map((print, i) => ({ ...print, series: 'Overprint' as const, letter: String.fromCharCode(65 + i) })),
]
type Sample = typeof samples[number]

function Impression({ sample, number, ink, position }: {
  sample: Sample; number: string; ink: string; position?: Position
}) {
  if (sample.series === 'Sun placement') {
    const { x, y } = position ?? sample
    return (
      <span className={styles.print} aria-hidden>
        <svg viewBox="0 0 192 120" fill="none" stroke="currentColor" strokeWidth="1.25"
          strokeLinecap="round" opacity={ink}><Prints.SunPrint x={x} y={y} /></svg>
        <span>{number}</span>
      </span>
    )
  }
  if (sample.series === 'Number first' || sample.series === 'Solar studies') {
    const center = 42 + (number.length - 2) * 9
    return (
      <span className={styles.print} aria-hidden>
        <svg viewBox="0 0 192 88">
          <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" opacity={ink}>
            <sample.Art center={center} end={center * 2 - 18} />
          </g>
          <text x={center} y="47" textAnchor="middle" fill="currentColor">{number}</text>
        </svg>
      </span>
    )
  }
  return (
    <span className={styles.print} aria-hidden>
      <svg viewBox="0 0 192 88" fill="none" stroke="currentColor" strokeWidth="1.25"
        strokeLinecap="round" strokeLinejoin="round" opacity={ink}><sample.Art /></svg>
      <span>{number}</span>
    </span>
  )
}

export function PrintLab() {
  const [positions, setPositions] = useState<Record<string, Position>>({})
  const [number, setNumber] = useState('02')
  const [ink, setInk] = useState('0.34')
  const [favorites, setFavorites] = useState<Sample[]>([])
  const [filtered, setFiltered] = useState(false)
  const [active, setActive] = useState<Sample | null>(null)
  const visible = useMemo(() => filtered ? samples.filter(sample => favorites.includes(sample)) : samples, [filtered, favorites])

  useEffect(() => {
    if (window.location.hash === '#corner-prints') document.getElementById('corner-prints')?.scrollIntoView()
  }, [])

  function favorite(sample: Sample) {
    const selected = favorites.includes(sample)
    return <IconButton icon={Heart} className={styles.heart} label={'Favorite ' + sample.name}
      aria-pressed={selected} onClick={() => {
        if (filtered && selected) {
          if (favorites.length === 1) setFiltered(false)
          else if (active) move(1)
        }
        setFavorites(selected ? favorites.filter(item => item !== sample) : [...favorites, sample])
      }} />
  }

  const move = useCallback((direction: number) => {
    setActive(current => current && visible[(visible.indexOf(current) + direction + visible.length) % visible.length])
  }, [visible])

  useEffect(() => {
    if (!active) return
    function navigate(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement) return
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'ArrowLeft') move(-1)
      if (event.key === 'ArrowRight') move(1)
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [active, move])

  return (
    <section id="corner-prints" className={styles.lab}>
      <div className={styles.header}>
        <h2>Card prints</h2>
        <Dropdown aria-label="Card number" options={['02', '08', '128', '1204'].map(value => ({ value, label: 'No. ' + value }))}
          value={number} onChange={setNumber} />
        <Dropdown aria-label="Ink density" options={inks} value={ink} onChange={setInk} />
        <Button variant={filtered ? 'primary' : 'secondary'} size="small" aria-pressed={filtered}
          disabled={!favorites.length} onClick={() => setFiltered(!filtered)}>
          <Heart size={15} /> Favorites ({favorites.length})
        </Button>
      </div>
      {(filtered ? ['Favorites'] : ['Halftone tides', 'Sun placement', 'Overprint', 'Solar studies', 'Number first']).map(title => (
        <div key={title} className={styles.series}>
          <h3>{title}</h3>
          <div className={styles.gallery}>
            {visible.filter(sample => filtered || sample.series === title).map(sample => (
              <div key={sample.name} className={styles.tile}>
                <button className={styles.preview} onClick={() => setActive(sample)} aria-haspopup="dialog">
                  <span className={styles.paper}>
                    <Impression position={positions[sample.letter]} sample={sample} number={number} ink={ink} />
                    <Maximize2 size={16} aria-hidden />
                  </span>
                  <span className={styles.caption}><span>{sample.letter}</span>{sample.name}</span>
                </button>
                {favorite(sample)}
              </div>
            ))}
          </div>
        </div>
      ))}
      {active && <Dialog wide title={active.letter + ' Ã‚Â· ' + active.name} onClose={() => setActive(null)}>
        <div className={styles.viewer}>
          <div className={styles.card}>
            <Impression position={positions[active.letter]} sample={active} number={number} ink={ink} />
            <Bookmark size={20} aria-hidden />
            Which tissue transports water from roots to leaves?
          </div>
          {active.series === 'Sun placement' && (
            <div className={styles.position}>
              {(['x', 'y'] as const).map(axis => {
                const point = positions[active.letter] ?? active
                return (
                  <label key={axis}>
                    {axis.toUpperCase()}
                    <input type="range" min="-20" max={axis === 'x' ? 112 : 56} value={point[axis]}
                      onChange={event => setPositions({ ...positions, [active.letter]: {
                        x: point.x, y: point.y, [axis]: event.target.valueAsNumber,
                      } })} />
                    <output>{point[axis]}</output>
                  </label>
                )
              })}
              <IconButton icon={RotateCcw} label="Reset position"
                onClick={() => setPositions({ ...positions, [active.letter]: active })} />
            </div>
          )}
          <div className={styles.actions}>
            <IconButton label="Previous print" icon={ArrowLeft} disabled={visible.length < 2} onClick={() => move(-1)} />
            {favorite(active)}
            <IconButton label="Next print" icon={ArrowRight} disabled={visible.length < 2} onClick={() => move(1)} />
          </div>
        </div>
      </Dialog>}
    </section>
  )
}
