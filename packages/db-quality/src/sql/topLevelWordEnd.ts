import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'

/** End offset (exclusive) of the first `word` outside parentheses and quotes, in any case; undefined when there is none. */
export const topLevelWordEnd = (
  text: string,
  word: string,
): number | undefined => {
  const name = /[a-z_][\w$]*/iy
  let index = 0
  while (index < text.length) {
    name.lastIndex = index
    const found = name.exec(text)?.[0]
    if (found?.toLowerCase() === word) return index + found.length
    if (found !== undefined) index += found.length
    else if (text[index] === '(') index = balancedGroupEnd(text, index) + 1
    else index = quotedSpanEnd(text, index) ?? index + 1
  }
  return undefined
}
