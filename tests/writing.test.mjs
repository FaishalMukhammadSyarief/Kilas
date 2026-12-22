import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TextSelection } from 'prosemirror-state'
import { undo, redo } from 'prosemirror-history'
import { formats, literalSide, readSide, slashQuery, writerState, writeSide } from '../src/features/decks/writing.ts'

function editor(text = '') {
  const view = { state: writerState(text) }
  view.dispatch = tr => { view.state = view.state.apply(tr) }
  view.command = run => run(view.state, view.dispatch)
  view.press = (key, shiftKey = false) => view.state.plugins.some(p =>
    p.props.handleKeyDown?.(view, { key, shiftKey }))
  view.type = text => {
    for (const char of text) {
      const { selection, plugins } = view.state
      if (!plugins.some(p => p.props.handleTextInput?.(view, selection.from, selection.to, char))) {
        view.dispatch(view.state.tr.insertText(char))
      }
    }
  }
  return view
}

test('a space after a dash or list number converts the current line, preserving its start', () => {
  for (const [prefix, type, order] of [['-', 'bullet_list'], ['1.', 'ordered_list', 1], ['12)', 'ordered_list', 12]]) {
    const v = editor()
    v.type(prefix)
    assert.equal(v.state.doc.firstChild.type.name, 'paragraph')
    v.type(' Leaf')
    const block = v.state.doc.firstChild
    assert.equal(block.type.name, type)
    assert.equal(block.attrs.order, order)
    assert.equal(block.textContent, 'Leaf')
    assert.ok(readSide(writeSide(v.state.doc)).eq(v.state.doc))
  }
})

test('an empty item exits to a sibling paragraph and stays outside the list after reload', () => {
  for (const prefix of ['-', '1.']) for (const exit of ['Enter', 'Backspace', 'Tab']) {
    const v = editor()
    v.type(prefix + ' Leaf')
    assert.ok(v.press('Enter'))
    v.type('Root')
    assert.ok(v.press('Enter'))
    assert.ok(v.press(exit, exit === 'Tab'))
    v.type('Outside')
    for (const doc of [v.state.doc, readSide(writeSide(v.state.doc))]) {
      assert.equal(doc.firstChild.childCount, 2)
      assert.equal(doc.childCount, 2)
      assert.equal(doc.lastChild.type.name, 'paragraph')
      assert.equal(doc.lastChild.textContent, 'Outside')
    }
  }
})

test('Backspace at the beginning of a populated item keeps its text when lifting it', () => {
  const v = editor()
  v.type('1. Root')
  v.press('Enter')
  v.type('Leaf')
  v.dispatch(v.state.tr.setSelection(TextSelection.create(v.state.doc, v.state.selection.from - 4)))
  assert.ok(v.press('Backspace'))
  assert.equal(writeSide(v.state.doc), '1. Root\n\nLeaf')
})

test('slash commands apply at a word boundary, leaving paths and code alone', () => {
  const v = editor()
  v.type('https://kilas.test/math')
  assert.equal(slashQuery(v.state), undefined)
  v.type(' /Math')
  assert.equal(slashQuery(v.state).query, 'math')
  v.command(formats.block)
  assert.equal(slashQuery(v.state), undefined)
})

test('formatting a selection and attaching an image both participate in history', () => {
  const v = editor('Leaf')
  v.dispatch(v.state.tr.setSelection(TextSelection.create(v.state.doc, 1, 5)))
  v.command(formats.bold)
  assert.equal(writeSide(v.state.doc), '**Leaf**')
  v.dispatch(v.state.tr.setDocAttribute('pictures', [{ src: 'image-1', alt: 'Maple' }]))
  assert.equal(writeSide(v.state.doc), '![Maple](image-1)\n\n**Leaf**')
  v.command(undo)
  assert.deepEqual(v.state.doc.attrs.pictures, [])
  v.command(redo)
  assert.ok(readSide(writeSide(v.state.doc)).eq(v.state.doc))
})

test('old image markup, lists, equations and code survive editing without interpreting examples', () => {
  const source = '![Leaf](image-1)\nQuestion $x^2$\n\n![Tree](image-2)\n\n1. First\n2. Second\n\n$$\n\\sqrt{3}\n$$\n\n~~~\n![Code](image-3)\n~~~'
  const doc = readSide(source)
  assert.deepEqual(doc.attrs.pictures.map(pic => pic.src), ['image-1', 'image-2'])
  assert.equal(doc.firstChild.lastChild.type.name, 'formula')
  assert.equal(doc.child(2).firstChild.attrs.display, true)
  assert.ok(readSide(writeSide(doc)).eq(doc))
})

test('literal text on legacy cards does not activate Markdown, math or local image keys', () => {
  for (const value of ['**important**', '![sample](image-1)', '$x^2$', '1. Text', '# Topic', '<i>not markup</i>']) {
    const doc = readSide(literalSide(value))
    assert.equal(doc.textContent, value)
    assert.equal(doc.firstChild.type.name, 'paragraph')
    assert.equal(doc.firstChild.firstChild.marks.length, 0)
    assert.deepEqual(doc.attrs.pictures, [])
  }
})
