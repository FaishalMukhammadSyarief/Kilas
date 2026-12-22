import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { closeHistory } from 'prosemirror-history'
import { Decoration, DecorationSet, EditorView } from 'prosemirror-view'
import { NodeSelection, TextSelection, type EditorState } from 'prosemirror-state'
import { Bold, Braces, CodeXml, ImagePlus, Italic, List, ListOrdered, Sigma, Type, X } from 'lucide-react'
import 'prosemirror-view/style/prosemirror.css'
import { type Images, imageBudget, safeImage, usedImages } from '../../data/media'
import { renderFormula } from '../../shared/ui/formula'
import { Button, IconButton, Input } from '../../shared/ui/Controls'
import { Dialog } from '../../shared/ui/Overlays'
import { EquationInput, WritingMenu } from './WritingMenu'
import { formats, slashQuery, writeSide, writerState, writing, type Attachment } from './writing'
import { prepareImage } from './prepareImage'
import { PaperPrint } from './SideArt'
import styles from './RichField.module.css'

const tools = [
  { id: 'bullets', label: 'Bullet list', icon: List, hint: '- Space' },
  { id: 'numbers', label: 'Numbered list', icon: ListOrdered, hint: '1. Space', alias: 'ordered' },
  { id: 'image', label: 'Image', icon: ImagePlus, hint: 'Paste', alias: 'photo picture' },
  { id: 'equation', label: 'Equation', icon: Sigma, hint: 'LaTeX', alias: 'math formula' },
  { id: 'block', label: 'Code block', icon: Braces, hint: 'Shift ↵ to exit', alias: 'codeblock' },
  { id: 'code', label: 'Inline code', icon: CodeXml, hint: 'Ctrl E' },
  { id: 'bold', label: 'Bold', icon: Bold, hint: 'Ctrl B' },
  { id: 'italic', label: 'Italic', icon: Italic, hint: 'Ctrl I' },
  { id: 'paragraph', label: 'Plain text', icon: Type, hint: '' },
] as const

type Props = {
  label: 'Question' | 'Answer'
  value: string
  other: string
  state?: EditorState
  change: (text: string, state: EditorState) => void
  images: Images
  onImages: (next: Images) => void
  disabled: boolean
  onProcessing: (working: boolean) => void
}

type Popup = { editor: EditorView } & (
  | { kind: 'commands'; from: number; items: typeof tools[number][]; active: number }
  | { kind: 'equation'; source: string; display: boolean }
)

function equationNode(source: string, display: boolean) {
  const dom = document.createElement('span')
  dom.className = styles.formula
  dom.setAttribute('aria-label', 'Edit equation ' + source)
  renderFormula(dom, source, display)
  return dom
}

export function RichField({ label, value, other, state: restored, change, images, onImages, disabled, onProcessing }: Props) {
  const mount = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView>(null)
  const file = useRef<HTMLInputElement>(null)
  const [initial] = useState(() => restored ?? writerState(value))
  const [doc, setDoc] = useState(initial.doc)
  const [popup, showPopup] = useState<Popup>()
  // ProseMirror handles native keystrokes synchronously. Enter can arrive
  // before React paints the filtered results of the preceding keystroke.
  const currentPopup = useRef<Popup>(undefined)
  function setPopup(next?: Popup) {
    currentPopup.current = next
    showPopup(next)
  }
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [picture, setPicture] = useState<number>()
  const [alt, setAlt] = useState('')
  const replacing = useRef<number>(undefined)
  const refocus = useRef(false)
  const pictures: Attachment[] = doc.attrs.pictures
  const sources = useMemo(() => pictures.map(({ src }) =>
    safeImage(images[src]) ? images[src] : undefined), [pictures, images])
  const question = label === 'Question'
  const startHere = useRef(question)
  const menuId = label + '-commands'
  const empty = !doc.textContent && doc.childCount === 1 && doc.firstChild?.isTextblock && !doc.firstChild.content.size && doc.firstChild.type === writing.nodes.paragraph

  function updatePictures(next: Attachment[]) {
    const editor = view.current!
    editor.dispatch(editor.state.tr.setDocAttribute('pictures', next))
    editor.focus()
  }

  async function attach(source: File, index?: number) {
    if (disabled || processing) return
    setProcessing(true)
    onProcessing(true)
    setError('')
    try {
      const image = await prepareImage(source)
      if (!view.current) return
      const next = pictures.slice()
      let n = 1
      while (images['image-' + n]) n++
      const src = 'image-' + n
      const name = source.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 64) || 'Image'
      next[index ?? next.length] = { src, alt: name }
      const candidate = view.current.state.tr.setDocAttribute('pictures', next).doc
      const kept = usedImages(writeSide(candidate), other, images)
      if (Object.values(kept).reduce((size, data) => size + data.length, image.length) > imageBudget) {
        setError('This card has too much image data. Try a smaller image or remove an existing one.')
        return
      }
      onImages({ ...images, [src]: image })
      updatePictures(next)
    } catch {
      setError('Choose a readable PNG, JPEG or WebP image up to 12 MB.')
    } finally {
      refocus.current = true
      setProcessing(false)
      onProcessing(false)
    }
  }

  function choose(id: typeof tools[number]['id']) {
    const current = currentPopup.current
    if (current?.kind !== 'commands') return
    const { editor, from } = current
    const { state } = editor
    editor.dispatch(state.tr.delete(from, state.selection.from))
    setPopup(undefined)
    if (id === 'image') {
      replacing.current = undefined
      file.current?.click()
    } else if (id === 'equation') {
      setPopup({ kind: 'equation', editor, source: '', display: false })
    } else {
      formats[id](editor.state, editor.dispatch)
      editor.focus()
    }
  }

  useLayoutEffect(() => {
    const editor = new EditorView(mount.current!, {
      state: initial,
      nodeViews: {
        formula(node) {
          return { dom: equationNode(node.attrs.source, node.attrs.display) }
        },
      },
    })
    view.current = editor
    if (startHere.current && !editor.dom.closest('[hidden]') && !document.activeElement?.closest('[data-draft-pager], [role=radiogroup] :focus-visible')) {
      editor.focus()
    }
    return () => {
      view.current = null
      editor.destroy()
    }
  }, [initial])

  // Keep typing after a swap in a separate undo group, even for an instant swap.
  useLayoutEffect(() => {
    const editor = view.current!
    editor.updateState(editor.state.apply(closeHistory(editor.state.tr)))
  }, [label])

  // Refresh handlers without replacing the selection, history or composing text.
  useLayoutEffect(() => {
    const editor = view.current!
    const menu = popup?.kind === 'commands' ? popup : undefined
    editor.setProps({
      editable: () => !disabled,
      // Preview the draft in place without adding each LaTeX keystroke to undo history.
      decorations({ doc, selection }) {
        if (popup?.kind !== 'equation' || !popup.source) return null
        const { from, to } = selection
        const preview = Decoration.widget(from, () => equationNode(popup.source, popup.display),
          { key: String(popup.display) + popup.source, side: -1 })
        return DecorationSet.create(doc, from === to ? [preview] :
          [preview, Decoration.node(from, to, { class: styles.revising })])
      },
      attributes: {
        role: 'textbox', 'aria-label': label, 'aria-multiline': 'true',
        'aria-description': 'Type / for commands. Use Ctrl+B for bold and Ctrl+I for italic.',
        ...(menu ? { 'aria-controls': menuId, 'aria-activedescendant': menuId + menu.active } : {}),
      },
      dispatchTransaction(tr) {
        const state = editor.state.apply(tr)
        editor.updateState(state)
        if (tr.docChanged) {
          setDoc(state.doc)
          change(writeSide(state.doc), state)
          setError('')
        }
        const slash = tr.docChanged && !tr.getMeta('paste') ? slashQuery(state) : undefined
        if (!slash) {
          setPopup(undefined)
          return
        }
        const items = tools.filter(tool =>
          [tool.id, tool.label, 'alias' in tool ? tool.alias : ''].join(' ').toLowerCase().includes(slash.query))
        setPopup(items.length ? { kind: 'commands', editor, items, active: 0, from: slash.from } : undefined)
      },
      handleKeyDown(_, event) {
        if (event.isComposing) return false
        const menu = currentPopup.current
        if (menu?.kind === 'commands') {
          if (event.key === 'Escape') {
            setPopup(undefined)
            return true
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            const n = menu.items.length
            setPopup({ ...menu, active: (menu.active + (event.key === 'ArrowDown' ? 1 : -1) + n) % n })
            return true
          }
          if (event.key === 'Enter') {
            choose(menu.items[menu.active].id)
            return true
          }
        }
        const { selection } = editor.state
        if (event.key === 'Enter' && selection instanceof NodeSelection && selection.node.type === writing.nodes.formula) {
          setPopup({ kind: 'equation', editor, source: selection.node.attrs.source, display: selection.node.attrs.display })
          return true
        }
        return false
      },
      handleClickOn(_, _pos, node, nodePos) {
        if (node.type !== writing.nodes.formula) return false
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, nodePos)))
        setPopup({ kind: 'equation', editor, source: node.attrs.source, display: node.attrs.display })
        return true
      },
      handlePaste(_, event) {
        const image = event.clipboardData?.files[0]
        if (!image) return false
        void attach(image)
        return true
      },
      handleDrop(_, event) {
        const image = event.dataTransfer?.files[0]
        if (!image) return false
        void attach(image)
        return true
      },
    })
    if (refocus.current && !disabled) {
      refocus.current = false
      editor.focus()
    }
    if (menu) document.getElementById(menuId + menu.active)?.scrollIntoView({ block: 'nearest' })
  })

  // Keep the two textboxes adjacent in tab order even with media on both sides.
  const gallery = !!pictures.length && <div className={styles.pictures}>
    {pictures.map(({ alt }, index) => (
      <button key={index} type="button" disabled={disabled} aria-label={'Edit image ' + alt}
        onClick={() => { setAlt(alt); setPicture(index) }}>
        {sources[index] ? <img src={sources[index]} alt={alt}/> : 'Image unavailable'}
      </button>
    ))}
  </div>

  return (
    <section className={styles.field} data-side={label} data-empty={(empty && popup?.kind !== 'equation') || undefined}>
      <div className={styles.paper} onDragOver={event => {
        if (event.dataTransfer.types.includes('Files')) event.preventDefault()
      }} onDrop={event => {
        const image = event.dataTransfer.files[0]
        if (!event.defaultPrevented && image) {
          event.preventDefault()
          void attach(image)
        }
      }} onClick={event => {
        if (!(event.target as Element).closest('button, [contenteditable], dialog')) view.current?.focus()
      }}>
        {(question || value.length <= 64) && <PaperPrint answer={!question}/>}
        <div className={styles.label}>
          {label}
          {value.length >= 3600 && <span data-over={value.length > 4000}>{value.length.toLocaleString('en-US')} / 4,000</span>}
        </div>
        <div className={styles.row}>
          {question && gallery}
          <div className={styles.input} ref={mount}
            onBlur={() => { if (popup?.kind === 'commands') setPopup(undefined) }}
            data-placeholder={question ? 'Write a question or type / for commands…' : 'Write the answer here…'}/>
          {!question && gallery}
        </div>
        <input type="file" hidden ref={file} aria-label={label + ' image'} accept="image/png,image/jpeg,image/webp"
          onChange={event => {
            const selected = event.target.files?.[0]
            event.target.value = ''
            if (selected) void attach(selected, replacing.current)
          }}/>
        {processing && <p role="status">Preparing image…</p>}
        {error && <p role="alert">{error}</p>}
      </div>
      {popup && <WritingMenu editor={popup.editor} dismiss={() => setPopup(undefined)}>
        {popup.kind === 'commands' ? (
          <div id={menuId} role="listbox" aria-label="Formatting commands">
            {popup.items.map(({ id, label, icon: Icon, hint }, i) =>
              <button key={id} id={menuId + i} type="button" tabIndex={-1} role="option" aria-selected={popup.active === i}
                onPointerDown={event => event.preventDefault()} onClick={() => choose(id)}>
                <Icon size={17} aria-hidden/>{label}<span>{hint}</span>
              </button>)}
          </div>
        ) : <EquationInput source={popup.source} display={popup.display}
          change={(source, display) => setPopup({ ...popup, source, display })}
          cancel={() => { setPopup(undefined); popup.editor.focus() }}
          apply={(source, display) => {
            const { editor } = popup
            const tr = editor.state.tr.replaceSelectionWith(writing.nodes.formula.create({ source, display }))
            editor.dispatch(tr.setSelection(TextSelection.near(tr.doc.resolve(tr.selection.to))).scrollIntoView())
            editor.focus()
          }}/>}
      </WritingMenu>}
      {picture !== undefined && <Dialog title="Edit image" onClose={() => setPicture(undefined)}>
        {close => <div className={styles.settings}>
          {sources[picture] && <img src={sources[picture]} alt={alt}/>}
          <Input label="Image description" value={alt} maxLength={100} onChange={e => setAlt(e.target.value)}/>
          <div>
            <IconButton icon={X} label="Remove image" variant="secondary" onClick={() => {
              setPicture(undefined)
              updatePictures(pictures.filter((_, i) => i !== picture))
            }}/>
            <Button variant="secondary" onClick={() => {
              replacing.current = picture
              file.current?.click()
              close()
            }}>Replace</Button>
            <Button onClick={() => {
              updatePictures(pictures.map((item, i) => i === picture ? { ...item, alt } : item))
              close()
            }}>Done</Button>
          </div>
        </div>}
      </Dialog>}
    </section>
  )
}
