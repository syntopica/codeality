import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'

/** Where the innermost `(` still open at `index` stands, or -1 outside every group. */
export const enclosingGroup = (text: string, index: number): number => {
  const open: number[] = []
  let at = 0
  while (at < index) {
    if (text[at] === '(') open.push(at)
    if (text[at] === ')') open.pop()
    at = quotedSpanEnd(text, at) ?? at + 1
  }
  return open.at(-1) ?? -1
}
