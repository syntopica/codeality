import { toBunAdvisory } from './toBunAdvisory.mjs'

// `bun audit --json` maps a package name to its advisories, and `{}` is clean.
// A failed run exits 1 too, with no JSON on stdout.
export function readBunAuditReport(result) {
  if (
    result.error ||
    result.signal ||
    (result.status !== 0 && result.status !== 1)
  ) {
    throw new Error('Could not complete bun audit.')
  }
  let report
  try {
    report = JSON.parse(result.stdout)
  } catch {
    throw new Error('bun audit did not return JSON.')
  }
  if (
    report === null ||
    typeof report !== 'object' ||
    Array.isArray(report) ||
    Object.values(report).some((entries) => !Array.isArray(entries))
  ) {
    throw new Error('bun audit returned an error or invalid report.')
  }
  const advisories = Object.entries(report).flatMap(([moduleName, entries]) =>
    entries.map((entry) => toBunAdvisory(moduleName, entry)),
  )
  return { advisories: { ...advisories } }
}
