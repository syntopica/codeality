import type { RawFinding } from '@/model/RawFinding.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { MIN_BODY_ROWS } from '@/rules/MIN_BODY_ROWS.js'
import { rowTablesOf } from '@/rules/rowTablesOf.js'
import type { Rule } from '@/rules/Rule.js'
import { tableColumnsOf } from '@/rules/tableColumnsOf.js'
import { TRUNCATION_SLACK_MARGIN } from '@/rules/TRUNCATION_SLACK_MARGIN.js'

// A table that cuts a customer's name while another column holds an empty
// band has the room and gives it to the wrong column. A column can give away
// only what every one of its cells, header included, leaves unused.
export const starvedColumn: Rule = (snapshot) => {
  const { elements } = snapshot
  const children = childrenIndexOf(elements)
  return rowTablesOf(elements, children, MIN_BODY_ROWS).flatMap((table) => {
    const columns = tableColumnsOf(table, elements)
    const donor = columns
      .filter((column) => column.cut === 0 && column.named)
      .toSorted((a, b) => b.slack - a.slack)[0]
    if (!donor) return []
    return columns
      .filter(
        ({ cut }) => cut > 0 && donor.slack >= cut + TRUNCATION_SLACK_MARGIN,
      )
      .map((column): RawFinding => {
        const subject = table.parent?.selector ?? column.selector
        return {
          rule: 'starved-column',
          severity: 'error',
          message: `column ${column.name} is cut ${String(Math.round(column.cut))}px short while column ${donor.name} leaves ${String(Math.round(donor.slack))}px unused in every row; give the cut column that room`,
          subject,
          identity: `${column.signature}:${String(column.index)}`,
        }
      })
  })
}
