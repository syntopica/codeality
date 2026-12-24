import type { Scope } from 'eslint'
import type { Identifier } from 'estree'

import type { ConstVariableDefinition } from '@/eslint/kysely/ConstVariableDefinition.js'
import { variableOf } from '@/eslint/kysely/variableOf.js'

/** The single `const` definition the identifier refers to; undefined for anything else. */
export const constDefinition = (
  identifier: Identifier,
  scope: Scope.Scope,
): ConstVariableDefinition | undefined => {
  const definitions = variableOf(identifier, scope)?.defs ?? []
  const definition = definitions[0]
  return definitions.length === 1 &&
    definition?.type === 'Variable' &&
    definition.parent.kind === 'const'
    ? definition
    : undefined
}
