import { getDocumentProxy } from 'unpdf'

import type { PdfPage } from '@/pdf/PdfPage.js'
import { readPdfPage } from '@/pdf/readPdfPage.js'

export const readPdfPages = async (bytes: Uint8Array): Promise<PdfPage[]> => {
  const document = await getDocumentProxy(bytes, {
    fontExtraProperties: true,
    verbosity: 0,
  })
  const pages: PdfPage[] = []
  // One at a time: a page's fonts are read from the document's shared store.
  for (let number = 1; number <= document.numPages; number += 1)
    pages.push(await readPdfPage(document, number))
  await document.cleanup()
  return pages
}
