import type ts from 'typescript'

import { assignedVariable } from '@/postgrest/assignedVariable.js'
import { conditionalBranches } from '@/postgrest/conditionalBranches.js'
import { enclosingFunction } from '@/postgrest/enclosingFunction.js'
import { holdsOneQuery } from '@/postgrest/holdsOneQuery.js'
import type { LaterCall } from '@/postgrest/LaterCall.js'
import { literalArgument } from '@/postgrest/literalArgument.js'
import { receiverName } from '@/postgrest/receiverName.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** The calls its own function makes on the variable a chain is assigned to: `let q = <chain>; q = q.limit(10)`. */
export const laterCalls = (
  compiler: TypeScriptModule,
  outer: ts.CallExpression,
): LaterCall[] => {
  const variable = assignedVariable(compiler, outer)
  if (variable === undefined) return []
  const scope = enclosingFunction(compiler, outer)
  const certain = holdsOneQuery(compiler, scope, variable)
  const own = new Set(conditionalBranches(compiler, outer, scope))
  const calls: LaterCall[] = []
  const visit = (node: ts.Node): void => {
    if (
      compiler.isCallExpression(node) &&
      compiler.isPropertyAccessExpression(node.expression) &&
      receiverName(compiler, node) === variable
    )
      calls.push({
        name: node.expression.name.text,
        args: node.arguments.map((arg) => literalArgument(compiler, arg)),
        branches: conditionalBranches(compiler, node, scope).filter(
          (branch) => !own.has(branch),
        ),
        certain,
      })
    compiler.forEachChild(node, visit)
  }
  visit(scope)
  return calls
}
