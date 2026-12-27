import { stopSound, warmSounds } from './sound'

// Warm the local samples once on a real gesture. The action itself chooses the sound.
export function installSoundInteractions() {
  function warm() {
    if (warmSounds()) detach()
  }
  function detach() {
    document.removeEventListener('pointerdown', warm, true)
    document.removeEventListener('keydown', warm, true)
    document.removeEventListener('click', warm, true)
  }
  function visibility() {
    if (document.hidden) stopSound()
  }
  document.addEventListener('pointerdown', warm, true)
  document.addEventListener('keydown', warm, true)
  document.addEventListener('click', warm, true)
  document.addEventListener('visibilitychange', visibility)
  return () => {
    detach()
    document.removeEventListener('visibilitychange', visibility)
  }
}
