import { ALTER_TABLE_PATTERN } from '@/adapters/kysely/rules/ALTER_TABLE_PATTERN.js'
import { COLUMN_ACTION_PATTERN } from '@/adapters/kysely/rules/COLUMN_ACTION_PATTERN.js'
import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'

/** What an `alter table` adds or changes, each from the column's name on: `add`, MySQL's `add (...)`, `modify` and `change`, and `alter column`. */
export const alteredColumns = (statement: string): string[] => {
  const header = ALTER_TABLE_PATTERN.exec(statement)?.[0]
  if (header === undefined) return []
  return splitTopLevel(statement.slice(header.length)).flatMap((action) => {
    const verb = COLUMN_ACTION_PATTERN.exec(action)?.[0]
    if (verb === undefined) return []
    const rest = action.slice(verb.length)
    return rest.startsWith('(')
      ? splitTopLevel(rest.slice(1, balancedGroupEnd(rest, 0)))
      : [rest]
  })
}
