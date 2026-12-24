import type ts from 'typescript'

import { assignedVariable } from '@/postgrest/assignedVariable.js'
import { isBoundOnce } from '@/postgrest/isBoundOnce.js'
import { queryStart } from '@/postgrest/queryStart.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/**
 * True when `variable` stands for one query all through `scope`: it gets a
 * value once, and at most one query is started on it and kept in it
 * (`q = q.select('id')`). Otherwise a call on it may belong to another query.
 */
export const holdsOneQuery = (
  compiler: TypeScriptModule,
  scope: ts.Node,
  variable: string,
): boolean => {
  let starts = 0
  const visit = (node: ts.Node): void => {
    const start = queryStart(compiler, node, variable)
    if (start && assignedVariable(compiler, start.outer) === variable)
      starts += 1
    compiler.forEachChild(node, visit)
  }
  visit(scope)
  return starts <= 1 && isBoundOnce(compiler, scope, variable)
}
