import { AUTH_CALL } from '@/rules/AUTH_CALL.js'
import { enclosingSelect } from '@/rules/enclosingSelect.js'
import { isEvaluatedOnce } from '@/rules/isEvaluatedOnce.js'

/** True when a policy expression calls `auth.uid()` or `auth.jwt()` once per row: outside a scalar subquery that PostgreSQL evaluates once. */
export const hasUnwrappedAuthCall = (expression: string): boolean =>
  [...expression.matchAll(AUTH_CALL)].some(({ index }) => {
    const select = enclosingSelect(expression, index)
    return select === undefined || !isEvaluatedOnce(select)
  })
