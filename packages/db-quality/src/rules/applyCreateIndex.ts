import { CREATE_INDEX_PATTERN } from '@/rules/CREATE_INDEX_PATTERN.js'
import { indexConditionWords } from '@/rules/indexConditionWords.js'
import { indexedColumnName } from '@/rules/indexedColumnName.js'
import type { TableIndexes } from '@/rules/TableIndexes.js'
import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { qualifiedName } from '@/sql/qualifiedName.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'
import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** Follows `create index`. */
export const applyCreateIndex = (tables: TableIndexes, text: string): void => {
  const [head = '', unique, name, on] = CREATE_INDEX_PATTERN.exec(text) ?? []
  if (on === undefined) return
  const end = balancedGroupEnd(text, head.length - 1)
  const columns = splitTopLevel(text.slice(head.length, end)).map(
    indexedColumnName,
  )
  const qualified = qualifiedName(on)
  const table = qualified.split('.')[1] ?? ''
  const condition = indexConditionWords(text.slice(end + 1))
  const own = name ?? [table, ...columns, 'idx'].join('_')
  tables.set(qualified, [
    ...(tables.get(qualified) ?? []),
    {
      name: unquotedIdentifier(own),
      columns,
      unique: unique !== undefined,
      ...(condition && { condition }),
    },
  ])
}
