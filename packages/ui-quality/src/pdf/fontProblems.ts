import type { PdfPage } from '@/pdf/PdfPage.js'
import type { PdfProblem } from '@/pdf/PdfProblem.js'

export const fontProblems = ({ unembeddedFonts }: PdfPage): PdfProblem[] =>
  unembeddedFonts.map((font) => ({
    rule: 'pdf-font-not-embedded',
    message: `${font} is not embedded: another reader may draw it with other widths`,
    subject: font,
  }))
