import { pinFinding } from '../estate/pinFinding.mjs'
import { goToolPin } from './goToolPin.mjs'

/**
 * The go job installs codeality-go with `go install ...@v<version>`; it must
 * be the current release. `latest`, a branch or a SHA is reported as not
 * released.
 */
export function checkGoPin({ codealityWorkflow, versions }) {
  const current = versions['codeality-go']
  const pinned = goToolPin({ codealityWorkflow })
  if (!current || !pinned) return []
  return pinFinding('go', 'codeality-go', pinned, current)
}
