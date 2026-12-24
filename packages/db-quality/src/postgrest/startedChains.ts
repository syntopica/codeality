import type ts from 'typescript'

import { assignedVariable } from '@/postgrest/assignedVariable.js'
import { enclosingFunction } from '@/postgrest/enclosingFunction.js'
import { isBoundOnce } from '@/postgrest/isBoundOnce.js'
import { isInsideLoop } from '@/postgrest/isInsideLoop.js'
import { laterCalls } from '@/postgrest/laterCalls.js'
import type { PostgrestChain } from '@/postgrest/PostgrestChain.js'
import { queryStart } from '@/postgrest/queryStart.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/**
 * The queries started from the variable a bare `.from('x')` is assigned to:
 * `const t = db.from('x'); await t.select('id')`. Each is its own request, so
 * the limit of one says nothing about another. None when the variable may hold
 * another table. In a loop, the `.from('x')` is the chain that is reported.
 */
export const startedChains = (
  compiler: TypeScriptModule,
  outer: ts.CallExpression,
  file: ts.SourceFile,
  bare: PostgrestChain,
): PostgrestChain[] => {
  const variable = assignedVariable(compiler, outer)
  if (bare.root !== 'from' || bare.calls.length > 0 || variable === undefined)
    return []
  const scope = enclosingFunction(compiler, outer)
  if (!isBoundOnce(compiler, scope, variable)) return []
  const chains: PostgrestChain[] = []
  const visit = (node: ts.Node): void => {
    const start = queryStart(compiler, node, variable)
    if (start)
      chains.push({
        ...bare,
        line:
          file.getLineAndCharacterOfPosition(start.outer.getStart(file)).line +
          1,
        calls: start.calls.map(({ name, args }) => ({ name, args })),
        laterCalls: laterCalls(compiler, start.outer),
        inLoop: !bare.inLoop && isInsideLoop(compiler, start.outer),
        text: start.outer.getText(file).replaceAll(/\s+/g, ' '),
      })
    compiler.forEachChild(node, visit)
  }
  visit(scope)
  return chains
}
