import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { EditorView } from 'prosemirror-view'
import { Button } from '../../shared/ui/Controls'
import { renderFormula } from '../../shared/ui/formula'
import styles from './RichField.module.css'

export function WritingMenu({ editor, children, dismiss }: {
  editor: EditorView
  children: ReactNode
  dismiss: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const panel = ref.current!
    function position() {
      if (editor.isDestroyed) return
      const formula = panel.querySelector('[role=dialog]')
      const live = formula && editor.dom.querySelector('.ProseMirror-widget .katex')
      const caret = editor.coordsAtPos(editor.state.selection.from)
      const anchor = live?.getBoundingClientRect() ?? (caret.bottom ? caret : editor.dom.getBoundingClientRect())
      const viewport = window.visualViewport
      const top = viewport?.offsetTop ?? 0
      const bottom = top + (viewport?.height ?? innerHeight)
      const below = bottom - anchor.bottom - 14
      const above = anchor.top - top - 14
      const right = document.documentElement.clientWidth - panel.offsetWidth - 8
      if (formula && anchor.right + 18 <= right && viewport?.height && viewport.height > 300) {
        panel.style.maxHeight = '280px'
        panel.style.left = anchor.right + 18 + 'px'
        panel.style.top = Math.max(top + 6, Math.min((anchor.top + anchor.bottom - panel.offsetHeight) / 2, bottom - panel.offsetHeight - 6)) + 'px'
        return
      }
      const up = below < panel.scrollHeight && above > below
      panel.style.maxHeight = Math.max(100, Math.min(336, up ? above : below)) + 'px'
      panel.style.left = Math.max(8, Math.min(anchor.left, right)) + 'px'
      panel.style.top = Math.max(top + 6, up ? anchor.top - panel.offsetHeight - 6 : anchor.bottom + 6) + 'px'
    }
    function outside(event: Event) {
      if (!panel.contains(event.target as Node)) dismiss()
    }
    position()
    window.addEventListener('resize', position)
    window.visualViewport?.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    document.addEventListener('pointerdown', outside, true)
    const frame = requestAnimationFrame(position)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', position)
      window.visualViewport?.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      document.removeEventListener('pointerdown', outside, true)
    }
  })
  return createPortal(<div ref={ref} className={styles.menu}>{children}</div>, document.body)
}

export function EquationInput({ source: text, display: block, change, apply, cancel }: {
  source: string
  display: boolean
  change: (text: string, block: boolean) => void
  apply: (text: string, block: boolean) => void
  cancel: () => void
}) {
  const result = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    renderFormula(result.current!, text, block)
  }, [text, block])
  return (
    <form className={styles.equation} role="dialog" aria-label="Equation"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) cancel() }}
      onKeyDown={event => {
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          cancel()
        }
      }}
      onSubmit={event => {
        event.stopPropagation()
        event.preventDefault()
        if (text.trim() && !result.current?.title) apply(text.trim(), block)
      }}>
      <label>Equation
        <input autoFocus value={text} spellCheck={false} placeholder="x^2 + y^2" maxLength={4000}
          onChange={event => change(event.target.value, block)} />
      </label>
      <div ref={result} aria-live="polite"/>
      <small role="alert">Check the LaTeX syntax.</small>
      <div>
        <Button size="small" aria-pressed={!block} variant={!block ? 'primary' : 'ghost'} onClick={() => change(text, false)}>Inline</Button>
        <Button size="small" aria-pressed={block} variant={block ? 'primary' : 'ghost'} onClick={() => change(text, true)}>Block</Button>
        <Button size="small" type="submit" disabled={!text.trim()}>Done</Button>
      </div>
    </form>
  )
}
