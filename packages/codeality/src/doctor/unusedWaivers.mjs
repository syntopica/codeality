import { matchWaiver } from './matchWaiver.mjs'

/**
 * Waivers that matched no finding in a repository's run, as legacy warnings.
 * Called once per repository after every project has run, since a waiver
 * scoped to one project is unused in every other project's run.
 */
export function unusedWaivers(waivers, findings) {
  const used = new Set(findings.map((finding) => matchWaiver(finding, waivers)))
  return waivers
    .filter((waiver) => !used.has(waiver))
    .map((waiver) => {
      const scope = [
        waiver.project != null ? `project ${waiver.project}` : null,
        waiver.subject != null ? `subject ${waiver.subject}` : null,
      ].filter(Boolean)
      const where = scope.length ? ` (${scope.join(', ')})` : ''
      return {
        id: 'exceptions:unused',
        subject: waiver.id,
        level: 'warn',
        message: `waiver for \`${waiver.id}\`${where} matches no finding`,
        detail:
          'Remove it from baseline.exceptions.json, or narrow it to what it was meant to waive.',
      }
    })
}
