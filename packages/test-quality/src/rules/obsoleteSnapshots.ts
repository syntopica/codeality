import { parseObsoleteSnapshots } from '@/measure/parseObsoleteSnapshots.js'
import type { Finding } from '@/model/Finding.js'

/**
 * Snapshots no test asserts any more. Vitest passes the run and only says so
 * in its summary, so they pile up as stale files that reviewers still read.
 * `vitest run -u` removes them.
 */
export const obsoleteSnapshots = (stdout: string): Finding[] => {
  const obsolete = parseObsoleteSnapshots(stdout)
  if (obsolete === null || obsolete.count === 0) return []
  return [
    {
      rule: 'obsolete-snapshots',
      severity: 'error',
      message: `${String(obsolete.count)} snapshot${obsolete.count === 1 ? ' is' : 's are'} obsolete: no test asserts them`,
      evidence: obsolete.lines,
    },
  ]
}
