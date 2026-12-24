import type { TSESTree } from '@typescript-eslint/utils'

/**
 * The declaration an exported expression hands over: `Foo` for `Foo`,
 * `Foo satisfies Meta`, `memo(Foo, areEqual)` and `withA(withB(Foo))`. The
 * first argument of a wrapper is the unit, the others configure the wrapper.
 * Null when the expression names no binding.
 */
export function exportedReferenceName(
  node: TSESTree.Node | undefined,
): string | null {
  if (!node) return null
  if (node.type === 'Identifier') return node.name
  if (
    node.type === 'TSAsExpression' ||
    node.type === 'TSSatisfiesExpression' ||
    node.type === 'TSNonNullExpression'
  ) {
    return exportedReferenceName(node.expression)
  }
  if (node.type === 'CallExpression') {
    return exportedReferenceName(node.arguments[0])
  }
  return null
}
