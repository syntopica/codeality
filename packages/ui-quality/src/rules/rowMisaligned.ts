import type { RawFinding } from '@/model/RawFinding.js'
import { childrenIndex } from '@/rules/childrenIndex.js'
import { firstMisalignedColumn } from '@/rules/firstMisalignedColumn.js'
import { isBoxedField } from '@/rules/isBoxedField.js'
import { MAX_FIELD_DRIFT } from '@/rules/MAX_FIELD_DRIFT.js'
import { rowTablesOf } from '@/rules/rowTablesOf.js'
import type { Rule } from '@/rules/Rule.js'

// Repeated rows whose n-th cell starts at a different x: a column that
// follows the width of the content before it instead of a fixed track. Fields a
// few px apart are left to `field-edge-drift`, which names the one that is off.
export const rowMisaligned: Rule = (snapshot, context) => {
  const { tolerance, minRows } = context.options.rowMisaligned
  const children = childrenIndex(snapshot.elements)
  const findings: RawFinding[] = []
  for (const { parent, cells } of rowTablesOf(
    snapshot.elements,
    children,
    minRows,
  )) {
    const misaligned = firstMisalignedColumn(cells, tolerance)
    if (!misaligned) continue
    const { cell, min, max } = misaligned
    if (isBoxedField(cell) && max - min <= MAX_FIELD_DRIFT) continue
    findings.push({
      rule: 'row-misaligned',
      severity: 'error',
      message: `column ${String(misaligned.column + 1)} of ${String(cells.length)} rows starts anywhere from x=${String(min)} to x=${String(max)}; give the column before it a fixed width or use grid columns`,
      subject: cell.selector,
      identity: `${parent?.selector ?? ''}|${String(misaligned.column)}`,
    })
  }
  return findings
}
