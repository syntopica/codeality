import type { TSESTree } from '@typescript-eslint/utils'

import { isComponentNode } from '@/utils/is-component-node.js'
import { isServerFunction } from '@/utils/is-server-function.js'

type ComponentFunction =
  | TSESTree.FunctionDeclaration
  | TSESTree.ArrowFunctionExpression
  | TSESTree.FunctionExpression

/**
 * Walks up the AST to find the nearest enclosing top-level function component.
 * Null inside a Server Action, whose code is no part of the view around it.
 */
export function getEnclosingComponent(
  node: TSESTree.Node,
): ComponentFunction | null {
  let curr: TSESTree.Node | undefined = node
  while (curr) {
    if (isServerFunction(curr)) return null
    if (
      curr !== node &&
      (curr.type === 'FunctionDeclaration' ||
        curr.type === 'ArrowFunctionExpression' ||
        curr.type === 'FunctionExpression') &&
      isComponentNode(curr)
    ) {
      return curr
    }
    curr = curr.parent
  }
  return null
}
