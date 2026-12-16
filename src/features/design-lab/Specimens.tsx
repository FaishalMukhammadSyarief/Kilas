import { useState } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { Dropdown, IconButton } from '../../shared/ui/Controls'
import { Card, Stack } from '../../shared/ui/Layout'
import { Dialog } from '../../shared/ui/Overlays'
import styles from './DesignLab.module.css'

const palette = ['Petrol', 'Vermilion', 'Mustard', 'Cream', 'Ivory'].map(name => {
  const token = '--color-' + name.toLowerCase()
  const hex = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  const rgb = hex.slice(1).match(/../g)!.map(pair => parseInt(pair, 16)).join(', ')
  return { name, token, hex, rgb }
})

export function Palette() {
  const [format, setFormat] = useState('HEX')
  const [copied, setCopied] = useState('')
  const [failed, setFailed] = useState('')

  async function copy(name: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(name)
      setFailed('')
    } catch {
      setFailed(value)
      setCopied('')
    }
  }

  return (
    <Card>
      <div className={styles.heading}>
        <h2>Color palette</h2>
        <Dropdown aria-label="Color format" value={format} onChange={event => {
          setFormat(event.target.value)
          setCopied('')
          setFailed('')
        }}>
          <option value="HEX">HEX</option>
          <option value="RGB">RGB</option>
        </Dropdown>
      </div>
      <div className={styles.palette}>
        {palette.map(({ name, token, hex, rgb }) => {
          const value = format === 'HEX' ? hex : `rgb(${rgb})`
          const Icon = copied === name ? Check : Copy
          return (
            <button key={name} className={styles.sample} onClick={() => copy(name, value)}
              aria-label={`Copy ${name} ${value}`} onBlur={() => setCopied('')}>
              <span className={styles.swatch} style={{ background: `var(${token})` }}>
                <Icon size={18} aria-hidden />
              </span>
              <strong>{name}</strong>
              <span>{copied === name ? 'Copied!' : format === 'HEX' ? hex : rgb.replaceAll(', ', ' ')}</span>
            </button>
          )
        })}
      </div>
      <span role="status" className={styles.notice}>
        {copied && `${copied} copied`}
      </span>
      {failed && <p role="alert">Select to copy — <code>{failed}</code></p>}
    </Card>
  )
}

export function Typography() {
  const [details, setDetails] = useState(false)
  return (
    <Card>
      <div className={styles.heading}>
        <h2>Typography</h2>
        <IconButton label="View type scale" icon={ArrowUpRight} onClick={() => setDetails(true)} />
      </div>
      <div className={styles.typefaces}>
        {[
          ['Libre Baskerville', 'Display', 'display'],
          ['DM Sans', 'Body', 'body'],
          ['IBM Plex Mono', 'Metadata', 'mono'],
        ].map(([family, role, token]) => (
          <div className={styles.sample} key={token}>
            <div className={styles.letters} style={{ fontFamily: `var(--font-${token})` }}>
              Aa<span>.</span>
            </div>
            <strong>{family}</strong>
            <span>{role}</span>
          </div>
        ))}
      </div>
      {details && (
        <Dialog title="Type scale" onClose={() => setDetails(false)}>
          <Stack>
            {['title', 'heading', 'body', 'label', 'small', 'meta'].map(role => (
              <p key={role} style={{ font: `var(--type-${role})` }}>
                {role[0].toUpperCase() + role.slice(1)}
              </p>
            ))}
          </Stack>
        </Dialog>
      )}
    </Card>
  )
}
