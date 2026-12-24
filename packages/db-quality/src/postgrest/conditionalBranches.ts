import type ts from 'typescript'

import { isConditionalPart } from '@/postgrest/isConditionalPart.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** The conditional parts of `scope` around `node`, each by the position it starts at. */
export const conditionalBranches = (
  compiler: TypeScriptModule,
  node: ts.Node,
  scope: ts.Node,
): number[] => {
  const branches: number[] = []
  let current = node
  while (current !== scope && current.parent !== scope) {
    if (isConditionalPart(compiler, current))
      branches.push(
        compiler.isCaseOrDefaultClause(current.parent)
          ? current.parent.pos
          : current.pos,
      )
    current = current.parent
  }
  return branches
}
