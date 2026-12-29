/** A run of text on a page, in points from the lower left corner. */
export type PdfText = {
  text: string
  left: number
  right: number
  baseline: number
  size: number
}
