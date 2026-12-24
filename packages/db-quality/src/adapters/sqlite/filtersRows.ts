import { frameAfterWord } from '@/adapters/sqlite/frameAfterWord.js'
import type { GuardFrame } from '@/adapters/sqlite/GuardFrame.js'
import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'

/**
 * Whether the text at `index` can narrow the rows a statement reads. A SET or
 * select list computes a value and the condition of a CASE picks one, so an
 * expression there hides no index. A group belongs to what surrounds it until
 * it names a clause of its own, as a subquery does.
 */
export const filtersRows = (text: string, index: number): boolean => {
  // A parameter `:set` or a column `t.when` is matched with its mark, so it is
  // not taken for the keyword.
  const word = /[:@$.]?[a-z_][\w$]*/iy
  let frame: GuardFrame = { filters: true, inCase: false }
  const outer: GuardFrame[] = []
  let at = 0
  while (at < index) {
    word.lastIndex = at
    const found = word.exec(text)?.[0].toLowerCase()
    if (found !== undefined) {
      frame = frameAfterWord(frame, found)
      at += found.length
      continue
    }
    if (text[at] === '(') outer.push(frame)
    if (text[at] === ')') frame = outer.pop() ?? frame
    at = quotedSpanEnd(text, at) ?? at + 1
  }
  return frame.filters && !frame.inCase
}
