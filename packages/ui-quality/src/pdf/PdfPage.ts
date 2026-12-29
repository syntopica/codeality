import type { PdfText } from '@/pdf/PdfText.js'

export type PdfPage = {
  number: number
  /** The visible box: left, bottom, right, top. */
  box: [number, number, number, number]
  texts: PdfText[]
  unembeddedFonts: string[]
}
