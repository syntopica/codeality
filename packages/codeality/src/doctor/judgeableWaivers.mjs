import { findingOwner } from '../cli/findingOwner.mjs'

/**
 * The waivers this run can call unused. One is left alone when its check did
 * not run (on demand, blocked, or it could not tell) or when the run was
 * narrowed to part of the repository and the waiver reaches past it.
 */
export function judgeableWaivers(
  waivers,
  { findings, skippedIds, projectPaths, narrowed },
) {
  const unjudged = findings.filter(
    (finding) => finding.status === 'blocked' || finding.status === 'unknown',
  )
  return waivers.filter((waiver) => {
    if (skippedIds.includes(waiver.id)) return false
    if (narrowed && !projectPaths.includes(waiver.project)) return false
    // A legacy id such as `lint-flag` is blocked under `npm:lint-flag`, and
    // `gate:knip` under the check that emits it, `ci:gates`.
    const ids = [waiver.id, `npm:${waiver.id}`, findingOwner(waiver.id)]
    return !unjudged.some(
      (finding) =>
        ids.includes(finding.id) &&
        (waiver.project == null || waiver.project === finding.project),
    )
  })
}
