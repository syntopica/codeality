import { filteredColumn } from '@/postgrest/filteredColumn.js'
import { fixesUniqueKey } from '@/postgrest/fixesUniqueKey.js'
import type { LaterCall } from '@/postgrest/LaterCall.js'
import type { PostgrestCall } from '@/postgrest/PostgrestCall.js'
import type { PostgrestChain } from '@/postgrest/PostgrestChain.js'
import { reachesIndex } from '@/postgrest/reachesIndex.js'
import type { TableIndex } from '@/rules/TableIndex.js'

/** The first filter of a query that no index serves, judged with the calls that apply whenever it does. */
export const unindexedFilter = (
  chain: PostgrestChain,
  indexes: TableIndex[],
): PostgrestCall | undefined => {
  const calls: LaterCall[] = [
    ...chain.calls.map((call) => ({ ...call, branches: [], certain: true })),
    ...chain.laterCalls.filter(({ certain }) => certain),
  ]
  return calls.find((call) => {
    const column = filteredColumn(call)
    if (column === undefined) return false
    const applied = calls.filter(({ branches }) =>
      branches.every((branch) => call.branches.includes(branch)),
    )
    return (
      !reachesIndex(indexes, column, applied) &&
      !fixesUniqueKey(indexes, applied)
    )
  })
}
