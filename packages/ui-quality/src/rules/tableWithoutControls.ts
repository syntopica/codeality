import { bodyRowCountOf } from '@/rules/bodyRowCountOf.js'
import { hasFilterControl } from '@/rules/hasFilterControl.js'
import { hasSortableHeader } from '@/rules/hasSortableHeader.js'
import { listTablesOf } from '@/rules/listTablesOf.js'
import type { Rule } from '@/rules/Rule.js'

// Opt-in, through `enable: ["table-without-controls"]`: sort-broken and
// filter-broken only try the controls a table already has.
export const tableWithoutControls: Rule = ({ elements }, context) => {
  if (!context.enabled.includes('table-without-controls')) return []
  const { maxRows } = context.options.tableWithoutControls
  return listTablesOf(elements).flatMap((table) => {
    const rows = bodyRowCountOf(table, elements)
    if (rows <= maxRows) return []
    const missing = [
      ...(hasSortableHeader(table, elements) ? [] : ['no sortable header']),
      ...(hasFilterControl(elements) ? [] : ['no search or filter']),
    ]
    if (missing.length === 0) return []
    return [
      {
        rule: 'table-without-controls',
        severity: 'error' as const,
        message: `a table of ${String(rows)} rows has ${missing.join(' and ')}; let its reader find a row`,
        subject: table.selector,
        identity: table.selector,
      },
    ]
  })
}
