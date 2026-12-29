import { isOverlapping } from '@/pdf/isOverlapping.js'
import type { PdfPage } from '@/pdf/PdfPage.js'
import type { PdfProblem } from '@/pdf/PdfProblem.js'

export const overlapProblems = ({ texts }: PdfPage): PdfProblem[] =>
  texts.flatMap((first, index) =>
    texts
      .slice(index + 1)
      .filter((second) => isOverlapping(first, second))
      .map((second) => ({
        rule: 'pdf-text-overlap',
        message: `"${first.text}" and "${second.text}" are printed over each other`,
        subject: `${first.text} / ${second.text}`,
      })),
  )
