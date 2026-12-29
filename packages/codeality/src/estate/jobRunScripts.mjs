import { parseWorkflow } from '../ci/parseWorkflow.mjs'

/**
 * The `run:` scripts of job `jobId`, one after another; '' when the workflow
 * has no such job or is not valid YAML.
 */
export function jobRunScripts(workflow, jobId) {
  try {
    const { jobs } = parseWorkflow({ name: 'codeality.yml', text: workflow })
    return (jobs[jobId]?.steps ?? []).map((step) => step.run ?? '').join('\n')
  } catch {
    return ''
  }
}
