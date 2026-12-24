import { sqliteRows } from '@/adapters/sqlite/sqliteRows.js'
import type { ViewRow } from '@/adapters/sqlite/ViewRow.js'
import { stripSqlComments } from '@/sql/stripSqlComments.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** The `CREATE VIEW` text of every view, comments removed, keyed by its lower-cased name. */
export const userViews = (
  runner: CommandRunner,
  root: string,
  database: string,
): Map<string, string> =>
  new Map(
    sqliteRows<ViewRow>(
      runner,
      root,
      database,
      "select name, sql from sqlite_master where type = 'view'",
    ).map((row) => [row.name.toLowerCase(), stripSqlComments(row.sql)]),
  )
