import type { ElementBox } from '@/model/ElementBox.js'
import { cellSlackOf } from '@/rules/cellSlackOf.js'
import { cutWidthOf } from '@/rules/cutWidthOf.js'
import { headerRowsOf } from '@/rules/headerRowsOf.js'
import { otherCellsOfTable } from '@/rules/otherCellsOfTable.js'
import type { RowTable } from '@/rules/RowTable.js'
import { rowTexts } from '@/rules/rowTexts.js'
import { sameSpan } from '@/rules/sameSpan.js'
import type { TableColumn } from '@/rules/TableColumn.js'

/**
 * The columns of a run of rows, in order, measured over every cell their table
 * has there; none when the rows do not line their cells up, as content-sized
 * flex rows do not, or when a span hides where a cell of the table belongs.
 */
export const tableColumnsOf = (
  table: RowTable,
  elements: ElementBox[],
): TableColumn[] => {
  const columns = table.cells[0]?.length ?? 0
  const rows = table.cells.filter((row) => row.length === columns)
  const head = headerRowsOf(table, elements)
  const aligned = (rows[0] ?? []).every((first, index) =>
    rows.every((row) => {
      const cell = row[index]
      return cell !== undefined && sameSpan(cell, first)
    }),
  )
  if (columns < 2 || !aligned) return []
  const others = otherCellsOfTable(rows[0] ?? [], [...head, ...rows], elements)
  if (!others) return []
  return (rows[0] ?? []).map((first, index) => {
    const cells = [
      ...[...head, ...rows].flatMap((row) => row[index] ?? []),
      ...(others[index] ?? []),
    ]
    const textOf = (cell: ElementBox): string =>
      rowTexts(cell, elements)
        .map(({ text }) => text)
        .join(' ')
    const title = head[0]?.[index]
    const heading = title ? textOf(title) : ''
    return {
      index,
      name: heading === '' ? String(index + 1) : `"${heading}"`,
      named: cells.some((cell) => textOf(cell) !== ''),
      cut: Math.max(...cells.map((cell) => cutWidthOf(cell, elements))),
      slack: Math.min(...cells.map((cell) => cellSlackOf(cell, elements))),
      selector: first.selector,
      signature: first.signature,
    }
  })
}
