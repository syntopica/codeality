import type { PdfPage } from '@/pdf/PdfPage.js'
import type { PdfProblem } from '@/pdf/PdfProblem.js'

/** Text cut by the page edge, or else closer to it than the margin. */
export const marginProblems = (
  { box: [left, bottom, right, top], texts }: PdfPage,
  margin: number,
): PdfProblem[] =>
  texts.flatMap((run) => {
    // The least room left on any side; negative when the text leaves the page.
    const room = Math.min(
      run.left - left,
      right - run.right,
      run.baseline - bottom,
      top - run.baseline - run.size * 0.7,
    )
    if (room >= margin - 0.5) return []
    return [
      room < -0.5
        ? {
            rule: 'pdf-text-off-page',
            message: `"${run.text}" runs off the page`,
            subject: run.text,
          }
        : {
            rule: 'pdf-text-margin',
            message: `"${run.text}" is inside the ${String(margin)}pt margin`,
            subject: run.text,
          },
    ]
  })
