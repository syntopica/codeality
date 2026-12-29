import { AUDIT_LEVELS } from './auditLevels.mjs'

// One entry of `bun audit --json` in the shape of a pnpm advisory. bun names no
// patched version, no dependency path and no GHSA id outside the url.
export function toBunAdvisory(moduleName, entry) {
  if (
    entry === null ||
    typeof entry !== 'object' ||
    !AUDIT_LEVELS.includes(entry.severity) ||
    !['number', 'string'].includes(typeof entry.id) ||
    ['title', 'url', 'vulnerable_versions'].some(
      (key) => typeof entry[key] !== 'string',
    )
  ) {
    throw new Error('Invalid bun audit advisory.')
  }
  return {
    id: entry.id,
    github_advisory_id: /GHSA(?:-[0-9a-z]{4}){3}/i.exec(entry.url)?.[0],
    module_name: moduleName,
    severity: entry.severity,
    title: entry.title,
    url: entry.url,
    vulnerable_versions: entry.vulnerable_versions,
    findings: [],
  }
}
