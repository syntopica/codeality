import type ts from 'typescript'

import { assignedVariable } from '@/postgrest/assignedVariable.js'
import { enclosingFunction } from '@/postgrest/enclosingFunction.js'
import { literalArgument } from '@/postgrest/literalArgument.js'
import type { PostgrestCall } from '@/postgrest/PostgrestCall.js'
import { receiverName } from '@/postgrest/receiverName.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** The calls its own function makes on the variable a chain is assigned to: `let q = <chain>; q = q.limit(10)`. */
export const laterCalls = (
  compiler: TypeScriptModule,
  outer: ts.CallExpression,
): PostgrestCall[] => {
  const variable = assignedVariable(compiler, outer)
  if (variable === undefined) return []
  const calls: PostgrestCall[] = []
  const visit = (node: ts.Node): void => {
    if (
      compiler.isCallExpression(node) &&
      compiler.isPropertyAccessExpression(node.expression) &&
      receiverName(compiler, node) === variable
    )
      calls.push({
        name: node.expression.name.text,
        args: node.arguments.map((arg) => literalArgument(compiler, arg)),
      })
    compiler.forEachChild(node, visit)
  }
  visit(enclosingFunction(compiler, outer))
  return calls
}
