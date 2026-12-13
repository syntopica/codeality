import { POLICY_CLAUSE_KEYWORD } from '@/rules/POLICY_CLAUSE_KEYWORD.js'
import type { PolicyExpressions } from '@/rules/PolicyExpressions.js'
import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'

/** The `using (...)` and `with check (...)` expressions of a normalized policy tail. */
export const policyClauses = (tail: string): PolicyExpressions => {
  const clauses: PolicyExpressions = {}
  let i = 0
  while (i < tail.length) {
    POLICY_CLAUSE_KEYWORD.lastIndex = i
    const match = POLICY_CLAUSE_KEYWORD.exec(tail)
    if (match === null) {
      i += 1
      continue
    }
    const start = POLICY_CLAUSE_KEYWORD.lastIndex - 1
    const end = balancedGroupEnd(tail, start)
    const expression = tail.slice(start, end + 1)
    if (match[1] === 'using') clauses.using = expression
    else clauses.check = expression
    i = end + 1
  }
  return clauses
}
