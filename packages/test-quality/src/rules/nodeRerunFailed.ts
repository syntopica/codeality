import { lastLines } from '@/measure/lastLines.js'
import { EVIDENCE_SHOWN } from '@/model/EVIDENCE_SHOWN.js'
import type { Finding } from '@/model/Finding.js'
import type { VitestRun } from '@/model/VitestRun.js'

/** The rerun under node wrote no report, so no candidate was checked. */
export const nodeRerunFailed = (run: VitestRun): Finding => ({
  rule: 'node-rerun-failed',
  severity: 'error',
  message: `the rerun under node exited ${String(run.exitCode)} without a report: no candidate was checked`,
  evidence: lastLines(run.stderr, EVIDENCE_SHOWN),
})
