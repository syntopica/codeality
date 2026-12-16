import { readProjectFile } from '../../../config/readProjectFile.mjs'
import { isIsoDate } from '../../../conformance/isIsoDate.mjs'

const FILE = '.baseline-advisories.json'

/**
 * Every advisory waiver `baseline-audit` reads has a reason and a date that
 * has not passed. The audit itself fails on these too, but only when it runs.
 */
export async function advisoryFindings({ root, today }) {
  const text = await readProjectFile(root, FILE)
  if (text === null) return []
  return Object.entries(JSON.parse(text)).flatMap(([advisory, entry]) => {
    const problem = !entry?.reason
      ? 'has no reason'
      : !isIsoDate(entry.expires)
        ? 'has no valid expiry date'
        : entry.expires < today
          ? `expired on ${entry.expires}`
          : null
    if (!problem) return []
    return [
      {
        id: 'npm:config',
        subject: `advisory:${advisory}`,
        level: 'error',
        actual: `the waiver of ${advisory} ${problem}`,
        expected: 'a reason and an expiry date in the future',
        evidence: [{ path: FILE, line: null }],
        detail:
          'Upgrade past the advisory and drop the waiver, or renew it with today’s evidence.',
      },
    ]
  })
}
