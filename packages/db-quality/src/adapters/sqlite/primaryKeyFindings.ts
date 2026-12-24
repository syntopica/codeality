import { KEYLESS_TABLES_SQL } from '@/adapters/sqlite/KEYLESS_TABLES_SQL.js'
import { sqliteFinding } from '@/adapters/sqlite/sqliteFinding.js'
import { sqliteRows } from '@/adapters/sqlite/sqliteRows.js'
import type { TableRow } from '@/adapters/sqlite/TableRow.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import type { Finding } from '@/model/Finding.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** BDB403: every user table that declares no primary key. */
export const primaryKeyFindings = (
  runner: CommandRunner,
  root: string,
  file: string,
  disabled: DisableEntry[],
): Finding[] =>
  sqliteRows<TableRow>(runner, root, file, KEYLESS_TABLES_SQL).flatMap((row) =>
    sqliteFinding(
      {
        code: 'BDB403',
        severity: 'error',
        file,
        subject: row.name,
        message: 'table has no primary key',
        context: row.name,
      },
      disabled,
    ),
  )
