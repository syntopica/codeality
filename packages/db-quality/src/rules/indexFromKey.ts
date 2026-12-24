import type { TableIndex } from '@/rules/TableIndex.js'
import type { TableKey } from '@/rules/TableKey.js'

/** The index PostgreSQL builds for a key, under the name it gives one that has none. */
export const indexFromKey = (
  qualifiedTable: string,
  { kind, name, columns }: TableKey,
): TableIndex => {
  const table = qualifiedTable.split('.')[1] ?? ''
  const own =
    kind === 'primary key'
      ? `${table}_pkey`
      : [table, ...columns, 'key'].join('_')
  return { name: name ?? own, columns, unique: true }
}
