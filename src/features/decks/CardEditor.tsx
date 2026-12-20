import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../data/database'
import { usedImages, type Images } from '../../data/media'
import { RichField } from './RichField'
import { ArrowLeftRight, Check, ChevronLeft, ChevronRight, ClipboardList, Eye, PencilLine, RectangleHorizontal } from 'lucide-react'
import { addCards, editCard } from '../../data/records'
import type { Flashcard } from '../../data/model'
import { Button, Feedback, IconButton } from '../../shared/ui/Controls'
import { Dialog } from '../../shared/ui/Overlays'
import { useCollection } from './collection'
import { artwork, countLabel, type Deck } from './decks'
import { DeckIcon } from '../../shared/ui/Deck'
import { FlashcardSurface } from '../../shared/ui/Study'
import styles from './CardEditor.module.css'

type Props = {
  deck: Deck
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

function Editor({ deck, card, onClose, onSaved, initialImages }: Props & { initialImages: Images }) {
  const { id: deckId, revision: deckRevision } = deck
  const { save, notify, preferences } = useCollection()
  const [preview, setPreview] = useState(false)
  const [index, setIndex] = useState(0)
  const paste = useRef<HTMLTextAreaElement>(null)
  const lastField = useRef<HTMLTextAreaElement | null>(null)
  const key = 'kilas.draft.' + deckId + '.' + (card ? 'edit.' + card.id : 'new')
  const [draft] = useState(() => readDraft(key))
  const [origin, setOrigin] = useState(draft ? draft.revision ?? '' : card?.revision ?? deckRevision)
  const [markdown, setMarkdown] = useState(draft?.markdown ?? (card ? !!card.markdown : !draft))
  const bulkMarkdown = draft?.bulkMarkdown ?? true
  const [confirmDiscard, setConfirmDiscard] = useState(false)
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
  const fieldProps = { enableMarkdown: () => setMarkdown(true), images, onImages: setImages, disabled: blocked, onProcessing: setProcessing }
  const lock = useRef(false)
  const changed = (!!card && markdown !== !!card.markdown) || front !== (card?.front ?? '') || back !== (card?.back ?? '')
  const dirty = changed || !!text
  const conflict = origin !== (card?.revision ?? deckRevision)
  function clearDraft() {
    try { sessionStorage.removeItem(key) } catch { /* Storage is optional. */ }
  }
  function canDismiss() {
    if (lock.current || processing || confirmDiscard) return false
    if (dirty) {
      setConfirmDiscard(true)
      return false
    }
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
  function switchMode(multiple: boolean) {
    setPreview(false)
    setBatch(multiple)
    requestAnimationFrame(() => (multiple ? paste : question).current?.focus())
  }

  function togglePreview() {
    setIndex(0)
    setPreview(!preview)
    if (preview) requestAnimationFrame(() => lastField.current?.focus())
  }

  const disabled = conflict || blocked || !!error || !pairs.length || !pairs[0].front || !pairs[0].back
  const batchLabel = pairs.length && !error ? 'Add ' + countLabel(pairs.length, 'card') : 'Add cards'

  return (
    <Dialog className={styles.editor} onClose={onClose} canDismiss={canDismiss} title={
      <span className={styles.title}>
        <span>{card ? 'Edit card' : 'Add cards'}<span className={styles.period}>.</span></span>
        <span className={styles.destination}>
          <DeckIcon {...artwork[deck.art]} />
          <span>{deck.name}</span>
        </span>
      </span>
    }>
      {close => <>
        <form className={styles.form} onFocus={e => {
          if (e.target instanceof HTMLTextAreaElement) lastField.current = e.target
        }} onKeyDown={e => {
          if (preview && e.key === 'Escape') {
            e.preventDefault()
            togglePreview()
          }
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault()
            if (!e.repeat && !disabled) e.currentTarget.requestSubmit()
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
          switchMode(otherDraft && !more ? !batch : batch)
        }}>
          <div className={styles.options}>
            {card ? <span className={styles.editLabel}>Card content</span> : (
              <div className={styles.tabs} role="group" aria-label="Input mode">
                <button type="button" disabled={blocked} aria-pressed={!batch} onClick={() => switchMode(false)}>
                  <RectangleHorizontal size={17} aria-hidden />One card
                </button>
                <button type="button" disabled={blocked} aria-pressed={batch} onClick={() => switchMode(true)}>
                  <ClipboardList size={17} aria-hidden />Paste multiple
                </button>
              </div>
            )}
            <Button variant="secondary" aria-label={preview ? 'Edit' : 'Preview'} className={styles.previewToggle}
              disabled={blocked || !!error || !pairs.length} onClick={togglePreview}>
              {preview ? <PencilLine size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
              <span>{preview ? 'Edit' : 'Preview'}</span>
            </Button>
          </div>
          <div className={styles.workspace}>
            {conflict && !card && <>
              <Feedback tone="warning">This deck changed. Check the current deck before adding your draft.</Feedback>
              <Button size="small" variant="secondary" disabled={busy} onClick={() => setOrigin(deckRevision)}>Use current deck</Button>
            </>}
            {conflict && card && <Feedback tone="error">The card changed. Copy your draft before discarding it and reopening the latest card.</Feedback>}
            {draft && !conflict && !saved && <p role="status">Unsaved draft recovered.</p>}
            {failed && <Feedback tone="error">Could not save. Check the latest card and your storage. Your draft is still here.</Feedback>}
            <div className={styles.canvas} hidden={preview}>
              {batch ? (
                <div className={styles.bulk}>
                  <div className={styles.instructions}>
                    <div>
                      <label htmlFor="card-pairs">Questions and answers</label>
                      <p id="paste-help">Paste two spreadsheet columns or use <code>Question :: Answer</code> once per line.</p>
                    </div>
                    <svg viewBox="0 0 110 68" fill="none" aria-hidden>
                      <rect x="10" y="20" width="54" height="36" rx="5" transform="rotate(-16 37 38)" fill="#e7be61"/>
                      <rect x="26" y="17" width="54" height="36" rx="5" fill="#df7653"/>
                      <g transform="rotate(13 69 34)">
                        <rect x="42" y="16" width="54" height="36" rx="5" fill="#a1c7ac"/>
                        <path d="M52 27h34m-34 7h27m-27 7h14" stroke="#243d3b" strokeWidth="2"/>
                      </g>
                      <path d="M92 2q1 9 10 10-9 1-10 10-1-9-10-10Q91 11 92 2" fill="currentColor"/>
                    </svg>
                  </div>
                  <textarea ref={paste} id="card-pairs" readOnly={busy} value={text} onChange={e => setText(e.target.value)}
                    aria-invalid={!!error} aria-describedby={error ? 'paste-error' : 'paste-help'}
                    placeholder={'Japan :: Tokyo\nCanada :: Ottawa\nItaly :: Rome'} />
                  {error ? <p id="paste-error" role="alert">{error}</p>
                    : <p role="status">{countLabel(pairs.length, 'card')} ready</p>}
                </div>
              ) : (
                <div className={styles.sides}>
                  <RichField {...fieldProps} input={question} label="Question" value={front} other={back} change={setFront}/>
                  <div className={styles.swap}>
                    <IconButton disabled={blocked} icon={ArrowLeftRight} label="Swap sides" variant="secondary"
                      onClick={() => { setFront(back); setBack(front) }} />
                  </div>
                  <RichField {...fieldProps} label="Answer" value={back} other={front} change={setBack}/>
                </div>
              )}
            </div>
            {preview && <div className={styles.preview} role="region" aria-label="Card preview">
              <FlashcardSurface preview key={index} direction={preferences.direction} deck={deck.name}
                icon={artwork[deck.art].icon} markdown={pairs[index].markdown} images={batch ? undefined : media}
                front={pairs[index].front || 'Your question'} back={pairs[index].back || 'Your answer'} />
            </div>}
          </div>
          <div className={styles.footer}>
            {preview && batch && (
              <div className={styles.pager}>
                <IconButton icon={ChevronLeft} label="Previous card" disabled={!index} onClick={() => setIndex(index - 1)} />
                <span aria-live="polite">{index + 1} / {pairs.length}</span>
                <IconButton icon={ChevronRight} label="Next card" disabled={index === pairs.length - 1} onClick={() => setIndex(index + 1)} />
              </div>
            )}
            {saved > 0 && <p role="status" className={styles.saved}><Check size={16} />{countLabel(saved, 'card')} added</p>}
            <div className={styles.buttons}>
              {!batch && !card && <Button type="submit" variant="secondary" value="more" disabled={disabled}>Save &amp; add another</Button>}
              <Button type="submit" disabled={disabled} aria-keyshortcuts="Control+Enter Meta+Enter">
                {card ? 'Save changes' : batch ? batchLabel : 'Save card'}
              </Button>
            </div>
          </div>
        </form>
        {confirmDiscard && (
          <Dialog title="Discard changes?" onClose={() => setConfirmDiscard(false)}>
            {cancel => <>
              <p>{changed && text
                ? 'Both the single card and the pasted cards will be lost.'
                : card ? 'Your changes to this card will be lost.'
                  : text ? 'Your pasted cards will be lost.' : 'Your unsaved card will be lost.'}</p>
              <div className={styles.discardActions}>
                <Button variant="secondary" onClick={cancel}>Keep editing</Button>
                <Button variant="danger" onClick={() => {
                  clearDraft()
                  setConfirmDiscard(false)
                  close()
                }}>Discard</Button>
              </div>
            </>}
          </Dialog>
        )}
      </>}
    </Dialog>
  )
}
