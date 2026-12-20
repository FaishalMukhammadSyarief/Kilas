import { colors, goals, icons, type Preferences } from './model.ts'

export function check(value: unknown, message = 'Invalid data.'): asserts value {
  if (!value) throw new Error(message)
}

export function checkCount(value: number) {
  check(Number.isSafeInteger(value) && value >= 0)
}

export function identifier(id: string) {
  check(typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id))
}

export function validText(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}

export function validDay(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}

export function nameKey(name: string) {
  return name.trim().normalize('NFC').toLowerCase()
}

export function availableName(name: string, taken: Set<string>) {
  let result = name.trim()
  for (let i = 2; taken.has(nameKey(result)); i++) {
    const suffix = ' (' + i + ')'
    result = name.slice(0, 60 - suffix.length).trimEnd() + suffix
  }
  taken.add(nameKey(result))
  return result
}

export function validateFolder(folder: { name: string; color: string }) {
  check(validText(folder.name, 60) && colors.some(c => c === folder.color))
}

export function validateDeck(deck: { name: string; art: string; folder: string }) {
  check(validText(deck.name, 60) && icons.some(icon => icon === deck.art) && typeof deck.folder === 'string')
}

export function validatePair(pair: { front: string; back: string; markdown?: boolean }) {
  check(pair.markdown === undefined || typeof pair.markdown === 'boolean')
  check(validText(pair.front, 4000) && validText(pair.back, 4000))
}

export function validatePreferences(p: Preferences) {
  check(p.id === 'settings' && goals.some(goal => goal === p.goal) &&
    (p.transition === undefined || p.transition === 'horizon' || p.transition === 'imprint') &&
    ['vertical', 'horizontal'].includes(p.direction) && ['light', 'dark', 'system'].includes(p.theme))
}

export function current<T extends { revision: string }>(record: T | undefined, expected: T): T {
  check(record && record.revision && record.revision === expected.revision, 'Record changed or no longer exists.')
  return record
}
