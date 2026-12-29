import { parseWorkflow } from '../ci/parseWorkflow.mjs'

/**
 * Whether `workflow` defines job `jobId` under `jobs:`. A file that is not
 * valid YAML defines none: GitHub does not run it.
 */
export function hasJob(workflow, jobId) {
  try {
    const { jobs } = parseWorkflow({ name: 'codeality.yml', text: workflow })
    return Object.hasOwn(jobs, jobId)
  } catch {
    return false
  }
}
