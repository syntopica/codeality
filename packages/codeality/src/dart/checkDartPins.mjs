import { pinFinding } from '../estate/pinFinding.mjs'
import { dartToolPins } from './dartToolPins.mjs'

/**
 * Both pins must be the current pub.dev releases: the codeality_lints
 * constraint and the codeality_dart version the CI job activates. A git or
 * path source is reported as not released rather than parsed as semver.
 */
export function checkDartPins({ pubspec, codealityWorkflow, versions }) {
  return dartToolPins({ pubspec, codealityWorkflow })
    .filter(({ tool }) => versions[tool])
    .flatMap(({ tool, pinned }) =>
      pinFinding('dart', tool, pinned, versions[tool]),
    )
}
