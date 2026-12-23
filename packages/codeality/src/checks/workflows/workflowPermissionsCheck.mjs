import { inheritedWriteScopes } from '../../ci/inheritedWriteScopes.mjs'
import { parseWorkflow } from '../../ci/parseWorkflow.mjs'
import { readWorkflows } from '../../conformance/readWorkflows.mjs'
import { planWorkflowPermissions } from '../../install/planWorkflowPermissions.mjs'

/**
 * Without a top-level `permissions` block, a job that sets none gets the
 * repository's default token, which may write to it. A write scope at the top
 * reaches every job that sets none, so it belongs to the job that uses it.
 */
export const workflowPermissionsCheck = {
  id: 'workflow:permissions',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'Every workflow sets top-level permissions, so no job gets the default token of the repository.',
  applies: () => true,
  plan: planWorkflowPermissions,
  async inspect(ctx) {
    const findings = []
    for (const workflow of await readWorkflows(ctx.repo.root)) {
      const finding = (fields) =>
        findings.push({
          id: 'workflow:permissions',
          subject: workflow.name,
          level: 'warn',
          expected: 'a top-level `permissions` block',
          evidence: [
            { path: `.github/workflows/${workflow.name}`, line: null },
          ],
          ...fields,
        })
      let parsed
      try {
        parsed = parseWorkflow(workflow)
      } catch (error) {
        finding({ status: 'unknown', actual: error.message })
        continue
      }
      if (parsed.permissions === null) {
        finding({
          actual: 'no top-level `permissions`',
          detail:
            'Add `permissions: { contents: read }` before `jobs:` and give a job that needs more its own block.',
        })
        continue
      }
      const scopes = inheritedWriteScopes(parsed)
      if (scopes.length) {
        finding({
          actual: `every job without its own block can write: ${scopes.join(', ')}`,
          expected: 'a top-level `permissions` block that only reads',
          detail:
            'Set `permissions: { contents: read }` at the top and move each write scope to the job that needs it.',
        })
      }
    }
    return findings
  },
}
