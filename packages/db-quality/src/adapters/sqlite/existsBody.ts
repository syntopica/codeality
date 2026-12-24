import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'

/** The subquery of a statement that is only `SELECT [NOT] EXISTS (...)`, with or without a name for the result. */
export const existsBody = (text: string): string | undefined => {
  const open = /^select\s+(?:not\s+)?exists\s*(?=\()/i.exec(text)?.[0].length
  if (open === undefined) return undefined
  const end = balancedGroupEnd(text, open)
  return /^(?:\s*(?:as\s+)?"?\w+"?)?\s*$/i.test(text.slice(end + 1))
    ? text.slice(open + 1, end)
    : undefined
}
