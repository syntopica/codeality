import { alteredColumns } from '@/adapters/kysely/rules/alteredColumns.js'
import { CREATE_TABLE_PATTERN } from '@/adapters/kysely/rules/CREATE_TABLE_PATTERN.js'
import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { splitSqlStatements } from '@/sql/splitSqlStatements.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'

/** Each column definition of the `create table` and `alter table` statements in the SQL, from the column's name on; table constraints are among them. */
export const columnDefinitions = (sql: string): string[] =>
  splitSqlStatements(sql).flatMap(({ text }) => {
    const create = CREATE_TABLE_PATTERN.exec(text)
    if (!create) return alteredColumns(text)
    const open = create[0].length - 1
    return splitTopLevel(text.slice(open + 1, balancedGroupEnd(text, open)))
  })
