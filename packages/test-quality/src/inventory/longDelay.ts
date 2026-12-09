import type { CallExpression } from '@babel/types'

import { sleepFunctionName } from '@/inventory/sleepFunctionName.js'

export const longDelay = (
  call: CallExpression,
  positions: Map<string, number>,
  file: string,
): string[] => {
  const name = sleepFunctionName(call.callee)
  if (!name) return []
  const index = positions.get(name)
  const argument = index === undefined ? undefined : call.arguments[index]
  return argument?.type === 'NumericLiteral' && argument.value > 1000
    ? [
        `${file}:${String(call.loc?.start.line ?? 1)}: ${name}(${String(argument.value)} ms)`,
      ]
    : []
}
