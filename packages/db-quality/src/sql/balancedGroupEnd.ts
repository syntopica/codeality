import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'

/** The index of the `)` closing the `(` at `start`, or the last index when it never closes. Parentheses inside quotes do not count. */
export const balancedGroupEnd = (text: string, start: number): number => {
  let depth = 0
  let index = start
  while (index < text.length) {
    const quoted = quotedSpanEnd(text, index)
    if (quoted !== undefined) {
      index = quoted
      continue
    }
    if (text[index] === '(') depth += 1
    if (text[index] === ')') depth -= 1
    if (depth === 0) return index
    index += 1
  }
  return text.length - 1
}
