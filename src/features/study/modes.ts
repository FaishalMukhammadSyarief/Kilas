import type { Mode } from '../../data/model'

export const modes = [
  { id: 'free', title: 'Free Review', copy: 'Browse at your own pace. Flip, shuffle or switch sides.' },
  { id: 'practice', title: 'Mastery Mode', copy: 'Repeat the cards you missed until you remember them.' },
  { id: 'review', title: 'Spaced Repetition', copy: 'Review due cards. FSRS schedules your next recall.' },
] as const

export function modeName(mode: Mode) {
  return modes.find(m => m.id === mode)?.title ?? 'Mastery Mode'
}
