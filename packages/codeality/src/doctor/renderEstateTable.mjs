/**
 * The workspace estate: one row per project with its finding counts and a
 * verdict, then the repositories that hold no supported project, the ignored
 * ones, and the totals. A repository-level finding (CI, hooks, waivers)
 * counts against every project of its repository. Only `fully wired` is a
 * pass: `blocked` and `unknown` are not verified, never green; info findings
 * never block it.
 */
export function renderEstateTable({ repos, unsupported, ignored }) {
  const counts = (findings) => {
    const counted = (f) => f.severity !== 'info'
    const of = (status, severity) =>
      findings.filter(
        (f) =>
          counted(f) &&
          f.status === status &&
          (!severity || f.severity === severity),
      ).length
    return {
      errors: of('open', 'error'),
      warnings: of('open', 'warn'),
      blocked: of('blocked'),
      unknown: of('unknown'),
      waived: findings.filter((f) => f.status === 'waived').length,
    }
  }
  const rows = []
  for (const repo of repos) {
    for (const project of repo.projects) {
      const c = counts([...project.findings, ...repo.findings])
      const verdict = !project.adopted
        ? 'not adopted'
        : c.errors + c.warnings + c.blocked
          ? 'open'
          : c.unknown
            ? 'not verified'
            : 'fully wired'
      rows.push([
        project.path === '.'
          ? repo.name
          : repo.name === '.'
            ? project.path
            : `${repo.name}/${project.path}`,
        project.ecosystem,
        String(c.errors),
        String(c.warnings),
        String(c.blocked),
        String(c.unknown),
        String(c.waived),
        verdict,
      ])
    }
  }
  const header = [
    'project',
    'ecosystem',
    'errors',
    'warnings',
    'blocked',
    'unknown',
    'waived',
    'verdict',
  ]
  const widths = header.map((title, index) =>
    Math.max(title.length, ...rows.map((row) => row[index].length)),
  )
  const format = (row) =>
    row
      .map((cell, index) =>
        index === row.length - 1 ? cell : cell.padEnd(widths[index] + 2),
      )
      .join('')
  const headerLine = format(header)
  const lines = [headerLine, '-'.repeat(headerLine.length), ...rows.map(format)]
  const notes = [
    ...(unsupported.length ? [`unsupported: ${unsupported.join(', ')}`] : []),
    ...ignored.map(({ path, reason }) => `ignored: ${path} (${reason})`),
  ]
  if (notes.length) lines.push('', ...notes)
  const wired = rows.filter((row) => row[7] === 'fully wired').length
  const notAdopted = rows.filter((row) => row[7] === 'not adopted').length
  lines.push(
    '',
    `${rows.length} projects: ${wired} fully wired, ${notAdopted} not adopted, ${unsupported.length} unsupported, ${ignored.length} ignored`,
  )
  return `${lines.join('\n')}\n`
}
