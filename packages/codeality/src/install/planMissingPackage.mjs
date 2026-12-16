import { planAllowedBuild } from './planAllowedBuild.mjs'

/**
 * A baseline package the project does not declare is added at the catalog
 * range, by the project's own package manager. lefthook also has its install
 * script allowed.
 */
export async function planMissingPackage(ctx, finding) {
  const base = {
    check: finding.id,
    subject: finding.subject,
    project: ctx.project.path,
  }
  return [
    ...(finding.subject === 'lefthook'
      ? await planAllowedBuild(ctx.repo.root, base)
      : []),
    {
      ...base,
      kind: 'command',
      action: 'add',
      packages: [`${finding.subject}@${finding.expected}`],
    },
  ]
}
