import type { CommentStyle } from '@/sql/CommentStyle.js'

/** End offset (exclusive) of the block comment opening at `index`; an unterminated one runs to the end of the text. */
export const blockCommentEnd = (
  sql: string,
  index: number,
  style: CommentStyle,
): number => {
  const marks = /\/\*|\*\//g
  marks.lastIndex = index + 2
  let depth = 1
  for (let mark = marks.exec(sql); mark !== null; mark = marks.exec(sql)) {
    if (mark[0] === '*/') depth -= 1
    else if (style === 'nested') depth += 1
    if (depth === 0) return marks.lastIndex
    // `/*/` in a flat comment: its `*/` closes the comment and must be seen.
    if (style === 'flat') marks.lastIndex = mark.index + 1
  }
  return sql.length
}
