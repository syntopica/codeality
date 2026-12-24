import type { TSESTree } from '@typescript-eslint/utils'

/**
 * A Server Action: a function whose body opens with the "use server"
 * directive. It runs on the server, so no custom hook can return it.
 */
export function isServerFunction(node: TSESTree.Node): boolean {
  if (
    node.type !== 'FunctionDeclaration' &&
    node.type !== 'FunctionExpression' &&
    node.type !== 'ArrowFunctionExpression'
  ) {
    return false
  }
  return (
    node.body.type === 'BlockStatement' &&
    node.body.body.some(
      (statement) =>
        statement.type === 'ExpressionStatement' &&
        statement.directive === 'use server',
    )
  )
}
