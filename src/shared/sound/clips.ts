// Only physical card movements have audio. Each file has the same mastered peak.
export const clips = {
  flip:     { ms: 310,  db: -28, group: 'Cards' },
  page:     { ms: 260,  db: -30, group: 'Cards' },
  shuffle:  { ms: 660,  db: -28, group: 'Cards' },
  horizon:  { ms: 730,  db: -24, group: 'Session' },
  imprint:  { ms: 830,  db: -24, group: 'Session' },
  complete: { ms: 1080, db: -24, group: 'Session' },
} as const

export type Cue = keyof typeof clips
export const cues = Object.keys(clips) as Cue[]

export function clipUrl(cue: Cue) {
  return new URL(`./audio/${cue}.wav`, import.meta.url)
}

export function cueGain(cue: Cue, volume: number) {
  return volume / 100 * 10 ** (clips[cue].db / 20)
}
