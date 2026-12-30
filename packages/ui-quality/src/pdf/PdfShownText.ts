/** One drawing of text: its glyphs, with the spacing between them as numbers. */
export type PdfShownText = {
  glyphs: ({ unicode?: string } | number)[]
  /** The text rendering mode it is drawn in. */
  mode: number
}
