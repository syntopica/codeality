import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'

/** `text` with its strings emptied and its subqueries reduced to `()`; quoted identifiers stay. */
export const withoutLiterals = (text: string): string => {
  let out = ''
  let index = 0
  while (index < text.length) {
    if (/^\( ?select\b/.test(text.slice(index, index + 9))) {
      out += '()'
      index = balancedGroupEnd(text, index) + 1
      continue
    }
    const quoted = text[index] === '"' ? undefined : quotedSpanEnd(text, index)
    out += quoted === undefined ? text.charAt(index) : "''"
    index = quoted ?? index + 1
  }
  return out
}
