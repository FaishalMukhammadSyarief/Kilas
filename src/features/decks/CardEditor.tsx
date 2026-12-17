import { useEffect, useRef, useState } from 'react'
import { ArrowDownUp, Check } from 'lucide-react'
import { addCards, editCard } from '../../data/records'
import type { Flashcard } from '../../data/model'
import { Button, Feedback, IconButton, Textarea } from '../../shared/ui/Controls'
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

type Draft = { front: string; back: string; batch: boolean; text: string; revision?: string }

function readDraft(key: string): Draft | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (typeof value?.front === 'string' && typeof value.back === 'string' &&
        typeof value.text === 'string' && typeof value.batch === 'boolean') return value
  } catch { /* Storage may be blocked. The close guard still protects this tab. */ }
}

export function CardEditor({ deckId, deckRevision, card, onClose, onSaved }: Props) {
  const { save } = useCollection()
  const key = 'kilas.draft.' + deckId + '.' + (card ? 'edit.' + card.id : 'new')
  const [draft] = useState(() => readDraft(key))
  const [origin, setOrigin] = useState(draft ? draft.revision ?? '' : card?.revision ?? deckRevision)
  const [front, setFront] = useState(draft?.front ?? card?.front ?? '')
  const [back, setBack] = useState(draft?.back ?? card?.back ?? '')
  const [batch, setBatch] = useState(draft?.batch ?? false)
  const [text, setText] = useState(draft?.text ?? '')
  const [saved, setSaved] = useState(0)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const question = useRef<HTMLTextAreaElement>(null)
  const { pairs, error } = batch ? parsePairs(text) : { pairs: [{ front: front.trim(), back: back.trim() }], error: '' }
  const lock = useRef(false)
  const changed = front !== (card?.front ?? '') || back !== (card?.back ?? '')
  const dirty = changed || !!text
  const conflict = origin !== (card?.revision ?? deckRevision)
  function clearDraft() {
    try { sessionStorage.removeItem(key) } catch { /* Storage is optional. */ }
  }
  function canDismiss() {
    if (lock.current || (dirty && !window.confirm('Discard your unsaved card draft?'))) return false
    clearDraft()
    return true
  }
  useEffect(() => {
    if (lock.current) return
    try {
      if (dirty) sessionStorage.setItem(key, JSON.stringify({
        front, back, batch, text, revision: origin,
      }))
      else sessionStorage.removeItem(key)
    } catch { /* Fall back to the close and unload guards. */ }
  }, [key, front, back, batch, text, dirty, origin])
  useEffect(() => {
    if (!dirty && !busy) return
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', protect)
    return () => window.removeEventListener('beforeunload', protect)
  }, [dirty, busy])
  const disabled = conflict || busy || !!error || !pairs.length || !pairs[0].front || !pairs[0].back

  return (
    <Dialog title={card ? 'Edit card' : 'Add cards'} onClose={onClose} canDismiss={canDismiss}>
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
            more ? undefined : { message: card ? 'Card updated.' : countLabel(pairs.length, 'card') + ' added.' })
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
          {!card && <div className={styles.tabs}>
            <Button disabled={busy} size="small" variant={batch ? 'ghost' : 'primary'} aria-pressed={!batch} onClick={() => setBatch(false)}>One card</Button>
            <Button disabled={busy} size="small" variant={batch ? 'primary' : 'ghost'} aria-pressed={batch} onClick={() => setBatch(true)}>Paste multiple</Button>
          </div>}
          {batch ? (
            <Textarea readOnly={busy} label="Questions and answers" aria-label="Questions and answers" rows={7} value={text} onChange={e => setText(e.target.value)}
              placeholder={'Japan :: Tokyo\nCanada :: Ottawa'} error={error}
              hint="Paste two spreadsheet columns or use Question :: Answer, one card per line." />
          ) : (
            <>
              <Textarea readOnly={busy} ref={question} label="Question" aria-label="Question" rows={3} value={front} required maxLength={4000}
                placeholder="What do you want to remember?" onChange={e => setFront(e.target.value)} />
              <div className={styles.swap}>
                <IconButton disabled={busy} icon={ArrowDownUp} label="Swap sides" variant="secondary"
                  onClick={() => { setFront(back); setBack(front) }} />
              </div>
              <Textarea readOnly={busy} label="Answer" aria-label="Answer" rows={4} value={back} required maxLength={4000}
                placeholder="Write a clear, concise answer" onChange={e => setBack(e.target.value)} />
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
