import type { DurationBreakdown } from '@/model/DurationBreakdown.js'
import type { Finding } from '@/model/Finding.js'
import { SETUP_SHARE } from '@/model/SETUP_SHARE.js'

/**
 * The suite spends more running setup files than running tests. Setup runs
 * once per file, so whatever it imports is paid by every file: look for
 * modules only some projects need, such as DOM matchers in a node project.
 */
export const setupDominates = (
  breakdown: DurationBreakdown | null,
): Finding[] => {
  const setup = breakdown?.phases['setup'] ?? 0
  const tests = breakdown?.phases['tests'] ?? 0
  if (setup < SETUP_SHARE || setup <= tests) return []
  return [
    {
      rule: 'setup-dominates',
      severity: 'error',
      message: `setup files are ${String(setup)}% of the work; running tests is ${String(tests)}%`,
      evidence: Object.entries(breakdown?.phases ?? {}).map(
        ([phase, share]) => `${phase} ${String(share)}%`,
      ),
    },
  ]
}
