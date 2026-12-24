import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { quotedSpanEnd } from '@/sql/quotedSpanEnd.js'

/** The text of the closest `(select ...)` around `position`, undefined when there is none. */
export const enclosingSelect = (
  expression: string,
  position: number,
): string | undefined => {
  const open: number[] = []
  let index = 0
  while (index < position) {
    if (expression[index] === '(') open.push(index)
    if (expression[index] === ')') open.pop()
    index = quotedSpanEnd(expression, index) ?? index + 1
  }
  const start = open.findLast((at) =>
    /^\( ?select\b/.test(expression.slice(at, at + 9)),
  )
  return start === undefined
    ? undefined
    : expression.slice(start + 1, balancedGroupEnd(expression, start)).trim()
}
