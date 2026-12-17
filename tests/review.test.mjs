import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, dayKey, intervalDays, ratings } from '../src/engine/review.ts'

test('a new card has a predictable first interval for each rating', () => {
  assert.deepEqual(ratings.map(r => intervalDays(0, r)), [0, 1, 3, 7])
})

test('repeat and hard reset the interval while good and easy extend it', () => {
  assert.deepEqual(ratings.map(r => intervalDays(9, r)), [0, 1, 18, 27])
  assert.equal(intervalDays(250, 'Easy'), 365)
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
