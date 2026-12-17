export const ratings = ['Again', 'Hard', 'Good', 'Easy'] as const
export type Rating = typeof ratings[number]

// Calendar dates follow local midnight, even across daylight saving changes.
export function dayKey(offset = 0, from = new Date()) {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset, 12)
  const pad = (n: number) => String(n).padStart(2, '0')
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}

export function intervalDays(previous: number, rating: Rating) {
  switch (rating) {
    case 'Again': return 0
    case 'Hard': return 1
    case 'Good': return Math.min(365, Math.max(3, previous * 2))
    case 'Easy': return Math.min(365, Math.max(7, previous * 3))
  }
}

export function advance(queue: string[], rating: Rating) {
  const [current, ...remaining] = queue
  if (rating === 'Again') remaining.push(current)
  return remaining
}
