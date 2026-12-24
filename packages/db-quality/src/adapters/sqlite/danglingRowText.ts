import type { DanglingRowWording } from '@/adapters/sqlite/DanglingRowWording.js'
import type { ForeignKeyCheckRow } from '@/adapters/sqlite/ForeignKeyCheckRow.js'
import type { NamedDanglingRow } from '@/adapters/sqlite/NamedDanglingRow.js'
import { SHOWN_LENGTH } from '@/adapters/sqlite/SHOWN_LENGTH.js'

/**
 * The message and fingerprint context of a violation. A WITHOUT ROWID table
 * has no rowid to give, so its row goes by primary key, long values shortened
 * in the message only. The context of any other row stays as it always was,
 * because recorded baselines hold it.
 */
export const danglingRowText = (
  { table, rowid, parent }: ForeignKeyCheckRow,
  named: NamedDanglingRow | undefined,
): DanglingRowWording => {
  if (rowid !== null || !named)
    return {
      message: `row ${String(rowid)} references missing ${parent}`,
      context: `${table}:${String(rowid)}:${parent}`,
    }
  const { values, through } = named
  const shown = Object.entries(values).map(([name, value]) =>
    value.length > SHOWN_LENGTH
      ? `${name}=${value.slice(0, SHOWN_LENGTH)}...`
      : `${name}=${value}`,
  )
  return {
    message: `row (${shown.join(', ')}) references missing ${parent} through ${through.join(', ')}`,
    context: JSON.stringify([table, Object.entries(values), through, parent]),
  }
}
