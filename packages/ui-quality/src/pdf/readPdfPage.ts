import { getResolvedPDFJS, type getDocumentProxy } from 'unpdf'

import { joinedTexts } from '@/pdf/joinedTexts.js'
import { paintedCharactersOf } from '@/pdf/paintedCharactersOf.js'
import type { PdfPage } from '@/pdf/PdfPage.js'
import { pdfTextFrom } from '@/pdf/pdfTextFrom.js'
import { printedRunsOf } from '@/pdf/printedRunsOf.js'
import { shownTextsOf } from '@/pdf/shownTextsOf.js'
import { unembeddedFontsOf } from '@/pdf/unembeddedFontsOf.js'

export const readPdfPage = async (
  document: Awaited<ReturnType<typeof getDocumentProxy>>,
  number: number,
): Promise<PdfPage> => {
  const page = await document.getPage(number)
  const { items } = await page.getTextContent()
  // Fonts reach commonObjs only once the page's drawing list is built.
  const operators = await page.getOperatorList()
  const { OPS } = await getResolvedPDFJS()
  const runs = printedRunsOf(
    items.flatMap((item) => ('str' in item ? [item] : [])),
    paintedCharactersOf(shownTextsOf(operators, OPS)),
  )
  const fonts = new Set(
    runs.filter(({ str }) => str.trim()).map(({ fontName }) => fontName),
  )
  const [left = 0, bottom = 0, right = 0, top = 0] = page.view
  return {
    number,
    box: [left, bottom, right, top],
    texts: joinedTexts(runs.flatMap((item) => pdfTextFrom(item) ?? [])),
    unembeddedFonts: unembeddedFontsOf(page.commonObjs, fonts),
  }
}
