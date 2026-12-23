import type { CallExpression } from '@babel/types'

/** `fc.assert(...)` or an imported `assert(...)`, given fast-check's local names. */
export const isFastCheckAssert = (
  { callee }: CallExpression,
  names: ReadonlySet<string>,
): boolean => {
  if (callee.type === 'Identifier') return names.has(callee.name)
  return (
    callee.type === 'MemberExpression' &&
    callee.object.type === 'Identifier' &&
    names.has(callee.object.name) &&
    callee.property.type === 'Identifier' &&
    callee.property.name === 'assert'
  )
}
