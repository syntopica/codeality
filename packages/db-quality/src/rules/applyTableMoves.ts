import { droppedNames } from '@/rules/droppedNames.js'
import { movedName } from '@/rules/movedName.js'
import { parseAlterTable } from '@/rules/parseAlterTable.js'

/** Follows `drop table`, `rename to` and `set schema` in whatever is kept per qualified table name. */
export const applyTableMoves = <T>(
  tables: Map<string, T>,
  text: string,
): void => {
  for (const name of droppedNames('table', text)) tables.delete(name)
  const { table, actions } = parseAlterTable(text) ?? { table: '', actions: [] }
  const current = tables.get(table)
  const moved = movedName(table, actions[0] ?? '')
  if (current === undefined || moved === undefined) return
  tables.delete(table)
  tables.set(moved, current)
}
