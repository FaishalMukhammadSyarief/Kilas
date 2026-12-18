// Seconds. The long buffers include the decay of the material after contact.
const lengths = {
  press: .032, detent: .04,
  page: .092, shuffle: .208,
  bookmark: .084, unmark: .062, save: .116, undo: .104,
  Again: .082, Hard: .088, Good: .103, Easy: .112,
}
export type Cue = keyof typeof lengths | 'flip' | 'back' | 'complete'

export function synthesize(cue: keyof typeof lengths, rate: number) {
  const size = Math.ceil(rate * lengths[cue])
  const dry = new Float32Array(size)
  let seed = 127

  // A short impulse excites several unrelated resonances. Higher modes die out first.
  function mode(at: number, hz: number, decay: number, level: number, attack = .00035) {
    const start = Math.round(at * rate)
    const end = Math.min(size, start + Math.ceil(7 * decay * rate))
    for (let i = start; i < end; i++) {
      const t = (i - start) / rate
      const envelope = Math.min(1, t / attack) * Math.exp(-t / decay)
      dry[i] += level * envelope * Math.sin(2 * Math.PI * hz * t)
    }
  }

  // Sweep filtered friction from a crisp edge to the softer face of the card.
  function brush(at: number, duration: number, level: number, cutoff = 3800) {
    const start = Math.round(at * rate)
    const count = Math.round(duration * rate)
    const slow = 1 - Math.exp(-2 * Math.PI * 480 / rate)
    let low = 0
    let band = 0
    for (let i = 0; i < count && start + i < size; i++) {
      const u = i / count
      seed = Math.imul(1664525, seed) + 1013904223 | 0
      band += (1 - Math.exp(-2 * Math.PI * cutoff * (1 - .68 * u) / rate)) * (seed / 2147483648 - band)
      low += slow * (band - low)
      const envelope = Math.sin(Math.PI * u) * (1 - u) ** 2
      dry[start + i] += level * envelope * (band - low) * Math.sqrt(rate / 48000)
    }
  }

  function edge(at: number, level: number) {
    mode(at, 1870, .0013, level)
    mode(at, 2630, .00086, level * .7)
    mode(at + .0004, 1120, .0027, level * .44)
    brush(at, .006, level * 1.7, 6500)
  }

  function contact(at: number, weight: number, clarity: number, decay = .011) {
    edge(at, clarity)
    mode(at + .0006, 213, decay, weight, .001)
    mode(at + .0008, 481, decay * .53, weight * .61)
    mode(at + .0011, 927, decay * .24, weight * .42)
  }

  function slide(at: number, level: number) {
    edge(at, .075 * level)
    brush(at, .039, .6 * level)
    brush(at + .009, .069, .42 * level, 2400)
    mode(at + .004, 184, .009, .105 * level, .002)
  }

  switch (cue) {
    case 'press': edge(0, .149); mode(.0006, 2190, .0018, .088); mode(.0008, 416, .0036, .062); break
    case 'detent': contact(0, .083, .114, .004); break
    case 'page': slide(0, .86); break
    case 'shuffle': slide(0, .82); slide(.044, .63); slide(.113, .76); break
    case 'bookmark': contact(0, .155, .16); edge(.012, .074); break
    case 'unmark': contact(0, .104, .09, .008); break
    case 'save': contact(0, .176, .127, .016); break
    case 'undo': brush(0, .044, .38); contact(.019, .114, .094); break
    // Change damping and edge definition across ratings, keeping the same material.
    case 'Again': contact(0, .15, .045, .008); brush(0, .057, .32, 1900); break
    case 'Hard': contact(0, .166, .08, .009); break
    case 'Good': contact(0, .19, .123, .014); break
    case 'Easy': contact(0, .185, .156, .016); brush(.004, .067, .26); break
  }

  // Keep the attack centered. Quiet, asymmetric early reflections add width in headphones.
  function channel(first: number, second: number) {
    const output = new Float32Array(size)
    const a = Math.round(first * rate)
    const b = Math.round(second * rate)
    for (let i = 0; i < size; i++) {
      const reflection = (i >= a ? dry[i - a] * .119 : 0) - (i >= b ? dry[i - b] * .077 : 0)
      output[i] = (dry[i] + reflection) * Math.min(1, (size - 1 - i) / (.006 * rate))
    }
    return output
  }
  return [channel(.0037, .0098), channel(.0053, .0121)] as const
}
