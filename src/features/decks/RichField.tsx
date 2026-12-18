import { useRef, useState, type RefObject } from 'react'
import { Bold, Braces, CodeXml, Eye, ImagePlus, Italic, List, Sigma } from 'lucide-react'
import { type Images, imageBudget, usedImages } from '../../data/media'
import { CardContent } from '../../shared/ui/CardContent'
import { IconButton } from '../../shared/ui/Controls'
import { prepareImage } from './prepareImage'
import styles from './RichField.module.css'

const tools = [
  { label: 'Bold', icon: Bold, open: '**', sample: 'bold', close: '**' },
  { label: 'Italic', icon: Italic, open: '*', sample: 'italic', close: '*' },
  { label: 'Bullet list', icon: List, open: '- ', sample: 'Item', close: '', block: true },
  { label: 'Inline code', icon: CodeXml, open: '`', sample: 'code', close: '`' },
  { label: 'Code block', icon: Braces, open: '```\n', sample: 'code', close: '\n```', block: true },
  { label: 'Equation', icon: Sigma, open: '$', sample: 'x^2', close: '$' },
]

type Props = {
  label: 'Question' | 'Answer'
  input?: RefObject<HTMLTextAreaElement | null>
  value: string
  other: string
  change: (text: string) => void
  markdown: boolean
  images: Images
  onImages: (next: Images) => void
  disabled: boolean
  onProcessing: (working: boolean) => void
}

export function RichField({ label, input, value, other, change, markdown, images, onImages, disabled, onProcessing }: Props) {
  const local = useRef<HTMLTextAreaElement>(null)
  const field = input ?? local
  const file = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)

  function insert(open: string, sample: string, close: string, block = false) {
    const el = field.current!
    const start = el.selectionStart
    const end = el.selectionEnd
    const before = value.slice(0, start)
    const after = value.slice(end)
    const selected = value.slice(start, end) || sample
    const prefix = before + (block && before && !before.endsWith('\n') ? '\n' : '') + open
    const content = open === '- ' ? selected.replaceAll('\n', '\n- ') : selected
    const result = prefix + content + close + (block && after && !after.startsWith('\n') ? '\n' : '') + after
    if (result.length > 4000) {
      setError('This side can contain up to 4,000 characters.')
      return false
    }
    setError('')
    change(result)
    requestAnimationFrame(() => {
      field.current?.focus()
      field.current?.setSelectionRange(prefix.length, prefix.length + content.length)
    })
    return true
  }

  async function attach(source: File) {
    if (disabled || processing) return
    setProcessing(true)
    onProcessing(true)
    setError('')
    try {
      const image = await prepareImage(source)
      const kept = usedImages(value, other, images)
      if (Object.values(kept).reduce((size, data) => size + data.length, image.length) > imageBudget) {
        setError('This card has too much image data. Try a smaller image or remove an existing one.')
        return
      }
      let n = 1
      while (images['image-' + n]) n++
      const key = 'image-' + n
      const alt = source.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 64) || 'Image'
      if (insert('![', alt, '](' + key + ')', true)) onImages({ ...images, [key]: image })
    } catch {
      setError('Choose a readable PNG, JPEG or WebP image up to 12 MB.')
    } finally {
      setProcessing(false)
      onProcessing(false)
    }
  }

  return (
    <div className={styles.field}>
      <div className={styles.source}>
        <div className={styles.heading}>
          <label htmlFor={'side-' + label}>{label}</label>
          {markdown && <div className={styles.tools} role="group" aria-label={label + ' formatting'}>
            {tools.map(({ label: tool, icon, open, sample, close, block }) =>
              <IconButton key={tool} icon={icon} label={tool} disabled={disabled}
                onClick={() => insert(open, sample, close, block)}/>)}
            <IconButton label="Insert image" icon={ImagePlus} disabled={disabled} onClick={() => file.current?.click()}/>
            <input type="file" hidden ref={file} aria-label={label + ' image'} accept="image/png,image/jpeg,image/webp"
              onChange={e => {
                const selected = e.target.files?.[0]
                e.target.value = ''
                if (selected) void attach(selected)
              }}/>
          </div>}
        </div>
        <textarea ref={field} id={'side-' + label} aria-label={label} required readOnly={disabled}
          maxLength={4000} rows={4} value={value} onChange={e => { change(e.target.value); setError('') }}
          placeholder={label === 'Question' ? 'What do you want to remember?' : 'Write a clear, concise answer'}
          onKeyDown={e => {
            if (!markdown || disabled || !(e.ctrlKey || e.metaKey)) return
            const key = e.key.toLowerCase()
            if (key !== 'b' && key !== 'i') return
            e.preventDefault()
            const { open, sample, close } = tools[key === 'b' ? 0 : 1]
            insert(open, sample, close)
          }}
          onPaste={e => {
            const image = e.clipboardData.files[0]
            if (!image || !markdown) return
            e.preventDefault()
            void attach(image)
          }}/>
        {processing && <p role="status">Preparing image…</p>}
        {error && <p role="alert">{error}</p>}
      </div>
      <div className={styles.preview}>
        <span><Eye size={15}/>Live preview</span>
        <div className={styles.paper} aria-label={label + ' preview'} role="region" tabIndex={0}>
          {value.trim() ? <CardContent text={value} markdown={markdown} images={images}/>
            : <span>{label} preview</span>}
        </div>
      </div>
    </div>
  )
}
