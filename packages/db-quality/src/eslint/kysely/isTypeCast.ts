import type { Expression, Super } from 'estree'

import type { TypeAnnotatedNode } from '@/eslint/kysely/TypeAnnotatedNode.js'

/** True for `x as T` and `<T>x`, but not for `as const`, which only keeps the type the value already has. */
export const isTypeCast = (node: Expression | Super): boolean => {
  const { type, typeAnnotation } = node as unknown as TypeAnnotatedNode
  return (
    (type === 'TSAsExpression' || type === 'TSTypeAssertion') &&
    typeAnnotation?.typeName?.name !== 'const'
  )
}
