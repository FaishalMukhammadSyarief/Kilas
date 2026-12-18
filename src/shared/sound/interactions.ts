import { buttonPress } from './sound'

export function installSoundInteractions() {
  function activate(event: MouseEvent) {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest('button')
    if (button && !button.disabled && button.getAttribute('aria-disabled') !== 'true') buttonPress()
  }

  document.addEventListener('click', activate, true)
  return () => document.removeEventListener('click', activate, true)
}
