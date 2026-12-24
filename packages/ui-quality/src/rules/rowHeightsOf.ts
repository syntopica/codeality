import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { hasStackedText } from '@/rules/hasStackedText.js'
import type { TableRow } from '@/rules/TableRow.js'
import type { TableRows } from '@/rules/TableRows.js'

/** A table's header rows and body rows, each with what its cells hold. */
export const rowHeightsOf = (
  table: ElementBox,
  elements: ElementBox[],
): TableRows => {
  const rows = descendantsOf(table, elements).filter(
    (element) => element.tag === 'tr',
  )
  const rowOf = (row: ElementBox): TableRow => {
    const cells = elements.filter(
      (element) =>
        element.parent === row.id &&
        (element.tag === 'td' || element.tag === 'th'),
    )
    return {
      row,
      cellCount: cells.length,
      wraps: cells.some((cell) => hasStackedText(cell, elements)),
    }
  }
  const inHead = (row: ElementBox): boolean =>
    ancestorsOf(row, elements).some((box) => box.tag === 'thead')
  return {
    header: rows.filter(inHead).map(rowOf),
    body: rows.filter((row) => !inHead(row)).map(rowOf),
  }
}
