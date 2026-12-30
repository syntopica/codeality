import { driftedFrom } from '@/pdf/driftedFrom.js'
import type { PdfPage } from '@/pdf/PdfPage.js'
import type { PdfProblem } from '@/pdf/PdfProblem.js'
import { quotedTextOf } from '@/pdf/quotedTextOf.js'

export const leftDriftProblems = ({ texts }: PdfPage): PdfProblem[] =>
  texts.flatMap((run) => {
    const column = driftedFrom(run, texts)
    if (column === null) return []
    return [
      {
        rule: 'pdf-left-drift',
        message: `"${quotedTextOf(run.text)}" starts ${Math.abs(run.left - column).toFixed(1)}pt off the column that others on the page share`,
        subject: quotedTextOf(run.text),
      },
    ]
  })
