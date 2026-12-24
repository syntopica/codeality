import type ts from 'typescript'

import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** The function around a node, or its file at the top level. */
export const enclosingFunction = (
  compiler: TypeScriptModule,
  node: ts.Node,
): ts.Node => {
  let current = node.parent
  while (!compiler.isSourceFile(current) && !compiler.isFunctionLike(current))
    current = current.parent
  return current
}
