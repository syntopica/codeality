/**
 * At least one workflow runs without a person: on push, pull request, merge
 * queue or schedule, for the default branch of `origin`. Without one, every gate is manual, so the gate checks
 * that depend on this one report blocked instead of one finding each.
 */
export const ciTriggerCheck = {
  id: 'ci:trigger',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'Some workflow under .github/workflows runs on push, pull_request, merge_group or schedule, and its branch filters let the default branch through.',
  applies: (ctx) => ctx.project.adopted,
  inspect(ctx) {
    if (ctx.ciError) throw ctx.ciError
    if (ctx.ci.workflows.some((workflow) => workflow.automatic)) return []
    const filtered = ctx.ci.workflows.filter((workflow) => workflow.skips)
    if (filtered.length) {
      const branch = filtered[0].skips
      return [
        {
          id: 'ci:trigger',
          level: 'error',
          actual: `the branch filters of ${filtered.map((w) => w.name).join(', ')} leave out ${branch}, the default branch`,
          expected: `a workflow on push or pull_request of ${branch}`,
          evidence: filtered.map((w) => ({
            path: `.github/workflows/${w.name}`,
            line: null,
          })),
          detail: `Add ${branch} to the \`branches\` of its push and pull_request triggers. If ${branch} is no longer the default branch, run \`git remote set-head origin --auto\`.`,
        },
      ]
    }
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
