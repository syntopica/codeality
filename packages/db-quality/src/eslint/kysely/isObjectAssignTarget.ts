import type { Rule } from 'eslint'

/** True for `x` in `Object.assign(x, source)` and in the other `Object` calls that write to their first argument. */
export const isObjectAssignTarget = (node: Rule.Node): boolean => {
  const { parent } = node
  if (parent?.type !== 'CallExpression' || parent.arguments[0] !== node)
    return false
  const { callee } = parent
  return (
    callee.type === 'MemberExpression' &&
    callee.object.type === 'Identifier' &&
    callee.object.name === 'Object' &&
    callee.property.type === 'Identifier' &&
    /^(?:assign|defineProperty|defineProperties)$/.test(callee.property.name)
  )
}
