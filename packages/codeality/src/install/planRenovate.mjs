/**
 * Adds the release age to a renovate.json that sets none. Anything else in the
 * file is the repository's own, and so is a config in another format.
 */
export function planRenovate(_ctx, finding) {
  const path = finding.evidence?.[0]?.path
  if (finding.subject !== 'minimumReleaseAge' || !path?.endsWith('.json')) {
    return null
  }
  return [
    {
      kind: 'file',
      check: finding.id,
      subject: finding.subject,
      project: '.',
      path,
      edit: {
        type: 'json-set',
        pointer: ['minimumReleaseAge'],
        value: '3 days',
        owned: false,
      },
    },
  ]
}
