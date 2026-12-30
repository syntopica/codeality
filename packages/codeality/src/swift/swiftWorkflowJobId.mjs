import { parseWorkflow } from '../ci/parseWorkflow.mjs'
import { workflowJobIdOf } from '../ci/workflowJobIdOf.mjs'
import { swiftJobId } from './swiftJobId.mjs'

/**
 * The job id codeality-swift init gives a project, as `SwiftJobId.swift`
 * computes it. A `swift` job that already runs in the project keeps its id: an
 * earlier release wrote every job under that name.
 */
export function swiftWorkflowJobId(workflow, projectPath) {
  try {
    const { jobs } = parseWorkflow({ name: 'codeality.yml', text: workflow })
    const runsIn = jobs.swift?.defaults?.run?.['working-directory']
    if (runsIn === projectPath) return 'swift'
  } catch {
    // An unreadable workflow holds no job to keep.
  }
  return workflowJobIdOf(workflow, projectPath, swiftJobId)
}
