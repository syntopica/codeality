import { danglingRows } from '@/adapters/sqlite/danglingRows.js'
import { danglingRowText } from '@/adapters/sqlite/danglingRowText.js'
import type { ForeignKeyCheckRow } from '@/adapters/sqlite/ForeignKeyCheckRow.js'
import type { NamedDanglingRow } from '@/adapters/sqlite/NamedDanglingRow.js'
import { sqliteFinding } from '@/adapters/sqlite/sqliteFinding.js'
import { sqliteRows } from '@/adapters/sqlite/sqliteRows.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import type { Finding } from '@/model/Finding.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** BDB402: one finding per row `PRAGMA foreign_key_check` reports. */
export const foreignKeyFindings = (
  runner: CommandRunner,
  root: string,
  file: string,
  disabled: DisableEntry[],
): Finding[] => {
  const violations = sqliteRows<ForeignKeyCheckRow>(
    runner,
    root,
    file,
    'PRAGMA foreign_key_check',
  )
  const named = new Map<string, NamedDanglingRow[]>()
  const namedRow = (row: ForeignKeyCheckRow): NamedDanglingRow | undefined => {
    if (row.rowid !== null) return undefined
    const key = `${row.table}:${String(row.fkid)}`
    const same = violations.filter(
      ({ table, fkid }) => table === row.table && fkid === row.fkid,
    )
    const rows = named.get(key) ?? danglingRows(runner, root, file, row)
    named.set(key, rows)
    // A different count means the lookup judged a value unlike SQLite did.
    return rows.length === same.length ? rows[same.indexOf(row)] : undefined
  }
  return violations.flatMap((row) =>
    sqliteFinding(
      {
        code: 'BDB402',
        severity: 'error',
        file,
        subject: row.table,
        ...danglingRowText(row, namedRow(row)),
      },
      disabled,
    ),
  )
}
