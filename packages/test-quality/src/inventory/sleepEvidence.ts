import { parse } from '@babel/parser'
import { type CallExpression, traverseFast } from '@babel/types'

import { longDelay } from '@/inventory/longDelay.js'
import { promiseTimerNames } from '@/inventory/promiseTimerNames.js'

/** A file that configures fake timers cannot establish a real wait statically. */
export const sleepEvidence = (file: string, source: string): string[] => {
  if (!/\b(?:sleep|setTimeout)\b/.test(source)) return []
  const calls: CallExpression[] = []
  const positions = new Map([
    ['sleep', 0],
    ['setTimeout', 1],
  ])
  try {
    const tree = parse(source, {
      sourceType: 'unambiguous',
      plugins: [
        'typescript',
        ...(/\.[cm]?ts$/.test(file) ? ([] as const) : (['jsx'] as const)),
        'decorators-legacy',
      ],
    })
    traverseFast(tree, (node) => {
      if (node.type === 'ImportDeclaration') {
        for (const name of promiseTimerNames(node)) positions.set(name, 0)
      }
      if (node.type === 'CallExpression') calls.push(node)
    })
  } catch {
    return []
  }
  if (
    calls.some(
      ({ callee }) =>
        callee.type === 'MemberExpression' &&
        callee.property.type === 'Identifier' &&
        callee.property.name === 'useFakeTimers',
    )
  )
    return []
  return calls.flatMap((call) => longDelay(call, positions, file))
}
