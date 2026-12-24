import type { Scope } from 'eslint'
import type { Expression, Super } from 'estree'

import { constCollection } from '@/eslint/kysely/constCollection.js'
import { isLiteralCollection } from '@/eslint/kysely/isLiteralCollection.js'
import { unwrapped } from '@/eslint/kysely/unwrapped.js'

/** An array literal of literals, or a `const` bound to one, so every element of it is a literal. */
export const isLiteralArray = (
  node: Expression | Super,
  scope: Scope.Scope,
): boolean => {
  const expression = unwrapped(node)
  const array =
    expression.type === 'Identifier'
      ? constCollection(expression, scope)
      : expression
  return array?.type === 'ArrayExpression' && isLiteralCollection(array)
}
