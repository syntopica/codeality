import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import type { FailedCapture } from '@/capture/FailedCapture.js'
import { captureFailedFinding } from '@/check/captureFailedFinding.js'
import { failurePlaceFindings } from '@/check/failurePlaceFindings.js'
import { headlineFigureFindings } from '@/check/headlineFigureFindings.js'
import { pageWidthDriftFinding } from '@/check/pageWidthDriftFinding.js'
import { phoneActionFindings } from '@/check/phoneActionFindings.js'
import { schemeDuplicateFinding } from '@/check/schemeDuplicateFinding.js'
import { siblingDriftFindings } from '@/check/siblingDriftFindings.js'
import { stressedFindings } from '@/check/stressedFindings.js'
import { textScaleIgnoredFinding } from '@/check/textScaleIgnoredFinding.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { UiQualityConfig } from '@/config/UiQualityConfig.js'
import type { Finding } from '@/model/Finding.js'
import { mergeFindings } from '@/report/mergeFindings.js'
import { toFinding } from '@/report/toFinding.js'
import { runRules } from '@/rules/runRules.js'

/** The pure half of a check: captured screens in, merged and filtered findings out. */
export const findingsFrom = (
  captured: CapturedScreen[],
  failed: FailedCapture[],
  config: UiQualityConfig,
  siteFindings: Finding[] = [],
): Finding[] => {
  // A stressed screen shows data the product does not have, so only stressedFindings reads it.
  const own = captured.filter(({ snapshot }) => !snapshot.screen.stress)
  return mergeFindings([
    ...own.flatMap(({ route, snapshot }) =>
      runRules(snapshot, route, config).map((raw) =>
        toFinding(raw, snapshot.screen),
      ),
    ),
    ...stressedFindings(captured, config),
    ...failed.map(captureFailedFinding),
    ...siteFindings,
    ...failurePlaceFindings(own, config.enable),
    ...headlineFigureFindings(own),
    ...phoneActionFindings(own),
    ...siblingDriftFindings(own, config.siblings ?? []),
    ...[
      pageWidthDriftFinding(own, config.enable),
      schemeDuplicateFinding(own),
      textScaleIgnoredFinding(own),
    ].filter((finding): finding is Finding => finding !== null),
  ]).filter((finding) => !isDisabled(finding, config.disable))
}
