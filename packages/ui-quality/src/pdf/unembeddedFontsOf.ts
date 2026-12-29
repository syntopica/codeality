import type { PdfFont } from '@/pdf/PdfFont.js'
import type { PdfFontStore } from '@/pdf/PdfFontStore.js'

/** The names of the fonts whose glyphs the file does not carry. */
export const unembeddedFontsOf = (
  objects: PdfFontStore,
  ids: Set<string>,
): string[] => {
  const fonts = [...ids].map((id) => objects.get(id) as PdfFont)
  const missing = fonts.filter(({ missingFile }) => missingFile)
  return [...new Set(missing.map(({ name }) => name ?? 'unnamed font'))]
}
