import type ts from 'typescript'

import { receiverName } from '@/postgrest/receiverName.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** True when `node` is still the query `variable` holds: `q`, `q.eq('a', 1)` or `x ? q.eq('a', x) : q`. */
export const continuesQuery = (
  compiler: TypeScriptModule,
  node: ts.Expression,
  variable: string,
): boolean =>
  compiler.isConditionalExpression(node)
    ? continuesQuery(compiler, node.whenTrue, variable) &&
      continuesQuery(compiler, node.whenFalse, variable)
    : receiverName(compiler, node) === variable
