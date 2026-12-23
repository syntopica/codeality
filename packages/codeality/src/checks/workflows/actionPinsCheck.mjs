import { listActionRefs } from '../../conformance/listActionRefs.mjs'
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
    'Every action a workflow uses is pinned to a commit, adopted baseline or not.',
  applies: () => true,
  plan: planActionPin,
  async inspect(ctx) {
    const unpinned = new Map()
    for (const { name, text } of await readWorkflows(ctx.repo.root)) {
      for (const { ref, line, pinned } of listActionRefs(text)) {
        if (pinned) continue
        if (!unpinned.has(ref)) unpinned.set(ref, [])
        unpinned.get(ref).push({ path: `.github/workflows/${name}`, line })
      }
    }
    return [...unpinned].map(([ref, evidence]) => ({
      id: `action-pin:${ref}`,
      level: 'error',
      actual: `\`${ref}\` is pinned to a tag or a branch, not a commit`,
      expected: 'a 40-character commit, with the release in a comment',
      evidence,
      detail:
        'Pin the commit of its latest release and keep the tag as a trailing comment, so the updater can still offer the next one.',
      data: { ref },
    }))
  },
}
