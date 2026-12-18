import type { Cue } from './tones'

// Relative to the original audio. Keep short click attacks below card slides
// and leave the quiet flip untouched in either direction.
const trimDb: Record<Cue, number> = {
  flip: 0, back: 0, page: -6, shuffle: -8,
  press: -11, detent: -8,
  bookmark: -12, unmark: -8, save: -13, undo: -10,
  Again: -10, Hard: -11, Good: -13, Easy: -14,
  complete: -10,
}

export function cueGain(cue: Cue, volume: number) {
  return (volume / 100) * 10 ** (trimDb[cue] / 20)
}
