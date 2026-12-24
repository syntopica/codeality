import type { Rule, Scope } from 'eslint'
import type { Expression, Identifier } from 'estree'

import { constDefinition } from '@/eslint/kysely/constDefinition.js'
import { hasLiteralType } from '@/eslint/kysely/hasLiteralType.js'

/** The initializer, its wrapping included, of a `const` whose own type is a literal; undefined for anything else. */
export const literalConstInitializer = (
  identifier: Identifier,
  scope: Scope.Scope,
  context: Rule.RuleContext,
): Expression | undefined => {
  const declarator = constDefinition(identifier, scope)?.node
  if (declarator?.id.type !== 'Identifier' || !declarator.init) return undefined
  return hasLiteralType(declarator.id, context, true)
    ? declarator.init
    : undefined
}
