import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, dayKey, ratings } from '../src/engine/review.ts'

import { fsrs, createEmptyCard, Rating } from 'ts-fsrs'
import { dueNow, hint, schedule } from '../src/engine/schedule.ts'

test('hints and exact due times match the default FSRS scheduler', () => {
  const now = new Date(2026, 6, 16, 23, 56)
  assert.deepEqual(ratings.map(r => hint(undefined, r, now)), ['1 min', '6 min', '10 min', '8 days'])
  const expected = fsrs().repeat(createEmptyCard(now), now)
  for (const rating of ratings) {
    const result = schedule(undefined, rating, now)
    const due = expected[Rating[rating]].card.due
    assert.equal(result.fsrs.due, due.getTime())
    assert.equal(dueNow(result, result.due, due.getTime() - 1), false)
    assert.equal(dueNow(result, result.due, due.getTime()), true)
  }
})

test('a serialized schedule continues the same learning steps as a live FSRS card', () => {
  const now = new Date(2026, 6, 16, 9)
  const first = fsrs().next(createEmptyCard(now), now, Rating.Good).card
  const saved = JSON.parse(JSON.stringify(schedule(undefined, 'Good', now)))
  const later = new Date(first.due)
  const second = schedule(saved.fsrs, 'Good', later)
  assert.equal(second.fsrs.reps, 2)
  assert.equal(second.fsrs.due, fsrs().next(first, later, Rating.Good).card.due.getTime())
  assert.equal(saved.fsrs.reps, 1)
})

test('a repeated card waits behind other questions and stays available when alone', () => {
  const queue = ['A', 'B', 'C']
  assert.deepEqual(advance(queue, 'Again'), ['B', 'C', 'A'])
  assert.deepEqual(advance(queue, 'Good'), ['B', 'C'])
  assert.deepEqual(advance(['A'], 'Again'), ['A'])
  assert.deepEqual(advance(['A'], 'Hard'), [])
  assert.deepEqual(queue, ['A', 'B', 'C'])
})

test('local review dates cross midnight, month and year boundaries', () => {
  assert.equal(dayKey(1, new Date(2026, 11, 31, 23, 59)), '2027-01-01')
  assert.equal(dayKey(-1, new Date(2024, 2, 1, 0, 1)), '2024-02-29')
  assert.equal(dayKey(1, new Date(2026, 2, 8, 0, 1)), '2026-03-09')
})
