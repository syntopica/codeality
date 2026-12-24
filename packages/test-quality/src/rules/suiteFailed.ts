import { lastLines } from '@/measure/lastLines.js'
import { EVIDENCE_SHOWN } from '@/model/EVIDENCE_SHOWN.js'
import type { Finding } from '@/model/Finding.js'
import type { VitestRun } from '@/model/VitestRun.js'

/**
 * A vitest run that did not pass. Its figures describe a broken suite, so the
 * command must not end in "no findings". vitest writes its errors to stderr;
 * the summary on stdout stands in when stderr is empty.
 */
export const suiteFailed = (run: VitestRun): Finding[] => {
  if (run.exitCode === 0) return []
  const errors = lastLines(run.stderr, EVIDENCE_SHOWN)
  return [
    {
      rule: 'suite-failed',
      severity: 'error',
      message: `vitest exited ${String(run.exitCode)}: the measurements describe a failed run`,
      evidence:
        errors.length > 0 ? errors : lastLines(run.stdout, EVIDENCE_SHOWN),
    },
  ]
}
