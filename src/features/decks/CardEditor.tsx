import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../data/database'
import { usedImages, type Images } from '../../data/media'
import { RichField } from './RichField'
import { ArrowDownUp, Check } from 'lucide-react'
import { addCards, editCard } from '../../data/records'
import type { Flashcard } from '../../data/model'
import { Button, Choice, Feedback, IconButton, Textarea } from '../../shared/ui/Controls'
import { Dialog } from '../../shared/ui/Overlays'
import { useCollection } from './collection'
import { countLabel } from './decks'
import styles from './DeckPage.module.css'

type Props = {
  deckId: string
  deckRevision: string
  card?: Flashcard
  onClose: () => void
  onSaved: () => void
}

function parsePairs(input: string) {
  const pairs: Pick<Flashcard, 'front' | 'back'>[] = []
  const lines = input.split(/\r?\n/)
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue
    const parts = line.split(line.includes('\t') ? '\t' : '::').map(s => s.trim())
    if (parts.length !== 2 || parts.some(s => !s || s.length > 4000)) {
      return { pairs, error: 'Check line ' + (index + 1) + '. Use one question and one answer, up to 4,000 characters each.' }
    }
    pairs.push({ front: parts[0], back: parts[1] })
  }
  return { pairs, error: '' }
}

type Draft = { markdown?: boolean; bulkMarkdown?: boolean; images?: Images; front: string; back: string; batch: boolean; text: string; revision?: string }

function readDraft(key: string): Draft | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (typeof value?.front === 'string' && typeof value.back === 'string' &&
        typeof value.text === 'string' && typeof value.batch === 'boolean') return value
  } catch { /* Storage may be blocked. The close guard still protects this tab. */ }
}

export function CardEditor(props: Props) {
  const card = props.card
  const images = useLiveQuery(async () => card?.markdown ? (await db.media.get(card.id))?.images ?? {} : {},
    [card?.id, card?.markdown])
  if (!images) return null
  return <Editor {...props} initialImages={images}/>
}

function Editor({ deckId, deckRevision, card, onClose, onSaved, initialImages }: Props & { initialImages: Images }) {
  const { save, notify } = useCollection()
  const key = 'kilas.draft.' + deckId + '.' + (card ? 'edit.' + card.id : 'new')
  const [draft] = useState(() => readDraft(key))
  const [origin, setOrigin] = useState(draft ? draft.revision ?? '' : card?.revision ?? deckRevision)
  const [markdown, setMarkdown] = useState(draft?.markdown ?? (card ? !!card.markdown : !draft))
  const [bulkMarkdown, setBulkMarkdown] = useState(draft?.bulkMarkdown ?? false)
  const [images, setImages] = useState(draft?.images ?? initialImages)
  const [processing, setProcessing] = useState(false)
  const storageWarning = useRef(false)
  const [front, setFront] = useState(draft?.front ?? card?.front ?? '')
  const [back, setBack] = useState(draft?.back ?? card?.back ?? '')
  const [batch, setBatch] = useState(draft?.batch ?? false)
  const [text, setText] = useState(draft?.text ?? '')
  const [saved, setSaved] = useState(0)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const question = useRef<HTMLTextAreaElement>(null)
  const parsed = batch ? parsePairs(text) : undefined
  const error = parsed?.error
  const media = usedImages(front, back, images)
  const pairs = parsed ? parsed.pairs.map(pair => ({ ...pair, markdown: bulkMarkdown }))
    : [{ front: front.trim(), back: back.trim(), markdown, images: media }]
  const blocked = busy || processing
  const fieldProps = { markdown, images, onImages: setImages, disabled: blocked, onProcessing: setProcessing }
  const lock = useRef(false)
  const changed = (!!card && markdown !== !!card.markdown) || front !== (card?.front ?? '') || back !== (card?.back ?? '')
  const dirty = changed || !!text
  const conflict = origin !== (card?.revision ?? deckRevision)
  function clearDraft() {
    try { sessionStorage.removeItem(key) } catch { /* Storage is optional. */ }
  }
  function canDismiss() {
    if (lock.current || processing || (dirty && !window.confirm('Discard your unsaved card draft?'))) return false
    clearDraft()
    return true
  }
  useEffect(() => {
    if (lock.current) return
    try {
      if (dirty) sessionStorage.setItem(key, JSON.stringify({
        front, back, batch, text, revision: origin, markdown, bulkMarkdown, images: usedImages(front, back, images),
      }))
      else sessionStorage.removeItem(key)
    } catch {
      if (!storageWarning.current) {
        storageWarning.current = true
        notify({ tone: 'error', message: 'Draft recovery unavailable. Save this card before leaving.' })
      }
    }
  }, [key, front, back, batch, text, dirty, origin, markdown, bulkMarkdown, images, notify])
  useEffect(() => {
    if (!dirty && !blocked) return
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', protect)
    return () => window.removeEventListener('beforeunload', protect)
  }, [dirty, blocked])
  const disabled = conflict || blocked || !!error || !pairs.length || !pairs[0].front || !pairs[0].back

  return (
    <Dialog wide={!batch} title={card ? 'Edit card' : 'Add cards'} onClose={onClose} canDismiss={canDismiss}>
      {close => (
        <form className={styles.form} onKeyDown={e => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault()
            if (!e.repeat) e.currentTarget.requestSubmit()
          }
        }} onSubmit={async event => {
          event.preventDefault()
          if (disabled || lock.current) return
          lock.current = true
          const more = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'more'
          setBusy(true)
          const ok = await save(card ? editCard(card, pairs[0]) : addCards(deckId, pairs, origin),
            more ? undefined : { message: card ? 'Card updated.' : countLabel(pairs.length, 'card') + ' added.' }, 'save')
          setFailed(!ok)
          if (!ok) {
            lock.current = false
            setBusy(false)
            return
          }
          onSaved()
          const otherDraft = batch ? changed : !!text
          if (!otherDraft && !more) {
            clearDraft()
            close()
            return
          }
          lock.current = false
          setBusy(false)
          setSaved(n => n + pairs.length)
          if (batch) setText('')
          else {
            setImages({})
            setFront('')
            setBack('')
          }
          if (otherDraft && !more) setBatch(!batch)
          else requestAnimationFrame(() => question.current?.focus())
        }}>
          {conflict && !card && <>
            <Feedback tone="warning">This deck changed. Check the current deck before adding your draft.</Feedback>
            <Button size="small" variant="secondary" disabled={busy} onClick={() => setOrigin(deckRevision)}>Use current deck</Button>
          </>}
          {conflict && card && <Feedback tone="error">The card changed. Copy your draft before discarding it and reopening the latest card.</Feedback>}
          {draft && !conflict && !saved && <p role="status">Unsaved draft recovered.</p>}
          <div className={styles.options}>
            {!card && <div className={styles.tabs}>
              <Button disabled={blocked} size="small" variant={batch ? 'ghost' : 'primary'} aria-pressed={!batch} onClick={() => setBatch(false)}>One card</Button>
              <Button disabled={blocked} size="small" variant={batch ? 'primary' : 'ghost'} aria-pressed={batch} onClick={() => setBatch(true)}>Paste multiple</Button>
            </div>}
            <Choice type="switch" label="Markdown" checked={batch ? bulkMarkdown : markdown}
              disabled={blocked || (!batch && !!Object.keys(media).length)}
              onChange={e => batch ? setBulkMarkdown(e.target.checked) : setMarkdown(e.target.checked)}/>
          </div>
          {batch ? (
            <Textarea readOnly={busy} label="Questions and answers" aria-label="Questions and answers" rows={7} value={text} onChange={e => setText(e.target.value)}
              placeholder={'Japan :: Tokyo\nCanada :: Ottawa'} error={error}
              hint="Paste two spreadsheet columns or use Question :: Answer, one card per line." />
          ) : (
            <>
              <RichField {...fieldProps} input={question} label="Question" value={front} other={back} change={setFront}/>
              <div className={styles.swap}>
                <IconButton disabled={blocked} icon={ArrowDownUp} label="Swap sides" variant="secondary"
                  onClick={() => { setFront(back); setBack(front) }} />
              </div>
              <RichField {...fieldProps} label="Answer" value={back} other={front} change={setBack}/>
              <p className={styles.help}>{markdown
                ? 'Use $…$ for math, $$ on separate lines for display equations, or paste an image.'
                : 'Plain text is shown exactly as typed. Enable Markdown to format both sides.'}</p>
            </>
          )}
          {failed && <Feedback tone="error">Could not save. Check the latest card and your storage. Your draft is still here.</Feedback>}
          {saved > 0 && <p role="status" className={styles.saved}><Check size={16} />{countLabel(saved, 'card')} added</p>}
          <div className={styles.buttons}>
            {!batch && !card && <Button type="submit" variant="secondary" value="more" disabled={disabled}>Save &amp; add another</Button>}
            <Button type="submit" disabled={disabled}>{card ? 'Save changes' : batch ? 'Add ' + countLabel(pairs.length, 'card') : 'Save card'}</Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
