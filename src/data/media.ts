import { check } from './validate.ts'

export type Images = Record<string, string>
export type CardMedia = { id: string; images: Images }
export const imageBudget = 3_000_000
export const imageKey = /^image-[1-9]\d{0,7}$/

// Only raster files produced by the editor can become an image source. No remote URLs or SVG.
export function safeImage(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > imageBudget) return false
  const prefix = /^data:image\/(webp|png);base64,/.exec(value)
  if (!prefix) return false
  try {
    const bytes = atob(value.slice(prefix[0].length))
    if (prefix[1] === 'png') return bytes.startsWith('\x89PNG\r\n\x1a\n') && bytes.slice(12, 16) === 'IHDR'
    return bytes.length > 20 && bytes.startsWith('RIFF') && bytes.slice(8, 15) === 'WEBPVP8'
  } catch {
    return false
  }
}

export function usedImages(front: string, back: string, images: Images) {
  const keys = new Set((front + '\n' + back).match(/\bimage-\d+\b/g))
  return Object.fromEntries(Object.entries(images).filter(([key]) => keys.has(key)))
}

export function validateImages(card: { front: string; back: string; markdown?: boolean }, images: Images) {
  check(images && typeof images === 'object' && !Array.isArray(images))
  const used = usedImages(card.front, card.back, images)
  let size = 0
  for (const [key, value] of Object.entries(images)) {
    check(card.markdown === true && imageKey.test(key) && Object.hasOwn(used, key) && safeImage(value))
    size += value.length
    check(size <= imageBudget)
  }
}
