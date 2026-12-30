import { pinFinding } from '../estate/pinFinding.mjs'
import { swiftToolPins } from './swiftToolPins.mjs'

/**
 * The swift jobs build codeality-swift from a release tag; each must be the
 * current one. A branch or SHA is reported as not released.
 */
export function checkSwiftPin({ codealityWorkflow, versions }) {
  const current = versions['codeality-swift']
  if (!current) return []
  return swiftToolPins({ codealityWorkflow }).flatMap((pinned) =>
    pinFinding('swift', 'codeality-swift', pinned, current),
  )
}
