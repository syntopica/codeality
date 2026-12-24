import type { CompiledQuery } from 'kysely'

import { jsonSafeParameter } from '@/adapters/kysely/jsonSafeParameter.js'
import type { KyselyStatement } from '@/adapters/kysely/KyselyStatement.js'
import { sqliteBindingOf } from '@/adapters/kysely/sqliteBindingOf.js'

export const recordQuery = (
  sink: KyselyStatement[],
  compiledQuery: CompiledQuery,
): void => {
  const bindings = compiledQuery.parameters.flatMap((value, index) => {
    const binding = sqliteBindingOf(value)
    return binding ? [[index, binding] as const] : []
  })
  sink.push({
    sql: compiledQuery.sql,
    parameters: compiledQuery.parameters.map(jsonSafeParameter),
    ...(bindings.length === 0
      ? {}
      : { bindings: Object.fromEntries(bindings) }),
  })
}
