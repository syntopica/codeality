import { MAX_QUOTED_TEXT } from '@/pdf/MAX_QUOTED_TEXT.js'

/** The start of a run, short: a document's text is someone's data. */
export const quotedTextOf = (text: string): string =>
  text.length > MAX_QUOTED_TEXT
    ? `${text.slice(0, MAX_QUOTED_TEXT - 1).trimEnd()}…`
    : text
