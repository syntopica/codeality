import type { PdfText } from '@/pdf/PdfText.js'

/**
 * Whether two runs, digits apart, say the same in the same spot of their pages,
 * set from the left, the right or the centre.
 */
export const isAtSamePlace = (a: PdfText, b: PdfText): boolean =>
  a.text.replace(/\d+/g, '0') === b.text.replace(/\d+/g, '0') &&
  Math.abs(a.baseline - b.baseline) <= 1 &&
  (Math.abs(a.left - b.left) <= 1 ||
    Math.abs(a.right - b.right) <= 1 ||
    Math.abs(a.left + a.right - b.left - b.right) <= 2)
