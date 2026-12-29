import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { headerCellsOf } from '@/rules/headerCellsOf.js'
import { rowCells } from '@/rules/rowCells.js'
import type { RowTable } from '@/rules/RowTable.js'

/**
 * The header of a run of rows, as rows of cells: the `thead` of their table,
 * else the other rows of their container with as many cells.
 */
export const headerRowsOf = (
  { parent, cells }: RowTable,
  elements: ElementBox[],
): ElementBox[][] => {
  if (!parent) return []
  const columns = cells[0]?.length ?? 0
  const table = [parent, ...ancestorsOf(parent, elements)].find(
    ({ tag }) => tag === 'table',
  )
  if (table) {
    const head = headerCellsOf(table, elements)
    return head.length === columns ? [head] : []
  }
  const children = childrenIndexOf(elements)
  const bodyCells = new Set(cells.flat().map(({ id }) => id))
  return (children.get(parent.id) ?? [])
    .map((row) => rowCells(row, children))
    .filter(
      (row) => row.length === columns && row.every((c) => !bodyCells.has(c.id)),
    )
}
