import type { Rule, Scope } from 'eslint'
import type { Expression, Super } from 'estree'

import { hasLiteralType } from '@/eslint/kysely/hasLiteralType.js'
import { hasTypeCast } from '@/eslint/kysely/hasTypeCast.js'
import { literalConstInitializer } from '@/eslint/kysely/literalConstInitializer.js'
import { unwrapped } from '@/eslint/kysely/unwrapped.js'

// `const dir = input as 'asc' | 'desc'` has a literal type nothing checked, so
// the value under the cast is what must be fixed. A `const` that only renames
// another one is followed to it. A `const` declared `string` and narrowed by a
// comparison later is not concerned: its own type is not a literal.
/** The value under the cast that gave a `const` its literal type; undefined when no cast of an unchecked value did. */
export const constCastSource = (
  node: Expression | Super,
  scope: Scope.Scope,
  context: Rule.RuleContext,
): Expression | undefined => {
  const seen = new Set<Expression>()
  let current = node
  while (current.type === 'Identifier') {
    const at = current === node ? scope : context.sourceCode.getScope(current)
    const init = literalConstInitializer(current, at, context)
    if (!init) return undefined
    const source = unwrapped(init) as Expression
    if (seen.has(source)) return source
    if (hasTypeCast(init) && !hasLiteralType(source, context, true))
      return source
    seen.add(source)
    current = source
  }
  return undefined
}
