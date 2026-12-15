/**
 * At least one workflow runs without a person: on push, pull request, merge
 * queue or schedule. Without one, every gate is manual, so the gate checks
 * that depend on this one report blocked instead of one finding each.
 */
export const ciTriggerCheck = {
  id: 'ci:trigger',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'Some workflow under .github/workflows runs on push, pull_request, merge_group or schedule.',
  applies: (ctx) => ctx.project.adopted,
  inspect(ctx) {
    if (ctx.ciError) throw ctx.ciError
    if (ctx.ci.workflows.some((workflow) => workflow.automatic)) return []
    return [
      {
        id: 'ci:trigger',
        level: 'error',
        actual: ctx.ci.workflows.length
          ? `no workflow runs automatically; manual only: ${ctx.ci.workflows.map((w) => w.name).join(', ')}`
          : 'no workflow under .github/workflows',
        expected: 'a workflow on push or pull_request',
        detail:
          'Add push and pull_request triggers to the workflow that runs the gates, or run `create-baseline --write` to scaffold one.',
      },
    ]
  },
}
