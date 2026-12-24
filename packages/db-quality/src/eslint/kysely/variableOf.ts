import type { Scope } from 'eslint'
import type { Identifier } from 'estree'

/** The variable an identifier refers to, from its scope outwards. */
export const variableOf = (
  identifier: Identifier,
  scope: Scope.Scope,
): Scope.Variable | undefined => {
  let current: Scope.Scope | null = scope
  while (current) {
    const variable = current.set.get(identifier.name)
    if (variable) return variable
    current = current.upper
  }
  return undefined
}
