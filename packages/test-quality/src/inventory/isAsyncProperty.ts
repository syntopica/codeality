import type { Node } from '@babel/types'

/** `asyncProperty(...)`, or fast-check 5's `property(..., async () => ...)`. */
export const isAsyncProperty = (node: Node): boolean => {
  if (node.type !== 'CallExpression') return false
  const callee =
    node.callee.type === 'MemberExpression' ? node.callee.property : node.callee
  if (callee.type !== 'Identifier') return false
  if (callee.name === 'asyncProperty') return true
  const predicate = node.arguments.at(-1)
  return (
    callee.name === 'property' &&
    (predicate?.type === 'ArrowFunctionExpression' ||
      predicate?.type === 'FunctionExpression') &&
    predicate.async
  )
}
