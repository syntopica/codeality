import { EXISTS_ROWS } from '@/adapters/sqlite/EXISTS_ROWS.js'
import { existsBody } from '@/adapters/sqlite/existsBody.js'
import { isUnfilteredRead } from '@/adapters/sqlite/isUnfilteredRead.js'
import { limitsRows } from '@/adapters/sqlite/limitsRows.js'
import type { QueryPlanContext } from '@/adapters/sqlite/QueryPlanContext.js'
import { scanOfPlanRow } from '@/adapters/sqlite/scanOfPlanRow.js'

/**
 * Whether SQLite certainly stops a scan after the rows it returns: `ORDER BY
 * created DESC LIMIT 20` on an index, or a bare `EXISTS (SELECT 1 FROM t)`.
 * The plan says SCAN for these too, but 20 of 20000 rows are read and there
 * is no filter an index could serve. The scan has to be the plan's only step:
 * a sort, a join or a subquery beside it reads more.
 */
export const readsFirstRowsOnly = (
  text: string,
  details: string[],
  context: Pick<QueryPlanContext, 'tables' | 'views' | 'minRows'>,
): boolean => {
  const steps = details.filter((detail) => !EXISTS_ROWS.test(detail))
  if (steps.length !== 1 || !scanOfPlanRow(steps[0] ?? '')) return false
  const body = existsBody(text)
  return body === undefined
    ? limitsRows(text, context.minRows) && isUnfilteredRead(text, context)
    : !/\blimit\b/i.test(body.replace(/\blimit\s+1\s*$/i, '')) &&
        isUnfilteredRead(body, context)
}
