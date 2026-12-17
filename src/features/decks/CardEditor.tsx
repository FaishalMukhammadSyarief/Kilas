import { useRef, useState } from 'react'
import { ArrowDownUp, Check } from 'lucide-react'
import { addCards, db } from '../../data/database'
import type { Flashcard } from '../../data/model'
import { Button, Feedback, IconButton, Textarea } from '../../shared/ui/Controls'
import { Dialog } from '../../shared/ui/Overlays'
import { useCollection } from './collection'
import { countLabel } from './decks'
import styles from './DeckPage.module.css'

type Props = {
  deckId: string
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

export function CardEditor({ deckId, card, onClose, onSaved }: Props) {
  const { save } = useCollection()
  const [front, setFront] = useState(card?.front ?? '')
  const [back, setBack] = useState(card?.back ?? '')
  const [batch, setBatch] = useState(false)
  const [text, setText] = useState('')
  const [saved, setSaved] = useState(0)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const question = useRef<HTMLTextAreaElement>(null)
  const { pairs, error } = batch ? parsePairs(text) : { pairs: [{ front: front.trim(), back: back.trim() }], error: '' }
  const disabled = busy || !!error || !pairs.length || !pairs[0].front || !pairs[0].back

  return (
    <Dialog title={card ? 'Edit card' : 'Add cards'} onClose={onClose}>
      {close => (
        <form className={styles.form} onKeyDown={e => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault()
            e.currentTarget.requestSubmit()
          }
        }} onSubmit={async event => {
          event.preventDefault()
          if (disabled) return
          const more = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'more'
          setBusy(true)
          const ok = await save(card ? db.cards.update(card.id, pairs[0]) : addCards(deckId, pairs),
            more ? undefined : { message: card ? 'Card updated.' : countLabel(pairs.length, 'card') + ' added.' })
          setBusy(false)
          setFailed(!ok)
          if (!ok) return
          onSaved()
          if (!more) return close()
          setSaved(n => n + 1)
          setFront('')
          setBack('')
          question.current?.focus()
        }}>
          {!card && <div className={styles.tabs}>
            <Button size="small" variant={batch ? 'ghost' : 'primary'} aria-pressed={!batch} onClick={() => setBatch(false)}>One card</Button>
            <Button size="small" variant={batch ? 'primary' : 'ghost'} aria-pressed={batch} onClick={() => setBatch(true)}>Paste multiple</Button>
          </div>}
          {batch ? (
            <Textarea label="Questions and answers" aria-label="Questions and answers" rows={7} value={text} onChange={e => setText(e.target.value)}
              placeholder={'Japan :: Tokyo\nCanada :: Ottawa'} error={error}
              hint="Paste two spreadsheet columns or use Question :: Answer, one card per line." />
          ) : (
            <>
              <Textarea ref={question} label="Question" aria-label="Question" rows={3} value={front} required maxLength={4000}
                placeholder="What do you want to remember?" onChange={e => setFront(e.target.value)} />
              <div className={styles.swap}>
                <IconButton icon={ArrowDownUp} label="Swap sides" variant="secondary"
                  onClick={() => { setFront(back); setBack(front) }} />
              </div>
              <Textarea label="Answer" aria-label="Answer" rows={4} value={back} required maxLength={4000}
                placeholder="Write a clear, concise answer" onChange={e => setBack(e.target.value)} />
            </>
          )}
          {failed && <Feedback tone="error">Could not save. Check storage and try again.</Feedback>}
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
