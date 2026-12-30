import { isAtSamePlace } from '@/pdf/isAtSamePlace.js'
import { PAGE_NUMBER_TEXT } from '@/pdf/PAGE_NUMBER_TEXT.js'
import type { PdfPage } from '@/pdf/PdfPage.js'
import type { PdfText } from '@/pdf/PdfText.js'

/**
 * Whether a run in the top or bottom margin is a running header or footer: one
 * that another page repeats. A document of one page repeats nothing, so there
 * only a page number is taken for one.
 */
export const isRunningText = (
  run: PdfText,
  page: PdfPage,
  pages: PdfPage[],
  margin: number,
): boolean => {
  const [, bottom, , top] = page.box
  const inMargin =
    Math.min(run.baseline - bottom, top - run.baseline - run.size * 0.7) <
    margin - 0.5
  if (!inMargin) return false
  if (pages.length === 1) return PAGE_NUMBER_TEXT.test(run.text)
  return pages.some(
    (other) =>
      other !== page && other.texts.some((twin) => isAtSamePlace(run, twin)),
  )
}
