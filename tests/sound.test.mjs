import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { clipUrl, clips, cues, cueGain } from '../src/shared/sound/clips.ts'

function samples(cue) {
  const wav = readFileSync(clipUrl(cue))
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
  assert.equal(wav.readUInt16LE(20), 1)
  assert.equal(wav.readUInt16LE(22), 2)
  assert.equal(wav.readUInt32LE(24), 48000)
  assert.equal(wav.readUInt16LE(34), 16)
  assert.equal(wav.toString('ascii', 36, 40), 'data')
  assert.equal(wav.length - 44, clips[cue].ms * 48 * 4)
  return new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2)
}

test('every local cue has clean endpoints, mono compatibility and headroom', () => {
  for (const cue of cues) {
    const x = samples(cue)
    let peak = 0, power = 0, mono = 0
    for (let i = 0; i < x.length; i += 2) {
      peak = Math.max(peak, Math.abs(x[i]), Math.abs(x[i + 1]))
      power += x[i] ** 2 + x[i + 1] ** 2
      mono += (x[i] + x[i + 1]) ** 2 / 2
    }
    assert.ok(peak > 20000 && peak < 26000, cue)
    assert.ok(mono > .65 * power, cue)
    assert.ok(!x[0] && !x[1] && !x.at(-1) && !x.at(-2), cue)
    assert.ok(peak / 32768 * cueGain(cue, 100) < .08, cue)
    assert.ok(Math.abs(cueGain(cue, 40) - .4 * cueGain(cue, 100)) < 1e-8)
  }
})

test('card movement stays soft and the high band remains below 5% of energy', () => {
  for (const cue of ['flip', 'page', 'shuffle']) {
    const x = samples(cue)
    let energy = 0, difference = 0
    for (let i = 0; i < x.length; i++) {
      energy += x[i] ** 2
      difference += (x[i] - 2 * (x[i - 2] ?? 0) + (x[i - 4] ?? 0)) ** 2
    }
    // Per-channel second difference has power gain (2 sin(pi f/Fs))^4,
    // monotone to Nyquist. Dividing by the gain at 6 kHz bounds the band above.
    const bound = difference / (2 * Math.sin(Math.PI / 8)) ** 4
    assert.ok(bound < .05 * energy, cue)
    const gain = cueGain(cue, 40) / 32768
    assert.ok(gain * 24000 < .018, cue)
    // Check the loudest 20 ms, even when the sample peak is low.
    const window = 20 * 48 * 2
    let power = 0, loudest = 0
    for (let i = 0; i < x.length; i++) {
      power += x[i] ** 2 - (x[i - window] ?? 0) ** 2
      loudest = Math.max(loudest, power)
    }
    assert.ok(20 * Math.log10(gain * Math.sqrt(loudest / window)) < -46, cue)
  }
})

test('the sound catalogue is limited to cards and session boundaries', () => {
  assert.deepEqual([...cues].sort(), ['complete', 'flip', 'horizon', 'imprint', 'page', 'shuffle'])
})

test('the strongest movement aligns with the corresponding card animation', () => {
  const accents = { flip: 210, page: 100, shuffle: 550, horizon: 390, imprint: 340, complete: 870 }
  for (const cue of cues) {
    const x = samples(cue)
    let peak = 0, at = 0
    for (let i = 0; i < x.length; i += 960) {
      const power = x.subarray(i, i + 960).reduce((sum, s) => sum + s * s, 0)
      if (power > peak) { peak = power; at = i / 96 + 5 }
    }
    assert.ok(Math.abs(at - accents[cue]) <= 40, cue + ' at ' + at)
  }
})
