import { parseObsoleteSnapshots } from '@/measure/parseObsoleteSnapshots.js'
import type { Finding } from '@/model/Finding.js'

/**
 * Snapshots no test asserts any more. Vitest passes the run and only says so
 * in its summary, so they pile up as stale files that reviewers still read.
 * `vitest run -u` removes them.
 */
export const obsoleteSnapshots = (stdout: string): Finding[] => {
  const { count, files, lines } = parseObsoleteSnapshots(stdout)
  if (count + files === 0) return []
  const parts = [
    ...(files > 0
      ? [`${String(files)} snapshot file${files === 1 ? '' : 's'}`]
      : []),
    ...(count > 0
      ? [`${String(count)} snapshot${count === 1 ? '' : 's'}`]
      : []),
  ]
  return [
    {
      rule: 'obsolete-snapshots',
      severity: 'error',
      message: `${parts.join(' and ')} ${count + files === 1 ? 'is' : 'are'} obsolete: no test asserts them`,
      evidence: lines,
    },
  ]
}
