import type ts from 'typescript'

import type { CallChain } from '@/postgrest/CallChain.js'
import type { CollectedCall } from '@/postgrest/CollectedCall.js'
import { literalArgument } from '@/postgrest/literalArgument.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** The method calls that end at `outer`, first to last, and the expression they start on. */
export const callSequence = (
  compiler: TypeScriptModule,
  outer: ts.CallExpression,
): CallChain => {
  const calls: CollectedCall[] = []
  let current: ts.Expression = outer
  while (
    compiler.isCallExpression(current) &&
    compiler.isPropertyAccessExpression(current.expression)
  ) {
    calls.unshift({
      name: current.expression.name.text,
      args: current.arguments.map((node) => literalArgument(compiler, node)),
      node: current,
    })
    current = current.expression.expression
  }
  return { outer, calls, receiver: current }
}
