import type { PlanAccess } from '@/adapters/sqlite/PlanAccess.js'
import { scanOfPlanRow } from '@/adapters/sqlite/scanOfPlanRow.js'

/** Every time the plan reads `name`, in plan order. An index SQLite builds for one query is a scan: it reads the whole table first. */
export const planAccesses = (name: string, details: string[]): PlanAccess[] =>
  details.flatMap((detail) => {
    const scan = scanOfPlanRow(detail)
    if (scan?.name.toLowerCase() === name)
      return [scan.kind === 'index' ? 'index' : 'scan']
    const search = /^SEARCH (?:TABLE )?(?<name>\S+)/.exec(detail)
    if (search?.groups?.['name']?.toLowerCase() !== name) return []
    return [detail.includes(' USING AUTOMATIC ') ? 'scan' : 'search']
  })
