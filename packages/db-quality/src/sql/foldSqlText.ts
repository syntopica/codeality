import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'

/**
 * One line of lower-case SQL in which quoted identifiers keep their case, as
 * PostgreSQL reads them: `"Orders"` and `orders` are two tables. Fingerprints
 * hash the text of `normalizeSqlText` instead, so they do not depend on this.
 */
export const foldSqlText = (text: string): string => {
  let out = ''
  let index = 0
  while (index < text.length) {
    const end = quotedSpanEnd(text, index) ?? index + 1
    const span = text.slice(index, end)
    out += text[index] === '"' ? span : span.toLowerCase()
    index = end
  }
  return out.replaceAll(/\s+/g, ' ').trim()
}
