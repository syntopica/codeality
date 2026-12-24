import type { ColumnRow } from '@/adapters/sqlite/ColumnRow.js'
import type { ForeignKeyColumnRow } from '@/adapters/sqlite/ForeignKeyColumnRow.js'

/** A foreign key with what is needed to find the rows that break it; `parentColumns` is empty when the parent table does not exist. */
export type DanglingQuery = {
  table: string
  parent: string
  key: string[]
  columns: ForeignKeyColumnRow[]
  parentColumns: ColumnRow[]
}
