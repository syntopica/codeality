import type { TableKey } from '@/rules/TableKey.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'
import { topLevelText } from '@/sql/topLevelText.js'
import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** The key one element of a table body (a column or a table constraint) declares, if any. */
export const tableKeyFrom = (definition: string): TableKey | undefined => {
  const [, constraint, kind, list] =
    /^(?:constraint ("[^"]+"|\S+) )?(primary key|unique)(?: nulls (?:not )?distinct)? ?\(([^)]*)\)/.exec(
      definition,
    ) ?? []
  if (list !== undefined)
    return {
      kind: kind === 'unique' ? 'unique' : 'primary key',
      name: constraint && unquotedIdentifier(constraint),
      columns: splitTopLevel(list).map(unquotedIdentifier),
    }
  const [, column, name, inline] =
    /^(?!constraint )((?:"[^"]*")+|[^\s"(),.;]+) (?:.* )??(?:constraint ("[^"]+"|\S+) )?(primary key|unique)\b/.exec(
      topLevelText(definition),
    ) ?? []
  return column === undefined
    ? undefined
    : {
        kind: inline === 'unique' ? 'unique' : 'primary key',
        name: name && unquotedIdentifier(name),
        columns: [unquotedIdentifier(column)],
      }
}
