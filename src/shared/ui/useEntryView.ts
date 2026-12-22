import { useLayoutEffect, useState } from 'react'

// Call from a view keyed by its history entry. Never put search terms in the URL.
export function useEntryView<T extends object>(entries: Map<string, T>, key: string, initial: T) {
  const [view, setView] = useState(() => entries.get(key) ?? initial)
  useLayoutEffect(() => {
    if (entries.size >= 60 && !entries.has(key)) entries.delete(entries.keys().next().value!)
    entries.set(key, view)
  }, [entries, key, view])
  function update(change: Partial<T>) {
    setView(previous => ({ ...previous, ...change }))
  }
  return [view, update] as const
}
