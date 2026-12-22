import type { Session } from '../../data/model'

export function sessionProgress(session?: Session) {
  const queued = session?.queue.length ?? 0
  const free = session?.mode === 'free' && queued > 0
  const done = free ? session.seen?.length ?? 0 : session?.done ?? 0
  const total = free ? queued : done + queued
  return { done, total, remaining: total - done }
}

export function estimate(cards: number) {
  return 'About ' + Math.ceil(cards / 2) + ' min'
}
