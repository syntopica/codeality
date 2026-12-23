import { findActionUpdater } from '../../ci/findActionUpdater.mjs'
import { listActionRefs } from '../../conformance/listActionRefs.mjs'
import { readWorkflows } from '../../conformance/readWorkflows.mjs'
import { planActionUpdater } from '../../install/planActionUpdater.mjs'

/**
 * A pinned action never changes by itself, so without an updater it keeps its
 * known vulnerabilities. Reported while actions are still on tags too: the
 * pins and the updater belong in one change.
 */
export const actionUpdaterCheck = {
  id: 'workflow:updater',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'A repository whose workflows use actions has Renovate or a github-actions entry in .github/dependabot.yml.',
  applies: () => true,
  plan: planActionUpdater,
  async inspect(ctx) {
    const { root } = ctx.repo
    const workflows = await readWorkflows(root)
    if (!workflows.some(({ text }) => listActionRefs(text).length)) return []
    const { active, config } = await findActionUpdater(root)
    if (active) return []
    return [
      {
        id: 'workflow:updater',
        level: 'warn',
        actual: config
          ? `${config} has no github-actions entry`
          : 'nothing updates the workflow actions',
        expected: 'Renovate, or a github-actions entry in Dependabot',
        evidence: [{ path: config ?? '.github/workflows', line: null }],
        detail:
          'Add a monthly github-actions entry with one group, so the updates arrive in one pull request.',
      },
    ]
  },
}
