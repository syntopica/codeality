import type { CallExpression } from '@babel/types'

/** Limit qualified timer names to the browser or Node global. */
export const sleepFunctionName = (
  callee: CallExpression['callee'],
): string | undefined => {
  if (callee.type === 'Identifier') return callee.name
  if (
    callee.type !== 'MemberExpression' ||
    callee.computed ||
    callee.object.type !== 'Identifier' ||
    callee.property.type !== 'Identifier'
  )
    return undefined
  return ['window', 'globalThis', 'global'].includes(callee.object.name) &&
    callee.property.name === 'setTimeout'
    ? 'setTimeout'
    : undefined
}
