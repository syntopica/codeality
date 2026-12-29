import { worsenedLines } from '@/baseline/worsenedLines.js'
import type { Finding } from '@/model/Finding.js'
import { renderFindings } from '@/report/renderFindings.js'
import type { BaselineFile } from '@syntopica/gate-kit/BaselineFile'
import type { ClassifiedFindings } from '@syntopica/gate-kit/ClassifiedFindings'

/**
 * The counts line, then the new findings when there are any. Known findings
 * measured worse than recorded are counted among the new and named apart,
 * with each screen that rose under them. A
 * `partial` run did not measure every route, so what it did not see is not
 * counted as resolved.
 */
export const renderClassified = (
  classified: ClassifiedFindings<Finding>,
  baseline: BaselineFile,
  partial = false,
): string => {
  const worsened =
    classified.worsened.length > 0
      ? ` (${String(classified.worsened.length)} worse than recorded)`
      : ''
  const resolved = partial
    ? ''
    : `, ${String(classified.resolved.length)} resolved`
  const counts = `${String(classified.new.length)} new${worsened}, ${String(classified.known.length)} known${resolved}`
  return classified.new.length > 0
    ? `${counts}\n${renderFindings(classified.new, (finding) =>
        classified.worsened.includes(finding)
          ? worsenedLines(finding, baseline)
          : [],
      )}`
    : counts
}
