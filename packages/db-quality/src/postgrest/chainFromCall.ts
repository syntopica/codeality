import type ts from 'typescript'

import { callSequence } from '@/postgrest/callSequence.js'
import { isBuiltInReceiver } from '@/postgrest/isBuiltInReceiver.js'
import { isInsideLoop } from '@/postgrest/isInsideLoop.js'
import { isStorageReceiver } from '@/postgrest/isStorageReceiver.js'
import { isStringLiteralArgument } from '@/postgrest/isStringLiteralArgument.js'
import { laterCalls } from '@/postgrest/laterCalls.js'
import type { PostgrestCall } from '@/postgrest/PostgrestCall.js'
import type { PostgrestChain } from '@/postgrest/PostgrestChain.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/**
 * The chain ending at `outer`, or undefined when no `.from('x')`/`.rpc('f')`
 * with a literal sits in it. A bare `.from('x')` has no later calls: each query
 * its variable starts is a chain of its own.
 */
export const chainFromCall = (
  compiler: TypeScriptModule,
  outer: ts.CallExpression,
  file: ts.SourceFile,
  path: string,
): PostgrestChain | undefined => {
  const { calls, receiver } = callSequence(compiler, outer)
  const rootIndex = calls.findIndex(
    (call) =>
      (call.name === 'from' || call.name === 'rpc') &&
      isStringLiteralArgument(compiler, call.node.arguments[0]),
  )
  const root = calls[rootIndex]
  if (!root) return undefined
  if (
    rootIndex === 0 &&
    (isStorageReceiver(compiler, receiver) ||
      isBuiltInReceiver(compiler, receiver))
  )
    return undefined
  const schemaCall = calls
    .slice(0, rootIndex)
    .find((call) => call.name === 'schema')
  const rest: PostgrestCall[] = calls
    .slice(rootIndex + 1)
    .map(({ name, args }) => ({ name, args }))
  return {
    path,
    line: file.getLineAndCharacterOfPosition(root.node.getStart(file)).line + 1,
    root: root.name as 'from' | 'rpc',
    schema: schemaCall ? (schemaCall.args[0] ?? '?') : 'public',
    target: root.args[0] ?? '',
    calls: rest,
    laterCalls: rest.length === 0 ? [] : laterCalls(compiler, outer),
    inLoop: isInsideLoop(compiler, outer),
    text: outer.getText(file).replaceAll(/\s+/g, ' '),
  }
}
