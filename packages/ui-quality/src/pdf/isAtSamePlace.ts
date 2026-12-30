import { PAGE_NUMBER_TEXT } from '@/pdf/PAGE_NUMBER_TEXT.js'
import type { PdfText } from '@/pdf/PdfText.js'

/**
 * Whether two runs say the same in the same spot of their pages, set from the
 * left, the right or the centre. Digits may differ only beside words or in a
 * page number: two amounts of one table column are not a running footer.
 */
export const isAtSamePlace = (a: PdfText, b: PdfText): boolean =>
  (a.text === b.text ||
    ((/\p{L}/u.test(a.text) || PAGE_NUMBER_TEXT.test(a.text)) &&
      a.text.replace(/\d+/g, '0') === b.text.replace(/\d+/g, '0'))) &&
  Math.abs(a.baseline - b.baseline) <= 1 &&
  (Math.abs(a.left - b.left) <= 1 ||
    Math.abs(a.right - b.right) <= 1 ||
    Math.abs(a.left + a.right - b.left - b.right) <= 2)
