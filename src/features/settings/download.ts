import { dayKey } from '../../engine/review'

export function downloadJson(data: unknown, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
  link.download = name + '-' + dayKey() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
