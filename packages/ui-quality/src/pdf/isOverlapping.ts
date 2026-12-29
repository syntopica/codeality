import type { PdfText } from '@/pdf/PdfText.js'

/**
 * Whether the glyphs of two runs cross. A string drawn twice in one place,
 * the usual fake bold, is not a collision.
 */
export const isOverlapping = (a: PdfText, b: PdfText): boolean => {
  if (a.text === b.text && Math.abs(a.left - b.left) < 1.5) return false
  const across = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  // From a little under the baseline to the height of a capital.
  const down =
    Math.min(a.baseline + a.size * 0.7, b.baseline + b.size * 0.7) -
    Math.max(a.baseline - a.size * 0.15, b.baseline - b.size * 0.15)
  return across > 1.5 && down > Math.min(a.size, b.size) * 0.3
}
