import { automaticTriggers } from './automaticTriggers.mjs'
import { parseWorkflow } from './parseWorkflow.mjs'

/**
 * Whether a workflow file (`{ name, text }`) fires on the events code arrives
 * through: a push, a pull request or the merge queue. A schedule does not
 * count, since nothing stops a push that breaks it, and neither does a file
 * GitHub cannot parse, which never runs.
 */
export function runsOnArrivingCode(workflow) {
  let on
  try {
    on = parseWorkflow(workflow).on
  } catch {
    return false
  }
  return automaticTriggers(on).some((event) => event !== 'schedule')
}
