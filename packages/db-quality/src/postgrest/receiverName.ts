import type ts from 'typescript'

import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** The identifier a chain of calls starts at: `q` in `q.eq('a', 1).limit(5)`. */
export const receiverName = (
  compiler: TypeScriptModule,
  node: ts.Expression,
): string | undefined => {
  let current = node
  while (
    compiler.isCallExpression(current) ||
    compiler.isPropertyAccessExpression(current)
  )
    current = current.expression
  return compiler.isIdentifier(current) ? current.text : undefined
}
