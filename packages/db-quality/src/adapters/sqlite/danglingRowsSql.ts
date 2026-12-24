import type { DanglingQuery } from '@/adapters/sqlite/DanglingQuery.js'
import { quotedSql } from '@/adapters/sqlite/quotedSql.js'

/**
 * The rows that break one foreign key, each as its primary key values written
 * as SQL literals. As in `foreign_key_check`, a NULL column is no violation.
 * The parent's column stands on the left, so its collation decides the
 * comparison, and a key that names no parent column means its primary key.
 */
export const danglingRowsSql = (query: DanglingQuery): string => {
  const own = (name: string): string => `c.${quotedSql(name, '"')}`
  const values = query.key.map(
    (name) => `quote(${own(name)}) as ${quotedSql(name, '"')}`,
  )
  const present = query.columns.map(({ child }) => `${own(child)} is not null`)
  const matches = query.columns.map(({ child, parent }, index) => {
    const name = parent ?? query.parentColumns[index]?.name ?? ''
    return `p.${quotedSql(name, '"')} = ${own(child)}`
  })
  const orphan = `not exists (select 1 from ${quotedSql(query.parent, '"')} p where ${matches.join(' and ')})`
  const conditions =
    query.parentColumns.length > 0 ? [...present, orphan] : present
  const order = query.key.map(own).join(', ')
  return `select ${values.join(', ')} from ${quotedSql(query.table, '"')} c where ${conditions.join(' and ')} order by ${order}`
}
