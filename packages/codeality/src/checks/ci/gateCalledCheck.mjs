import { parseWorkflow } from '../../ci/parseWorkflow.mjs'
import { traceWorkflows } from '../../ci/traceWorkflows.mjs'
import { readWorkflows } from '../../conformance/readWorkflows.mjs'
import { originDefaultBranch } from '../../git/originDefaultBranch.mjs'

const NAME = 'codeality.yml'

/**
 * Something runs codeality.yml. The Dart, Go and Swift `init` write it as a
 * reusable workflow, so a repository with CI of its own has to call it, and
 * until it does the gate job exists and never runs.
 */
export function gateCalledCheck(ecosystem) {
  return {
    id: 'ci:gate-called',
    ecosystem,
    scope: 'project',
    description:
      'A workflow that runs on push or pull_request of the default branch calls .github/workflows/codeality.yml, directly or through other reusable workflows, or that one does itself.',
    applies: (ctx) => ctx.project.adopted,
    async inspect(ctx) {
      const workflows = await readWorkflows(ctx.repo.root)
      // No file at all is the missing gate job's finding.
      if (!workflows.some(({ name }) => name === NAME)) return []
      const traced = traceWorkflows(
        workflows.map((workflow) => parseWorkflow(workflow)),
        [],
        await originDefaultBranch(ctx.repo.root),
      )
      const runs = traced.workflows.some(
        ({ name, automatic }) => name === NAME && automatic,
      )
      if (runs) return []
      return [
        {
          id: 'ci:gate-called',
          level: 'error',
          actual: `nothing calls ${NAME}`,
          expected: `a job with uses: ./.github/workflows/${NAME}`,
          evidence: [{ path: `.github/workflows/${NAME}`, line: null }],
          detail: `Add a job with \`uses: ./.github/workflows/${NAME}\` to the workflow that runs on push and pull_request.`,
        },
      ]
    },
  }
}
