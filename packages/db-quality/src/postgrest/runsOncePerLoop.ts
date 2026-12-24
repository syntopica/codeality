import type ts from 'typescript'

import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** True for the part of a loop header that runs before the first iteration: the source of a for...of or for...in, the initializer of a for. */
export const runsOncePerLoop = (
  compiler: TypeScriptModule,
  loop: ts.IterationStatement,
  part: ts.Node,
): boolean => {
  if (compiler.isForOfStatement(loop) || compiler.isForInStatement(loop))
    return loop.expression === part
  return compiler.isForStatement(loop) && loop.initializer === part
}
