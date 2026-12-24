import type ts from 'typescript'

import type { CollectedCall } from '@/postgrest/CollectedCall.js'

/** The method calls that end at `outer`, first to last, and the expression they start on. */
export type CallChain = {
  outer: ts.CallExpression
  calls: CollectedCall[]
  receiver: ts.Expression
}
