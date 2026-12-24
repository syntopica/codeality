import type { SodaResultsDocument } from '@/adapters/soda/SodaResultsDocument.js'

/** Throws when the scan had errors or left a check without a verdict: nothing measured is not a pass. */
export const assertSodaEvaluated = ({
  checks,
  hasErrors,
}: SodaResultsDocument): void => {
  const verdicts: unknown[] = ['pass', 'warn', 'fail']
  const unevaluated = checks
    .filter((check) => !verdicts.includes(check.outcome))
    .map((check) => check.name)
  if (unevaluated.length > 0)
    throw new Error(`soda did not evaluate: ${unevaluated.join('; ')}`)
  if (hasErrors === true) throw new Error('soda scan finished with errors')
}
