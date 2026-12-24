import { capsRows } from '@/postgrest/capsRows.js'
import { chainSelectCall } from '@/postgrest/chainSelectCall.js'
import { chainTable } from '@/postgrest/chainTable.js'
import { fixesUniqueKey } from '@/postgrest/fixesUniqueKey.js'
import type { PostgrestChain } from '@/postgrest/PostgrestChain.js'
import type { RuleContext } from '@/postgrest/RuleContext.js'

export const isBounded = (
  chain: PostgrestChain,
  context: RuleContext,
): boolean => {
  const calls = [...chain.calls, ...chain.laterCalls]
  if (calls.some(capsRows)) return true
  if (chainSelectCall(chain)?.args[1]?.includes('head:true')) return true
  return fixesUniqueKey(context.knowledge.get(chainTable(chain)) ?? [], calls)
}
