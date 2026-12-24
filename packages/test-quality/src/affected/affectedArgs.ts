import { COVERAGE_FLAG } from '@/model/COVERAGE_FLAG.js'
import type { RunningPlan } from '@/model/RunningPlan.js'

/**
 * The vitest argument vector for a plan that runs something. Related tests
 * cover part of the code, so the project's coverage thresholds, which describe
 * the whole suite, would fail a correct change: coverage is off unless the
 * caller passes a coverage flag (vitest rejects the same flag twice).
 */
export const affectedArgs = (
  plan: RunningPlan,
  passthrough: string[],
): string[] => {
  if (plan.kind === 'full') return ['run', ...passthrough]
  const coverage = passthrough.some((argument) => COVERAGE_FLAG.test(argument))
    ? []
    : ['--coverage.enabled=false']
  return [
    'related',
    '--run',
    '--passWithNoTests',
    ...coverage,
    ...plan.sources,
    ...passthrough,
  ]
}
