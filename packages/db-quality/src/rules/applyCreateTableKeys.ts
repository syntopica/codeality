import { createdTableName } from '@/rules/createdTableName.js'
import { indexFromKey } from '@/rules/indexFromKey.js'
import type { TableIndexes } from '@/rules/TableIndexes.js'
import { tableKeyFrom } from '@/rules/tableKeyFrom.js'
import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'

/** Follows `create table`: the table becomes known, with the keys its body declares. */
export const applyCreateTableKeys = (
  tables: TableIndexes,
  text: string,
): void => {
  const table = createdTableName(text)
  if (table === undefined) return
  const open = /^[^(]*\(/.exec(text)?.[0].length
  const body =
    open === undefined ? '' : text.slice(open, balancedGroupEnd(text, open - 1))
  const keys = splitTopLevel(body).flatMap((item) => tableKeyFrom(item) ?? [])
  tables.set(table, [
    ...(tables.get(table) ?? []),
    ...keys.map((key) => indexFromKey(table, key)),
  ])
}
