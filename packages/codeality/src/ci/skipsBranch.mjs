import { admitsBranch } from './admitsBranch.mjs'
import { automaticTriggers } from './automaticTriggers.mjs'

/**
 * Whether the branch filters of a workflow keep every automatic event away
 * from `branch`: it has triggers, and none of them ever runs for that branch.
 * A schedule has no filter, and runs on the default branch.
 */
export function skipsBranch(on, branch) {
  const events = automaticTriggers(on)
  if (!events.length || typeof on !== 'object' || Array.isArray(on)) {
    return false
  }
  return events.every(
    (event) => event !== 'schedule' && !admitsBranch(on[event], branch),
  )
}
