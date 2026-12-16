import { renovateConfig } from '../scaffold/renovateConfig.mjs'

/** Creates renovate.json where no config exists; an existing one is the repository's own. */
export function planRenovate(_ctx, finding) {
  if (!finding.data?.create) return null
  return [
    {
      kind: 'file',
      check: finding.id,
      subject: finding.subject,
      project: '.',
      path: 'renovate.json',
      edit: { type: 'create', content: renovateConfig() },
    },
  ]
}
