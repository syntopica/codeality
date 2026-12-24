import type { ColumnRow } from '@/adapters/sqlite/ColumnRow.js'
import { quotedSql } from '@/adapters/sqlite/quotedSql.js'
import { sqliteRows } from '@/adapters/sqlite/sqliteRows.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** The columns of a table, the primary key's first and in key order; none when there is no such table. */
export const tableColumns = (
  runner: CommandRunner,
  root: string,
  file: string,
  table: string,
): ColumnRow[] =>
  sqliteRows<ColumnRow>(
    runner,
    root,
    file,
    `select name, pk from pragma_table_info(${quotedSql(table, "'")}) order by pk = 0, pk`,
  )
