import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'

/** The trimmed parts of a comma list, commas inside parentheses and quotes left alone. */
export const splitTopLevel = (text: string): string[] => {
  const parts: string[] = []
  let start = 0
  let index = 0
  while (index < text.length) {
    if (text[index] === ',') {
      parts.push(text.slice(start, index).trim())
      start = index + 1
    }
    index =
      text[index] === '('
        ? balancedGroupEnd(text, index) + 1
        : (quotedSpanEnd(text, index) ?? index + 1)
  }
  parts.push(text.slice(start).trim())
  return parts.filter((part) => part !== '')
}
