import MarkdownIt from 'markdown-it'
import { Schema, type Node } from 'prosemirror-model'
import { schema, defaultMarkdownParser, defaultMarkdownSerializer, MarkdownParser, MarkdownSerializer } from 'prosemirror-markdown'
import { baseKeymap, chainCommands, exitCode, setBlockType, toggleMark } from 'prosemirror-commands'
import { history, redo, undo } from 'prosemirror-history'
import { inputRules, textblockTypeInputRule, undoInputRule, wrappingInputRule } from 'prosemirror-inputrules'
import { keymap } from 'prosemirror-keymap'
import { liftListItem, splitListItemKeepMarks, wrapInList } from 'prosemirror-schema-list'
import { EditorState, type Command } from 'prosemirror-state'
import { imageKey } from '../../data/media.ts'

export type Attachment = { src: string; alt: string }
export const writing = new Schema({
  nodes: schema.spec.nodes
    .update('doc', { content: 'block+', attrs: { pictures: { default: [] } } })
    .update('heading', { ...schema.nodes.heading.spec, content: 'inline*' })
    .update('image', {
      ...schema.nodes.image.spec, parseDOM: [],
      // Never resolve pasted or imported URLs in an editable surface.
      toDOM: node => ['span', {}, node.attrs.alt || 'Image unavailable'],
    })
    .addToEnd('formula', {
      inline: true, group: 'inline', atom: true,
      attrs: { source: {}, display: { default: false } },
      toDOM: node => ['span', { 'data-formula': node.attrs.source, 'data-display': String(node.attrs.display) }, node.attrs.source],
      parseDOM: [{ tag: 'span[data-formula]', getAttrs: el => ({
        source: el.getAttribute('data-formula'), display: el.getAttribute('data-display') === 'true',
      }) }],
    }),
  marks: schema.spec.marks.update('link', {
    ...schema.marks.link.spec, toDOM: () => ['span', { 'data-link': '' }, 0],
  }),
})
const { nodes, marks } = writing
const tokenizer = new MarkdownIt('commonmark', { html: false })
tokenizer.inline.ruler.before('escape', 'formula', (state, silent) => {
  if (state.src[state.pos] !== '$') return false
  const delimiter = state.src.startsWith('$$', state.pos) ? '$$' : '$'
  const start = state.pos + delimiter.length
  const end = state.src.indexOf(delimiter, start)
  if (end <= start || end >= state.posMax) return false
  if (!silent) {
    const token = state.push('formula', '', 0)
    token.content = state.src.slice(start, end).trim()
    token.markup = delimiter
  }
  state.pos = end + delimiter.length
  return true
})

// Keep media in the document history, outside the editable text flow.
tokenizer.core.ruler.after('inline', 'pictures', state => {
  for (const token of state.tokens) {
    if (token.type !== 'inline' || !token.children) continue
    token.children = token.children.filter(child => {
      const src = child.attrGet('src')
      if (child.type !== 'image' || typeof src !== 'string' || !imageKey.test(src)) return true
      const pictures = state.env.pictures as Attachment[]
      pictures.push({ src, alt: child.content })
      return false
    })
    while (token.children[0]?.type === 'softbreak') token.children.shift()
  }
})
const parser = new MarkdownParser(writing, tokenizer, {
  ...defaultMarkdownParser.tokens,
  softbreak: { node: 'hard_break' },
  formula: { node: 'formula', getAttrs: token => ({ source: token.content, display: token.markup === '$$' }) },
})
const serializer = new MarkdownSerializer({
  ...defaultMarkdownSerializer.nodes,
  formula(state, node) {
    const { display, source } = node.attrs
    state.write(display ? '\n\n$$\n' + source + '\n$$\n\n' : '$' + source + '$')
  },
}, defaultMarkdownSerializer.marks, { escapeExtraCharacters: /[$<&]/g })

export function readSide(value: string) {
  const pictures: Attachment[] = []
  const parsed = parser.parse(value, { pictures })
  const blocks = parsed.children.filter(block => block.type !== nodes.paragraph || block.content.size)
  return nodes.doc.createAndFill({ pictures }, blocks)!
}

export function writeSide(doc: Node) {
  const pictures: Attachment[] = doc.attrs.pictures
  const attachments = pictures.map(({ src, alt }) => '![' + alt.replace(/[[\]\\\r\n]/g, '') + '](' + src + ')')
  let meaningful = !!doc.textContent.trim()
  doc.descendants(node => { if (node.type === nodes.formula || node.type === nodes.image) meaningful = true })
  if (meaningful) attachments.push(serializer.serialize(doc).trim())
  return attachments.join('\n\n')
}

export function literalSide(value: string) {
  const lines = value.split(/\r?\n/).map(line => nodes.paragraph.create(null, line ? writing.text(line) : null))
  return serializer.serialize(nodes.doc.create(null, lines))
}

const outdent = liftListItem(nodes.list_item)
// Joining an empty item to its predecessor leaves a paragraph inside the list.
// Lift the item itself so the next keystroke starts at the correct margin.
function leaveItem(emptyOnly: boolean): Command {
  return (state, dispatch) => {
    const { empty, $from } = state.selection
    if (!empty || $from.parentOffset || $from.depth < 2 || $from.node(-1).type !== nodes.list_item ||
        $from.index(-1) !== 0 || (emptyOnly && $from.parent.content.size)) return false
    return outdent(state, dispatch)
  }
}

export const formats = {
  bold: toggleMark(marks.strong),
  italic: toggleMark(marks.em),
  code: toggleMark(marks.code),
  block: setBlockType(nodes.code_block),
  paragraph: chainCommands(outdent, setBlockType(nodes.paragraph)),
  bullets: wrapInList(nodes.bullet_list, { tight: true }),
  numbers: wrapInList(nodes.ordered_list, { tight: true }),
}

export function writerState(value: string) {
  return EditorState.create({
    doc: readSide(value),
    plugins: [
      history(),
      inputRules({ rules: [
        wrappingInputRule(/^[-*+] $/, nodes.bullet_list, { tight: true }),
        wrappingInputRule(/^(\d{1,9})[.)] $/, nodes.ordered_list, match => ({ order: Number(match[1]), tight: true }),
          (match, node) => node.attrs.order + node.childCount === Number(match[1])),
        textblockTypeInputRule(/^\x60{3} $/, nodes.code_block),
      ] }),
      keymap({
        'Mod-b': formats.bold, 'Mod-i': formats.italic, 'Mod-e': formats.code,
        'Mod-Shift-7': formats.numbers, 'Mod-Shift-8': formats.bullets,
        'Mod-z': undo, 'Mod-Shift-z': redo, 'Mod-y': redo,
        Backspace: chainCommands(leaveItem(false), undoInputRule),
        Enter: chainCommands(leaveItem(true), splitListItemKeepMarks(nodes.list_item)),
        'Shift-Tab': outdent,
        'Shift-Enter': (state, dispatch) => {
          if (state.selection.$from.parent.type.spec.code) return exitCode(state, dispatch)
          dispatch?.(state.tr.replaceSelectionWith(nodes.hard_break.create()).scrollIntoView())
          return true
        },
      }),
      keymap({ ...baseKeymap, 'Mod-Enter': () => false }),
    ],
  })
}

export function slashQuery({ selection }: EditorState) {
  const { $from, empty } = selection
  if (!empty || $from.parent.type.spec.code) return
  const before = $from.parent.textBetween(0, $from.parentOffset, '', '\ufffc')
  const match = /(?:^|\s)\/([\w-]*)$/.exec(before)
  if (match) return { from: $from.pos - match[1].length - 1, query: match[1].toLowerCase() }
}
