import type { NormalizedStatement } from '@/rules/NormalizedStatement.js'
import { parseAlterTable } from '@/rules/parseAlterTable.js'
import type { TableState } from '@/rules/TableState.js'

/** Follows `enable` and `disable row level security`; a repeated one keeps the statement that switched it. */
export const applyRowSecurity = (
  tables: Map<string, TableState>,
  { ref, text }: NormalizedStatement,
): void => {
  const altered = parseAlterTable(text)
  for (const action of altered?.actions ?? []) {
    const verb = /^(enable|disable) row level security$/.exec(action)?.[1]
    if (verb === undefined || altered === undefined) continue
    const state = tables.get(altered.table)
    const enabled = verb === 'enable'
    if (state?.rls?.enabled !== enabled)
      tables.set(altered.table, { ...state, rls: { enabled, ref } })
  }
}
