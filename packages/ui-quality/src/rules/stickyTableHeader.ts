import { headerCellsOf } from '@/rules/headerCellsOf.js'
import { isStickyHeader } from '@/rules/isStickyHeader.js'
import type { Rule } from '@/rules/Rule.js'
import { VIEWPORT_HEIGHTS_FOR_STICKY } from '@/rules/VIEWPORT_HEIGHTS_FOR_STICKY.js'

// A table taller than a screen and a half loses its column names as soon as
// it scrolls. Every header cell, or the header row or table around it, must be
// `position: sticky`, with no box between it and the page whose overflow is not
// visible unless that box scrolls vertically.
export const stickyTableHeader: Rule = (snapshot) => {
  const { elements } = snapshot
  return elements.flatMap((table) => {
    if (
      table.tag !== 'table' ||
      table.height <= snapshot.viewportHeight * VIEWPORT_HEIGHTS_FOR_STICKY
    )
      return []
    const header = headerCellsOf(table, elements)
    if (header.every((cell) => isStickyHeader(cell, snapshot))) return []
    return [
      {
        rule: 'sticky-table-header',
        severity: 'error',
        message: `a table ${String(table.height)}px tall scrolls its column names out of sight; make every header cell position: sticky, inside no overflow wrapper that does not scroll vertically`,
        subject: table.selector,
        identity: table.selector,
      },
    ]
  })
}
