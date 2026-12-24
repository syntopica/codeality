import { sodaErrorText } from '@/adapters/soda/sodaErrorText.js'
import type { SodaResultsDocument } from '@/adapters/soda/SodaResultsDocument.js'

/**
 * Throws when the scan had errors, left a check without a verdict or had no
 * check at all: nothing measured is not a pass. The message carries what Soda
 * logged, since the results file is deleted; `secrets` are kept out of it.
 */
export const assertSodaEvaluated = (
  { checks, hasErrors, logs = [] }: SodaResultsDocument,
  secrets: string[],
): void => {
  const cause = sodaErrorText(logs, secrets)
  const suffix = cause === '' ? '' : `: ${cause}`
  const verdicts: unknown[] = ['pass', 'warn', 'fail']
  const unevaluated = checks
    .filter((check) => !verdicts.includes(check.outcome))
    .map((check) => check.name)
  if (unevaluated.length > 0)
    throw new Error(`soda did not evaluate: ${unevaluated.join('; ')}${suffix}`)
  if (hasErrors === true)
    throw new Error(`soda scan finished with errors${suffix}`)
  if (checks.length === 0)
    throw new Error(
      'soda evaluated no checks: checks.yml has none, or its dataset pattern matches no table',
    )
}
