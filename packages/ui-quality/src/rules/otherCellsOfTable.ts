import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { bodyAndFootRowsOf } from '@/rules/bodyAndFootRowsOf.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { sameSpan } from '@/rules/sameSpan.js'

/**
 * The cells of each column in the rows of a table that the repeated group
 * leaves out, such as a `tfoot` or an odd row. A cell across every column
 * belongs to none. Null when another span leaves the column of a cell unclear.
 */
export const otherCellsOfTable = (
  columns: ElementBox[],
  grouped: ElementBox[][],
  elements: ElementBox[],
): ElementBox[][] | null => {
  const [first] = columns
  const last = columns.at(-1)
  if (!first || !last) return null
  const whole = { x: first.x, width: last.x + last.width - first.x }
  const used = new Set(grouped.flat().map(({ id }) => id))
  const children = childrenIndexOf(elements)
  const table = grouped
    .flat()
    .slice(0, 1)
    .flatMap((cell) => ancestorsOf(cell, elements))
    .find(({ tag }) => tag === 'table')
  const cells = (table ? bodyAndFootRowsOf(table, elements) : [])
    .flatMap((row) => children.get(row.id) ?? [])
    .filter((cell) => !used.has(cell.id) && !sameSpan(cell, whole))
  const unclear = cells.some(
    (cell) => !columns.some((column) => sameSpan(cell, column)),
  )
  return unclear
    ? null
    : columns.map((column) => cells.filter((cell) => sameSpan(cell, column)))
}
