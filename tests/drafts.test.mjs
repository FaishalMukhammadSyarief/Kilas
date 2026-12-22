import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adjacentIndex, invert, recoverDraft, sheet, toPair } from '../src/features/decks/drafts.ts'

test('the current draft set owns its numbering, cursor and media before a single save', () => {
  const drafts = ['One', 'Two', 'Three'].map(front => sheet({
    front, back: '![picture](image-1)', markdown: true, images: { 'image-1': front, 'image-2': 'unused' },
  }))
  const saved = JSON.stringify({ sheets: drafts.map(toPair), index: 2, text: '', batch: false, revision: 'origin' })
  const restored = recoverDraft(saved, false)
  assert.equal(restored.index, 2)
  assert.equal(restored.revision, 'origin')
  assert.deepEqual(restored.sheets.map(({ front }) => front), ['One', 'Two', 'Three'])
  assert.deepEqual(restored.sheets.map(({ images }) => images), drafts.map(d => ({ 'image-1': d.front })))
  assert.equal(adjacentIndex(2, 1, restored.sheets.length), 0)
  assert.equal(adjacentIndex(0, -1, restored.sheets.length), 2)
  assert.equal(recoverDraft(saved, true), undefined)
})

test('a single legacy draft restores without interpreting plain text as markup', () => {
  const draft = recoverDraft(JSON.stringify({ front: '**Q**', back: 'A', text: '', batch: false }), false)
  assert.equal(draft.index, 0)
  assert.equal(draft.sheets.length, 1)
  assert.equal(draft.sheets[0].front, String.raw`\*\*Q\*\*`)
  assert.equal(recoverDraft('null', false), undefined)
  assert.equal(recoverDraft('{"sheets":[],"batch":false,"text":""}', false), undefined)
})

test('inversion swaps both editor states, preserves identity, and is reversible', () => {
  const original = { ...sheet({ front: 'Q', back: 'A' }), question: {}, answer: {} }
  const inverted = invert(original)
  assert.equal(inverted.id, original.id)
  assert.equal(inverted.front, original.back)
  assert.equal(inverted.back, original.front)
  assert.equal(inverted.answer, original.question)
  assert.equal(inverted.question, original.answer)
  assert.deepEqual(toPair(invert(inverted)), toPair(original))
})
