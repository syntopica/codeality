import { renovateConfig } from '../scaffold/renovateConfig.mjs'

/**
 * Creates renovate.json where no config exists, and adds the release age to
 * one that sets none. Anything else in an existing file is the repository's
 * own, and so is a config in another format.
 */
export function planRenovate(_ctx, finding) {
  const age = finding.subject === 'minimumReleaseAge'
  const path = finding.evidence?.[0]?.path ?? 'renovate.json'
  if (age ? !path.endsWith('.json') : !finding.data?.create) return null
  return [
    {
      kind: 'file',
      check: finding.id,
      subject: finding.subject,
      project: '.',
      path,
      edit: age
        ? {
            type: 'json-set',
            pointer: ['minimumReleaseAge'],
            value: '3 days',
            owned: false,
          }
        : { type: 'create', content: renovateConfig() },
    },
  ]
}
