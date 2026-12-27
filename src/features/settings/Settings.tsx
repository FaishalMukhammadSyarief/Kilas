import { useState } from 'react'
import { ArrowUpRight, CircleHelp, FlipVertical2, Monitor, Moon, Stamp, Sun, Sunrise, SunMoon, Target, Volume2, VolumeX, Play } from 'lucide-react'
import { changePreferences } from '../../data/records'
import { goals, type Preferences } from '../../data/model'
import { playSound, setSoundSettings, useSoundSettings } from '../../shared/sound/sound'
import { Button, Choice, Dropdown } from '../../shared/ui/Controls'
import { Menu } from '../../shared/ui/ActionMenu'
import controls from '../../shared/ui/Controls.module.css'
import { Card } from '../../shared/ui/Layout'
import { Dialog } from '../../shared/ui/Overlays'
import { useCollection } from '../decks/collection'
import page from '../../shared/ui/Page.module.css'
import { BackupSettings } from './Backup'
import { Transfer } from './Transfer'
import styles from './Settings.module.css'

const themes = { light: Sun, dark: Moon, system: Monitor }

function SoundSettings() {
  const { preferences } = useCollection()
  const launch = preferences.transition
  const { enabled, volume } = useSoundSettings()
  return (
    <div className={styles.row}>
      <span className={styles.icon}>{enabled ? <Volume2 size={22} /> : <VolumeX size={22} />}</span>
      <div>
        <h2>Sound effects</h2>
        <p>Hear cards turn, slide and settle. Menus and ratings stay quiet.</p>
        <label className={styles.volume}>
          <input type="range" aria-label="Effects volume" min={1} max={100} value={volume}
            aria-valuetext={volume + '%'} disabled={!enabled}
            onChange={event => setSoundSettings({ volume: event.target.valueAsNumber })} />
          <span>{volume}%</span>
        </label>
      </div>
      <div className={styles.sound}>
        <Choice type="switch" label="" aria-label="Sound effects" checked={enabled}
          onChange={event => setSoundSettings({ enabled: event.target.checked })} />
        <Menu label="Preview sounds" disabled={!enabled} className={controls.button + ' ' + controls.secondary} items={[
          { label: 'Card flip', run: () => playSound('flip', true) },
          { label: 'Card slide', run: () => playSound('page', true) },
          { label: 'Shuffle', run: () => playSound('shuffle', true) },
          { label: launch === 'horizon' ? 'Start · Horizon' : 'Start · Imprint', run: () => playSound(launch, true) },
          { label: 'Session finish', run: () => playSound('complete', true) },
        ]}>
          <Play size={15} aria-hidden />Preview
        </Menu>
      </div>
    </div>
  )
}

export function Settings() {
  const [about, setAbout] = useState(false)
  const { preferences, save, notify } = useCollection()
  const update = (changes: Partial<Omit<Preferences, 'id' | 'revision'>>) => save(changePreferences(preferences, changes))
  return (
    <div className={page.page}>
      <header className={page.heading}><h1>Settings<span>.</span></h1></header>
      <Card className={styles.panel}>
        <div className={styles.row}>
          <span className={styles.icon}><SunMoon size={22} /></span>
          <div><h2>Theme</h2><p>Choose a light or dark theme, or follow your system.</p></div>
          <Dropdown icon={themes[preferences.theme]} aria-label="Theme" value={preferences.theme}
            onChange={value => update({ theme: value as Preferences['theme'] })}
            options={Object.entries(themes).map(([name, Icon]) => ({
              value: name, label: name[0].toUpperCase() + name.slice(1), icon: <Icon size={16} aria-hidden />,
            }))} />
        </div>
        <div className={styles.row}>
          <span className={styles.icon}><Target size={22} /></span>
          <div><h2>Daily goal</h2><p>Count completed reviews toward your daily target.</p></div>
          <Dropdown aria-label="Daily goal" value={preferences.goal} onChange={value => update({ goal: Number(value) })}
            options={goals.map(n => ({ value: n, label: `${n} cards` }))} />
        </div>
        <div className={styles.row}>
          <span className={styles.icon}><FlipVertical2 size={22} /></span>
          <div><h2>Card flip</h2><p>Choose how flashcards turn over during study.</p></div>
          <Dropdown aria-label="Card flip" value={preferences.direction}
            onChange={value => update({ direction: value as Preferences['direction'] })}
            options={[{ value: 'vertical', label: 'Vertical' }, { value: 'horizontal', label: 'Horizontal' }]} />
        </div>
        <div className={styles.row}>
          <span className={styles.icon}>{preferences.transition === 'imprint' ? <Stamp size={22}/> : <Sunrise size={22}/>}</span>
          <div><h2>Session transition</h2><p>Choose how the first card appears when you start studying.</p></div>
          <div className={styles.launch} role="radiogroup" aria-label="Session transition">
            <Choice type="radio" name="transition" label="Horizon" icon={Sunrise} checked={preferences.transition !== 'imprint'}
              onChange={() => update({ transition: 'horizon' })} />
            <Choice type="radio" name="transition" label="Imprint" icon={Stamp} checked={preferences.transition === 'imprint'}
              onChange={() => update({ transition: 'imprint' })} />
          </div>
        </div>
        <SoundSettings />
        <Transfer />
        <BackupSettings notify={notify} />
        <div className={styles.row}>
          <span className={styles.icon}><CircleHelp size={22} /></span>
          <div><h2>About Kilas</h2><p>Knowledge through Interactive Learning and Active Study</p></div>
          <Button variant="secondary" aria-label="Learn more about Kilas" aria-haspopup="dialog" onClick={() => setAbout(true)}>
            Learn more <ArrowUpRight size={16} aria-hidden />
          </Button>
        </div>
      </Card>
      {about && (
        <Dialog title="About Kilas" onClose={() => setAbout(false)}>
          <p>Create decks in Library. Each card starts in your daily review queue.</p>
          <p>Spaced Repetition uses FSRS to schedule due cards. Flip to see your estimated intervals. Use 1–4 to rate and Z to undo the last rating.</p>
          <p>Free Review lets you browse both sides. Mastery Mode repeats missed cards until remembered. Neither updates your schedule or daily goal.</p>
        </Dialog>
      )}
    </div>
  )
}
