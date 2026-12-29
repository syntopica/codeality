import { UI_MEASUREMENT_POLICY } from '@/baseline/UI_MEASUREMENT_POLICY.js'
import { withDisclosureBaselines } from '@/baseline/withDisclosureBaselines.js'
import { isUnmeasured } from '@/check/isUnmeasured.js'
import type { Finding } from '@/model/Finding.js'
import type { BaselineFile } from '@syntopica/gate-kit/BaselineFile'
import type { ClassifiedFindings } from '@syntopica/gate-kit/ClassifiedFindings'
import { classifyFindings } from '@syntopica/gate-kit/classifyFindings'

/**
 * The findings of a run against the baseline. A screen that did not load, or an
 * audit that timed out, is never known debt, whatever an older baseline
 * recorded: nothing was measured, so accepting it passed a run with the server
 * down.
 */
export const classifyRun = (
  findings: Finding[],
  baseline: BaselineFile,
): ClassifiedFindings<Finding> => {
  const measured = findings.filter((finding) => !isUnmeasured(finding))
  const classified = classifyFindings(
    measured,
    withDisclosureBaselines(measured, baseline),
    UI_MEASUREMENT_POLICY,
  )
  classified.new.unshift(...findings.filter(isUnmeasured))
  return classified
}
