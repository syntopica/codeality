import type { TableIndexes } from '@/rules/TableIndexes.js'
import { qualifiedName } from '@/sql/qualifiedName.js'
import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** Follows `alter index ... rename to`, so a later `drop index` finds it by its new name. */
export const applyIndexRename = (tables: TableIndexes, text: string): void => {
  const [, from, to] =
    /^alter index (?:if exists )?(\S+) rename to (\S+)$/.exec(text) ?? []
  if (from === undefined || to === undefined) return
  for (const [table, indexes] of tables)
    for (const index of indexes)
      if (`${table.split('.')[0] ?? ''}.${index.name}` === qualifiedName(from))
        index.name = unquotedIdentifier(to)
}
