import { automaticTriggers } from './automaticTriggers.mjs'
import { resolveStepDirectory } from './resolveStepDirectory.mjs'

/**
 * Every `run:` step of the parsed workflows, with whether an automatic
 * trigger reaches it (directly, or through a caller's
 * `uses: ./.github/workflows/<file>`) and whether it can fail the run
 * (`continue-on-error` on the step or job, or a command ending in
 * `|| true` / `|| exit 0`, makes it not enforcing). Also returns which
 * workflows are automatic.
 */
export function traceWorkflows(workflows) {
  const automatic = new Set(
    workflows
      .filter((workflow) => automaticTriggers(workflow.on).length)
      .map((workflow) => workflow.name),
  )
  const local = /^\.\/\.github\/workflows\/([^@\s]+)$/
  for (let changed = true; changed;) {
    changed = false
    for (const workflow of workflows) {
      if (!automatic.has(workflow.name)) continue
      for (const job of Object.values(workflow.jobs)) {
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
      // A checkout that names no other repository is this one.
      const checkout = (job?.steps ?? []).find(
        (step) =>
          step?.uses?.startsWith('actions/checkout@') && !step.with?.repository,
      )?.with?.path
      for (const [index, step] of (job?.steps ?? []).entries()) {
        if (typeof step?.run !== 'string') continue
        const { text, workingDirectory } = resolveStepDirectory({
          text: step.run.trim(),
          directory:
            step['working-directory'] ??
            job.defaults?.run?.['working-directory'] ??
            workflow.defaults?.run?.['working-directory'],
          checkout,
        })
        commands.push({
          text,
          workflow: workflow.name,
          job: jobId,
          step: index,
          line: workflow.lineOf(['jobs', jobId, 'steps', index, 'run']),
          workingDirectory,
          automatic: automatic.has(workflow.name),
          enforcing:
            step['continue-on-error'] !== true &&
            job['continue-on-error'] !== true &&
            !/\|\|\s*(?:true|exit\s+0|:)\s*$/.test(text),
        })
      }
    }
  }
  return {
    commands,
    workflows: workflows.map((workflow) => ({
      name: workflow.name,
      automatic: automatic.has(workflow.name),
    })),
  }
}
