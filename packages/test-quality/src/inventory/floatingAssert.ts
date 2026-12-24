import { type Node, traverseFast } from '@babel/types'

import { isAsyncProperty } from '@/inventory/isAsyncProperty.js'
import { isFastCheckAssert } from '@/inventory/isFastCheckAssert.js'

/**
 * The line of a statement that is only an `assert` call of fast-check over an
 * asynchronous property. An awaited, returned, assigned or chained call is
 * another kind of node, so it is not matched. `void` before the call only
 * silences a linter: nothing waits for the promise.
 */
export const floatingAssert = (
  node: Node,
  names: ReadonlySet<string>,
): number[] => {
  if (node.type !== 'ExpressionStatement') return []
  const { expression } = node
  const call =
    expression.type === 'UnaryExpression' && expression.operator === 'void'
      ? expression.argument
      : expression
  if (call.type !== 'CallExpression' || !isFastCheckAssert(call, names)) {
    return []
  }
  const [property] = call.arguments
  if (!property) return []
  const asynchronous: Node[] = []
  traverseFast(property, (inner) => {
    if (isAsyncProperty(inner)) asynchronous.push(inner)
  })
  return asynchronous.length > 0 ? [node.loc?.start.line ?? 0] : []
}
