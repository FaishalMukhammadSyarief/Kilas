import { Bookmark, BookOpen, CalendarClock, Clock3, Layers, Target, Zap } from 'lucide-react'
import type { Mode } from '../../data/model'

export const modeIcons = { free: BookOpen, practice: Target, review: CalendarClock }

export const choices = [
  { id: 'all', label: 'All cards', icon: Layers },
  { id: 'bookmarked', label: 'Bookmarked', icon: Bookmark },
  { id: 'difficult', label: 'Difficult', icon: Zap },
  { id: 'due', label: 'Due now', icon: Clock3 },
] as const

export const modes = [
  { id: 'free', title: 'Free Review', copy: 'Browse both sides without ratings. Progress isn’t saved.' },
  { id: 'practice', title: 'Mastery Mode', copy: 'Repeat the cards you miss until you remember them all.' },
  { id: 'review', title: 'Spaced Repetition', copy: 'Rate each due card to schedule your next review.' },
] as const

export function modeName(mode: Mode) {
  return modes.find(m => m.id === mode)?.title ?? 'Mastery Mode'
}
