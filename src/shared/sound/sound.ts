import { useSyncExternalStore } from 'react'
import { clips, clipUrl, cueGain, cues, type Cue } from './clips'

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
let current: { output: GainNode; source: AudioBufferSourceNode; cue: Cue } | undefined
let playId = 0
const buffers = new Map<Cue, Promise<AudioBuffer | undefined>>()
const listeners = new Set<() => void>()

function fadeOut() {
  if (!current) return
  const { output, source } = current
  const now = output.context.currentTime
  output.gain.cancelScheduledValues(now)
  output.gain.setTargetAtTime(0, now, .003)
  source.stop(now + .018)
  current = undefined
}

export function stopSound() {
  playId++
  fadeOut()
}

function apply(next: typeof settings) {
  settings = next
  if (!next.enabled) stopSound()
  else if (current) {
    const { output, cue } = current
    output.gain.setTargetAtTime(cueGain(cue, next.volume), output.context.currentTime, .01)
  }
  listeners.forEach(listener => listener())
}

function sync(event: StorageEvent) {
  if (event.key === key || event.key === null) apply(read())
}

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
}

function load(audio: AudioContext, cue: Cue) {
  const cached = buffers.get(cue)
  if (cached) return cached
  const loading = fetch(clipUrl(cue)).then(async response => {
    if (!response.ok) throw new Error('Missing sound')
    return audio.decodeAudioData(await response.arrayBuffer())
  }).catch(() => {
    if (context === audio) buffers.delete(cue)
    return undefined
  })
  buffers.set(cue, loading)
  return loading
}

function unlock() {
  if (!settings.enabled || document.hidden || typeof AudioContext === 'undefined') return
  try {
    if (!context || context.state === 'closed') {
      context = new AudioContext({ latencyHint: 'interactive' })
      buffers.clear()
    }
    if (context.state !== 'running') void context.resume().catch(() => {})
    return context
  } catch { /* A restricted device can still study. */ }
}

export function warmSounds() {
  const audio = unlock()
  if (audio) for (const cue of cues) void load(audio, cue)
  return !!audio
}

async function play(audio: AudioContext, cue: Cue, preview = false) {
  const at = performance.now()
  const id = ++playId
  try {
    const buffer = await load(audio, cue)
    if (!buffer || audio !== context || id !== playId || !settings.enabled || document.hidden || audio.state !== 'running') return
    // Skip the elapsed portion on a cold decode. Never replay a missed gesture.
    const elapsed = preview ? 0 : (performance.now() - at) / 1000
    if (elapsed >= Math.min(.15, buffer.duration / 2)) return
    fadeOut()
    const source = audio.createBufferSource()
    source.buffer = buffer
    if (clips[cue].group === 'Cards') source.playbackRate.value = .985 + Math.random() * .03
    const output = audio.createGain()
    const start = audio.currentTime + .003
    const gain = cueGain(cue, settings.volume)
    output.gain.value = 0
    output.gain.setValueAtTime(0, start)
    output.gain.linearRampToValueAtTime(gain, start + .003)
    source.connect(output).connect(audio.destination)
    current = { output, source, cue }
    source.onended = () => {
      output.disconnect()
      if (current?.source === source) current = undefined
    }
    source.start(start, elapsed > .008 ? elapsed : 0)
  } catch { /* Never turn a successful interaction into a failed one. */ }
}

export function playSound(cue: Cue, preview = false) {
  const audio = unlock()
  if (audio) void play(audio, cue, preview)
}

// Ignore a late transition if the user has already moved on or muted the player.
export function prepareLaunch() {
  const audio = unlock()
  const id = playId
  return (cue: 'horizon' | 'imprint') => {
    if (audio && id === playId) void play(audio, cue)
  }
}
