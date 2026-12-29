import { listActionDirs } from '../../conformance/listActionDirs.mjs'
import { listActionRefs } from '../../conformance/listActionRefs.mjs'
import { readLocalActions } from '../../conformance/readLocalActions.mjs'
import { readWorkflows } from '../../conformance/readWorkflows.mjs'
import { planActionPin } from '../../install/planActionPin.mjs'

/**
 * Whoever controls an action can move its tag to any commit, and the next run
 * uses it with no diff to review. Findings keep the `action-pin:<ref>` id of
 * the legacy check, so a waiver written for it still applies.
 */
export const actionPinsCheck = {
  id: 'workflow:pins',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'Every action a workflow or a local composite action uses is pinned to a commit, adopted baseline or not.',
  applies: () => true,
  plan: planActionPin,
  async inspect(ctx) {
    const unpinned = new Map()
    const root = ctx.repo.root
    const workflows = await readWorkflows(root)
    const actions = await readLocalActions(
      root,
      workflows,
      await listActionDirs(root),
    )
    const files = [
      ...workflows.map(({ name, text }) => ({
        path: `.github/workflows/${name}`,
        text,
      })),
      ...actions,
    ]
    for (const { path, text } of files) {
      for (const { ref, line, pinned } of listActionRefs(text)) {
        if (pinned) continue
        if (!unpinned.has(ref)) unpinned.set(ref, [])
        unpinned.get(ref).push({ path, line })
      }
    }
    return [...unpinned].map(([ref, evidence]) => ({
      id: `action-pin:${ref}`,
      level: 'error',
      actual: `\`${ref}\` is pinned to a tag or a branch, not a commit`,
      expected: 'a 40-character commit, with the release in a comment',
      evidence,
      detail:
        'Pin the commit the tag points at and keep the release as a trailing comment, so the updater can offer the next one.',
      data: { ref },
    }))
  },
}
