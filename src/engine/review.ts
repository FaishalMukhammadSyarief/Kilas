export const ratings = ['Again', 'Hard', 'Good', 'Easy'] as const
export type Rating = typeof ratings[number]

// Calendar dates follow local midnight, even across daylight saving changes.
export function dayKey(offset = 0, from = new Date()) {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset, 12)
  const pad = (n: number) => String(n).padStart(2, '0')
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}

export function shuffle(ids: string[]) {
  const result = [...ids]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = result[i]
    result[i] = result[j]
    result[j] = swap
  }
  return result
}

export function advance(queue: string[], rating: Rating) {
  const [current, ...remaining] = queue
  if (rating === 'Again') remaining.push(current)
  return remaining
}
