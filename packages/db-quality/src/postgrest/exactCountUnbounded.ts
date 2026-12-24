import { capsRows } from '@/postgrest/capsRows.js'
import { chainSelectCall } from '@/postgrest/chainSelectCall.js'
import { makePostgrestFinding } from '@/postgrest/makePostgrestFinding.js'
import type { PostgrestRule } from '@/postgrest/PostgrestRule.js'

export const exactCountUnbounded: PostgrestRule = {
  code: 'BDB805',
  name: 'exact-count-unbounded',
  severity: 'error',
  run: (chain) => {
    const options = chainSelectCall(chain)?.args[1] ?? ''
    if (!options.includes('count:exact') || options.includes('head:true'))
      return undefined
    if (
      [...chain.calls, ...chain.laterCalls].some(
        (call) =>
          (call.name === 'limit' || call.name === 'range') && capsRows(call),
      )
    )
      return undefined
    return makePostgrestFinding(
      exactCountUnbounded,
      chain,
      chain.target,
      'count: exact with no limit or range counts and returns the whole table; use head: true for the count alone or bound the rows',
    )
  },
}
