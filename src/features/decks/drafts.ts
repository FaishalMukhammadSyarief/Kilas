import { literalSide } from './writing.ts'
import { usedImages, type Images } from '../../data/media.ts'
import type { Pair } from '../../data/records.ts'
import type { EditorState } from 'prosemirror-state'

export type Sheet = {
  id: string
  front: string
  back: string
  images: Images
  swapped?: boolean
  question?: EditorState
  answer?: EditorState
}

export function sheet(pair?: Pair): Sheet {
  return {
    id: crypto.randomUUID(), images: pair?.images ?? {},
    front: pair?.markdown ? pair.front : literalSide(pair?.front ?? ''),
    back: pair?.markdown ? pair.back : literalSide(pair?.back ?? ''),
  }
}

export function invert(value: Sheet): Sheet {
  return {
    ...value, front: value.back, back: value.front, swapped: !value.swapped,
    question: value.answer, answer: value.question,
  }
}

// Only the pending sheets belong in this stack. Each one owns its image keys.
export function toPair({ front, back, images }: Sheet): Pair {
  return { front, back, markdown: true, images: usedImages(front, back, images) }
}

type Saved = { sheets: Pair[]; index: number; batch: boolean; text: string; revision: string; bulkMarkdown: boolean }

export function recoverDraft(source: string, editing: boolean) {
  try {
    const value = JSON.parse(source)
    if (typeof value?.text !== 'string' || typeof value.batch !== 'boolean') return
    // Older drafts stored a single pair directly on the record.
    const pairs = value.sheets ?? [value]
    if (!Array.isArray(pairs) || !pairs.length || (editing && pairs.length !== 1) ||
        !pairs.every(pair => typeof pair?.front === 'string' && typeof pair?.back === 'string')) return
    const saved: Saved = { ...value, sheets: pairs }
    return {
      sheets: saved.sheets.map(sheet),
      index: Number.isInteger(saved.index) && saved.index >= 0 && saved.index < pairs.length ? saved.index : 0,
      batch: !editing && saved.batch, text: saved.text, revision: saved.revision ?? '',
      bulkMarkdown: saved.bulkMarkdown ?? true,
    }
  } catch { /* Ignore a broken session record. */ }
}

export function adjacentIndex(index: number, step: number, length: number) {
  return (index + step + length) % length
}

export function parsePairs(input: string) {
  const pairs: Pair[] = []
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
