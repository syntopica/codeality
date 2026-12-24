import type { Expression, Super } from 'estree'

import { isTypeCast } from '@/eslint/kysely/isTypeCast.js'
import { WRAPPER_TYPES } from '@/eslint/kysely/WRAPPER_TYPES.js'
import type { WrappingNode } from '@/eslint/kysely/WrappingNode.js'

/** True when any wrapping around the expression is a cast, as in `(x as unknown as 'asc')!`. */
export const hasTypeCast = (node: Expression | Super): boolean => {
  let current = node
  while (WRAPPER_TYPES.has(current.type)) {
    if (isTypeCast(current)) return true
    current = (current as unknown as WrappingNode).expression
  }
  return false
}
