import { pinFinding } from '../estate/pinFinding.mjs'
import { goToolPins } from './goToolPins.mjs'

/**
 * The go job installs codeality-go with `go install ...@v<version>`; it must
 * be the current release. `latest`, a branch or a SHA is reported as not
 * released.
 */
export function checkGoPin({ codealityWorkflow, jobId, versions }) {
  const current = versions['codeality-go']
  if (!current) return []
  return goToolPins({ codealityWorkflow, jobId }).flatMap((pinned) =>
    pinFinding('go', 'codeality-go', pinned, current),
  )
}
