import { isOverlapping } from '@/pdf/isOverlapping.js'
import type { PdfPage } from '@/pdf/PdfPage.js'
import type { PdfProblem } from '@/pdf/PdfProblem.js'
import { quotedTextOf } from '@/pdf/quotedTextOf.js'

export const overlapProblems = ({ texts }: PdfPage): PdfProblem[] =>
  texts.flatMap((first, index) =>
    texts
      .slice(index + 1)
      .filter((second) => isOverlapping(first, second))
      .map((second) => ({
        rule: 'pdf-text-overlap',
        message: `"${quotedTextOf(first.text)}" and "${quotedTextOf(second.text)}" are printed over each other`,
        subject: `${quotedTextOf(first.text)} / ${quotedTextOf(second.text)}`,
      })),
  )
