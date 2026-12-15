/**
 * The released versions whose CHANGELOG section has an `### Action
 * required` subsection but no migration record for that package and
 * version. `## Unreleased` is skipped; `## 0.8.0` and `## [0.8.0] - date`
 * are both read.
 */
export function findUnrecordedActions(changelogs, records) {
  const recorded = new Set(
    records.map((record) => `${record.package}@${record.version}`),
  )
  const gaps = []
  for (const { package: name, changelog } of changelogs) {
    for (const section of changelog.split(/^## /m).slice(1)) {
      const version = /^\[?(\d+\.\d+\.\d[^\]\s]*)\]?/.exec(section)?.[1]
      if (!version || !/^### Action required\s*$/m.test(section)) continue
      if (!recorded.has(`${name}@${version}`))
        gaps.push({ package: name, version })
    }
  }
  return gaps
}
