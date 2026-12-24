import type ts from 'typescript'

import type { CallChain } from '@/postgrest/CallChain.js'
import { callSequence } from '@/postgrest/callSequence.js'
import { isInnerCall } from '@/postgrest/isInnerCall.js'
import { QUERY_STARTS } from '@/postgrest/QUERY_STARTS.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** The calls of a query that `node` starts on `variable`: `t.select('id').limit(1)`; undefined for any other node. */
export const queryStart = (
  compiler: TypeScriptModule,
  node: ts.Node,
  variable: string,
): CallChain | undefined => {
  if (!compiler.isCallExpression(node) || isInnerCall(compiler, node))
    return undefined
  const chain = callSequence(compiler, node)
  const { calls, receiver } = chain
  return compiler.isIdentifier(receiver) &&
    receiver.text === variable &&
    QUERY_STARTS.has(calls[0]?.name ?? '')
    ? chain
    : undefined
}
