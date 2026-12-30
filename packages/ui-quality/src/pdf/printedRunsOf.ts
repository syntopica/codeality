import { comparableText } from '@/pdf/comparableText.js'
import type { PaintedCharacters } from '@/pdf/PaintedCharacters.js'
import type { PdfTextItem } from '@/pdf/PdfTextItem.js'

/**
 * The runs of text that leave ink, dropping such as the OCR layer of a scan.
 * A run that cannot be found in the drawing list is kept.
 */
export const printedRunsOf = <Run extends Pick<PdfTextItem, 'str'>>(
  runs: Run[],
  { text, hidden }: PaintedCharacters,
): Run[] => {
  let cursor = 0
  return runs.filter(({ str }) => {
    const key = comparableText(str)
    const start = key ? text.indexOf(key, cursor) : -1
    if (start === -1) return true
    cursor = start + key.length
    return hidden.slice(start, cursor).includes(false)
  })
}
