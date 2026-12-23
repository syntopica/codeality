import { findActionUpdater } from '../ci/findActionUpdater.mjs'
import { DEPENDABOT_CONFIG } from '../scaffold/dependabotConfig.mjs'

/**
 * Creates `.github/dependabot.yml` for the workflow actions, also beside a CI
 * workflow the same plan creates. No operation when something updates them
 * already; null when a Dependabot file updates something else, since that file
 * is the repository's own and a person adds the entry there.
 */
export async function planActionUpdater(ctx, { id, subject }) {
  const { active, config } = await findActionUpdater(ctx.repo.root)
  if (active) return []
  if (config) return null
  return [
    {
      kind: 'file',
      check: id,
      subject,
      project: '.',
      path: '.github/dependabot.yml',
      edit: { type: 'create', content: DEPENDABOT_CONFIG },
    },
  ]
}
