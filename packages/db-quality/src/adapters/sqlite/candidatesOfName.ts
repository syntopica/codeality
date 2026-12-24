import { cteNames } from '@/adapters/sqlite/cteNames.js'
import type { DatabaseNames } from '@/adapters/sqlite/DatabaseNames.js'
import type { ScanCandidate } from '@/adapters/sqlite/ScanCandidate.js'
import { scanCandidates } from '@/adapters/sqlite/scanCandidates.js'
import { viewTexts } from '@/adapters/sqlite/viewTexts.js'

/**
 * Everything a scanned name may stand for. An alias of a real table in the
 * statement wins over the same alias inside a view. `CO-ROUTINE x` and
 * `MATERIALIZE x` in the plan say that x is also a derived result, such as a
 * named subquery. A name no source shows is a table, or stays unknown.
 */
export const candidatesOfName = (
  name: string,
  statement: string,
  details: string[],
  names: DatabaseNames,
): ScanCandidate[] => {
  const own = { sql: statement, ctes: cteNames(statement) }
  const views = viewTexts(statement, names.views)
  const written = scanCandidates(name, [own], names)
  const candidates = written.some(({ target }) => typeof target === 'object')
    ? written
    : scanCandidates(name, [own, ...views], names)
  const built = [`co-routine ${name}`, `materialize ${name}`]
  if (details.some((detail) => built.includes(detail.toLowerCase())))
    return [...candidates, { target: 'derived', scope: 'plan' }]
  if (candidates.length > 0) return candidates
  if (own.ctes.has(name)) return [{ target: 'derived', scope: 'plan' }]
  const table = names.tables.get(name)
  return [
    { target: table === undefined ? 'unknown' : { table }, scope: 'plan' },
  ]
}
