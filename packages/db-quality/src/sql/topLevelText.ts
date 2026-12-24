import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'

/** `text` without its parenthesised groups, strings and dollar-quoted bodies; quoted identifiers stay. */
export const topLevelText = (text: string): string => {
  let out = ''
  let index = 0
  while (index < text.length) {
    if (text[index] === '(') {
      index = balancedGroupEnd(text, index) + 1
      continue
    }
    const end = quotedSpanEnd(text, index) ?? index + 1
    if (end === index + 1 || text[index] === '"') out += text.slice(index, end)
    index = end
  }
  return out
}
