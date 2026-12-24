import type { Rule } from 'eslint'

/** True for `x` in `x = 1`, `x += 1`, `x++`, `[x] = list`, `({ a: x } = object)` and `for (x of list)`. */
export const isWriteTarget = (node: Rule.Node): boolean => {
  const { parent } = node
  if (!parent) return false
  if (/^(?:Assignment|For)/.test(parent.type))
    return 'left' in parent && parent.left === node
  return (
    /^(?:ArrayPattern|RestElement|UpdateExpression)$/.test(parent.type) ||
    (parent.type === 'Property' && parent.parent.type === 'ObjectPattern')
  )
}
