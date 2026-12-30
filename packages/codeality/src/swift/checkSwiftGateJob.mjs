import { hasJob } from '../estate/hasJob.mjs'

/** The root codeality.yml must hold the job codeality-swift init writes for this project. */
export function checkSwiftGateJob({ codealityWorkflow, jobId }) {
  if (codealityWorkflow && hasJob(codealityWorkflow, jobId)) return []
  return [
    {
      id: 'swift-gate-job-missing',
      level: 'error',
      message: codealityWorkflow
        ? `codeality.yml has no ${jobId} job`
        : 'no .github/workflows/codeality.yml',
      detail: 'Run `codeality-swift init --ci --apply`.',
    },
  ]
}
