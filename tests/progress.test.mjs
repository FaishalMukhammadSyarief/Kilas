import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analyze, offset, recall, schedule } from '../src/features/progress/insights.ts'

const today = '2026-01-01'
function log(n, cardId, rating, deckId = 'a', mode = 'review', time = '10:00') {
  return { cardId, deckId, mode, rating, at: new Date(offset(today, n) + 'T' + time).getTime() }
}

test('first scheduled attempts determine recall, including Hard, across the rolling period boundary', () => {
  const logs = [
    log(-14, 'a', 'Again'), log(-13, 'a', 'Easy'), log(-7, 'a', 'Again'),
    log(-6, 'a', 'Hard'), log(-1, 'a', 'Again'), log(-1, 'a', 'Easy', 'a', 'review', '23:59'),
    log(0, 'a', 'Easy', 'a', 'review', '00:01'), log(0, 'b', 'Good', 'b'), log(0, 'c', 'Again', 'b', 'practice'),
    log(1, 'd', 'Good'),
  ]
  const result = analyze({ logs, history: [] }, today, 7, '')
  assert.equal(result.overall.reviews, 5)
  assert.deepEqual(result.overall.current, { Again: 1, Hard: 1, Good: 1, Easy: 1, total: 4 })
  assert.deepEqual(recall(result.overall), { percent: 75, change: 25 })
  assert.deepEqual(recall(result.decks.get('a')), { percent: 67, change: 17 })
  assert.equal(result.streak, 2)
  assert.deepEqual(result.activity.map(d => d.count), [1, 0, 0, 0, 0, 2, 2])
})

test('legacy activity is counted once, without inventing ratings or deck attribution', () => {
  const history = [{ day: offset(today, -1), count: 5 }, { day: offset(today, -2), count: 2 }]
  const records = { history, logs: [log(-1, 'q', 'Again')] }
  const all = analyze(records, today, 30, '')
  assert.equal(all.streak, 2)
  assert.equal(all.activity.at(-2).count, 5)
  assert.deepEqual(recall(all.overall), { percent: 0, change: null })
  const other = analyze(records, today, 365, 'b')
  assert.equal(other.activity.length, 365)
  assert.equal(other.streak, 0)
  assert.deepEqual(recall(other.overall), { percent: null, change: null })
})

test('targeted practice requires two distinct miss days within 30 days and a latest scheduled miss', () => {
  const logs = [
    log(-30, 'old', 'Again'), log(-29, 'keep', 'Again'), log(-2, 'recovered', 'Again'),
    log(-1, 'recovered', 'Again'), log(-1, 'repeat', 'Again'), log(-1, 'repeat', 'Again'),
    log(0, 'old', 'Again'), log(0, 'keep', 'Again'), log(0, 'recovered', 'Hard'),
    log(0, 'keep', 'Good', 'a', 'practice'),
  ]
  assert.deepEqual([...analyze({ logs, history: [] }, today, 7, 'a').revisit], ['keep'])
})

test('forecast counts each overdue or scheduled card once, preferring local FSRS time', () => {
  const cards = [
    { due: '2025-10-01', interval: 0 }, { due: today, interval: 6 },
    { due: today, interval: 7, fsrs: { due: new Date('2026-01-02T00:01').getTime() } },
    { due: '2026-01-30', interval: 29 }, { due: '2026-01-31', interval: 30 },
  ]
  const { upcoming, intervals } = schedule(cards, today)
  assert.deepEqual(intervals, [1, 1, 2, 1])
  assert.equal(upcoming.length, 30)
  assert.deepEqual(upcoming.filter(d => d.count).map(d => d.count), [2, 1, 1])
  assert.equal(upcoming.at(-1).day, '2026-01-30')
})
