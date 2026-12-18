import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { studyClips } from '../src/shared/sound/clips.ts'
import { cueGain } from '../src/shared/sound/mix.ts'
import { synthesize } from '../src/shared/sound/tones.ts'

const cues = ['press', 'page', 'shuffle', 'detent', 'bookmark',
  'unmark', 'save', 'undo', 'Again', 'Hard', 'Good', 'Easy']

test('stereo cues start and end at silence, have headroom and survive mono playback', () => {
  for (const rate of [44100, 48000, 96000]) {
    for (const cue of cues) {
      const [left, right] = synthesize(cue, rate)
      assert.equal(left.length, right.length)
      assert.ok(left.length <= rate / 3, cue)
      assert.notDeepEqual(left, right)
      for (const channel of [left, right]) {
        assert.equal(Math.abs(channel[0]), 0, cue)
        assert.equal(Math.abs(channel.at(-1)), 0, cue)
        const peak = channel.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
        assert.ok(peak > .025 && peak < .8, cue + ' peak ' + peak)
      }
      const correlation = left.reduce((sum, value, i) => sum + value * right[i], 0)
      assert.ok(correlation > 0, cue)
    }
  }
})

test('everyday cues stay lighter than study feedback', () => {
  const rate = 48000
  function energy(cue) {
    return synthesize(cue, rate)[0].reduce((sum, value) => sum + value * value, 0)
  }
  assert.ok(energy('press') < energy('Again'))
  for (const cue of ['Again', 'Hard', 'Good', 'Easy']) {
    const [left] = synthesize(cue, rate)
    const tail = left.slice(rate * .05)
    assert.ok(tail.every(value => Math.abs(value) < .025), cue)
  }
})

test('clicks stay below slides and rating peaks stay within 2 dB across volume settings', () => {
  const peaks = new Map(cues.map(cue => [cue, Math.max(...synthesize(cue, 48000).map(channel =>
    channel.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)))]))
  for (const volume of [1, 40, 100]) {
    const level = cue => 20 * Math.log10(peaks.get(cue) * cueGain(cue, volume))
    assert.ok(level('press') < level('page'))
    const ratings = ['Again', 'Hard', 'Good', 'Easy'].map(level)
    assert.ok(Math.max(...ratings) - Math.min(...ratings) < 2)
    for (const cue of [...cues, 'flip', 'back', 'complete']) {
      assert.ok(Math.abs(cueGain(cue, volume) - cueGain(cue, 100) * volume / 100) < 1e-8)
    }
    assert.equal(cueGain('flip', volume), cueGain('back', volume))
  }
})

test('local study clips keep their duration and balanced playback peaks', () => {
  const peaks = {}
  for (const [cue, url] of Object.entries(studyClips)) {
    const wav = readFileSync(url)
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
    assert.equal(wav.readUInt16LE(20), 1)
    assert.equal(wav.readUInt16LE(34), 16)
    const duration = wav.readUInt32LE(40) / wav.readUInt32LE(28)
    assert.ok(Math.abs(duration - (cue === 'flip' ? .356 : 3.24)) < .001)
    let peak = 0
    for (let i = 44; i < wav.length; i += 2) peak = Math.max(peak, Math.abs(wav.readInt16LE(i)))
    peaks[cue] = peak / 32768 * cueGain(cue, 100)
  }
  assert.ok(peaks.flip > .02 && peaks.flip < .06)
  assert.ok(peaks.complete > peaks.flip && peaks.complete < 1.6 * peaks.flip)
})
