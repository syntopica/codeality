import { isRunningText } from '@/pdf/isRunningText.js'
import type { PdfPage } from '@/pdf/PdfPage.js'
import type { PdfProblem } from '@/pdf/PdfProblem.js'
import { quotedTextOf } from '@/pdf/quotedTextOf.js'

/**
 * Text cut by the page edge, or else closer to it than the margin, running
 * headers and footers apart.
 */
export const marginProblems = (
  page: PdfPage,
  margin: number,
  pages: PdfPage[],
): PdfProblem[] => {
  const [left, bottom, right, top] = page.box
  return page.texts.flatMap((run) => {
    // The least room left on any side; negative when the text leaves the page.
    const room = Math.min(
      run.left - left,
      right - run.right,
      run.baseline - bottom,
      top - run.baseline - run.size * 0.7,
    )
    if (room >= margin - 0.5) return []
    if (room >= -0.5 && isRunningText(run, page, pages, margin)) return []
    const text = quotedTextOf(run.text)
    return [
      room < -0.5
        ? {
            rule: 'pdf-text-off-page',
            message: `"${text}" runs off the page`,
            subject: text,
          }
        : {
            rule: 'pdf-text-margin',
            message: `"${text}" is inside the ${String(margin)}pt margin`,
            subject: text,
          },
    ]
  })
}
