import type { Rule } from 'eslint'

import { WRAPPER_TYPES } from '@/eslint/kysely/WRAPPER_TYPES.js'

/** The node with every `?.`, `!`, `as`, `satisfies` or `<T>` around it. */
export const outermostWrapper = (node: Rule.Node): Rule.Node => {
  let current = node
  while (current.parent && WRAPPER_TYPES.has(current.parent.type))
    current = current.parent
  return current
}
