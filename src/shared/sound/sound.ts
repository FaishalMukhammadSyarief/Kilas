import { useSyncExternalStore } from 'react'
import { studyClips } from './clips'
import { cueGain } from './mix'
import { synthesize, type Cue } from './tones'

const key = 'kilas.sound'
const defaults = { enabled: true, volume: 40 }
function read() {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (typeof value?.enabled === 'boolean' && Number.isInteger(value.volume) && value.volume >= 1 && value.volume <= 100) {
      return { enabled: value.enabled as boolean, volume: value.volume as number }
    }
  } catch { /* Storage is optional. */ }
  return defaults
}

let settings = read()
let context: AudioContext | undefined
let current: { output: GainNode; cue: Cue } | undefined
let playId = 0
let pendingPress: number | undefined
const buffers = new Map<Cue, AudioBuffer>()
const listeners = new Set<() => void>()

function fadeOut() {
  if (!current) return
  const { output } = current
  output.gain.setTargetAtTime(0, output.context.currentTime, .003)
  current = undefined
}

function apply(next: typeof settings) {
  settings = next
  if (!next.enabled) {
    playId++
    fadeOut()
  } else if (current) {
    const { output, cue } = current
    output.gain.setTargetAtTime(cueGain(cue, next.volume), output.context.currentTime, .01)
  }
  listeners.forEach(listener => listener())
}

function sync(event: StorageEvent) {
  if (event.key === key || event.key === null) apply(read())
}

// Keep mute in sync even on routes where the settings controls are unmounted.
window.addEventListener('storage', sync)
if (import.meta.hot) import.meta.hot.dispose(() => {
  window.removeEventListener('storage', sync)
  void context?.close()
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSoundSettings() {
  return useSyncExternalStore(subscribe, () => settings)
}

export function setSoundSettings(changes: Partial<typeof settings>) {
  apply({ ...settings, ...changes })
  try { localStorage.setItem(key, JSON.stringify(settings)) } catch { /* Keep changes in memory. */ }
  if (changes.enabled) playSound('save')
}

// Unlock on the gesture, then let the caller confirm a successful write before playback.
export function prepareSound() {
  clearTimeout(pendingPress)
  if (!settings.enabled || document.hidden || typeof AudioContext === 'undefined') return
  try {
    if (!context || context.state === 'closed') {
      context = new AudioContext({ latencyHint: 'interactive' })
      buffers.clear()
    }
    if (context.state !== 'running') void context.resume().catch(() => {})
    return play
  } catch { /* Audio is optional on restricted devices. */ }
}

async function play(cue: Cue) {
  const audio = context
  if (!audio || !settings.enabled || document.hidden) return
  const id = ++playId
  const key = cue === 'back' ? 'flip' : cue
  try {
    let buffer = buffers.get(key)
    if (!buffer) {
      if (key === 'flip' || key === 'complete') {
        const response = await fetch(studyClips[key])
        if (!response.ok) return
        buffer = await audio.decodeAudioData(await response.arrayBuffer())
        // Ignore a slow first decode if the user muted or moved on.
        if (audio !== context) return
        buffers.set(key, buffer)
        if (id !== playId || !settings.enabled || document.hidden) return
      } else {
        const [left, right] = synthesize(key, audio.sampleRate)
        buffer = audio.createBuffer(2, left.length, audio.sampleRate)
        buffer.copyToChannel(left, 0)
        buffer.copyToChannel(right, 1)
        buffers.set(key, buffer)
      }
    }
    fadeOut()
    const source = audio.createBufferSource()
    source.buffer = buffer
    if (key !== 'complete' && key !== 'flip') source.playbackRate.value = .976 + Math.random() * .048
    const output = audio.createGain()
    output.gain.value = cueGain(cue, settings.volume)
    source.connect(output).connect(audio.destination)
    current = { output, cue }
    source.onended = () => {
      output.disconnect()
      if (current?.output === output) current = undefined
    }
    source.start()
  } catch { /* Never turn a successful interaction into a failed one. */ }
}

export function playSound(cue: Cue) {
  prepareSound()?.(cue)
}

// A button with its own cue claims the interaction via prepareSound, including form submits.
export function buttonPress() {
  const sound = prepareSound()
  if (sound) pendingPress = window.setTimeout(() => sound('press'), 0)
}
