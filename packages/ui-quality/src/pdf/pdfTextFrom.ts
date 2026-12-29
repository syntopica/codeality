import type { PdfText } from '@/pdf/PdfText.js'
import type { PdfTextItem } from '@/pdf/PdfTextItem.js'

/**
 * The box of one item of a page's text content; null for blank and rotated
 * text. shortcut: rotated text is not measured, add it when a stamp needs it.
 */
export const pdfTextFrom = (item: PdfTextItem): PdfText | null => {
  const [scale = 0, skewY = 0, skewX = 0, , left = 0, baseline = 0] =
    item.transform
  if (!item.str.trim() || scale <= 0 || skewY !== 0 || skewX !== 0) return null
  return {
    text: item.str,
    left,
    right: left + item.width,
    baseline,
    size: item.height,
  }
}
