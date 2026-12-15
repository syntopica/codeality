/**
 * A baseline package the project does not declare is added at the catalog
 * range, by the project's own package manager.
 */
export function planMissingPackage(ctx, finding) {
  return [
    {
      kind: 'command',
      check: finding.id,
      subject: finding.subject,
      project: ctx.project.path,
      action: 'add',
      packages: [`${finding.subject}@${finding.expected}`],
    },
  ]
}
