import { checkActionPins } from './checkActionPins.mjs'
import { checkCiWorkflow } from './checkCiWorkflow.mjs'
import { checkCoverageThresholds } from './checkCoverageThresholds.mjs'
import { checkGateCoverage } from './checkGateCoverage.mjs'
import { checkHooksInstalled } from './checkHooksInstalled.mjs'
import { checkLintFlag } from './checkLintFlag.mjs'
import { checkSlowTestReporter } from './checkSlowTestReporter.mjs'
import { checkTsconfigPresets } from './checkTsconfigPresets.mjs'
import { checkTsconfigProjects } from './checkTsconfigProjects.mjs'
import { checkVersionRanges } from './checkVersionRanges.mjs'

/**
 * The npm conformance checks in report order: the wiring failures that make
 * other gates unreachable come first. Shared by `runConformance` (the legacy
 * `--check`) and `doctor`, which wraps each one as a check descriptor.
 */
export const CONFORMANCE_CHECKS = [
  checkLintFlag,
  checkGateCoverage,
  checkTsconfigProjects,
  checkTsconfigPresets,
  checkCiWorkflow,
  checkActionPins,
  checkCoverageThresholds,
  checkSlowTestReporter,
  checkHooksInstalled,
  checkVersionRanges,
]
