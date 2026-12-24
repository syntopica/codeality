import { accessStatements } from '@/rules/accessStatements.js'
import { makeSqlFinding } from '@/rules/makeSqlFinding.js'
import type { SqlRule } from '@/rules/SqlRule.js'
import { tableStates } from '@/rules/tableStates.js'

export const tableWithoutRls: SqlRule = {
  code: 'BDB003',
  name: 'table-without-rls',
  severity: 'error',
  run: (set) =>
    [...tableStates(set, accessStatements)].flatMap(
      ([table, { created, rls }]) =>
        table.startsWith('public.') && created && rls?.enabled !== true
          ? [
              makeSqlFinding(
                tableWithoutRls,
                rls?.ref ?? created,
                table,
                `table in public ${rls ? 'has its row level security disabled' : 'never enables row level security'}: it is readable through the Data API by anyone holding the anon key`,
              ),
            ]
          : [],
    ),
}
