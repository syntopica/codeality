import { SQL_TYPE_ALIASES } from '@/rules/SQL_TYPE_ALIASES.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'
import { topLevelText } from '@/sql/topLevelText.js'

/** The arguments that identify a function: defaults, modes, type modifiers and `out` ones removed. */
export const functionArguments = (list: string): string[] =>
  splitTopLevel(list)
    .filter((argument) => !argument.startsWith('out '))
    .map((argument) => {
      const plain = topLevelText(argument)
        .replace(/ default\b.*$|:?=.*$/, '')
        .replace(/^(?:in|inout|variadic) /, '')
        .replaceAll('"', '')
        .replace(/\b(?:public|pg_catalog)\./, '')
      return SQL_TYPE_ALIASES.reduce(
        (text, [pattern, name]) => text.replace(pattern, name),
        plain,
      ).trim()
    })
