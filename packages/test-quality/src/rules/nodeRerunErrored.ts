import { lastLines } from '@/measure/lastLines.js'
import { EVIDENCE_SHOWN } from '@/model/EVIDENCE_SHOWN.js'
import type { Finding } from '@/model/Finding.js'
import type { VitestRun } from '@/model/VitestRun.js'
import { UNHANDLED_ERRORS } from '@/rules/UNHANDLED_ERRORS.js'

/**
 * The rerun under node ended with an error outside any test, such as a DOM
 * call in a promise callback. vitest still marks the file it came from as
 * passed and exits 1, so no file of that rerun counts as verified.
 */
export const nodeRerunErrored = (run: VitestRun): Finding[] => {
  const start = run.stderr.search(UNHANDLED_ERRORS)
  if (run.exitCode === 0 || start === -1) return []
  return [
    {
      rule: 'node-rerun-failed',
      severity: 'error',
      message: `the rerun under node exited ${String(run.exitCode)} with an unhandled error, which vitest charges to no test: no candidate counts as passing`,
      evidence: lastLines(run.stderr.slice(start), EVIDENCE_SHOWN),
    },
  ]
}
