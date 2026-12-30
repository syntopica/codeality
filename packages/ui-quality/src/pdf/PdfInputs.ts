import type { Finding } from '@/model/Finding.js'

export type PdfInputs = {
  findings: Finding[]
  /** One line for each input that could not be read. */
  unreadable: string[]
}
