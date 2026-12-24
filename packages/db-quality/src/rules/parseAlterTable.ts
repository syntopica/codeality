import type { AlterTable } from '@/rules/AlterTable.js'
import { qualifiedName } from '@/sql/qualifiedName.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'

/** The table and actions of a normalized `alter table`, undefined for any other statement. */
export const parseAlterTable = (text: string): AlterTable | undefined => {
  const [, table = '', actions = ''] =
    /^alter table (?:if exists )?(?:only )?((?:(?:"[^"]*")+|[^\s"(),.;]+)(?:\.(?:(?:"[^"]*")+|[^\s"(),.;]+))?) (?:\* )?(.+)$/.exec(
      text,
    ) ?? []
  return table === ''
    ? undefined
    : { table: qualifiedName(table), actions: splitTopLevel(actions) }
}
