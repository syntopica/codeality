import { automaticTriggers } from './automaticTriggers.mjs'
import { expandMatrix } from './expandMatrix.mjs'
import { jobSteps } from './jobSteps.mjs'
import { neverRuns } from './neverRuns.mjs'
import { resolveStepDirectory } from './resolveStepDirectory.mjs'
import { runnableShell } from './runnableShell.mjs'
import { skipsBranch } from './skipsBranch.mjs'
import { splitEnforcing } from './splitEnforcing.mjs'

/**
 * Every command of the `run:` steps of the parsed workflows, with whether an
 * automatic trigger reaches it (directly, or through a caller's
 * `uses: ./.github/workflows/<file>`) and whether it can fail the run
 * (`continue-on-error` on the step or job, or a line ending in `|| true` /
 * `|| exit 0`, makes it not enforcing: a step with both kinds of line gives
 * two commands). Jobs and steps with `if: false`, comments and printed text
 * are left out. The steps of a local composite action (`actions`) count as
 * steps of the job, and `${{ matrix.x }}` stands for each literal value. Also
 * returns which workflows are automatic. With `branch`, the default branch, a
 * workflow whose filters leave it out is not.
 */
export function traceWorkflows(workflows, actions = [], branch = null) {
  const filtered = new Set(
    workflows
      .filter((workflow) => branch && skipsBranch(workflow.on, branch))
      .map((workflow) => workflow.name),
  )
  const automatic = new Set(
    workflows
      .filter(
        (workflow) =>
          automaticTriggers(workflow.on).length && !filtered.has(workflow.name),
      )
      .map((workflow) => workflow.name),
  )
  const local = /^\.\/\.github\/workflows\/([^@\s]+)$/
  for (let changed = true; changed;) {
    changed = false
    for (const workflow of workflows) {
      if (!automatic.has(workflow.name)) continue
      for (const job of Object.values(workflow.jobs)) {
        if (neverRuns(job)) continue
        const called = local.exec(job?.uses ?? '')?.[1]
        if (called && !automatic.has(called)) {
          automatic.add(called)
          changed = true
        }
      }
    }
  }

  const commands = []
  for (const workflow of workflows) {
    for (const [jobId, job] of Object.entries(workflow.jobs)) {
      if (neverRuns(job)) continue
      // A checkout that names no other repository is this one.
      const checkout = (job?.steps ?? []).find(
        (step) =>
          step?.uses?.startsWith('actions/checkout@') && !step.with?.repository,
      )?.with?.path
      for (const run of jobSteps({
        steps: job?.steps,
        actions,
        checkout,
      })) {
        const { step, index } = run
        if (typeof step?.run !== 'string') continue
        // A composite action does not take the defaults of the job.
        const fallback = run.composite
          ? undefined
          : (job.defaults?.run?.['working-directory'] ??
            workflow.defaults?.run?.['working-directory'])
        const { text, workingDirectory } = resolveStepDirectory({
          text: runnableShell(expandMatrix(step.run, job)),
          directory: step['working-directory'] ?? fallback,
          checkout,
        })
        const canFail =
          !run.continueOnError &&
          step['continue-on-error'] !== true &&
          job['continue-on-error'] !== true
        for (const part of splitEnforcing(text)) {
          commands.push({
            text: part.text,
            workflow: workflow.name,
            job: jobId,
            step: index,
            line: workflow.lineOf([
              'jobs',
              jobId,
              'steps',
              index,
              run.composite ? 'uses' : 'run',
            ]),
            workingDirectory,
            automatic: automatic.has(workflow.name),
            enforcing: canFail && part.enforcing,
          })
        }
      }
    }
  }
  return {
    commands,
    workflows: workflows.map((workflow) => ({
      name: workflow.name,
      automatic: automatic.has(workflow.name),
      // Set where only the branch filters keep the workflow from running.
      ...(filtered.has(workflow.name) &&
        !automatic.has(workflow.name) && { skips: branch }),
    })),
  }
}
