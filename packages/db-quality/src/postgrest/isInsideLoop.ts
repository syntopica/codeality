import type ts from 'typescript'

import { isIterationCallback } from '@/postgrest/isIterationCallback.js'
import { runsOncePerLoop } from '@/postgrest/runsOncePerLoop.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** Walks up to the enclosing function; a loop statement or an iteration callback on the way means the query runs once per item. */
export const isInsideLoop = (
  compiler: TypeScriptModule,
  node: ts.Node,
): boolean => {
  let child = node
  let current: ts.Node = node.parent
  while (!compiler.isSourceFile(current)) {
    if (
      compiler.isIterationStatement(current, false) &&
      !runsOncePerLoop(compiler, current, child)
    )
      return true
    if (isIterationCallback(compiler, current)) return true
    if (compiler.isFunctionLike(current)) return false
    child = current
    current = current.parent
  }
  return false
}
