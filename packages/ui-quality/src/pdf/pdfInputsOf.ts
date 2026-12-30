import { pdfBytesOf } from '@/pdf/pdfBytesOf.js'
import { pdfFindings } from '@/pdf/pdfFindings.js'
import type { PdfInputs } from '@/pdf/PdfInputs.js'
import { readPdfPages } from '@/pdf/readPdfPages.js'

/** Reads and checks each input, noting on `warn` a page with no text. */
export const pdfInputsOf = async (
  root: string,
  inputs: string[],
  margin: number,
  warn: (line: string) => void,
): Promise<PdfInputs> => {
  const read: PdfInputs = { findings: [], unreadable: [] }
  for (const input of inputs) {
    const pages = await pdfBytesOf(root, input)
      .then(readPdfPages)
      .catch((error: unknown) => {
        read.unreadable.push(`cannot read ${input}: ${String(error)}`)
        return []
      })
    for (const { number, texts } of pages)
      if (texts.length === 0)
        warn(`${input} page ${String(number)}: no text to measure\n`)
    read.findings.push(...pdfFindings(input, pages, margin))
  }
  return read
}
