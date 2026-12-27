import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Layers, Plus, ChevronLeft, ChevronRight, ClipboardList, Eye, PencilLine, RectangleHorizontal, Trash2, X } from 'lucide-react'
import { db } from '../../data/database'
import { addCards, editCard } from '../../data/records'
import type { Images } from '../../data/media'
import type { Flashcard } from '../../data/model'
import { Button, Choice, Feedback, IconButton } from '../../shared/ui/Controls'
import { Dialog } from '../../shared/ui/Overlays'
import { useSegmentMotion } from '../../shared/ui/useSegmentMotion'
import { DeckIcon, Segments } from '../../shared/ui/Deck'
import { playSound } from '../../shared/sound/sound'
import { useCollection } from './collection'
import { artwork, countLabel, formatCardNumber, type Deck } from './decks'
import { adjacentIndex, invert, parsePairs, recoverDraft, sheet, toPair, type Sheet } from './drafts'
import { changeView, exchange } from './writingMotion'
import { DraftPreview, type Paging } from './DraftPreview'
import { DraftFields } from './DraftFields'
import { PaperValley } from './SideArt'
import styles from './CardEditor.module.css'

function readDraft(key: string, editing: boolean) {
  try {
    return recoverDraft(sessionStorage.getItem(key) ?? 'null', editing)
  } catch { /* Storage may be blocked. The close guard still protects this tab. */ }
}

export default function CardEditor() {
  const { deckId, cardId } = useParams()
  const { decks, cards } = useCollection()
  const deck = decks.find(d => d.id === deckId && !d.archived)
  const card = cardId ? cards.find(c => c.deckId === deckId && c.id === cardId) : undefined
  const media = useLiveQuery(async () => card?.markdown ? (await db.media.get(card.id))?.images ?? {} : {},
    [card?.id, card?.markdown])
  if (!deck || (cardId && !card)) return <main className="startup">
    Card unavailable<Link to="/library">Open library</Link>
  </main>
  if (card?.markdown && !media) return <main className="startup"><DeckIcon deckId={deck.id} {...artwork[deck.art]} /></main>
  return <Desk key={deck.id + ':' + cardId} deck={deck} card={card} images={media ?? {}}/>
}

function Desk({ deck, card, images }: { deck: Deck; card?: Flashcard; images: Images }) {
  const navigate = useNavigate()
  const fromDeck = useLocation().state?.fromDeck === true
  const { save, notify, preferences, cardNumbers } = useCollection()
  const { id: deckId, revision: deckRevision } = deck
  const number = card && cardNumbers.get(card.id)
  const key = 'kilas.draft.' + deckId + '.' + (card ? 'edit.' + card.id : 'new')
  const [draft] = useState(() => readDraft(key, !!card))
  const [original] = useState(() => sheet(card && { ...card, images }))
  const [origin, setOrigin] = useState(draft ? draft.revision : card?.revision ?? deckRevision)
  const [sheets, setSheets] = useState(draft?.sheets ?? [original])
  const [cursor, setCursor] = useState(draft?.index ?? 0)
  const [batch, setBatch] = useState(draft?.batch ?? false)
  const [batchIndex, setBatchIndex] = useState(0)
  const [text, setText] = useState(draft?.text ?? '')
  const [preview, setPreview] = useState(false)
  const [motion, setMotion] = useState<Paging>({ action: 'next', pull: 0 })
  const [discard, setDiscard] = useState<'close' | 'remove'>()
  const [busy, setBusy] = useState(false)
  const [swapping, setSwapping] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [failed, setFailed] = useState(false)
  const storageWarning = useRef(false)
  const lock = useRef(false)
  const paste = useRef<HTMLTextAreaElement>(null)
  const lastField = useRef<HTMLElement | null>(null)
  const canvas = useSegmentMotion(Number(batch))
  const bulkMarkdown = draft?.bulkMarkdown ?? true
  const current = sheets[cursor]
  const index = batch ? batchIndex : cursor
  const parsed = batch ? parsePairs(text) : undefined
  const error = parsed?.error
  const pairs = parsed ? parsed.pairs.map(pair => ({ ...pair, markdown: bulkMarkdown })) : sheets.map(toPair)
  const changed = sheets.length > 1 || current.front !== original.front || current.back !== original.back
  const dirty = changed || !!text
  const conflict = origin !== (card?.revision ?? deckRevision)
  const blocked = busy || processing || swapping
  const incomplete = pairs.findIndex(pair => !pair.front.trim() || !pair.back.trim())
  const tooLong = pairs.findIndex(pair => pair.front.length > 4000 || pair.back.length > 4000)
  const disabled = blocked || conflict || !!error || !pairs.length || tooLong >= 0 || incomplete >= 0 || (!!card && !changed)
  const saveLabel = card ? 'Save changes' : batch ? (error || !pairs.length ? 'Add cards' : 'Add ' + countLabel(pairs.length, 'card')) :
    sheets.length === 1 ? 'Save' : 'Save ' + countLabel(sheets.length, 'card')
  function close() {
    if (fromDeck) navigate(-1)
    else navigate('/deck/' + deckId, { replace: true })
  }
  const desk = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const resize = () => {
      if (viewport.scale === 1) desk.current?.style.setProperty('--available', viewport.height + 'px')
    }
    resize()
    viewport.addEventListener('resize', resize)
    return () => viewport.removeEventListener('resize', resize)
  }, [])

  useLayoutEffect(() => {
    if (preview || document.activeElement?.matches('[role=radiogroup] :focus-visible')) return
    if (batch) paste.current?.focus({ preventScroll: true })
    else (lastField.current?.isConnected && lastField.current.isContentEditable ? lastField.current :
      canvas.current?.querySelector<HTMLElement>('[role=textbox]'))?.focus({ preventScroll: true })
  }, [batch, preview, canvas])

  function clearDraft() {
    try { sessionStorage.removeItem(key) } catch { /* Storage is optional. */ }
  }
  function leave() {
    if (lock.current || blocked || discard) return
    if (dirty) setDiscard('close')
    else close()
  }
  useEffect(() => {
    if (lock.current) return
    try {
      if (dirty) sessionStorage.setItem(key, JSON.stringify({
        sheets: sheets.map(toPair), index: cursor, batch, text, revision: origin, bulkMarkdown,
      }))
      else sessionStorage.removeItem(key)
    } catch {
      if (!storageWarning.current) {
        storageWarning.current = true
        notify({ tone: 'error', message: 'Draft recovery unavailable. Save your cards before leaving.' })
      }
    }
  }, [key, sheets, cursor, batch, text, dirty, origin, bulkMarkdown, notify])
  useEffect(() => {
    if (!dirty && !blocked) return
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', protect)
    return () => window.removeEventListener('beforeunload', protect)
  }, [dirty, blocked])

  function update(patch: Partial<Sheet>) {
    setSheets(list => list.map(item => item.id === current.id ? { ...item, ...patch } : item))
  }
  function step(delta: number, pull = 0) {
    if (blocked || pairs.length < 2 || (batch && !preview)) return
    setMotion({ action: delta < 0 ? 'previous' : 'next', pull })
    const next = adjacentIndex(index, delta, pairs.length)
    if (batch) setBatchIndex(next)
    else setCursor(next)
    playSound('page')
  }
  function append() {
    if (blocked || batch || card) return
    setMotion({ action: 'next', pull: 0 })
    playSound('page')
    setSheets([...sheets, sheet()])
    setCursor(sheets.length)
    setPreview(false)
  }
  function remove() {
    playSound('page')
    setMotion({ action: cursor ? 'previous' : 'next', pull: 0 })
    setSheets(sheets.filter(item => item !== current))
    setCursor(Math.max(0, cursor - 1))
    setDiscard(undefined)
  }
  const resumeWriting = useRef(false)
  useLayoutEffect(() => {
    if (swapping || !resumeWriting.current) return
    resumeWriting.current = false
    if ((document.activeElement === document.body || document.activeElement?.matches('[aria-label="Swap sides"]')) &&
        lastField.current?.isContentEditable) {
      lastField.current.focus({ preventScroll: true })
    }
  }, [swapping])

  async function swapSides() {
    if (blocked || !canvas.current) return
    resumeWriting.current = true
    playSound('flip')
    setSwapping(true)
    try {
      await exchange(canvas.current, preferences.direction, () => update(invert(current)))
    } finally {
      setSwapping(false)
    }
  }
  function switchMode(multiple: boolean) {
    setPreview(false)
    setBatchIndex(0)
    setBatch(multiple)
  }
  function togglePreview() {
    if (blocked || !canvas.current) return
    changeView(canvas.current, side => {
      if (preview && !batch) {
        lastField.current = canvas.current?.querySelector<HTMLElement>(
          `section:not([inert]) > [data-writing-sheet] > [data-side=${side}] [role=textbox]`
        ) ?? null
      }
      setPreview(!preview)
    })
  }

  return <main ref={desk} className={styles.editor}>
    <PaperValley/>
    <div className={styles.desk} onKeyDownCapture={event => {
      if (event.target instanceof HTMLElement && !event.target.closest('input, textarea, [contenteditable], [role=dialog], dialog, pre, [tabindex="0"]:not(button)') &&
          !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && !event.repeat &&
          (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !event.target.closest('[role=radiogroup]')) {
        event.preventDefault()
        step(event.key === 'ArrowLeft' ? -1 : 1)
        return
      }
      if (event.key !== 'Escape' || event.repeat || event.nativeEvent.isComposing ||
          document.querySelector('dialog[open], [role=dialog], [role=listbox]')) return
      event.preventDefault()
      event.stopPropagation()
      if (preview) togglePreview()
      else leave()
    }}>
      <header>
        <button type="button" className={styles.brand} data-wordmark onClick={leave}>kilas<span>.</span></button>
        <h1>
          <DeckIcon deckId={deck.id} {...artwork[deck.art]} />
          <span title={deck.name}>{deck.name}<span>.</span></span>
        </h1>
        <Button variant="ghost" aria-label="Close" onClick={leave}><X size={17}/><span>Close</span></Button>
      </header>
      <form className={styles.form} onFocus={event => {
        if (event.target instanceof HTMLTextAreaElement || event.target.isContentEditable) lastField.current = event.target
      }} onKeyDownCapture={event => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' &&
            !event.nativeEvent.isComposing && !document.querySelector('dialog[open], [role=dialog], [role=listbox]')) {
          event.preventDefault()
          event.stopPropagation()
          if (!event.repeat && !disabled) event.currentTarget.requestSubmit()
        }
      }} onSubmit={async event => {
        event.preventDefault()
        if (disabled || lock.current || document.querySelector('dialog[open]')) return
        lock.current = true
        setBusy(true)
        const ok = await save(card ? editCard(card, pairs[0]) : addCards(deckId, pairs, origin),
          { message: card ? 'Card updated.' : countLabel(pairs.length, 'card') + ' added.' })
        setFailed(!ok)
        if (ok && !(batch ? changed : !!text)) {
          clearDraft()
          close()
          return
        }
        lock.current = false
        setBusy(false)
        if (!ok) return
        if (batch) setText('')
        else {
          setSheets([sheet()])
          setCursor(0)
        }
        switchMode(!batch)
      }}>
        {card ? <div className={styles.editLabel}><Layers size={16}/> Editing card {formatCardNumber(number ?? 1)}</div> :
          <Segments prominent className={styles.tabs} label="Input mode">
            <Choice type="radio" name="mode" disabled={blocked} checked={!batch} icon={RectangleHorizontal}
              label="Write cards" onChange={() => switchMode(false)}/>
            <Choice type="radio" name="mode" disabled={blocked} checked={batch} icon={ClipboardList}
              label="Paste multiple" onChange={() => switchMode(true)}/>
          </Segments>}
        <div className={styles.workspace}>
          {tooLong >= 0 && <Feedback tone="error">Card {tooLong + 1} exceeds 4,000 characters on one side.</Feedback>}
          {!batch && sheets.length > 1 && incomplete >= 0 && incomplete !== cursor &&
            <Feedback tone="warning">Complete both sides of card {incomplete + 1} before saving.</Feedback>}
          {conflict && !card && <>
            <Feedback tone="warning">This deck changed. Check the current deck before adding your draft.</Feedback>
            <Button size="small" variant="secondary" disabled={busy} onClick={() => setOrigin(deckRevision)}>Use current deck</Button>
          </>}
          {conflict && card && <Feedback tone="error">The card changed. Copy your draft before discarding it and reopening the latest card.</Feedback>}

          {failed && <Feedback tone="error">Could not save. Check the latest card and your storage. Your draft is still here.</Feedback>}
          <div className={styles.stage} ref={canvas}>
            <div className={styles.canvas} hidden={preview}>
              {batch && (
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
                  <textarea ref={paste} id="card-pairs" readOnly={busy} value={text} onChange={e => { setText(e.target.value); setBatchIndex(0) }}
                    aria-invalid={!!error} aria-describedby={error ? 'paste-error' : 'paste-help'}
                    placeholder={'Japan :: Tokyo\nCanada :: Ottawa\nItaly :: Rome'} />
                  {error ? <p id="paste-error" role="alert">{error}</p>
                    : <p role="status">{countLabel(pairs.length, 'card')} ready</p>}
                </div>
              )}
              {!batch && <DraftFields sheets={sheets} index={cursor} update={update} visible={!preview} motion={motion}
                step={step} swap={swapSides} disabled={blocked} processing={setProcessing}/>}
            </div>
            {preview && <DraftPreview deck={deck} pairs={pairs} index={index} motion={motion} number={number}
              direction={preferences.direction} step={step}/>}
          </div>
        </div>
        <div className={styles.footer}>
          {!card && (!batch || preview) && <div className={styles.pager} data-draft-pager role="group" aria-label="Draft navigation">
            <IconButton icon={ChevronLeft} label="Previous card" disabled={blocked || pairs.length < 2} onClick={() => step(-1)}/>
            <span aria-live="polite">{index + 1} / {pairs.length}</span>
            <IconButton icon={ChevronRight} label="Next card" disabled={blocked || pairs.length < 2} onClick={() => step(1)}/>
            {!batch && sheets.length > 1 &&
              <IconButton icon={Trash2} label="Remove draft" disabled={blocked} onClick={() => {
                if (current.front || current.back) setDiscard('remove')
                else remove()
              }}/>}
          </div>}
          {draft && !conflict && <span className={styles.recovered} role="status">Unsaved draft recovered.</span>}
          <div className={styles.buttons}>
            <Button variant="ghost" aria-label={preview ? 'Edit' : 'Preview'} className={styles.previewToggle}
              disabled={blocked || !!error || !pairs.length} onClick={togglePreview}>
              {preview ? <PencilLine size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
              <span>{preview ? 'Edit' : 'Preview'}</span>
            </Button>
            {!batch && !card && <Button size="large" variant="secondary" disabled={blocked || incomplete >= 0 || tooLong >= 0}
              onClick={append}><Plus size={16}/>New card</Button>}
            <Button type="submit" size="large" arrow disabled={disabled} aria-keyshortcuts="Control+Enter Meta+Enter">
              {saveLabel}
            </Button>
          </div>
        </div>
      </form>
      {discard && (
        <Dialog title={discard === 'remove' ? 'Remove draft?' : 'Discard changes?'} onClose={() => setDiscard(undefined)}>
          {cancel => <>
            <p>{discard === 'remove' ? 'Draft ' + (cursor + 1) + ' will be removed from this set.'
              : changed && text ? 'Both the written and pasted cards will be lost.'
                : card ? 'Your changes to this card will be lost.'
                  : text ? 'Your pasted cards will be lost.' : 'Your unsaved cards will be lost.'}</p>
            <div className={styles.discardActions}>
              <Button variant="secondary" onClick={cancel}>Keep editing</Button>
              <Button variant="danger" onClick={() => {
                if (discard === 'remove') return remove()
                lock.current = true
                clearDraft()
                setDiscard(undefined)
                close()
              }}>{discard === 'remove' ? 'Remove' : 'Discard'}</Button>
            </div>
          </>}
        </Dialog>
      )}
    </div>
  </main>
}
