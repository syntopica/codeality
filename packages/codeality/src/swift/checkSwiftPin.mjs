import { pinFinding } from '../estate/pinFinding.mjs'
import { swiftToolPin } from './swiftToolPin.mjs'

/**
 * The swift job builds codeality-swift from a release tag; it must be the
 * current one. A branch or SHA is reported as not released.
 */
export function checkSwiftPin({ codealityWorkflow, versions }) {
  const current = versions['codeality-swift']
  const pinned = swiftToolPin({ codealityWorkflow })
  if (!current || pinned === undefined) return []
  return pinFinding('swift', 'codeality-swift', pinned, current)
}
