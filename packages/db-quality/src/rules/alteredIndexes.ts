import { indexesWithoutColumn } from '@/rules/indexesWithoutColumn.js'
import { indexesWithoutConstraint } from '@/rules/indexesWithoutConstraint.js'
import { indexFromKey } from '@/rules/indexFromKey.js'
import type { TableIndex } from '@/rules/TableIndex.js'
import { tableKeyFrom } from '@/rules/tableKeyFrom.js'
import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** The indexes of `table` after one action of an `alter table`: keys added, and constraints or columns dropped or renamed. */
export const alteredIndexes = (
  table: string,
  indexes: TableIndex[],
  action: string,
): TableIndex[] => {
  const added = /^add (?:column )?(?:if not exists )?(.+)$/.exec(action)?.[1]
  const key = added === undefined ? undefined : tableKeyFrom(added)
  if (key) return [...indexes, indexFromKey(table, key)]
  const [, target, from, to] =
    /^(?:drop|rename) (constraint |column )?(?:if exists )?(?!to )((?:"[^"]*")+|[^\s"(),.;]+)(?: to ((?:"[^"]*")+|[^\s"(),.;]+))?/.exec(
      action,
    ) ?? []
  if (from === undefined) return indexes
  const change =
    target === 'constraint ' ? indexesWithoutConstraint : indexesWithoutColumn
  return change(indexes, unquotedIdentifier(from), to && unquotedIdentifier(to))
}
