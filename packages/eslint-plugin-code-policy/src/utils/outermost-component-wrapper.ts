import type { TSESTree } from '@typescript-eslint/utils'

import { isComponentWrapperCall } from '@/utils/is-component-wrapper-call.js'

/**
 * The outermost `memo` or `forwardRef` call around a function, through any
 * nesting: `memo(forwardRef(fn))`. The node itself when it is not wrapped. Only
 * the first argument is the component; the second of `memo` compares props.
 */
export function outermostComponentWrapper(node: TSESTree.Node): TSESTree.Node {
  let outer = node
  while (
    outer.parent?.type === 'CallExpression' &&
    isComponentWrapperCall(outer.parent) &&
    outer.parent.arguments[0] === outer
  ) {
    outer = outer.parent
  }
  return outer
}
