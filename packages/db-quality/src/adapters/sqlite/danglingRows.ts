import { attemptSqlite } from '@/adapters/sqlite/attemptSqlite.js'
import { danglingRowsSql } from '@/adapters/sqlite/danglingRowsSql.js'
import type { ForeignKeyCheckRow } from '@/adapters/sqlite/ForeignKeyCheckRow.js'
import type { ForeignKeyColumnRow } from '@/adapters/sqlite/ForeignKeyColumnRow.js'
import type { NamedDanglingRow } from '@/adapters/sqlite/NamedDanglingRow.js'
import { quotedSql } from '@/adapters/sqlite/quotedSql.js'
import { sqliteRows } from '@/adapters/sqlite/sqliteRows.js'
import { tableColumns } from '@/adapters/sqlite/tableColumns.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** The rows breaking the same foreign key as `violation`, by primary key; none when sqlite3 cannot look them up. */
export const danglingRows = (
  runner: CommandRunner,
  root: string,
  file: string,
  { table, parent, fkid }: ForeignKeyCheckRow,
): NamedDanglingRow[] =>
  attemptSqlite(() => {
    const columns = sqliteRows<ForeignKeyColumnRow>(
      runner,
      root,
      file,
      `select "from" as child, "to" as parent from pragma_foreign_key_list(${quotedSql(table, "'")}) where id = ${String(fkid)} order by seq`,
    )
    const key = tableColumns(runner, root, file, table)
      .filter(({ pk }) => pk > 0)
      .map(({ name }) => name)
    const parentColumns = tableColumns(runner, root, file, parent)
    const sql = danglingRowsSql({ table, parent, key, columns, parentColumns })
    return sqliteRows<Record<string, string>>(runner, root, file, sql).map(
      (values) => ({ values, through: columns.map(({ child }) => child) }),
    )
  }) ?? []
