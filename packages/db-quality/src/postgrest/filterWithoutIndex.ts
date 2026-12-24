import { chainTable } from '@/postgrest/chainTable.js'
import { makePostgrestFinding } from '@/postgrest/makePostgrestFinding.js'
import type { PostgrestRule } from '@/postgrest/PostgrestRule.js'
import { unindexedFilter } from '@/postgrest/unindexedFilter.js'

export const filterWithoutIndex: PostgrestRule = {
  code: 'BDB803',
  name: 'filter-without-index',
  severity: 'error',
  run: (chain, context) => {
    if (chain.root !== 'from') return undefined
    const indexes = context.knowledge.get(chainTable(chain))
    const filter = indexes && unindexedFilter(chain, indexes)
    if (!filter) return undefined
    const column = filter.args[0] ?? ''
    return makePostgrestFinding(
      filterWithoutIndex,
      chain,
      `${chain.target}.${column}`,
      `${filter.name}('${column}') filters a column no migration indexes: a sequential scan on every call`,
    )
  },
}
