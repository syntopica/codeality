import { relative } from 'node:path'

import type { RunningPlan } from '@/model/RunningPlan.js'
import type { SelectedRun } from '@/model/SelectedRun.js'

/**
 * The closing line of a passing run: how much ran, and that the full gate did
 * not, or that nothing reached the changes, so zero tests never reads as a pass.
 */
export const affectedOutcome = (
  plan: RunningPlan,
  run: SelectedRun,
  root: string,
): string => {
  if (run.testFiles === null) {
    return 'affected: vitest passed but wrote no JSON report, so whether a test reaches these changes is unknown; the full gate has not run\n'
  }
  if (run.testFiles > 0) {
    return `affected: ${String(run.testFiles)} test file(s) passed; the full gate has not run\n`
  }
  const reached =
    plan.kind === 'related'
      ? plan.sources.map((path) => relative(root, path)).join(', ')
      : 'the suite'
  return `affected: no test reaches ${reached}; these changes are untested\n`
}
