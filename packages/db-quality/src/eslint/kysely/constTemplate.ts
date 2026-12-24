import type { Scope } from 'eslint'
import type { Expression, Super, TemplateLiteral } from 'estree'

import { constInitializer } from '@/eslint/kysely/constInitializer.js'

/** The template a `const` is bound to; undefined for any other expression. */
export const constTemplate = (
  node: Expression | Super,
  scope: Scope.Scope,
): TemplateLiteral | undefined => {
  if (node.type !== 'Identifier') return undefined
  const init = constInitializer(node, scope)
  return init?.type === 'TemplateLiteral' ? init : undefined
}
